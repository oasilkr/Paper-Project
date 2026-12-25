/** Nodos alcanzables con Tab dentro de un elemento, siguiendo el árbol compuesto. */
const NATIVE = 'input, select, textarea, button, object';
const OTHER = 'a[href], area[href], iframe, [tabindex], [contenteditable]';

const isVisible = (element: Element): boolean => {
  const style = getComputedStyle(element);
  return style.display !== 'none' && style.visibility !== 'hidden';
};

const tabIndexOf = (element: Element): number => {
  const focusable = element.matches(NATIVE) ? !element.matches(':disabled') : element.matches(OTHER);
  return focusable ? Number(element.getAttribute('tabindex') ?? 0) : -1;
};

function* tabbables(element: Element): Generator<HTMLElement> {
  if (element.hasAttribute('inert') || !isVisible(element)) return;
  if (tabIndexOf(element) >= 0) yield element as HTMLElement;
  const children =
    element instanceof HTMLSlotElement
      ? element.assignedElements({ flatten: true })
      : (element.shadowRoot ?? element).children;
  for (const child of children) yield* tabbables(child);
}

/** A lo que se llega con Tab dentro de `root`, en orden, entrando en los shadow DOM. */
export function getTabbableNodes(root: Element): HTMLElement[] {
  // Primero los de tabindex positivo, en su orden; `sort` es estable.
  const order = (element: Element) => tabIndexOf(element) || Number.MAX_SAFE_INTEGER;
  return [...tabbables(root)].sort((a, b) => order(a) - order(b));
}

type Named = Element & { ariaLabelledByElements?: readonly Element[] | null };

/** Se desplaza; un píxel de más puede ser redondeo. */
function scrolls(element: HTMLElement): boolean {
  const { overflowX, overflowY } = getComputedStyle(element);
  const moves = (overflow: string, hidden: number) => /auto|scroll/.test(overflow) && hidden > 1;
  return (
    moves(overflowY, element.scrollHeight - element.clientHeight) || moves(overflowX, element.scrollWidth - element.clientWidth)
  );
}

function hasStops(scroller: HTMLElement): boolean {
  for (const node of tabbables(scroller)) if (node !== scroller) return true;
  return false;
}

/**
 * Tab llega a `scroller`, para moverlo con las flechas, mientras se desplace y
 * dentro no haya otra parada. Su nombre es el de `surface`, la superficie en la
 * que está; si son lo mismo, ya lo tiene. Chrome y Firefox lo hacen solos, pero
 * sin nombre; Safari, no.
 *
 * `busy` dice si dentro hay otra parada, para quien lo sepa sin recorrerlo todo.
 */
export function syncScrollerStop(
  scroller: HTMLElement,
  surface: Element | null | undefined,
  options: { role?: string; busy?: () => boolean } = {},
): void {
  const { role = 'group', busy = () => hasStops(scroller) } = options;
  const needed = scrolls(scroller) && !busy();
  if (scroller === surface) {
    scroller.setAttribute('tabindex', needed ? '0' : '-1');
    return;
  }
  if (!needed) {
    for (const name of ['tabindex', 'role', 'aria-label', 'aria-labelledby']) scroller.removeAttribute(name);
    return;
  }
  scroller.setAttribute('tabindex', '0');
  scroller.setAttribute('role', role);
  const label = surface?.getAttribute('aria-label');
  if (label) scroller.setAttribute('aria-label', label);
  const titles = (surface as Named | null | undefined)?.ariaLabelledByElements;
  if (titles?.length) (scroller as Named).ariaLabelledByElements = titles;
}

/**
 * Para la tecla Tab dentro de `root`: en el último nodo alcanzable pasa al
 * primero y, con Mayús, del primero al último. Sin ninguno, la retiene.
 */
export function keepTabInside(event: KeyboardEvent, root: Element): void {
  if (event.key !== 'Tab' || event.defaultPrevented) return;
  const stops = getTabbableNodes(root).filter((node) => node !== root);
  const from = event.shiftKey ? stops[0] : stops.at(-1);
  const to = event.shiftKey ? stops.at(-1) : stops[0];
  const path = event.composedPath();
  // El nodo que cuenta es el más cercano al foco: un contenedor puede ser otro.
  const current = path.find((node) => stops.includes(node as HTMLElement));
  if (from && current !== from && path[0] !== root) return;
  event.preventDefault();
  to?.focus();
}
