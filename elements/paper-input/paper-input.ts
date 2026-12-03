/**
 * `paper-input` sobre Lit.
 *
 * Aspecto y comportamiento tomados de `@polymer/paper-input` 3.x y de
 * `PaperInputBehavior`, `IronControlState` e `IronFormElementBehavior`.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html, nothing, type PropertyValues } from 'lit';
import '../iron-input/iron-input.js';
import './paper-input-container.js';
import './paper-input-error.js';
import './paper-input-char-counter.js';
import { paperInputSharedInputStyle } from '../paper-styles/typography.js';
import type { IronInput, IronInputValidator } from '../iron-input/iron-input.js';
import type { PaperInputContainer } from './paper-input-container.js';

/** Evento de los avisos `*-changed`. */
export type PaperInputChangedEvent<T> = CustomEvent<{ value: T }>;

/** Tipos con texto propio en el campo: la etiqueta se queda siempre arriba. */
const TYPES_WITH_TEXT = ['date', 'datetime', 'datetime-local', 'month', 'time', 'week', 'file'];

const VALIDITY_FLAGS = [
  'valueMissing', 'typeMismatch', 'patternMismatch', 'tooLong', 'tooShort',
  'rangeUnderflow', 'rangeOverflow', 'stepMismatch', 'badInput', 'customError',
] as const;

/**
 * Campo de texto Material de una línea, asociado a formularios.
 *
 * Atributos propios: `label`, `value`, `error-message`, `char-counter`,
 * `auto-validate`, `no-label-float`, `always-float-label`, `allowed-pattern`,
 * `disabled`, `invalid`, `input-role`, `input-aria-haspopup`. Se pasan al
 * `<input>`: `type`, `pattern`, `required`, `readonly`, `placeholder`, `name`,
 * `autocomplete`, `autocapitalize`, `autocorrect`, `inputmode`, `minlength`,
 * `maxlength`, `min`, `max`, `step`, `size`, `list`, `title`, `autosave`,
 * `results`, `accept`, `multiple`. Propiedad `validator`.
 *
 * Eventos: `value-changed`, `invalid-changed`, `disabled-changed` y
 * `focused-changed` (`detail.value`, síncronos, no burbujean) y `change`
 * (`detail.sourceEvent`).
 * El `input` nativo sale del elemento con `value` ya actualizado.
 *
 * En un `<form>` envía su valor con `name`, participa en la validación y en el
 * reinicio, y Enter envía el formulario.
 *
 * Partes: `container`, `label`, `input`, `error`, `char-counter`,
 * `input-wrapper`, `unfocused-line`, `focused-line`, `add-on`.
 *
 * @slot prefix - Contenido antes del campo.
 * @slot suffix - Contenido después del campo.
 */
export class PaperInput extends LitElement {
  static formAssociated = true;

  static override shadowRootOptions: ShadowRootInit = { ...LitElement.shadowRootOptions, delegatesFocus: true };

  static override styles = css`
    :host {
      display: block;
    }

    :host([focused]) {
      outline: none;
    }

    :host([hidden]),
    [hidden] {
      display: none !important;
    }

    iron-input > input {
      ${paperInputSharedInputStyle}
      /* Firefox pone un ancho mínimo que rompe la disposición. */
      min-width: 0;
      font-family: inherit;
      font-weight: inherit;
      font-size: inherit;
      letter-spacing: inherit;
      word-spacing: inherit;
      line-height: inherit;
      text-shadow: inherit;
      color: inherit;
      cursor: inherit;
    }

    input::placeholder {
      color: var(--paper-input-container-color, var(--secondary-text-color, #737373));
    }

    label {
      pointer-events: none;
    }
  `;

