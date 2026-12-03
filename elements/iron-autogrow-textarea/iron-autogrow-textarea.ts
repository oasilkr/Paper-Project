/**
 * `iron-autogrow-textarea` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/iron-autogrow-textarea` 3.x y de
 * `IronValidatableBehavior` e `IronControlState`.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html, nothing, type PropertyValues } from 'lit';

/** Validador propio: una función o un objeto con `validate`. */
export type IronAutogrowValidator = ((value: string) => boolean) | { validate(value: string): boolean };

/**
 * `<textarea>` que crece con su contenido.
 *
 * Atributos: `value` (o `bind-value`), `rows` (alto mínimo, 1), `max-rows`
 * (alto máximo antes de desplazar; 0 sin límite), `label` (nombre accesible),
 * `description`, `placeholder`, `name`, `required`, `readonly`, `disabled`,
 * `minlength`, `maxlength`, `autocomplete`, `autocapitalize`, `inputmode`;
 * reflejados, `invalid` y `focused`. Propiedad `validator`.
 *
 * Eventos: `bind-value-changed` (burbujea), `value-changed`,
 * `invalid-changed`, `disabled-changed`, `focused-changed`, `change`
 * (`detail.sourceEvent`), `iron-input-ready` e `iron-input-validate`.
 *
 * Partes: `textarea`, `mirror`.
 */
export class IronAutogrowTextarea extends LitElement {
  static override shadowRootOptions: ShadowRootInit = { ...LitElement.shadowRootOptions, delegatesFocus: true };

  static override styles = css`
    :host {
      display: inline-block;
      position: relative;
      width: 400px;
      border: 1px solid;
      padding: 2px;
      -webkit-appearance: textarea;
      appearance: textarea;
      overflow: hidden;
    }

    :host([hidden]) {
      display: none !important;
    }

    :host([disabled]) {
      pointer-events: none;
    }

    .sizer {
      position: relative;
    }

    /* El espejo y el textarea deben partir las líneas exactamente igual. */
    .mirror,
    textarea {
      box-sizing: border-box;
      margin: 0;
      border: none;
      padding: 0;
      font: inherit;
      letter-spacing: inherit;
      word-spacing: inherit;
      text-align: inherit;
      text-transform: inherit;
      white-space: pre-wrap;
      overflow-wrap: break-word;
    }

    .mirror {
      visibility: hidden;
      overflow: hidden;
    }

    textarea {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      outline: none;
      resize: none;
      background: inherit;
      color: inherit;
    }
  `;

  static override properties = {
    value: { type: String },
    bindValue: { type: String, attribute: 'bind-value' },
    rows: { type: Number },
    maxRows: { type: Number, attribute: 'max-rows' },
    label: { type: String },
    description: { type: String },
    placeholder: { type: String },
    name: { type: String },
    required: { type: Boolean },
    readonly: { type: Boolean },
    disabled: { type: Boolean, reflect: true },
    invalid: { type: Boolean },
    minlength: { type: Number },
    maxlength: { type: Number },
    autocomplete: { type: String },
    inputmode: { type: String },
    inputAutocapitalize: { type: String, attribute: 'autocapitalize' },
    validator: { attribute: false },
  };

  declare rows: number;
  declare maxRows: number;
  declare label: string | undefined;
  declare description: string | undefined;
  declare placeholder: string | undefined;
  declare name: string | undefined;
  declare required: boolean;
  declare readonly: boolean;
  declare minlength: number | undefined;
  declare maxlength: number | undefined;
  declare autocomplete: string;
  declare inputmode: string | undefined;
  declare inputAutocapitalize: string;
  declare validator: IronAutogrowValidator | undefined;

  private _value = '';
  private _disabled = false;
  private _invalid = false;
  private _focused = false;

  constructor() {
    super();
    this.rows = 1;
    this.maxRows = 0;
    this.required = false;
    this.readonly = false;
    this.autocomplete = 'off';
    this.inputAutocapitalize = 'none';
    this.addEventListener('focusin', () => this._setFocused(true));
    this.addEventListener('focusout', () => this._setFocused(false));
  }

  get value(): string {
    return this._value;
  }

  set value(value: string | null | undefined) {
    const next = value === null || value === undefined ? '' : String(value);
    if (next === this._value) return;
    this._value = next;
    this._apply();
    this.requestUpdate();
    this._notify('value-changed', next);
    // Solo este burbujea, como en `iron-input`.
    this._notify('bind-value-changed', next, true);
  }

  /** Alias de `value`, para `paper-input-container`. */
  get bindValue(): string {
    return this._value;
  }

  set bindValue(value: string | null | undefined) {
    this.value = value;
  }

  get disabled(): boolean {
    return this._disabled;
  }

  set disabled(value: boolean) {
    if (value === this._disabled) return;
    this._disabled = value;
    this._notify('disabled-changed', value);
  }

  get invalid(): boolean {
    return this._invalid;
  }

