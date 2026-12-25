/**
 * Pila de superposiciones abiertas: orden (`z-index`), fondo, clics fuera,
 * foco y teclas Escape y Tab.
 *
 * Comportamiento tomado de `@polymer/iron-overlay-behavior` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { pressPath } from '../iron-behaviors/composition.js';
import { IronOverlayBackdrop } from './iron-overlay-backdrop.js';

/** Lo que el gestor necesita de una superposición. */
export interface ManagedOverlay extends HTMLElement {
  opened: boolean;
  withBackdrop: boolean;
  alwaysOnTop: boolean;
  allowClickThrough: boolean;
  noAutoFocus: boolean;
  readonly passive: boolean;
  takeFocus(previous: HTMLElement | null): void;
  handleOutsideClick(event: Event): void;
  handleFocus(event: Event): void;
  handleEsc(event: KeyboardEvent): void;
  handleTab(event: KeyboardEvent): void;
}

/**
 * La pila de superposiciones abiertas: cuál va encima, a cuál le tocan el foco,
 * Escape, Tab y los clics fuera, y dónde va la capa oscura. Hay una para toda la
 * página: `IronOverlayManager`.
 */
export class IronOverlayManagerClass {
  private readonly _overlays: ManagedOverlay[] = [];
  private _minimumZ = 101;
  private _backdrop: IronOverlayBackdrop | null = null;

  constructor() {
    if (typeof document === 'undefined') return;
    // En captura, para que un `stopPropagation()` de la página no evite el cierre.
    document.addEventListener('click', this._onClick, true);
    document.addEventListener('focus', this._onFocus, true);
    document.addEventListener('keydown', this._onKeyDown, true);
  }

  /** La capa oscura, que es una para todas. */
  get backdropElement(): IronOverlayBackdrop {
    return (this._backdrop ??= new IronOverlayBackdrop());
  }

  /** Quién tiene el foco, también dentro de un shadow DOM. */
  get deepActiveElement(): HTMLElement {
    let active = (document.activeElement as HTMLElement | null) ?? document.body;
    while (active.shadowRoot?.activeElement) active = active.shadowRoot.activeElement as HTMLElement;
    return active;
  }

  /** La que está encima. */
  currentOverlay(): ManagedOverlay | undefined {
    return this._overlays.at(-1);
  }

  /**
   * Da el foco a la superposición abierta más alta que lo admita; mejor a
   * `previous`, donde estaba, si le pertenece.
   */
  returnFocus(previous: HTMLElement | null): void {
    [...this._overlays].reverse().find((one) => !one.noAutoFocus)?.takeFocus(previous);
  }

  /** El `z-index` más bajo que se da, si su página usa números altos. */
  ensureMinimumZ(z: number): void {
    this._minimumZ = Math.max(this._minimumZ, z);
  }

  /** La pone encima. Lo llama ella al abrirse. */
  addOverlay(overlay: ManagedOverlay): void {
    const at = this._overlays.indexOf(overlay);
    if (at >= 0) this._overlays.splice(at, 1);
    let index = this._overlays.length;
    const top = this._overlays[index - 1];
    // Las `alwaysOnTop` se quedan encima.
    if (top?.alwaysOnTop && !overlay.alwaysOnTop) index--;
    this._overlays.splice(index, 0, overlay);
    for (let i = index; i < this._overlays.length; i++) {
      const below = this._z(this._overlays[i - 1]);
      const current = this._overlays[i]!;
      if (this._z(current) <= below) current.style.zIndex = String(below + 2);
    }
    this.trackBackdrop();
  }

  /** La quita. Lo llama ella al cerrarse. */
  removeOverlay(overlay: ManagedOverlay): void {
    const at = this._overlays.indexOf(overlay);
    if (at < 0) return;
    this._overlays.splice(at, 1);
    this.trackBackdrop();
  }

  /** Pone la capa oscura detrás de la más alta que la pida, o la quita. */
  trackBackdrop(): void {
    const overlay = [...this._overlays].reverse().find((one) => one.withBackdrop);
    if (!overlay && !this._backdrop) return;
    const backdrop = this.backdropElement;
    if (overlay) {
      backdrop.style.zIndex = String(this._z(overlay) - 1);
      backdrop.home = this._plane(overlay);
    }
    backdrop.sync(Boolean(overlay));
  }

  /**
   * Dónde va el fondo de `overlay`. Una superposición declarada dentro de otra
   * se apila en el plano de esa otra: el fondo tiene que estar en él, o la
   * taparía. Añadido propio.
   */
  private _plane(overlay: ManagedOverlay): ParentNode {
    const above = (node: Node): Node | null => node.parentNode ?? (node as Partial<ShadowRoot>).host ?? null;
    for (let node = above(overlay); node; node = above(node)) {
      if (this._overlays.includes(node as ManagedOverlay)) return (node as Element).shadowRoot ?? document.body;
    }
    return document.body;
  }

  private _z(overlay: ManagedOverlay | undefined): number {
    if (!overlay) return this._minimumZ;
    const z = Number(overlay.style.zIndex || getComputedStyle(overlay).zIndex);
    return Number.isNaN(z) ? this._minimumZ : z;
  }

  private readonly _onClick = (event: Event): void => {
    // Si la pulsación empezó dentro y se soltó fuera, no es un clic fuera.
    const path = pressPath(event);
    for (let i = this._overlays.length - 1; i >= 0; i--) {
      const overlay = this._overlays[i]!;
      if (path.includes(overlay)) return;
      overlay.handleOutsideClick(event);
      if (!overlay.allowClickThrough && !overlay.passive) return;
    }
  };

  /**
   * A quién le tocan el foco y el Tab: la superposición de encima, saltando las
   * pasivas (un aviso) que no tengan que ver con el evento.
   */
  private _holder(event: Event): ManagedOverlay | undefined {
    const path = event.composedPath();
    return [...this._overlays].reverse().find((one) => !one.passive || path.includes(one));
  }

  private readonly _onFocus = (event: Event): void => this._holder(event)?.handleFocus(event);

  private readonly _onKeyDown = (event: KeyboardEvent): void => {
    // La que se está cerrando sigue en la pila hasta el fotograma siguiente: ya no cuenta.
    if (event.key === 'Escape') [...this._overlays].reverse().find((one) => one.opened)?.handleEsc(event);
    else if (event.key === 'Tab') this._holder(event)?.handleTab(event);
  };
}

/** El gestor de la página. */
export const IronOverlayManager = new IronOverlayManagerClass();