  static override properties = {
    label: { type: String },
    value: { type: String },
    disabled: { type: Boolean },
    invalid: { type: Boolean, reflect: true },
    errorMessage: { type: String, attribute: 'error-message' },
    charCounter: { type: Boolean, attribute: 'char-counter' },
    autoValidate: { type: Boolean, attribute: 'auto-validate' },
    noLabelFloat: { type: Boolean, attribute: 'no-label-float' },
    alwaysFloatLabel: { type: Boolean, attribute: 'always-float-label' },
    allowedPattern: { type: String, attribute: 'allowed-pattern' },
    validator: { attribute: false },
    type: { type: String },
    pattern: { type: String },
    required: { type: Boolean, reflect: true },
    readonly: { type: Boolean, reflect: true },
    placeholder: { type: String },
    name: { type: String, reflect: true },
    autocomplete: { type: String },
    inputmode: { type: String },
    minlength: { type: Number },
    maxlength: { type: Number },
    min: { type: String },
    max: { type: String },
    step: { type: String },
    size: { type: Number },
    list: { type: String },
    autosave: { type: String },
    results: { type: Number },
    accept: { type: String },
    multiple: { type: Boolean },
    // Estos tres atributos ya tienen propiedad propia en `HTMLElement`.
    inputTitle: { type: String, attribute: 'title' },
    inputAutocapitalize: { type: String, attribute: 'autocapitalize' },
    inputAutocorrect: { type: String, attribute: 'autocorrect' },
    inputRole: { type: String, attribute: 'input-role' },
    inputAriaHaspopup: { type: String, attribute: 'input-aria-haspopup' },
    _focused: { state: true },
    _formDisabled: { state: true },
  };

  declare label: string | undefined;
  declare errorMessage: string | undefined;
  declare charCounter: boolean;
  declare autoValidate: boolean;
  declare noLabelFloat: boolean;
  declare alwaysFloatLabel: boolean;
  declare allowedPattern: string | undefined;
  declare validator: IronInputValidator | undefined;
  declare type: string | undefined;
  declare pattern: string | undefined;
  declare required: boolean;
  declare readonly: boolean;
  declare placeholder: string;
  declare name: string | undefined;
  declare autocomplete: string;
  declare inputmode: string | undefined;
  declare minlength: number | undefined;
  declare maxlength: number | undefined;
  declare min: string | undefined;
  declare max: string | undefined;
  declare step: string | undefined;
  declare size: number | undefined;
  declare list: string | undefined;
  declare autosave: string | undefined;
  declare results: number | undefined;
  declare accept: string | undefined;
  declare multiple: boolean;
  declare inputTitle: string | undefined;
  declare inputAutocapitalize: string;
  declare inputAutocorrect: string;
  declare inputRole: string | undefined;
  declare inputAriaHaspopup: string | undefined;
  private declare _focused: boolean;
  private declare _formDisabled: boolean;

  private readonly _internals: ElementInternals;
  private _value = '';
  private _disabled = false;
  private _invalid = false;
  private _defaultValue: string | undefined;

  constructor() {
    super();
    this._internals = this.attachInternals();
    this.charCounter = false;
    this.autoValidate = false;
    this.noLabelFloat = false;
    this.alwaysFloatLabel = false;
    this.required = false;
    this.readonly = false;
    this.multiple = false;
    this.placeholder = '';
    this.autocomplete = 'off';
    this.inputAutocapitalize = 'none';
    this.inputAutocorrect = 'off';
    this._focused = false;
    this._formDisabled = false;
    this.addEventListener('focusin', () => this._setFocused(true));
    this.addEventListener('focusout', () => this._setFocused(false));
    // Lo emite el navegador cuando un formulario encuentra el campo no válido.
    this.addEventListener('invalid', () => (this.invalid = true));
  }

  get value(): string {
    return this._value;
  }

  set value(value: string | null | undefined) {
    const next = value === null || value === undefined ? '' : String(value);
    if (next === this._value) return;
    this._value = next;
    // Sin esperar al render, para poder validar justo después de asignar.
    if (this.inputElement) this.inputElement.bindValue = next;
    this._syncForm();
    this._notify('value-changed', next);
  }

  get disabled(): boolean {
    return this._disabled;
  }

  set disabled(value: boolean) {
    if (value === this._disabled) return;
    this._disabled = value;
    // Se refleja aquí y no con `reflect`: en un elemento de formulario el
    // atributo dispara `formDisabledCallback`, y dentro del render se perdería.
    this.toggleAttribute('disabled', value);
    this._notify('disabled-changed', value);
  }

  get invalid(): boolean {
    return this._invalid;
  }

  set invalid(value: boolean) {
    if (value === this._invalid) return;
    this._invalid = value;
    if (this.inputElement) this.inputElement.invalid = value;
    if (this._container) this._container.invalid = value;
    this._notify('invalid-changed', value);
  }

