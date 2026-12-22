/**
 * Para que unas piezas puedan ir dentro de otras: qué le toca a cada una cuando
 * se anidan. No está en los originales de Polymer.
 *
 * Una clase lo declara con estas marcas estáticas, que heredan sus subclases:
 *
 * - `keepsOwnFocus`: reparte el `tabindex` de lo que contiene; quien la
 *   contenga no debe tocarlo.
 * - `keepsOwnChoices`: lo que se elija dentro de ella es suyo.
 * - `isPopup`: se abre por encima; los clics y las teclas que nacen dentro son
 *   suyos.
 * - `choosesForItself`: ni siquiera su propia selección es la de un menú que la
 *   contenga (pestañas, páginas, botones de opción, destinos, carruseles).
 * - `keepsOwnDrag`: arrastrar dentro de ella es suyo (un deslizador, un
 *   interruptor): quien la contenga no se desliza con ese arrastre.
 * - `discardsChildren`: desliza y descarta lo que contiene: un botón `dismiss`
 *   de un hijo suyo es suyo, y una fila `dismissible` le deja el movimiento.
 */
export type CompositionMark =
  | 'keepsOwnFocus'
  | 'keepsOwnChoices'
  | 'choosesForItself'
  | 'isPopup'
  | 'keepsOwnDrag'
  | 'discardsChildren';

const marked = (element: Element, mark: CompositionMark) =>
  Boolean((element.constructor as unknown as Partial<Record<CompositionMark, boolean>>)[mark]);

/** Lo que desliza y descarta lo que contiene. */
export interface Discarder extends Element {
  swipeAway(child: HTMLElement, direction?: 'left' | 'right'): Promise<void>;
}

/**
 * Lo que envuelve a `element` y puede descartarlo. Lo declarado en una
 * superposición de por medio no cuenta.
 */
export function discarderOf(element: Element): Discarder | null {
  for (let one = element.parentElement; one; one = one.parentElement) {
    if (marked(one, 'discardsChildren')) return one as Element as Discarder;
    if (opensAbove(one)) return null;
  }
  return null;
}

/** `true` si lo que contiene directamente a `element` se encarga de descartarlo. */
export const discardedByParent = (element: Element): boolean =>
  element.parentElement !== null && marked(element.parentElement, 'discardsChildren');

/* Van por su nombre: valen aunque aún no estén registrados. */
/* Piezas sin dibujo propio: datos, teclas, consultas. No son filas, páginas ni texto. */
const INVISIBLES =
  'iron-a11y-keys, iron-media-query, iron-ajax, iron-cache, iron-filter, iron-sort, iron-group, iron-paginate, iron-localstorage, iron-location, iron-query-params, iron-meta, ' +
  'iron-iconset, iron-iconset-svg, app-location, app-route, app-route-converter, app-localstorage-document, app-indexeddb-mirror, ' +
  'app-media-devices, app-media-stream, app-media-audio, app-media-recorder, app-media-image-capture, paper-column';
const HELPERS = `paper-tooltip, paper-badge, ${INVISIBLES}`;
const ASIDES = `${HELPERS}, paper-dialog, paper-bottom-sheet, paper-toast, paper-snackbar, paper-menu, paper-side-sheet, app-drawer, iron-dropdown`;

/** Lo que no es contenido, para usar en CSS: `${unsafeCSS(ASIDE_SELECTOR)}`. */
export const ASIDE_SELECTOR = ASIDES;

/**
 * `true` si `element` solo acompaña a otra pieza (un rótulo, una insignia): no
 * es un control ni parte de su texto.
 */
export const isHelper = (element: Element): boolean => element.matches(HELPERS);

/** `true` si `element` es una línea que separa (`paper-divider`, `role="separator"`): ni fila ni opción. */
export const isSeparator = (element: Element): boolean =>
  element.localName === 'paper-divider' || element.getAttribute('role') === 'separator';

/**
 * `true` si `element` no cuenta como contenido de lo que lo rodea: un
 * acompañante o una superposición. No es un elemento de una lista.
 */
export const isAside = (element: Element): boolean => element.matches(ASIDES) || marked(element, 'isPopup');

/* Camino de la última pulsación del puntero. */
let press: EventTarget[] = [];
if (typeof document !== 'undefined') document.addEventListener('pointerdown', (event) => (press = event.composedPath()), true);

