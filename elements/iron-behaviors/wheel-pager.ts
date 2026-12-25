/**
 * La rueda del ratón como «página siguiente» y «anterior», de una en una por
 * gesto. La usan `paper-page-indicator` (`wheel`) y `paper-card-stack`
 * (`wheel`). No está en los originales de Polymer.
 */

/** Lo que hace falta saber de quien pasa páginas. */
export interface WheelPages {
  /** `true` si se puede ir en ese sentido (no se está en el extremo). */
  can(direction: 1 | -1): boolean;
  /** Va una página en ese sentido. */
  go(direction: 1 | -1): void;
  /**
   * La pausa, en ms, sin eventos de rueda que separa un gesto de otro (`wheel-delay`).
   * Menos: responde antes a un nuevo giro, pero una inercia larga puede pasar
   * más de una página. Más: un gesto largo pasa solo una.
   */
  delay?(): number;
  /** `true` si la rueda no sigue a la página ni en la primera o la última (`wheel-trap`). */
  trap?(): boolean;
}

/** Tras esta pausa sin eventos de rueda, empieza otro gesto (por defecto). */
export const GESTURE_GAP = 450;

/** Quién pasa páginas con la rueda sobre cada elemento. */
const owners = new WeakMap<Element, Set<WheelPages>>();

/** El sentido de una rueda; `0` si es muy poca o es para acercar (Ctrl). */
function directionOf(event: WheelEvent): 1 | -1 | 0 {
  if (event.ctrlKey) return 0;
  const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
  if (Math.abs(delta) < 4) return 0;
  return delta > 0 ? 1 : -1;
}

/**
 * `true` si algo de `path` pasaría de página con esta rueda. Lo usa el
 * bloqueo del desplazamiento de las superposiciones (un menú, un diálogo):
 * lo que pasa páginas cuenta como algo que se desplaza.
 */
export function takesWheel(path: readonly EventTarget[], event: WheelEvent): boolean {
  const direction = directionOf(event);
  if (!direction) return false;
  return path.some((node) => node instanceof Element && [...(owners.get(node) ?? [])].some((pages) => pages.can(direction) || pages.trap?.()));
}

/**
 * Un gesto de rueda (todos los eventos seguidos, sin pausa) pasa una página.
 * Si empieza en la primera o la última y va hacia fuera, la rueda sigue su
 * camino y se desplaza la página. Lo que otro ya tomó (`defaultPrevented`)
 * no se toma dos veces, así que dos piezas pueden escuchar la misma rueda.
 * Con Ctrl (acercar) no hace nada.
 */
export class WheelPager {
  private _at = Number.NEGATIVE_INFINITY;
  private _element: Element | null = null;

  constructor(private readonly pages: WheelPages) {}

  /** Escucha la rueda sobre `element` (`null`: sobre nada). */
  listen(element: Element | null): void {
    if (element === this._element) return;
    if (this._element) {
      this._element.removeEventListener('wheel', this.handle as EventListener);
      owners.get(this._element)?.delete(this.pages);
    }
    this._element = element;
    if (!element) return;
    element.addEventListener('wheel', this.handle as EventListener, { passive: false });
    let mine = owners.get(element);
    if (!mine) owners.set(element, (mine = new Set()));
    mine.add(this.pages);
  }

  /** Atiende un evento de rueda, por si llega de otra parte. */
  readonly handle = (event: WheelEvent): void => {
    if (event.defaultPrevented) return;
    const direction = directionOf(event);
    if (!direction) return;
    const now = performance.now();
    const asked = this.pages.delay?.();
    // Vacío (`wheel-delay=""` da 0), cero o no numérico: la pausa de siempre.
    const gap = typeof asked === 'number' && Number.isFinite(asked) && asked > 0 ? asked : GESTURE_GAP;
    const inGesture = now - this._at < gap;
    // Un gesto nuevo que no tiene adónde ir es de la página.
    if (!inGesture && !this.pages.can(direction) && !this.pages.trap?.()) return;
    event.preventDefault();
    this._at = now;
    if (!inGesture && this.pages.can(direction)) this.pages.go(direction);
  };
}
