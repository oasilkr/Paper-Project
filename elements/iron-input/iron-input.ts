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
import { resolveLocale } from '../iron-behaviors/locale.js';
import { IronValidatableMixin, type IronValidatable, type IronValidator } from '../iron-validatable-behavior/iron-validatable-behavior.js';

/** Nombre registrado, función u objeto con `validate`. */
export type IronInputValidator = IronValidator;

type TextControl = HTMLInputElement | HTMLTextAreaElement;

/** Lo que se anuncia al rechazar algo. */
const REJECTED: Record<string, { character: (one: string) => string; text: string }> = {
  es: { character: (one) => `No se admite el carácter ${one}.`, text: 'No se admite ese texto.' },
  en: { character: (one) => `Invalid character ${one} not entered.`, text: 'Invalid string of characters not entered.' },
};

/**
 * Envuelve un `<input>` corriente: avisa de cada cambio de su valor, impide
 * escribir lo que no se admite y lo valida.
 *
 * Eventos: `bind-value-changed` (ha cambiado el valor; `detail.value`),
 * `iron-input-ready` (ya tiene su `<input>`), `iron-input-validate` (se acaba de
 * validar) e `iron-announce` (ha rechazado algo; el texto que se lee va en
 * `detail.text`).
 *
 * @slot - El `<input>`, o un `<textarea>`.
 */
export class IronInput extends IronValidatableMixin(LitElement) implements IronValidatable {
  static override styles = css`
    :host {
      display: inline-block;
    }

    :host([hidden]) {
      display: none !important;
    }

    :host([plain]) ::slotted(input),
    :host([plain]) ::slotted(textarea) {
      min-width: 0;
      width: 100%;
      max-width: 100%;
      margin: 0;
      border: none;
      padding: 0;
      outline: none;
      box-shadow: none;
      background: transparent;
      -webkit-appearance: none;
      appearance: none;
      font: inherit;
      letter-spacing: inherit;
      color: inherit;
      text-align: inherit;
      vertical-align: bottom;
      resize: none;
    }
  `;

  static override properties = {
    bindValue: { type: String, attribute: 'bind-value' },
    allowedPattern: { type: String, attribute: 'allowed-pattern' },
    autoValidate: { type: Boolean, attribute: 'auto-validate' },
    plain: { type: Boolean, reflect: true },
  };

  /** Una expresión regular que tiene que cumplir cada letra: `[0-9]`. Lo demás no se puede escribir. */
  declare allowedPattern: string | undefined;
  /** Valida con cada cambio. */
  declare autoValidate: boolean;
  /** El `<input>` va sin marco ni fondo, con la letra y el color de donde está. `paper-input-container` lo pone solo. */
  declare plain: boolean;

  private _bindValue = '';
  private _previousValidInput = '';
  private _ready: TextControl | null = null;
  private _root: Node | null = null;

  constructor() {
    super();
    this.autoValidate = false;
    this.plain = false;
    this.addEventListener('beforeinput', this._onBeforeInput);
    this.addEventListener('input', this._onInput);
  }

  /** El `<input>` que envuelve. */
  get inputElement(): TextControl | null {
    return this.querySelector<TextControl>(':scope > input, :scope > textarea');
  }

  /** El valor. Al cambiarlo, cambia el `<input>`. */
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

  /** Lo mismo que `bindValue`. */
  get value(): string {
    return this._bindValue;
  }

  set value(value: string | undefined | null) {
    this.bindValue = value;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    IronA11yAnnouncer.requestAvailability();
    this._root = this.getRootNode();
    this._root.addEventListener('reset', this._onReset, true);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._root?.removeEventListener('reset', this._onReset, true);
    this._root = null;
  }

  /** El formulario cambia el `<input>` sin avisar, y lo hace después de su `reset`. */
  private readonly _onReset = (event: Event): void => {
    const input = this.inputElement;
    if (input?.form && event.target === input.form) setTimeout(() => (this.bindValue = input.value));
  };

  /** Lo valida: primero lo que pide el `<input>`, y luego `validator`. */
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
    this._announce(this._rejected.character(rejected));
  }

  private _onInput(): void {
    const input = this.inputElement;
    if (!input) return;
    // Pegar, arrastrar o autocompletar no pasan carácter a carácter.
    const pattern = this.allowedPattern ? this._pattern() : null;
    if (pattern && [...input.value].some((character) => !pattern.test(character))) {
      this._announce(this._rejected.text);
      input.value = this._previousValidInput;
    }
    this._previousValidInput = input.value;
    this.bindValue = input.value;
  }

  private get _rejected() {
    return REJECTED[resolveLocale(null, this).split('-')[0]!] ?? REJECTED['es']!;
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