  set invalid(value: boolean) {
    if (value === this._invalid) return;
    this._invalid = value;
    this.toggleAttribute('invalid', value);
    if (value) this.setAttribute('aria-invalid', 'true');
    else this.removeAttribute('aria-invalid');
    this._notify('invalid-changed', value);
  }

  get focused(): boolean {
    return this._focused;
  }

  get textarea(): HTMLTextAreaElement | null {
    return this.renderRoot?.querySelector('textarea') ?? null;
  }

  /** El control real, con el mismo nombre que en `iron-input`. */
  get inputElement(): HTMLTextAreaElement | null {
    return this.textarea;
  }

  get selectionStart(): number {
    return this.textarea?.selectionStart ?? 0;
  }

  set selectionStart(value: number) {
    if (this.textarea) this.textarea.selectionStart = value;
  }

  get selectionEnd(): number {
    return this.textarea?.selectionEnd ?? 0;
  }

  set selectionEnd(value: number) {
    if (this.textarea) this.textarea.selectionEnd = value;
  }

  /** Aplica ya los cambios pendientes al `<textarea>`. */
  flush(): void {
    if (this.hasUpdated && this.isUpdatePending) this.performUpdate();
  }

  /** Validación nativa, `required` y, si pasan, la de `validator`. */
  validate(): boolean {
    this.flush();
    const textarea = this.textarea;
    // Sin renderizar todavía no hay nada que juzgar; avisará `iron-input-ready`.
    if (!textarea) return true;
    let valid = textarea.validity.valid && !(this.required && this._value === '');
    const validator = this.validator;
    if (valid && validator) {
      valid = typeof validator === 'function' ? validator(this._value) : validator.validate(this._value);
    }
    this.invalid = !valid;
    this.dispatchEvent(new CustomEvent('iron-input-validate', { bubbles: true, composed: true }));
    return valid;
  }

  protected override willUpdate(): void {
    if (this.disabled) this.textarea?.blur();
  }

  protected override firstUpdated(): void {
    this._apply();
    if (this.autofocus) {
      const active = document.activeElement;
      if (!active || active === document.body || active === document.documentElement) this.textarea?.focus();
    }
    this.dispatchEvent(new CustomEvent('iron-input-ready', { bubbles: true, composed: true }));
  }

  protected override updated(_changed: PropertyValues): void {
    this._apply();
    this.toggleAttribute('focused', this._focused);
  }

  override render() {
    const opt = <T>(value: T | null | undefined | '') =>
      value === null || value === undefined || value === '' ? nothing : value;
    const lines = (count: number) => `calc(${count} * 1lh)`;
    const mirror = [
      this.rows > 0 ? `min-height: ${lines(this.rows)}` : '',
      this.maxRows > 0 ? `max-height: ${lines(Math.max(this.maxRows, this.rows))}` : '',
    ].filter(Boolean).join('; ');

    // El carácter final hace que cuente una última línea vacía.
    return html`<div class="sizer"
      ><div class="mirror" part="mirror" aria-hidden="true" style=${mirror}>${`${this._value} `}</div
      ><textarea
        part="textarea"
        style=${this.maxRows > 0 ? 'overflow: auto' : 'overflow: hidden'}
        rows=${this.rows}
        name=${opt(this.name)}
        aria-label=${opt(this.label)}
        aria-description=${opt(this.description)}
        aria-invalid=${this.invalid ? 'true' : nothing}
        placeholder=${opt(this.placeholder)}
        autocomplete=${opt(this.autocomplete)}
        autocapitalize=${opt(this.inputAutocapitalize)}
        inputmode=${opt(this.inputmode)}
        minlength=${opt(this.minlength)}
        maxlength=${opt(this.maxlength)}
        ?required=${this.required}
        ?readonly=${this.readonly}
        ?disabled=${this.disabled}
        @input=${this._onInput}
        @change=${this._onChange}
      ></textarea
    ></div>`;
  }

  private _apply(): void {
    const textarea = this.textarea;
    if (textarea && textarea.value !== this._value) textarea.value = this._value;
  }

  private _onInput(event: Event): void {
    this.value = (event.target as HTMLTextAreaElement).value;
  }

  /** El `change` nativo no sale del shadow root: se vuelve a emitir. */
  private _onChange(event: Event): void {
    this.dispatchEvent(new CustomEvent('change', { detail: { sourceEvent: event }, bubbles: true, composed: true }));
  }

  private _setFocused(value: boolean): void {
    if (value === this._focused) return;
    this._focused = value;
    this.toggleAttribute('focused', value);
    this._notify('focused-changed', value);
  }

  private _notify(type: string, value: unknown, bubbles = false): void {
    this.dispatchEvent(new CustomEvent(type, { detail: { value }, bubbles, composed: bubbles }));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'iron-autogrow-textarea': IronAutogrowTextarea;
  }
}

if (!customElements.get('iron-autogrow-textarea')) {
  customElements.define('iron-autogrow-textarea', IronAutogrowTextarea);
}
