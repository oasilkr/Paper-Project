/**
 * `iron-iconset` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/iron-iconset` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, type PropertyDeclarations, type PropertyValues } from 'lit';
import { IronMeta } from '../iron-meta/iron-meta.js';

interface Offset {
  offsetX: number;
  offsetY: number;
}

const ADDED = 'iron-iconset-added';

/** Estilos que pone `applyIcon`, para quitarlos sin tocar los demás. */
const ICON_STYLES = ['background-image', 'background-position', 'background-size', 'background-repeat', 'width', 'height'] as const;

/**
 * Un conjunto de iconos sacado de una sola imagen (PNG, SVG…), para
 * `iron-icon`.
 *
 *     <iron-iconset name="mios" src="iconos.png" width="96" size="24"
 *         icons="casa coche tren bus"></iron-iconset>
 *     <iron-icon icon="mios:coche"></iron-icon>
 *
 * Atributos: `name` (con él se registra), `src`, `icons` (nombres separados
 * por espacios, en el orden de la imagen), `size` (lado de cada icono, 24) y
 * `width` (ancho de la imagen; hace falta si los iconos van en varias filas).
 *
 * Temas: un hijo `<property theme="rojo" offset-x="0" offset-y="48">` desplaza
 * los iconos a otra zona de la imagen; `iron-icon` lo elige con `theme`.
 *
 * Evento `iron-iconset-added` en `window` (`detail`: el conjunto).
 */
export class IronIconsetElement extends LitElement {
  static override styles = css`
    :host {
      display: none !important;
    }
  `;

  static override properties: PropertyDeclarations = {
    src: { type: String },
    name: { type: String },
    width: { type: Number },
    icons: { type: String },
    size: { type: Number },
  };

  declare src: string | undefined;
  declare name: string | undefined;
  declare width: number;
  declare icons: string | undefined;
  declare size: number;

  private _registered: string | undefined;
  private _themes: Record<string, Offset> | undefined;

  constructor() {
    super();
    this.width = 0;
    this.size = 24;
  }

  /** Nombres completos (`conjunto:icono`). */
  get iconNames(): string[] {
    return this._names().map((icon) => `${this.name}:${icon}`);
  }

  getIconNames(): string[] {
    return this.iconNames;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._register();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._unregister();
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('name') || changed.has('src')) this._register(changed.has('src'));
  }

  /**
   * Pone el icono como fondo del elemento y le da su tamaño. `icon` es el
   * nombre o la posición; `scale` amplía (1 de serie).
   */
  applyIcon(element: HTMLElement, icon: string | number, theme?: string, scale = 1): void {
    if (!element) return;
    // Como `iron-iconset-svg`: el icono anterior no se queda si este no existe.
    this.removeIcon(element);
    const offset = this._themedOffset(icon, theme);
    if (!offset || !this.src) return;
    const { style } = element;
    style.backgroundImage = `url("${new URL(this.src, this.ownerDocument.baseURI).href}")`;
    style.backgroundPosition = `${-offset.offsetX * scale}px ${-offset.offsetY * scale}px`;
    style.backgroundSize = scale === 1 ? 'auto' : `${(this.width || this.size * this._names().length) * scale}px`;
    style.backgroundRepeat = 'no-repeat';
    style.width = `${this.size * scale}px`;
    style.height = `${this.size * scale}px`;
    // Sin nombre es un adorno: como imagen, un lector la anunciaría vacía.
    if (element.hasAttribute('aria-label') || element.hasAttribute('aria-labelledby')) element.setAttribute('role', 'img');
  }

  /** Deshace lo que hizo `applyIcon`. */
  removeIcon(element: HTMLElement): void {
    for (const property of ICON_STYLES) element.style.removeProperty(property);
  }

  private _names(): string[] {
    return (this.icons ?? '').trim().split(/\s+/).filter(Boolean);
  }

  private _iconOffset(icon: string | number): Offset | undefined {
    const names = this._names();
    const index = typeof icon === 'number' || /^\d+$/.test(String(icon)) ? Number(icon) : names.indexOf(String(icon));
    if (index < 0 || index >= names.length) return undefined;
    // Por filas: se pasa a la siguiente cuando ya no cabe otro icono.
    const perRow = this.width ? Math.max(1, Math.floor(this.width / this.size)) : names.length;
    return { offsetX: (index % perRow) * this.size, offsetY: Math.floor(index / perRow) * this.size };
  }

  private _themedOffset(icon: string | number, theme?: string): Offset | undefined {
    const offset = this._iconOffset(icon);
    const shift = theme ? this._mapThemes()[theme] : undefined;
    return offset && shift ? { offsetX: offset.offsetX + shift.offsetX, offsetY: offset.offsetY + shift.offsetY } : offset;
  }

  private _mapThemes(): Record<string, Offset> {
    if (this._themes) return this._themes;
    const themes: Record<string, Offset> = {};
    for (const property of this.querySelectorAll('property[theme]')) {
      // `offset-x` como en la documentación; `offsetx` por si se escribió así.
      const read = (name: string) => parseInt(property.getAttribute(name) ?? property.getAttribute(name.replace('-', '')) ?? '', 10) || 0;
      themes[property.getAttribute('theme')!] = { offsetX: read('offset-x'), offsetY: read('offset-y') };
    }
    return (this._themes = themes);
  }

  private _register(force = false): void {
    const name = this.name || undefined;
    if (!this.isConnected || (name === this._registered && !force)) return;
    this._unregister();
    this._registered = name;
    if (!name) return;
    new IronMeta({ type: 'iconset', key: name, value: this });
    queueMicrotask(() => window.dispatchEvent(new CustomEvent(ADDED, { detail: this })));
  }

  private _unregister(): void {
    if (!this._registered) return;
    const previous = new IronMeta({ type: 'iconset', key: this._registered });
    if (previous.value === this) previous.value = null;
    this._registered = undefined;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'iron-iconset': IronIconsetElement;
  }
}

if (!customElements.get('iron-iconset')) customElements.define('iron-iconset', IronIconsetElement);
