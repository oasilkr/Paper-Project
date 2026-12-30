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
 * `placeholder-image`, `elevation`, `animated-shadow` y `animated`.
 *
 * Con título, la tarjeta recibe `role="group"` y ese texto
 * como `aria-label`, salvo que quien la usa ponga los suyos.
 *
 * Variables: `--paper-card-background-color` (el fondo),
 * `--paper-card-header-color` (el color del título),
 * `--paper-material-elevation-1` (la sombra con `elevation` 1),
 * `--paper-material-elevation-2` (la sombra con `elevation` 2),
 * `--paper-material-elevation-3` (la sombra con `elevation` 3),
 * `--paper-material-elevation-4` (la sombra con `elevation` 4) y
 * `--paper-material-elevation-5` (la sombra con `elevation` 5).
 *
 * Partes: `header` (la cabecera), `title` (el título) e `image` (la imagen).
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
        background-color: var(--paper-card-background-color, var(--primary-background-color, light-dark(#fff, #303030)));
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
        color: var(--paper-card-header-color, light-dark(#000, #fff));
      }

      .header .title-text.over-image {
        position: absolute;
        bottom: 0;
        /* La imagen es la misma en los dos temas. */
        color: var(--paper-card-header-color, #000);
      }

      ::slotted(.card-content) {
        padding: 16px;
        position: relative;
      }

      ::slotted(.card-actions) {
        border-top: 1px solid light-dark(#e8e8e8, rgba(255, 255, 255, 0.16));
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

  /** El título. También es el nombre de la tarjeta para un lector de pantalla. */
  declare heading: string;
  /** La imagen de la cabecera; el título va encima. */
  declare image: string;
  /** Lo que dice la imagen a quien no la ve. */
  declare alt: string | null;
  /** La imagen no se ve hasta que ha cargado entera. */
  declare preloadImage: boolean;
  /** Con `preload-image`, aparece poco a poco. */
  declare fadeImage: boolean;
  /** Lo que se ve mientras carga la imagen. */
  declare placeholderImage: string | null;
  /** La sombra, de 0 a 5. */
  declare elevation: number;
  /** La sombra cambia poco a poco. */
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