  /** `true` si el campo o su contenido tienen el foco. */
  get focused(): boolean {
    return this._focused;
  }

  /** El `iron-input` interno, como en el original. */
  get inputElement(): IronInput | null {
    return this.renderRoot?.querySelector('iron-input') ?? null;
  }

  /** El `<input>` real. */
  get nativeInput(): HTMLInputElement | null {
    return this.renderRoot?.querySelector('input') ?? null;
  }

  get form(): HTMLFormElement | null {
    return this._internals.form;
  }

  get validity(): ValidityState {
    return this._internals.validity;
  }

  get validationMessage(): string {
    return this._internals.validationMessage;
  }

  /** Valida y marca el campo. */
  validate(): boolean {
    this._flush();
    const valid = this.inputElement?.validate() ?? true;
    this._syncForm();
    return valid;
  }

  checkValidity(): boolean {
    this._flush();
    this._syncForm();
    return this._internals.checkValidity();
  }

  reportValidity(): boolean {
    this._flush();
    this._syncForm();
    return this._internals.reportValidity();
  }

  /** Cambia el valor sin mover el cursor al final. */
  updateValueAndPreserveCaret(value: string): void {
    const input = this.nativeInput;
    const start = input?.selectionStart ?? null;
    this.value = value;
    if (input && start !== null) input.setSelectionRange(start, start);
  }

  formResetCallback(): void {
    const input = this.nativeInput;
    if (input?.type === 'file') input.value = '';
    this.value = this._defaultValue;
    this.invalid = false;
    this._syncForm();
  }

  formDisabledCallback(disabled: boolean): void {
    this._formDisabled = disabled;
  }

  formStateRestoreCallback(state: unknown): void {
    if (typeof state === 'string') this.value = state;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._defaultValue ??= this.value;
  }

  protected override willUpdate(): void {
    // Antes de deshabilitar el `<input>`, para que llegue el `focusout`.
    if (this.disabled || this._formDisabled) (this.shadowRoot?.activeElement as HTMLElement | null)?.blur();
  }

  protected override firstUpdated(): void {
    if (!this.autofocus) return;
    const active = document.activeElement;
    if (!active || active === document.body || active === document.documentElement) this.nativeInput?.focus();
  }

  protected override updated(changed: PropertyValues): void {
    if (changed.has('disabled') && (this.disabled || changed.get('disabled') !== undefined)) {
      this.setAttribute('aria-disabled', String(this.disabled));
    }
    this.toggleAttribute('focused', this._focused);
    this._syncForm();
  }

  override render() {
    const disabled = this.disabled || this._formDisabled;
    const describedBy = [
      this.errorMessage && this.invalid ? 'error' : '',
      this.charCounter ? 'char-counter' : '',
    ].filter(Boolean).join(' ');
    const float = this.alwaysFloatLabel || Boolean(this.placeholder) || TYPES_WITH_TEXT.includes(this.type ?? '');
    const opt = <T>(value: T | null | undefined | '') =>
      value === null || value === undefined || value === '' ? nothing : value;

    return html`
      <paper-input-container
        part="container"
        exportparts="input-wrapper, unfocused-line, focused-line, add-on"
        .noLabelFloat=${this.noLabelFloat}
        .alwaysFloatLabel=${float}
        .autoValidate=${this.autoValidate}
        ?disabled=${disabled}
        .invalid=${this.invalid}
      >
        <slot name="prefix" slot="prefix"></slot>

        <label id="label" part="label" for="input" slot="label" aria-hidden="true" ?hidden=${!this.label}
          >${this.label}</label
        >

        <iron-input
          slot="input"
          class="input-element"
          .allowedPattern=${this.allowedPattern}
          .validator=${this.validator}
          .bindValue=${this.value}
          .invalid=${this.invalid}
          @bind-value-changed=${this._onBindValue}
          @invalid-changed=${this._onInvalid}
        >
          <input
            id="input"
            part="input"
            type=${opt(this.type)}
            aria-labelledby=${this.label ? 'label' : nothing}
            aria-describedby=${opt(describedBy)}
            aria-invalid=${this.invalid ? 'true' : nothing}
            aria-haspopup=${opt(this.inputAriaHaspopup)}
            role=${opt(this.inputRole)}
            title=${opt(this.inputTitle)}
            pattern=${opt(this.pattern)}
            autocomplete=${opt(this.autocomplete)}
            autocapitalize=${opt(this.inputAutocapitalize)}
            autocorrect=${opt(this.inputAutocorrect)}
            inputmode=${opt(this.inputmode)}
            minlength=${opt(this.minlength)}
            maxlength=${opt(this.maxlength)}
            min=${opt(this.min)}
            max=${opt(this.max)}
            step=${opt(this.step)}
            name=${opt(this.name)}
            placeholder=${opt(this.placeholder)}
            list=${opt(this.list)}
            size=${opt(this.size)}
            autosave=${opt(this.autosave)}
            results=${opt(this.results)}
            accept=${opt(this.accept)}
            ?multiple=${this.multiple}
            ?required=${this.required}
            ?readonly=${this.readonly}
            ?disabled=${disabled}
            @change=${this._onChange}
            @keydown=${this._onKeyDown}
          />
        </iron-input>

        <slot name="suffix" slot="suffix"></slot>

        ${this.errorMessage
          ? html`<paper-input-error id="error" part="error" aria-live="assertive" slot="add-on"
              >${this.errorMessage}</paper-input-error
            >`
          : nothing}
        ${this.charCounter
          ? html`<paper-input-char-counter id="char-counter" part="char-counter" slot="add-on"></paper-input-char-counter>`
          : nothing}
      </paper-input-container>
    `;
  }