/**
 * Por dónde cuenta un evento. Al soltar el puntero fuera de un control (un
 * interruptor arrastrado, texto seleccionado en un campo), el navegador manda el
 * clic a lo que envuelve ambos puntos: ese clic sigue siendo de donde empezó.
 * Para lo demás, y para los clics de teclado o por código, es su propio camino.
 */
export function pressPath(event: Event): EventTarget[] {
  const path = event.composedPath();
  const byPointer = event.type === 'click' && (event as MouseEvent).detail > 0;
  return byPointer && press.includes(path[0]!) ? press : path;
}

/** Padre de `element`, saliendo de los `shadowRoot`. */
const parentOf = (element: Element): Element | null =>
  element.parentElement ?? (element.getRootNode() as Partial<ShadowRoot>).host ?? null;

/** `true` si `matches` acierta en `element` o en lo que lo envuelve antes de llegar a `container`. */
function between(element: Element, container: Element, matches: (one: Element) => boolean): boolean {
  for (let one: Element | null = element; one && one !== container; one = parentOf(one)) {
    if (matches(one)) return true;
  }
  return false;
}

const isDropdownContent = (element: Element) => element.getAttribute('slot') === 'dropdown-content';

const opensAbove = (element: Element) => marked(element, 'isPopup') || isDropdownContent(element);

/**
 * `true` si el `tabindex` de `element`, que está dentro de `container`, lo
 * lleva otra pieza intermedia o es contenido de un desplegable.
 */
export const inOwnFocusScope = (element: Element, container: Element): boolean =>
  between(element, container, (one) => marked(one, 'keepsOwnFocus') || isDropdownContent(one));

/**
 * `true` si `element`, que está dentro de `container`, está en un desplegable o
 * una superposición que se abre desde ahí.
 */
export const inNestedPopup = (element: Element, container: Element): boolean =>
  between(element, container, opensAbove);

/**
 * `true` si el evento nace en un desplegable o una superposición declarada
 * dentro de `container`: un diálogo escrito dentro de una fila o de un botón.
 */
export function fromNestedPopup(event: Event, container: EventTarget): boolean {
  const path = pressPath(event);
  return path.slice(0, Math.max(path.indexOf(container), 0)).some((node) => node instanceof Element && opensAbove(node));
}

/** `true` si el arrastre que empieza con `event`, dentro de `container`, es de una pieza interior. */
export function fromOwnDrag(event: Event, container: EventTarget): boolean {
  const path = event.composedPath();
  return path
    .slice(0, Math.max(path.indexOf(container), 0))
    .some((node) => node instanceof Element && marked(node, 'keepsOwnDrag'));
}

/**
 * `true` si un aviso de selección (`iron-select`, `iron-deselect`,
 * `iron-activate`) no es del menú cuyo contenido es `content`: viene de una
 * pieza anidada dentro de él. El contenido puede ser la lista o envolverla.
 */
export function isNestedChoice(event: Event, content: Element | undefined): boolean {
  const source = event.composedPath()[0] as Element;
  // Unas páginas o un mazo eligen para sí, aunque sean el contenido mismo.
  if (marked(source, 'choosesForItself')) return true;
  if (source === content) return false;
  if (!content) return true;
  for (let one = parentOf(source); one; one = parentOf(one)) {
    if (marked(one, 'keepsOwnChoices')) return true;
    if (one === content) return false;
  }
  return true;
}

/**
 * Retiene el puntero mientras se arrastra `element`: el cursor sigue siendo el
 * suyo aunque el puntero se salga.
 */
export function holdPointer(element: Element, pointerId: number): void {
  try {
    element.setPointerCapture(pointerId);
  } catch {
    // El puntero ya se soltó, o no es de verdad.
  }
}

/** Sigue el puntero de `down` hasta que se suelta o se cancela; devuelve cómo dejarlo. */
export function followPointer(
  down: PointerEvent,
  move: (event: PointerEvent) => void,
  end: (event: PointerEvent) => void,
): () => void {
  const onMove = (event: PointerEvent) => {
    if (event.pointerId === down.pointerId) move(event);
  };
  const onEnd = (event: PointerEvent) => {
    if (event.pointerId !== down.pointerId) return;
    stop();
    end(event);
  };
  const stop = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onEnd);
    window.removeEventListener('pointercancel', onEnd);
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onEnd);
  window.addEventListener('pointercancel', onEnd);
  return stop;
}
