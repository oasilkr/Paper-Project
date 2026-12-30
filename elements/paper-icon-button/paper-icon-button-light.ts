/**
 * `paper-icon-button-light` sobre Lit.
 *
 * Aspecto y comportamiento tomados de `@polymer/paper-icon-button` 3.0.2.
 * Valores originales: Copyright (c) 2018 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html, type PropertyDeclarations } from 'lit';
import '../paper-ripple/paper-ripple.js';
import type { PaperRipple } from '../paper-ripple/paper-ripple.js';

/**
 * Envoltorio ligero: pone la onda a un `<button>` propio, que conserva el
 * foco, el teclado y los formularios. `title`, `aria-label` y `disabled` van en
 * el botón.
 *
 * Atributo `noink`: sin onda al pulsar. Partes: `ripple` (la onda, desde la
 * primera vez que hace falta). Variables: `--disabled-text-color` (el color del
 * icono con el botón deshabilitado).
 *
 * @slot - Un `<button>` con el icono.
 */
export class PaperIconButtonLight extends LitElement {
  static override styles = css`
    :host {
      display: inline-block;
      position: relative;
      width: 24px;
      height: 24px;
    }

    :host([hidden]) {
      display: none !important;
    }

    paper-ripple {
      color: currentColor;
      opacity: 0.6;
    }

    ::slotted(button) {
      position: relative;
      width: 100%;
      height: 100%;
      margin: 0;
      padding: 0;
      background: none;
      border: none;
      outline: none;
      vertical-align: middle;
      color: inherit;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
    }

    ::slotted(button[disabled]) {
      color: var(--disabled-text-color, light-dark(#9b9b9b, #8a8a8a));
      cursor: auto;
      pointer-events: none;
    }

    @media (forced-colors: active) {
      ::slotted(button:focus-visible) {
        outline: 2px solid Highlight;
      }

      ::slotted(button[disabled]) {
        color: GrayText;
      }
    }
  `;

  static override properties: PropertyDeclarations = {
    noink: { type: Boolean },
  };

  /** Sin onda al pulsar; la del foco del teclado sigue. */
  declare noink: boolean;

  private _ripple: PaperRipple | undefined;

  constructor() {
    super();
    this.noink = false;
    this.addEventListener('pointerdown', this._onPointerDown);
    this.addEventListener('focusin', this._onFocusIn);
    this.addEventListener('focusout', this._onFocusOut);
  }

  override render() {
    return html`<slot></slot>`;
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._onPointerEnd();
  }

  private _button(event: Event): HTMLButtonElement | undefined {
    return event
      .composedPath()
      .find((node): node is HTMLButtonElement => node instanceof HTMLButtonElement && node.parentElement === this);
  }

  private _onPointerDown(event: PointerEvent): void {
    const button = this._button(event);
    if (!button || button.disabled || event.button !== 0) return;
    if (this._ripple) this._ripple.holdDown = false;
    if (this.noink) return;
    this._ensureRipple()?.downAction();
    window.addEventListener('pointerup', this._onPointerEnd);
    window.addEventListener('pointercancel', this._onPointerEnd);
  }

  private readonly _onPointerEnd = (): void => {
    window.removeEventListener('pointerup', this._onPointerEnd);
    window.removeEventListener('pointercancel', this._onPointerEnd);
    this._ripple?.upAction();
  };

  private _onFocusIn(event: FocusEvent): void {
    if (!this._button(event)?.matches(':focus-visible')) return;
    const ripple = this._ensureRipple();
    if (ripple) ripple.holdDown = true;
  }

  private _onFocusOut(): void {
    if (this._ripple) this._ripple.holdDown = false;
  }

  private _ensureRipple(): PaperRipple | undefined {
    if (!this._ripple && this.shadowRoot) {
      const ripple = document.createElement('paper-ripple');
      ripple.target = null;
      ripple.center = true;
      ripple.className = 'circle';
      ripple.setAttribute('part', 'ripple');
      ripple.setAttribute('aria-hidden', 'true');
      this.shadowRoot.append(ripple);
      this._ripple = ripple;
    }
    return this._ripple;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-icon-button-light': PaperIconButtonLight;
  }
}

if (!customElements.get('paper-icon-button-light')) {
  customElements.define('paper-icon-button-light', PaperIconButtonLight);
}
