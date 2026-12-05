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
import { IronValidatableMixin, type IronValidatable, type IronValidator } from '../iron-validatable-behavior/iron-validatable-behavior.js';

/** Nombre registrado, función u objeto con `validate`. */
export type IronInputValidator = IronValidator;

type TextControl = HTMLInputElement | HTMLTextAreaElement;

/**
 * Envoltorio de un `<input>` nativo hijo: refleja su valor en `bindValue`,
 * impide caracteres no permitidos y valida.
 *
 * Atributos: `bind-value`, `allowed-pattern` (expresión que debe cumplir cada
 * carácter), `auto-validate`, `validator` (nombre; la propiedad admite también
 * función u objeto); reflejado, `invalid`, con `aria-invalid`.
 *
 * Eventos: `bind-value-changed` (burbujea), `invalid-changed`,
 * `iron-input-ready`, `iron-input-validate` e `iron-announce` al rechazar
 * caracteres.
 */
export class IronInput extends IronValidatableMixin(LitElement) implements IronValidatable {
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
  };

  declare allowedPattern: string | undefined;
  declare autoValidate: boolean;

  private _bindValue = '';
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

  override connectedCallback(): void {
    super.connectedCallback();
    IronA11yAnnouncer.requestAvailability();
  }

  /** Validación nativa del control y, si la pasa, la de `validator`. */
  override validate(): boolean {
    if (!this.inputElement) {
      this.invalid = false;
      return true;
    }
    const valid = super.validate();
    this.dispatchEvent(new CustomEvent('iron-input-validate', { bubbles: true, composed: true }));
    return valid;
  }

  override _getValidity(value: unknown): boolean {
    return (this.inputElement?.validity.valid ?? true) && this._passesValidator(value);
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
