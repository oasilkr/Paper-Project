/**
 * `iron-icon` sobre Lit.
 *
 * Aspecto y comportamiento tomados de `@polymer/iron-icon` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, type PropertyDeclarations } from 'lit';
import { helperSlot, helperSlotStyles } from '../iron-behaviors/helper-slot.js';
import { IronMeta } from '../iron-meta/iron-meta.js';

/**
 * Conjunto de iconos. Se registra con
 * `new IronMeta({ type: 'iconset', key: nombre, value: conjunto })` y avisa con
 * un evento `iron-iconset-added` en `window`.
 */
export interface IronIconset {
  /** Pone el icono dentro de `element.shadowRoot`, sustituyendo el anterior. */
  applyIcon(element: HTMLElement, iconName: string, theme?: string): unknown;
  removeIcon(element: HTMLElement): unknown;
}

const DEFAULT_ICONSET = 'icons';
const ADDED = 'iron-iconset-added';

/**
 * Un icono de 24px, de un conjunto registrado o de un archivo.
 *
 * Atributos: `icon` (`conjunto:nombre`; sin conjunto, `icons`), `theme`, `src`.
 * Si hay `icon`, se usa en lugar de `src`. Los iconos vienen aparte, en
 * `iron-icons`, o de un `iron-iconset-svg` propio.
 *
 * Variables: `--iron-icon-width`, `--iron-icon-height` (24px),
 * `--iron-icon-fill-color` (`currentcolor`), `--iron-icon-stroke-color`.
 */
export class IronIcon extends LitElement {
  static override styles = [
    helperSlotStyles,
    css`
      :host {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        position: relative;
        vertical-align: middle;
        fill: var(--iron-icon-fill-color, currentcolor);
        stroke: var(--iron-icon-stroke-color, none);
        width: var(--iron-icon-width, 24px);
        height: var(--iron-icon-height, 24px);
      }

      :host([hidden]) {
        display: none !important;
      }
    `,
  ];

  static override properties: PropertyDeclarations = {
    icon: { type: String },
    theme: { type: String },
    src: { type: String },
  };

  declare icon: string | null | undefined;
  declare theme: string | null | undefined;
  declare src: string | null | undefined;

  /** Conjunto que dibujó el icono actual. */
  private _iconset: IronIconset | undefined;
  private _image: HTMLImageElement | undefined;

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) this._updateIcon();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener(ADDED, this._onIconsetAdded);
  }

  protected override updated(): void {
    this._updateIcon();
  }

  /* El dibujo lo pone el conjunto de iconos; la plantilla solo deja ver un rótulo o una insignia. */
  override render() {
    return helperSlot;
  }

  private readonly _onIconsetAdded = (): void => this._updateIcon();

  private _updateIcon(): void {
    window.removeEventListener(ADDED, this._onIconsetAdded);
    if (!this.icon && this.src) {
      this._clearIcon();
      this._showImage(this.src);
      return;
    }
    this._image?.remove();

    const parts = (this.icon ?? '').split(':');
    const name = parts.pop();
    if (!name) {
      this._clearIcon();
      return;
    }
    const iconset = new IronMeta({ type: 'iconset' }).byKey(parts.pop() || DEFAULT_ICONSET) as
      | IronIconset
      | undefined;
    // El icono de otro conjunto no debe quedarse puesto.
    if (iconset !== this._iconset) this._clearIcon();
    if (!iconset) {
      if (this.isConnected) window.addEventListener(ADDED, this._onIconsetAdded);
      return;
    }
    iconset.applyIcon(this, name, this.theme ?? undefined);
    this._iconset = iconset;
  }

  private _clearIcon(): void {
    this._iconset?.removeIcon(this);
    this._iconset = undefined;
  }

  private _showImage(src: string): void {
    if (!this._image) {
      this._image = document.createElement('img');
      this._image.style.width = '100%';
      this._image.style.height = '100%';
      this._image.draggable = false;
      // Decorativa: el nombre accesible lo pone quien usa el icono.
      this._image.alt = '';
    }
    if (this._image.getAttribute('src') !== src) this._image.src = src;
    this.shadowRoot?.append(this._image);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'iron-icon': IronIcon;
  }
}

if (!customElements.get('iron-icon')) customElements.define('iron-icon', IronIcon);
