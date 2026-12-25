/**
 * `iron-autogrow-textarea` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/iron-autogrow-textarea` 3.x y de
 * `IronValidatableBehavior` e `IronControlState`.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html, nothing, type PropertyValues } from 'lit';
import { IronValidatableMixin, type IronValidatable, type IronValidator } from '../iron-validatable-behavior/iron-validatable-behavior.js';

/** Nombre registrado, función u objeto con `validate`. */
export type IronAutogrowValidator = IronValidator;

/**
 * Un `<textarea>` que crece con lo que se escribe.
 *
 * Eventos: `value-changed` (ha cambiado el texto; `detail.value`),
 * `bind-value-changed` (lo mismo, y burbujea; `detail.value`), `change` (se sale
 * del campo con el texto cambiado; el evento de origen va en
 * `detail.sourceEvent`), `disabled-changed` (cambia `disabled`; `detail.value`),
 * `focused-changed` (entra o sale el foco; `detail.value`), `iron-input-ready`
 * (ya se puede usar) e `iron-input-validate` (se acaba de validar).
 *
 * Partes: `textarea` (el campo) y `mirror` (la copia oculta que da el alto).
 */
export class IronAutogrowTextarea extends IronValidatableMixin(LitElement) implements IronValidatable {
  static override shadowRootOptions: ShadowRootInit = { ...LitElement.shadowRootOptions, delegatesFocus: true };

  static override styles = css`
    :host {
      display: inline-block;
      position: relative;
      width: 400px;
      /* Cabe en lo que la contenga; 6px son su borde y su relleno (añadido propio). */
      max-width: calc(100% - 6px);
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
    minlength: { type: Number },
    maxlength: { type: Number },
    autocomplete: { type: String },
    inputmode: { type: String },
    inputAutocapitalize: { type: String, attribute: 'autocapitalize' },
  };

  /** Las líneas que se ven aunque esté vacío. */
  declare rows: number;
  /** Hasta cuántas líneas crece; después, el texto se desplaza. Con 0, sin límite. */
  declare maxRows: number;
  /** Cómo se llama, para los lectores de pantalla. No se ve. */
  declare label: string | undefined;
  /** Una explicación, para los lectores de pantalla. No se ve. */
  declare description: string | undefined;
  /** Lo que se lee mientras está vacío. */
  declare placeholder: string | undefined;
  /** Su nombre en un formulario. */
  declare name: string | undefined;
  /** No puede quedar vacío. */
  declare required: boolean;
  /** Se puede leer y copiar, pero no cambiar. */
  declare readonly: boolean;
  /** Las letras que hacen falta como poco. */
  declare minlength: number | undefined;
  /** Las letras que caben. */
  declare maxlength: number | undefined;
  /** Lo que puede ofrecer el navegador para rellenarlo, como en `<textarea>`. */
  declare autocomplete: string;
  /** Qué teclado saca el teléfono, como en `<textarea>`. */
  declare inputmode: string | undefined;
  /** Cuándo pone mayúsculas el teléfono: `none`, `sentences`, `words` o `characters`. */
  declare inputAutocapitalize: string;

  private _value = '';
  private _disabled = false;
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

  /** El texto. */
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

  /** Lo mismo que `value`, con el nombre que usa `paper-input-container`. */
  get bindValue(): string {
    return this._value;
  }

  set bindValue(value: string | null | undefined) {
    this.value = value;
  }

  /** No se puede usar. */
  get disabled(): boolean {
    return this._disabled;
  }

  set disabled(value: boolean) {
    if (value === this._disabled) return;
    this._disabled = value;
    this._notify('disabled-changed', value);
  }

  /** Tiene el foco. */
  get focused(): boolean {
    return this._focused;
  }

  /** El `<textarea>` de dentro. */
  get textarea(): HTMLTextAreaElement | null {
    return this.renderRoot?.querySelector('textarea') ?? null;
  }

  /** Lo mismo que `textarea`, con el nombre que usa `iron-input`. */
  get inputElement(): HTMLTextAreaElement | null {
    return this.textarea;
  }

  /** Dónde empieza lo seleccionado. */
  get selectionStart(): number {
    return this.textarea?.selectionStart ?? 0;
  }

  set selectionStart(value: number) {
    if (this.textarea) this.textarea.selectionStart = value;
  }

  /** Dónde acaba lo seleccionado. */
  get selectionEnd(): number {
    return this.textarea?.selectionEnd ?? 0;
  }

  set selectionEnd(value: number) {
    if (this.textarea) this.textarea.selectionEnd = value;
  }

  /** Aplica ya los cambios pendientes, sin esperar al siguiente repintado. */
  flush(): void {
    if (this.hasUpdated && this.isUpdatePending) this.performUpdate();
  }

  /** Lo valida: primero lo que piden sus atributos, y luego `validator`. */
  override validate(): boolean {
    this.flush();
    // Sin renderizar todavía no hay nada que juzgar; avisará `iron-input-ready`.
    if (!this.textarea) return true;
    const valid = super.validate();
    this.dispatchEvent(new CustomEvent('iron-input-validate', { bubbles: true, composed: true }));
    return valid;
  }

  override _getValidity(value: unknown): boolean {
    const native = (this.textarea?.validity.valid ?? true) && !(this.required && this._value === '');
    return native && this._passesValidator(value);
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
