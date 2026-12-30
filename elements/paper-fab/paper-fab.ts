/**
 * `paper-fab` sobre Lit.
 *
 * Aspecto y comportamiento tomados de `@polymer/paper-fab` 3.x y de
 * `PaperButtonBehavior`.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import '../iron-icon/iron-icon.js';
import { PaperButtonBehavior } from '../paper-behaviors/paper-button-behavior.js';
import { forcedFocus } from '../paper-styles/forced-colors.js';
import { paperMaterialElevation } from '../paper-styles/paper-material-styles.js';
import { helperSlot, helperSlotStyles } from '../iron-behaviors/helper-slot.js';

/**
 * Botón de acción flotante: redondo, de color de acento, con un icono o unas
 * pocas letras en el centro. `mini` lo hace de 40 px en vez de 56.
 *
 *     <paper-fab icon="add" label="Añadir"></paper-fab>
 *     <paper-fab mini icon="favorite" label="Me gusta"></paper-fab>
 *     <paper-fab label="5"></paper-fab>
 *
 * Atributos: `icon`, `src`, `label`, `mini`, `disabled`, `toggles`, `active`, `noink`. De solo lectura, reflejados:
 * `elevation` (0-4), `pressed`, `focused`; clase `keyboard-focus`.
 *
 * Dentro admite un `paper-tooltip` o un `paper-badge`.
 *
 * Variables: `--paper-fab-background` (el color de fondo),
 * `--paper-fab-keyboard-focus-background` (el fondo con el foco del teclado),
 * `--paper-fab-disabled-background` (el fondo deshabilitado),
 * `--paper-fab-disabled-text` (el color del icono o del texto, deshabilitado),
 * `--text-primary-color` (el color del icono o del texto) y `--accent-color` (el
 * color de acento del tema: de él sale el fondo).
 * Partes: `icon` (el icono, un `iron-icon`) y `label` (el texto, si no hay icono).
 */
export class PaperFab extends PaperButtonBehavior {
  static override styles = [
    paperMaterialElevation,
    helperSlotStyles,
    css`
      :host {
        display: inline-flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        vertical-align: middle;
        position: relative;
        box-sizing: border-box;
        width: 56px;
        height: 56px;
        min-width: 0;
        padding: 16px;
        border-radius: 50%;
        background: var(--paper-fab-background, var(--accent-color, light-dark(#ff4081, #ff80ab)));
        color: var(--text-primary-color, light-dark(#fff, #212121));
        font-family: 'Roboto', 'Noto', sans-serif;
        -webkit-font-smoothing: antialiased;
        outline: none;
        cursor: pointer;
        z-index: 0;
        -webkit-user-select: none;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
        transition: box-shadow 0.28s cubic-bezier(0.4, 0, 0.2, 1);
      }

      :host([mini]) {
        width: 40px;
        height: 40px;
        padding: 8px;
      }

      :host([disabled]) {
        color: var(--paper-fab-disabled-text, light-dark(#9e9e9e, #8a8a8a));
        background: var(--paper-fab-disabled-background, light-dark(#e0e0e0, #424242));
        cursor: auto;
        pointer-events: none;
      }

      :host(.keyboard-focus) {
        background: var(--paper-fab-keyboard-focus-background, light-dark(#880e4f, #f8bbd0));
      }

      :host([hidden]) {
        display: none !important;
      }

      iron-icon {
        flex: none;
      }

      span {
        width: 100%;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        text-align: center;
      }

      paper-ripple {
        border-radius: 50%;
      }

      @media (forced-colors: active) {
        :host([disabled]) {
          color: GrayText;
        }
      }

      ${forcedFocus}
    `,
  ];

  static override properties: PropertyDeclarations = {
    icon: { type: String },
    src: { type: String },
    mini: { type: Boolean, reflect: true },
    label: { type: String },
  };

  /** El icono, como `conjunto:nombre`; de `iron-icons` basta el nombre. */
  declare icon: string;
  /** La dirección de una imagen, en lugar de `icon`. */
  declare src: string;
  /** Pequeño: 40 px en vez de 56. */
  declare mini: boolean;
  /** Su nombre, que se lee en el botón si no hay icono: unas pocas letras. */
  declare label: string | undefined;

  constructor() {
    super();
    this.icon = '';
    this.src = '';
    this.mini = false;
  }

  override render() {
    const iconFab = Boolean(this.icon || this.src);
    return html`${iconFab
      ? html`<iron-icon part="icon" .icon=${this.icon || undefined} .src=${this.src || undefined}></iron-icon>`
      : html`<span part="label">${this.label ?? nothing}</span>`}${helperSlot}`;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('label')) {
      if (this.label) this.setAttribute('aria-label', this.label);
      else if (changed.get('label')) this.removeAttribute('aria-label');
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-fab': PaperFab;
  }
}

if (!customElements.get('paper-fab')) customElements.define('paper-fab', PaperFab);
