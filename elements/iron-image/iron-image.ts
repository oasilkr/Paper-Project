/**
 * `iron-image` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/iron-image` 3.0.2.
 * Valores originales: Copyright (c) 2016 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html, nothing, type PropertyValues } from 'lit';
import { styleMap } from 'lit/directives/style-map.js';
import { helperSlot, helperSlotStyles } from '../iron-behaviors/helper-slot.js';

/** Evento de `loading-changed`, `loaded-changed` y `error-changed`. */
export type IronImageChangedEvent = CustomEvent<{ value: boolean }>;

const cssUrl = (url: string) => `url("${url.replace(/\\/g, '%5C').replace(/"/g, '%22')}")`;
const resolve = (url: string) => (url ? new URL(url, document.baseURI).href : '');

/**
 * Imagen con carga controlada: tamaño `contain` o `cover`, imagen provisional,
 * fundido y estado de carga.
 *
 * Atributos: `src`, `alt`, `crossorigin`, `prevent-load`, `sizing`,
 * `position`, `preload`, `placeholder`, `fade`, `width`, `height`.
 * De solo lectura: `loading`, `loaded`, `error`.
 *
 * Eventos `loading-changed`, `loaded-changed`, `error-changed`: `detail.value`
 * es el valor nuevo. No burbujean.
 *
 * Estilo: `--iron-image-width`, `--iron-image-height`; partes `img`, `sized`
 * (la imagen cuando hay `sizing`) y `placeholder`.
 */
export class IronImage extends LitElement {
  static override styles = [
    helperSlotStyles,
    css`
      :host {
        display: inline-block;
        overflow: hidden;
        position: relative;
      }

      :host([hidden]),
      [hidden] {
        display: none !important;
      }

      #sizedImgDiv {
        position: absolute;
        inset: 0;
        display: none;
      }

      #img {
        display: block;
        width: var(--iron-image-width, auto);
        height: var(--iron-image-height, auto);
      }

      :host([sizing]) #sizedImgDiv {
        display: block;
      }

      :host([sizing]) #img {
        display: none;
      }

      #placeholder {
        position: absolute;
        inset: 0;
        background-color: inherit;
        opacity: 1;
      }

      #placeholder.faded-out {
        transition: opacity 0.5s linear;
        opacity: 0;
      }
    `,
  ];

  static override properties = {
    src: { type: String },
    alt: { type: String },
    crossorigin: { type: String },
    preventLoad: { type: Boolean, attribute: 'prevent-load' },
    sizing: { type: String, reflect: true },
    position: { type: String },
    preload: { type: Boolean },
    placeholder: { type: String },
    fade: { type: Boolean },
    width: { type: String },
    height: { type: String },
  };

  declare src: string;
  declare alt: string | null;
  declare crossorigin: string | null;
  declare preventLoad: boolean;
  declare sizing: 'contain' | 'cover' | null;
  declare position: string;
  declare preload: boolean;
  declare placeholder: string | null;
  declare fade: boolean;
  declare width: string | number | null;
  declare height: string | number | null;

  private _loading = false;
  private _loaded = false;
  private _error = false;
  /** URL absoluta pedida por última vez; vacía si no se pide ninguna. */
  private _resolved = '';

  constructor() {
    super();
    this.src = '';
    this.alt = null;
    this.crossorigin = null;
    this.preventLoad = false;
    this.sizing = null;
    this.position = 'center';
    this.preload = false;
    this.placeholder = null;
    this.fade = false;
    this.width = null;
    this.height = null;
  }

  get loading(): boolean {
    return this._loading;
  }

  get loaded(): boolean {
    return this._loaded;
  }

  /** `true` si la última `src` no se pudo cargar. */
  get error(): boolean {
    return this._error;
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (!changed.has('src') && !changed.has('preventLoad')) return;
    const next = resolve(this.src);
    if (next === this._resolved) return;
    const wanted = Boolean(this.src) && !this.preventLoad;
    this._resolved = wanted ? next : '';
    this._setStatus(wanted, false, false);
  }

  protected override updated(changed: PropertyValues): void {
    for (const side of ['width', 'height'] as const) {
      if (!changed.has(side)) continue;
      const value = this[side];
      if (value === null && changed.get(side) === undefined) continue;
      const text = value === null ? '' : String(value);
      this.style[side] = text.trim() !== '' && !Number.isNaN(Number(text)) ? `${text}px` : text;
    }
  }

  override render() {
    const url = this._error ? '' : this._resolved;
    const placement = this.sizing
      ? { backgroundSize: this.sizing, backgroundPosition: this.position, backgroundRepeat: 'no-repeat' }
      : {};
    const placeholderHidden = !this.preload || (!this.fade && !this._loading && this._loaded);
    const fadedOut = this.preload && this.fade && !this._loading && this._loaded;
    const label = this._label();

    return html`
      <div
        id="sizedImgDiv"
        part="sized"
        role=${label ? 'img' : nothing}
        ?hidden=${!this.sizing}
        aria-hidden=${label ? nothing : 'true'}
        aria-label=${label || nothing}
        style=${styleMap({ ...placement, backgroundImage: url ? cssUrl(url) : '' })}
      ></div>
      <img
        id="img"
        part="img"
        alt=${this.alt ?? nothing}
        ?hidden=${Boolean(this.sizing)}
        crossorigin=${this.crossorigin ?? nothing}
        src=${url || nothing}
        @load=${this._onLoad}
        @error=${this._onError}
      />
      <div
        id="placeholder"
        part="placeholder"
        class=${fadedOut ? 'faded-out' : ''}
        ?hidden=${placeholderHidden}
        style=${styleMap({ ...placement, backgroundImage: this.placeholder ? cssUrl(this.placeholder) : '' })}
      ></div>
      ${helperSlot}
    `;
  }

  /** `alt` o, si falta, el nombre del archivo. */
  private _label(): string {
    if (this.alt !== null) return this.alt;
    if (!this.src) return '';
    return resolve(this.src).replace(/[?#].*/g, '').split('/').pop() ?? '';
  }

  /** `false` si el evento es de una `src` que ya se sustituyó. */
  private _isCurrent(event: Event): boolean {
    return (event.target as HTMLImageElement).src === this._resolved;
  }

  private _onLoad(event: Event): void {
    if (this._isCurrent(event)) this._setStatus(false, true, false);
  }

  private _onError(event: Event): void {
    if (this._isCurrent(event)) this._setStatus(false, false, true);
  }

  private _setStatus(loading: boolean, loaded: boolean, error: boolean): void {
    const before = [this._loading, this._loaded, this._error];
    this._loading = loading;
    this._loaded = loaded;
    this._error = error;
    this.requestUpdate();
    [
      ['loading-changed', loading],
      ['loaded-changed', loaded],
      ['error-changed', error],
    ].forEach(([type, value], index) => {
      if (before[index] !== value) {
        this.dispatchEvent(new CustomEvent(type as string, { detail: { value } }));
      }
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'iron-image': IronImage;
  }
}

if (!customElements.get('iron-image')) customElements.define('iron-image', IronImage);
