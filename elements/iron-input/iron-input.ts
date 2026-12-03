/**
 * `iron-input` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/iron-input` 3.x y de
 * `IronValidatableBehavior`.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html } from 'lit';
import { IronA11yAnnouncer } from '../iron-a11y-announcer/iron-a11y-announcer.js';

/** Validador propio: una función o un objeto con `validate`. */
export type IronInputValidator = ((value: string) => boolean) | { validate(value: string): boolean };

type TextControl = HTMLInputElement | HTMLTextAreaElement;

/**
 * Envoltorio de un `<input>` nativo hijo: refleja su valor en `bindValue`,
 * impide caracteres no permitidos y valida.
 *
 * Atributos: `bind-value`, `allowed-pattern` (expresión que debe cumplir cada
 * carácter), `auto-validate`; reflejado, `invalid`. Propiedad `validator`.
 *
 * Eventos: `bind-value-changed` (burbujea), `invalid-changed`,
 * `iron-input-ready`, `iron-input-validate` e `iron-announce` al rechazar
 * caracteres.
 */
export class IronInput extends LitElement {
  static override styles = css`
    :host {
      display: inline-block;
    }

    :host([hidden]) {
      display: none !important;
    }
  `;

  static override properties = {
    bindValue: { type: String, attribute: 'bind-value' },
    allowedPattern: { type: String, attribute: 'allowed-pattern' },
    autoValidate: { type: Boolean, attribute: 'auto-validate' },
    validator: { attribute: false },
    invalid: { type: Boolean, reflect: true },
  };

  declare allowedPattern: string | undefined;
  declare autoValidate: boolean;
  declare validator: IronInputValidator | undefined;

  private _bindValue = '';
  private _invalid = false;
  private _previousValidInput = '';
  private _ready: TextControl | null = null;

  constructor() {
    super();
    this.autoValidate = false;
    this.addEventListener('beforeinput', this._onBeforeInput);
    this.addEventListener('input', this._onInput);
  }

  /** El control nativo hijo. */
  get inputElement(): TextControl | null {
    return this.querySelector<TextControl>(':scope > input, :scope > textarea');
  }

  get bindValue(): string {
    return this._bindValue;
  }

  set bindValue(value: string | undefined | null) {
    const next = value ?? '';
    if (next === this._bindValue) return;
    this._bindValue = next;
    this._apply();
    if (this.autoValidate) this.validate();
    this.dispatchEvent(
      new CustomEvent('bind-value-changed', { detail: { value: next }, bubbles: true, composed: true }),
    );
  }

  get value(): string {
    return this._bindValue;
  }

  get invalid(): boolean {
    return this._invalid;
  }

  set invalid(value: boolean) {
    if (value === this._invalid) return;
    this._invalid = value;
    if (value) this.setAttribute('aria-invalid', 'true');
    else this.removeAttribute('aria-invalid');
    this.dispatchEvent(new CustomEvent('invalid-changed', { detail: { value } }));
  }

  override connectedCallback(): void {
    super.connectedCallback();
    IronA11yAnnouncer.requestAvailability();
  }

  /** Validación nativa del control y, si la pasa, la de `validator`. */
  validate(): boolean {
    const input = this.inputElement;
    if (!input) {
      this.invalid = false;
      return true;
    }
    let valid = input.validity.valid;
    if (valid && this.validator) {
      const validator = this.validator;
      valid = typeof validator === 'function' ? validator(this._bindValue) : validator.validate(this._bindValue);
    }
    this.invalid = !valid;
    this.dispatchEvent(new CustomEvent('iron-input-validate', { bubbles: true, composed: true }));
    return valid;
  }

  override render() {
    return html`<slot @slotchange=${this._initInput}></slot>`;
  }

  private _initInput(): void {
    const input = this.inputElement;
    if (!input || input === this._ready) return;
    this._ready = input;
    if (input.value) {
      this._previousValidInput = input.value;
      this.bindValue = input.value;
    } else {
      this._apply();
    }
    this.dispatchEvent(new CustomEvent('iron-input-ready', { bubbles: true, composed: true }));
  }

  private _apply(): void {
    const input = this.inputElement;
    // A un `<input type="file">` solo se le puede asignar la cadena vacía.
    const readOnlyValue = input?.type === 'file' && this._bindValue !== '';
    if (input && !readOnlyValue && input.value !== this._bindValue) input.value = this._bindValue;
    this._previousValidInput = this._bindValue;
  }

  private _pattern(): RegExp | null {
    if (this.allowedPattern) return new RegExp(this.allowedPattern);
    return this.inputElement?.type === 'number' ? /[0-9.,e-]/ : null;
  }

  private _onBeforeInput(event: Event): void {
    const { inputType, data } = event as InputEvent;
    const pattern = this._pattern();
    if (!pattern || inputType !== 'insertText' || !data) return;
    const rejected = [...data].find((character) => !pattern.test(character));
    if (rejected === undefined) return;
    event.preventDefault();
    this._announce(`Invalid character ${rejected} not entered.`);
  }

  private _onInput(): void {
    const input = this.inputElement;
    if (!input) return;
    // Pegar, arrastrar o autocompletar no pasan carácter a carácter.
    const pattern = this.allowedPattern ? this._pattern() : null;
    if (pattern && [...input.value].some((character) => !pattern.test(character))) {
      this._announce('Invalid string of characters not entered.');
      input.value = this._previousValidInput;
    }
    this._previousValidInput = input.value;
    this.bindValue = input.value;
  }

  private _announce(text: string): void {
    this.dispatchEvent(new CustomEvent('iron-announce', { detail: { text }, bubbles: true, composed: true }));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'iron-input': IronInput;
  }
}

if (!customElements.get('iron-input')) customElements.define('iron-input', IronInput);
