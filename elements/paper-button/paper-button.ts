/**
 * `paper-button` sobre Lit.
 *
 * Aspecto y comportamiento tomados de `@polymer/paper-button` 3.0.1 y de los
 * behaviors `PaperButtonBehavior`, `IronButtonState` e `IronControlState`.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html, type PropertyValues } from 'lit';
import '../paper-ripple/paper-ripple.js';
import { paperMaterialElevation } from '../paper-styles/paper-material-styles.js';
import type { PaperRipple, RipplePoint } from '../paper-ripple/paper-ripple.js';

/** Evento de `active-changed`, `disabled-changed` y `focused-changed`. */
export type PaperButtonChangedEvent = CustomEvent<{ value: boolean }>;

/**
 * Botón Material, plano o elevado, con efecto de onda. La onda es un
 * `paper-ripple` que se crea en el shadow root la primera vez que hace falta.
 *
 * Atributos: `raised`, `disabled`, `toggles`, `active`, `noink`,
 * `aria-active-attribute`. De solo lectura, reflejados: `elevation` (0-5),
 * `pressed`, `focused`.
 *
 * Eventos:
 * - `change`: el usuario cambió `active` en un botón con `toggles`.
 * - `active-changed`, `disabled-changed`, `focused-changed`: la propiedad
 *   cambió, también por código. `detail.value` es el valor nuevo. No burbujean.
 *   Son síncronos; el atributo reflejado se actualiza después.
 * - `ripple-end`: lo emite el `paper-ripple` interno al desvanecerse la última
 *   onda. Burbujea. No llega si no hubo onda (`noink`, `click()` por código).
 *
 * Teclado: Enter y Espacio activan el botón, también con Shift. Se ignoran con
 * Ctrl, Alt o Meta, y si otro código ya llamó a `preventDefault()` (desde un
 * listener de captura en el botón o en un ancestro).
 *
 * Estilo: se aplica desde fuera sobre `paper-button`, `paper-button[disabled]`
 * o `paper-button:focus-visible`. Variables: `--primary-color` (contorno del
 * foco por teclado), `--paper-button-ink-color`,
 * `--paper-material-elevation-1..5`, `--shadow-elevation-{2,4,6,8,16}dp`.
 *
 * @slot - Contenido del botón.
 */
export class PaperButton extends LitElement {
  static override styles = [paperMaterialElevation, css`
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      position: relative;
      box-sizing: border-box;
      min-width: 5.14em;
      margin: 0 0.29em;
      padding: 0.7em 0.57em;
      background: transparent;
      border-radius: 3px;
      font: inherit;
      font-family: 'Roboto', 'Noto', sans-serif;
      -webkit-font-smoothing: antialiased;
      text-transform: uppercase;
      outline-width: 0;
      -webkit-tap-highlight-color: transparent;
      -webkit-user-select: none;
      user-select: none;
      cursor: pointer;
      z-index: 0;
      transition: box-shadow 0.28s cubic-bezier(0.4, 0, 0.2, 1);
    }

    /*
     * El contorno no está en el original: hace visible el foco por teclado.
     * Va por dentro del borde. En botones de fondo oscuro hay que cambiar su
     * color desde fuera, por ejemplo con "outline-color: currentColor".
     */
    :host(:focus-visible) {
      font-weight: bold;
      outline: 2px solid var(--primary-color, #3f51b5);
      outline-offset: -2px;
    }

    :host([disabled]) {
      background: none;
      color: #a8a8a8;
      cursor: auto;
      pointer-events: none;
    }

    :host([disabled][raised]) {
      background: #eaeaea;
    }

    :host([hidden]) {
      display: none !important;
    }

    paper-ripple {
      color: var(--paper-button-ink-color, currentColor);
    }
  `];

  static override properties = {
    raised: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    toggles: { type: Boolean, reflect: true },
    active: { type: Boolean, reflect: true },
    noink: { type: Boolean },
    ariaActiveAttribute: { type: String, attribute: 'aria-active-attribute' },
    _pressed: { state: true },
    _focused: { state: true },
    _focusVisible: { state: true },
  };

  declare raised: boolean;
  declare toggles: boolean;
  declare noink: boolean;
  declare ariaActiveAttribute: string;
  private declare _pressed: boolean;
  private declare _focused: boolean;
  private declare _focusVisible: boolean;

  private _disabled = false;
  private _active = false;
  private _ripple: PaperRipple | undefined;
  private _spaceDown = false;
  private _pointerDown = false;
  /** `tabindex` anterior a deshabilitar; `undefined` si no hay nada que restaurar. */
  private _oldTabIndex: string | null | undefined;

  constructor() {
    super();
    this.raised = false;
    this.toggles = false;
    this.noink = false;
    this.ariaActiveAttribute = 'aria-pressed';
    this._pressed = false;
    this._focused = false;
    this._focusVisible = false;

    this.addEventListener('click', this._onClick);
    this.addEventListener('pointerdown', this._onPointerDown);
    this.addEventListener('keydown', this._onKeyDown);
    this.addEventListener('keyup', this._onKeyUp);
    this.addEventListener('focusin', this._onFocusIn);
    this.addEventListener('focusout', this._onFocusOut);
  }

  get disabled(): boolean {
    return this._disabled;
  }

  set disabled(value: boolean) {
    if (value === this._disabled) return;
    this._disabled = value;
    this._notify('disabled-changed', value);
  }

  get active(): boolean {
    return this._active;
  }

  set active(value: boolean) {
    if (value === this._active) return;
    this._active = value;
    this._notify('active-changed', value);
  }

  /** `true` mientras se mantiene pulsado con puntero o barra espaciadora. */
  get pressed(): boolean {
    return this._pressed;
  }

