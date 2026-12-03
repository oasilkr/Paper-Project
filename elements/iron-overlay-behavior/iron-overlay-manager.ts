/**
 * Pila de superposiciones abiertas: orden (`z-index`), fondo, clics fuera,
 * foco y teclas Escape y Tab.
 *
 * Comportamiento tomado de `@polymer/iron-overlay-behavior` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { IronOverlayBackdrop } from './iron-overlay-backdrop.js';

export interface ManagedOverlay extends HTMLElement {
  withBackdrop: boolean;
  alwaysOnTop: boolean;
  allowClickThrough: boolean;
  handleOutsideClick(event: Event): void;
  handleFocus(event: Event): void;
  handleEsc(event: KeyboardEvent): void;
  handleTab(event: KeyboardEvent): void;
}

export class IronOverlayManagerClass {
  private readonly _overlays: ManagedOverlay[] = [];
  private _minimumZ = 101;
  private _backdrop: IronOverlayBackdrop | null = null;

  constructor() {
    // En captura, para que un `stopPropagation()` de la página no evite el cierre.
    document.addEventListener('click', this._onClick, true);
    document.addEventListener('focus', this._onFocus, true);
    document.addEventListener('keydown', this._onKeyDown, true);
  }

  get backdropElement(): IronOverlayBackdrop {
    return (this._backdrop ??= new IronOverlayBackdrop());
  }

  get deepActiveElement(): HTMLElement {
    let active = (document.activeElement as HTMLElement | null) ?? document.body;
    while (active.shadowRoot?.activeElement) active = active.shadowRoot.activeElement as HTMLElement;
    return active;
  }

  currentOverlay(): ManagedOverlay | undefined {
    return this._overlays.at(-1);
  }

  ensureMinimumZ(z: number): void {
    this._minimumZ = Math.max(this._minimumZ, z);
  }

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

  removeOverlay(overlay: ManagedOverlay): void {
    const at = this._overlays.indexOf(overlay);
    if (at < 0) return;
    this._overlays.splice(at, 1);
    this.trackBackdrop();
  }

  trackBackdrop(): void {
    const overlay = [...this._overlays].reverse().find((one) => one.withBackdrop);
    if (!overlay && !this._backdrop) return;
    const backdrop = this.backdropElement;
    if (overlay) backdrop.style.zIndex = String(this._z(overlay) - 1);
    backdrop.sync(Boolean(overlay));
  }

  private _z(overlay: ManagedOverlay | undefined): number {
    if (!overlay) return this._minimumZ;
    const z = Number(overlay.style.zIndex || getComputedStyle(overlay).zIndex);
    return Number.isNaN(z) ? this._minimumZ : z;
  }

  private readonly _onClick = (event: Event): void => {
    const path = event.composedPath();
    for (let i = this._overlays.length - 1; i >= 0; i--) {
      const overlay = this._overlays[i]!;
      if (path.includes(overlay)) return;
      overlay.handleOutsideClick(event);
      if (!overlay.allowClickThrough) return;
    }
  };

  private readonly _onFocus = (event: Event): void => this.currentOverlay()?.handleFocus(event);

  private readonly _onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') this.currentOverlay()?.handleEsc(event);
    else if (event.key === 'Tab') this.currentOverlay()?.handleTab(event);
  };
}

export const IronOverlayManager = new IronOverlayManagerClass();
