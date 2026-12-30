/**
 * `paper-icon-button` sobre Lit.
 *
 * Aspecto y comportamiento tomados de `@polymer/paper-icon-button` 3.0.2 y de
 * `PaperInkyFocusBehavior`.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { forcedFocus } from '../paper-styles/forced-colors.js';
import '../iron-icon/iron-icon.js';
import '../paper-ripple/paper-ripple.js';
import { IronButtonStateElement } from '../iron-behaviors/iron-button-state.js';
import type { PaperRipple, RipplePoint } from '../paper-ripple/paper-ripple.js';
import { helperSlot, helperSlotStyles } from '../iron-behaviors/helper-slot.js';

/**
 * Botón redondo con un icono. La onda sale del centro; con el foco por teclado
 * se queda puesta.
 *
 * Atributos: `icon`, `active-icon`, `src`, `alt`, `noink`, `disabled`,
 * `toggles`, `active` y `aria-active-attribute`. De solo lectura: `pressed` y
 * `focused`. `noink` quita la onda al pulsar, no la del foco por
 * teclado. `active-icon` (no está en el original) es el icono que se muestra
 * mientras el botón está `active`; el color del estado lo pone la página con
 * `paper-icon-button[active]`. El nombre accesible no debe cambiar con el
 * estado, que ya lo anuncia `aria-pressed`.
 *
 * Variables: `--paper-icon-button-ink-color` (el color de la onda),
 * `--paper-icon-button-disabled-text` (el color del icono deshabilitado),
 * `--primary-text-color` (el color del texto del tema: de él sale el de la onda) y
 * `--disabled-text-color` (el color de lo deshabilitado en el tema).
 * Partes: `icon` (el icono, un `iron-icon`).
 * El resto se estiliza desde fuera: `paper-icon-button:hover`.
 */
export class PaperIconButton extends IronButtonStateElement {
  static override styles = [
    helperSlotStyles,
    css`
      :host {
        display: inline-block;
        position: relative;
        box-sizing: border-box;
        width: 40px;
        height: 40px;
        padding: 8px;
        line-height: 1;
        outline: none;
        cursor: pointer;
        z-index: 0;
        -webkit-user-select: none;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
      }

      :host([disabled]) {
        color: var(--paper-icon-button-disabled-text, var(--disabled-text-color, light-dark(#9b9b9b, #8a8a8a)));
        cursor: auto;
        pointer-events: none;
      }

      :host([hidden]) {
        display: none !important;
      }

      iron-icon {
        --iron-icon-width: 100%;
        --iron-icon-height: 100%;
      }

      paper-ripple {
        color: var(--paper-icon-button-ink-color, var(--primary-text-color, light-dark(#212121, #fff)));
        opacity: 0.6;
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
    activeIcon: { type: String, attribute: 'active-icon' },
    src: { type: String },
    alt: { type: String },
    noink: { type: Boolean },
  };

  /** El icono, como `conjunto:nombre`; de `iron-icons` basta el nombre. */
  declare icon: string | undefined;
  /** Icono mientras está `active`; sin él no cambia. */
  declare activeIcon: string | null | undefined;
  /** La dirección de una imagen, en lugar de `icon`. */
  declare src: string | undefined;
  /** Su nombre: se pone como `aria-label`, si no hay ya uno de la página. */
  declare alt: string | null | undefined;
  /** Sin onda al pulsar; la del foco del teclado sigue. */
  declare noink: boolean;

  private _ripple: PaperRipple | undefined;

  constructor() {
    super();
    this.noink = false;
  }

  override render() {
    const icon = (this.active && this.activeIcon) || this.icon;
    return html`<iron-icon part="icon" .icon=${icon} .src=${this.src}></iron-icon>${helperSlot}`;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('alt')) this._applyAlt(changed.get('alt') as string | null | undefined);
    if (changed.has('_focusVisible')) this._syncFocusInk();
  }

  protected override _pressStart(event?: PointerEvent): void {
    // Un clic sobre el botón enfocado por teclado suelta antes la onda fija.
    if (this._ripple) this._ripple.holdDown = this._focusVisible;
    if (!this.noink) this._ensureRipple().downAction(event as RipplePoint | undefined);
  }

  protected override _pressEnd(): void {
    this._ripple?.upAction();
  }

  /** `alt` pone `aria-label`, sin pisar uno escrito por quien usa el botón. */
  private _applyAlt(previous: string | null | undefined): void {
    const label = this.getAttribute('aria-label');
    if (label && label !== previous) return;
    if (this.alt) this.setAttribute('aria-label', this.alt);
    else if (label) this.removeAttribute('aria-label');
  }

  private _syncFocusInk(): void {
    if (this._focusVisible) this._ensureRipple().holdDown = true;
    else if (this._ripple) this._ripple.holdDown = false;
  }

  /** Como en el original, la onda se crea al necesitarla. */
  private _ensureRipple(): PaperRipple {
    if (!this._ripple) {
      const ripple = document.createElement('paper-ripple');
      ripple.target = null;
      ripple.center = true;
      ripple.className = 'circle';
      ripple.id = 'ink';
      ripple.setAttribute('aria-hidden', 'true');
      this.shadowRoot!.append(ripple);
      this._ripple = ripple;
    }
    return this._ripple;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-icon-button': PaperIconButton;
  }
}

if (!customElements.get('paper-icon-button')) customElements.define('paper-icon-button', PaperIconButton);