  /** `true` si el botón o su contenido tienen el foco. */
  get focused(): boolean {
    return this._focused;
  }

  /** Profundidad de la sombra, de 0 a 4. Siempre 0 si no es `raised`. */
  get elevation(): number {
    if (!this.raised || this.disabled) return 0;
    if (this.active || this._pressed) return 4;
    if (this._focusVisible) return 3;
    return 1;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) this.setAttribute('role', 'button');
    if (!this.hasAttribute('tabindex')) this.setAttribute('tabindex', '0');
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._endPointer();
    this._spaceDown = false;
    this._pressed = false;
  }

  override render() {
    return html`<slot></slot>`;
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (!changed.has('disabled') || !this.disabled) return;
    this._endPointer();
    this._spaceDown = false;
    this._pressed = false;
    this._setFocused(false);
    this._focusVisible = false;
  }

  protected override updated(changed: PropertyValues): void {
    if (changed.has('disabled')) this._applyDisabled(changed.get('disabled') !== undefined);

    if (changed.has('ariaActiveAttribute')) {
      const previous = changed.get('ariaActiveAttribute') as string | undefined;
      if (previous) this.removeAttribute(previous);
    }
    if (changed.has('toggles') || changed.has('active') || changed.has('ariaActiveAttribute')) {
      if (this.toggles) this.setAttribute(this.ariaActiveAttribute, String(this.active));
      // Sin `toggles` solo se retira un atributo puesto por el propio botón.
      else if (changed.get('toggles') === true) this.removeAttribute(this.ariaActiveAttribute);
    }

    this.toggleAttribute('pressed', this._pressed);
    this.toggleAttribute('focused', this._focused);
    this.setAttribute('elevation', String(this.elevation));
  }

  private _applyDisabled(wasInitialised: boolean): void {
    if (this.disabled) {
      this.setAttribute('aria-disabled', 'true');
      this._oldTabIndex = this.getAttribute('tabindex');
      this.setAttribute('tabindex', '-1');
      this.blur();
      return;
    }
    if (wasInitialised) this.setAttribute('aria-disabled', 'false');
    if (this._oldTabIndex === undefined) return;
    if (this._oldTabIndex === null) this.removeAttribute('tabindex');
    else this.setAttribute('tabindex', this._oldTabIndex);
    this._oldTabIndex = undefined;
  }

  private _onClick(): void {
    if (this.disabled) return;
    if (!this.toggles) {
      this.active = false;
      return;
    }
    this.active = !this.active;
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  }

  private _onPointerDown(event: PointerEvent): void {
    if (this.disabled || event.button !== 0) return;
    this._pointerDown = true;
    this._pressed = true;
    this._focusVisible = false;
    if (!this.noink) this._rippleDown(event);
    window.addEventListener('pointerup', this._onPointerEnd);
    window.addEventListener('pointercancel', this._onPointerEnd);
  }

  private readonly _onPointerEnd = (): void => {
    this._endPointer();
    this._pressed = false;
  };

  private _endPointer(): void {
    window.removeEventListener('pointerup', this._onPointerEnd);
    window.removeEventListener('pointercancel', this._onPointerEnd);
    this._pointerDown = false;
    this._ripple?.upAction();
  }

  /**
   * `true` si la tecla puede activar el botón. Las dirigidas a contenido
   * enfocable del slot las gestiona ese contenido.
   */
  private _isOwnKey(event: KeyboardEvent): boolean {
    if (this.disabled || event.defaultPrevented) return false;
    if (event.altKey || event.ctrlKey || event.metaKey) return false;
    return event.composedPath()[0] === this;
  }

  private _onKeyDown(event: KeyboardEvent): void {
    if (!this._isOwnKey(event)) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      if (!this.noink) {
        this._rippleDown();
        this._ripple?.upAction();
      }
      this.click();
    } else if (event.key === ' ') {
      event.preventDefault();
      if (this._spaceDown) return;
      this._spaceDown = true;
      this._pressed = true;
      if (!this.noink) this._rippleDown();
    }
  }

  private _onKeyUp(event: KeyboardEvent): void {
    if (event.key !== ' ' || !this._spaceDown) return;
    const activates = this._isOwnKey(event);
    this._spaceDown = false;
    this._pressed = false;
    this._ripple?.upAction();
    if (!activates) return;
    event.preventDefault();
    this.click();
  }

  private _onFocusIn(): void {
    if (this.disabled) return;
    this._setFocused(true);
    this._focusVisible = !this._pointerDown && this.matches(':focus-visible');
  }

  private _onFocusOut(): void {
    this._setFocused(false);
    this._focusVisible = false;
    if (this._spaceDown) {
      this._spaceDown = false;
      this._pressed = false;
      this._ripple?.upAction();
    }
  }

  /**
   * Como en el original, la onda se crea al necesitarla. El botón la maneja
   * él mismo, así que no escucha eventos por su cuenta.
   */
  private _rippleDown(point?: RipplePoint): void {
    if (!this._ripple) {
      const ripple = document.createElement('paper-ripple');
      ripple.target = null;
      ripple.setAttribute('aria-hidden', 'true');
      this.shadowRoot?.append(ripple);
      this._ripple = ripple;
    }
    this._ripple.downAction(point);
  }

  private _setFocused(value: boolean): void {
    if (value === this._focused) return;
    this._focused = value;
    this._notify('focused-changed', value);
  }

  private _notify(type: string, value: boolean): void {
    this.dispatchEvent(new CustomEvent(type, { detail: { value } }));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-button': PaperButton;
  }
}

if (!customElements.get('paper-button')) customElements.define('paper-button', PaperButton);
