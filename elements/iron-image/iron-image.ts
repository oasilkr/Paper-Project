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
 * Una imagen que llena su caja o se ve entera en ella, con otra provisional
 * mientras carga.
 *
 * Eventos: `loading-changed` (empieza o termina de cargar), `loaded-changed` (se
 * ha cargado, o ya no lo está) y `error-changed` (falla, o deja de fallar). El
 * valor nuevo va en `detail.value`.
 *
 * Variables: `--iron-image-width` (el ancho de la imagen, sin `sizing`) y
 * `--iron-image-height` (el alto de la imagen, sin `sizing`).
 *
 * Partes: `img` (la imagen, sin `sizing`), `sized` (la imagen, con `sizing`) y
 * `placeholder` (la imagen provisional).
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

  /** La dirección de la imagen. */
  declare src: string;
  /** Lo que se ve en ella, para quien no la ve. Vacío, es un adorno y no se anuncia. */
  declare alt: string | null;
  /** Como en `<img>`: con qué permisos se pide a otro sitio. */
  declare crossorigin: string | null;
  /** No la pide todavía: espera a que se quite. */
  declare preventLoad: boolean;
  /** Cómo se ajusta a la caja: `cover` la llena y recorta lo que sobre; `contain` se ve entera. */
  declare sizing: 'contain' | 'cover' | null;
  /** Con `sizing`, qué parte queda a la vista: `center`, `top`, `20% 50%`… */
  declare position: string;
  /** Mientras carga, se ve en su sitio el fondo, o la imagen de `placeholder`. */
  declare preload: boolean;
  /** Con `preload`, la imagen que se ve mientras tanto. */
  declare placeholder: string | null;
  /** Con `preload`, la provisional se va desvaneciéndose. */
  declare fade: boolean;
  /** El ancho de la caja: un número de píxeles o una medida de CSS. */
  declare width: string | number | null;
  /** El alto de la caja: un número de píxeles o una medida de CSS. */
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

  /** Se está cargando. */
  get loading(): boolean {
    return this._loading;
  }

  /** Ya se ha cargado. */
  get loaded(): boolean {
    return this._loaded;
  }

  /** No se ha podido cargar. */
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
    if (before[0] !== loading) this.dispatchEvent(new CustomEvent('loading-changed', { detail: { value: loading } }));
    if (before[1] !== loaded) this.dispatchEvent(new CustomEvent('loaded-changed', { detail: { value: loaded } }));
    if (before[2] !== error) this.dispatchEvent(new CustomEvent('error-changed', { detail: { value: error } }));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'iron-image': IronImage;
  }
}

if (!customElements.get('iron-image')) customElements.define('iron-image', IronImage);
