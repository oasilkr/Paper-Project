/**
 * `paper-card` sobre Lit.
 *
 * Aspecto y comportamiento tomados de `@polymer/paper-card` 3.0.1.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html, type PropertyValues } from 'lit';
import '../iron-image/iron-image.js';
import { paperMaterialElevation } from '../paper-styles/paper-material-styles.js';

/**
 * Contenedor Material con sombra y cabecera opcional.
 *
 * Atributos: `heading`, `image`, `alt`, `preload-image`, `fade-image`,
 * `placeholder-image`, `elevation` (0-5), `animated-shadow`; de solo lectura,
 * `animated`.
 *
 * Accesibilidad: con `heading` la tarjeta recibe `role="group"` y ese texto
 * como `aria-label`, salvo que quien la usa ponga los suyos.
 *
 * Estilo: `--paper-card-background-color`, `--paper-card-header-color`,
 * `--paper-material-elevation-{1,2,3,4,5}`; partes `header`, `title` e `image`. El
 * contenido (`.card-content`, `.card-actions`) se estiliza directamente.
 *
 * @slot - Contenido; `.card-content` y `.card-actions` reciben estilo si son
 * hijos directos.
 */
export class PaperCard extends LitElement {
  static override styles = [
    paperMaterialElevation,
    css`
      :host {
        display: inline-block;
        position: relative;
        box-sizing: border-box;
        background-color: var(--paper-card-background-color, var(--primary-background-color, #fff));
        border-radius: 2px;
        font-family: 'Roboto', 'Noto', sans-serif;
        -webkit-font-smoothing: antialiased;
      }

      :host([animated]) {
        transition: box-shadow 0.28s cubic-bezier(0.4, 0, 0.2, 1);
      }

      :host([hidden]),
      [hidden] {
        display: none !important;
      }

      .header {
        position: relative;
        border-top-left-radius: inherit;
        border-top-right-radius: inherit;
        overflow: hidden;
      }

      .header iron-image {
        display: block;
        width: 100%;
        --iron-image-width: 100%;
        pointer-events: none;
      }

      .header .title-text {
        padding: 16px;
        font-size: 24px;
        font-weight: 400;
        color: var(--paper-card-header-color, #000);
      }

      .header .title-text.over-image {
        position: absolute;
        bottom: 0;
      }

      ::slotted(.card-content) {
        padding: 16px;
        position: relative;
      }

      ::slotted(.card-actions) {
        border-top: 1px solid #e8e8e8;
        padding: 5px 16px;
        position: relative;
      }
    `,
  ];

  static override properties = {
    heading: { type: String },
    image: { type: String },
    alt: { type: String },
    preloadImage: { type: Boolean, attribute: 'preload-image' },
    fadeImage: { type: Boolean, attribute: 'fade-image' },
    placeholderImage: { type: String, attribute: 'placeholder-image' },
    elevation: { type: Number, reflect: true },
    animatedShadow: { type: Boolean, attribute: 'animated-shadow' },
  };

  declare heading: string;
  declare image: string;
  declare alt: string | null;
  declare preloadImage: boolean;
  declare fadeImage: boolean;
  declare placeholderImage: string | null;
  declare elevation: number;
  declare animatedShadow: boolean;

  /** `aria-label` y `role` puestos por la tarjeta; los ajenos no se tocan. */
  private _ownLabel: string | null = null;
  private _ownRole = false;

  constructor() {
    super();
    this.heading = '';
    this.image = '';
    this.alt = null;
    this.preloadImage = false;
    this.fadeImage = false;
    this.placeholderImage = null;
    this.elevation = 1;
    this.animatedShadow = false;
  }

  /** Reflejo de `animatedShadow`. */
  get animated(): boolean {
    return this.animatedShadow;
  }

  protected override updated(changed: PropertyValues): void {
    if (changed.has('heading')) this._syncAccessibility();
    if (changed.has('animatedShadow')) this.toggleAttribute('animated', this.animatedShadow);
  }

  override render() {
    const hasImage = Boolean(this.image);
    return html`
      <div class="header" part="header">
        <iron-image
          part="image"
          ?hidden=${!hasImage}
          aria-hidden=${hasImage ? 'false' : 'true'}
          .src=${this.image ?? ''}
          .alt=${this.alt}
          .placeholder=${this.placeholderImage}
          .preload=${this.preloadImage}
          .fade=${this.fadeImage}
        ></iron-image>
        <div part="title" class="title-text ${hasImage ? 'over-image' : ''}" ?hidden=${!this.heading}>
          ${this.heading}
        </div>
      </div>
      <slot></slot>
    `;
  }

  private _syncAccessibility(): void {
    const heading = this.heading ?? '';
    const label = this.getAttribute('aria-label');
    if (label === null || label === this._ownLabel) {
      if (heading) this.setAttribute('aria-label', heading);
      else this.removeAttribute('aria-label');
      this._ownLabel = heading || null;
    }
    if (heading && !this.hasAttribute('role')) {
      this.setAttribute('role', 'group');
      this._ownRole = true;
    } else if (!heading && this._ownRole) {
      this.removeAttribute('role');
      this._ownRole = false;
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-card': PaperCard;
  }
}

if (!customElements.get('paper-card')) customElements.define('paper-card', PaperCard);