  private get _container(): PaperInputContainer | null {
    return this.renderRoot?.querySelector('paper-input-container') ?? null;
  }

  /** Aplica ya los cambios pendientes: los atributos del `<input>` deciden la validez. */
  private _flush(): void {
    if (this.hasUpdated && this.isUpdatePending) this.performUpdate();
  }

  private _onBindValue(event: Event): void {
    this.value = (event as CustomEvent<{ value: string }>).detail.value;
  }

  private _onInvalid(event: Event): void {
    this.invalid = (event as CustomEvent<{ value: boolean }>).detail.value;
  }

  /** El `change` nativo no sale del shadow root: se vuelve a emitir. */
  private _onChange(event: Event): void {
    this._syncForm();
    this.dispatchEvent(new CustomEvent('change', { detail: { sourceEvent: event }, bubbles: true, composed: true }));
  }

  /** Envío implícito, que el navegador no hace a través del shadow root. */
  private _onKeyDown(event: KeyboardEvent): void {
    if (event.key !== 'Enter' || event.isComposing || this.type === 'file') return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    // Se espera a que terminen los demás listeners, por si cancelan la tecla.
    setTimeout(() => {
      const form = this.form;
      if (!form || event.defaultPrevented) return;
      const button = [...form.elements].find(
        (element): element is HTMLButtonElement | HTMLInputElement =>
          (element instanceof HTMLButtonElement && element.type === 'submit') ||
          (element instanceof HTMLInputElement && (element.type === 'submit' || element.type === 'image')),
      );
      if (button) button.click();
      else form.requestSubmit();
    });
  }

  private _syncForm(): void {
    const input = this.nativeInput;
    if (input?.type === 'file') {
      const data = new FormData();
      for (const file of input.files ?? []) data.append(this.name ?? '', file);
      this._internals.setFormValue(this.name ? data : null);
    } else {
      this._internals.setFormValue(this.value);
    }
    if (!input) return;

    const validator = this.validator;
    if (!input.validity.valid) {
      const flags: ValidityStateFlags = {};
      for (const flag of VALIDITY_FLAGS) if (input.validity[flag]) flags[flag] = true;
      this._internals.setValidity(flags, this.errorMessage || input.validationMessage || 'Invalid value', input);
    } else if (
      validator &&
      !(typeof validator === 'function' ? validator(this.value) : validator.validate(this.value))
    ) {
      this._internals.setValidity({ customError: true }, this.errorMessage || 'Invalid value', input);
    } else {
      this._internals.setValidity({});
    }
  }

  private _setFocused(value: boolean): void {
    if (value === this._focused) return;
    this._focused = value;
    this.toggleAttribute('focused', value);
    this._notify('focused-changed', value);
  }

  private _notify(type: string, value: unknown): void {
    this.dispatchEvent(new CustomEvent(type, { detail: { value } }));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-input': PaperInput;
  }
}

if (!customElements.get('paper-input')) customElements.define('paper-input', PaperInput);
