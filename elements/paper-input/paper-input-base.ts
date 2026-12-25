/**
 * Lo común de `paper-input` y `paper-textarea`.
 *
 * Comportamiento tomado de `PaperInputBehavior`, `IronControlState` e
 * `IronFormElementBehavior`.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import './paper-input-container.js';
import './paper-input-error.js';
import './paper-input-char-counter.js';
import type { PaperInputContainer } from './paper-input-container.js';
import { IronFormFieldMixin, type IronFormField } from '../iron-behaviors/iron-form-field.js';
import { isControl } from '../iron-behaviors/row-action.js';
import { IronValidatableMixin, type IronValidatable, type IronValidator } from '../iron-validatable-behavior/iron-validatable-behavior.js';

/** Evento de los avisos `*-changed`. */
export type PaperInputChangedEvent<T> = CustomEvent<{ value: T }>;

/** Nombre registrado, función u objeto con `validate`. */
export type PaperInputValidator = IronValidator;

/** El elemento que va en el slot `input` del contenedor. */
export type PaperInputControl = HTMLElement & {
  bindValue: string;
  invalid: boolean;
  validate(): boolean;
};

const VALIDITY_FLAGS = [
  'valueMissing', 'typeMismatch', 'patternMismatch', 'tooLong', 'tooShort',
  'rangeUnderflow', 'rangeOverflow', 'stepMismatch', 'badInput', 'customError',
] as const;

/** Omite el atributo cuando no hay valor. */
export const opt = <T>(value: T | null | undefined | '') =>
  value === null || value === undefined || value === '' ? nothing : value;

/** `true` si la página le puso `title`, a él o a algo que lo contiene. */
function hasTitle(element: Element): boolean {
  for (let one: Element | null | undefined = element; one; one = one.parentElement ?? (one.getRootNode() as Partial<ShadowRoot>).host) {
    if (one.hasAttribute('title')) return true;
  }
  return false;
}

export abstract class PaperInputBase extends IronFormFieldMixin(IronValidatableMixin(LitElement)) implements IronFormField, IronValidatable {

  static override shadowRootOptions: ShadowRootInit = { ...LitElement.shadowRootOptions, delegatesFocus: true };

  static override properties: PropertyDeclarations = {
    label: { type: String },
    value: { type: String },
    disabled: { type: Boolean },
    errorMessage: { type: String, attribute: 'error-message' },
    charCounter: { type: Boolean, attribute: 'char-counter' },
    autoValidate: { type: Boolean, attribute: 'auto-validate' },
    noLabelFloat: { type: Boolean, attribute: 'no-label-float' },
    alwaysFloatLabel: { type: Boolean, attribute: 'always-float-label' },
    outlined: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    readonly: { type: Boolean, reflect: true },
    placeholder: { type: String },
    name: { type: String, reflect: true },
    autocomplete: { type: String },
    inputmode: { type: String },
    minlength: { type: Number },
    maxlength: { type: Number },
    // Este atributo ya tiene propiedad propia en `HTMLElement`.
    inputAutocapitalize: { type: String, attribute: 'autocapitalize' },
    _focused: { state: true },
  };

  /** La etiqueta del campo. */
  declare label: string | undefined;
  /** El mensaje de error. Sin él, el campo que no vale se pone rojo sin decir por qué. */
  declare errorMessage: string | undefined;
  /** Cuenta lo escrito, abajo a la derecha; con `maxlength`, también el máximo. */
  declare charCounter: boolean;
  /** Se valida al escribir y al salir del campo. */
  declare autoValidate: boolean;
  /** La etiqueta no sube al escribir: desaparece. */
  declare noLabelFloat: boolean;
  /** La etiqueta va siempre arriba. */
  declare alwaysFloatLabel: boolean;
  /** Con borde alrededor, en vez de la línea de abajo. */
  declare outlined: boolean;
  /** No vale vacío. */
  declare required: boolean;
  /** Se lee y se copia, pero no se cambia. */
  declare readonly: boolean;
  /** La ayuda que se ve con el campo vacío. Con ella, la etiqueta va siempre arriba. */
  declare placeholder: string;
  /** El nombre con que se envía `value` en un formulario. */
  declare name: string | undefined;
  /** Qué puede rellenar el navegador: `email`, `name`, `current-password`… */
  declare autocomplete: string;
  /** Qué teclado saca el móvil: `numeric`, `decimal`, `tel`, `email`… */
  declare inputmode: string | undefined;
  /** Cuántos caracteres tiene que tener, como poco. */
  declare minlength: number | undefined;
  /** Cuántos caracteres admite: no deja escribir más. */
  declare maxlength: number | undefined;
  /** Si el móvil pone mayúsculas: `none`, `sentences`, `words` o `characters`. */
  declare inputAutocapitalize: string;
  private declare _focused: boolean;

  private _value = '';
  private _disabled = false;
  private _defaultValue: string | undefined;

  constructor() {
    super();
    this.charCounter = false;
    this.autoValidate = false;
    this.noLabelFloat = false;
    this.alwaysFloatLabel = false;
    this.outlined = false;
    this.required = false;
    this.readonly = false;
    this.placeholder = '';
    this.autocomplete = 'off';
    this.inputAutocapitalize = 'none';
    this._focused = false;
    this.addEventListener('focusin', () => this._setFocused(true));
    this.addEventListener('focusout', () => this._setFocused(false));
    this.addEventListener('mousedown', this._onMouseDown);
  }

  /** El elemento interno que enlaza el valor y valida. */
  abstract get inputElement(): PaperInputControl | null;

  /** El `<input>` o `<textarea>` real. */
  abstract get nativeInput(): HTMLInputElement | HTMLTextAreaElement | null;

  /** Lo escrito. */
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

  /** No se puede usar, ni se envía. */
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

  /** El error lo anuncia el control interior. */
  override get _announcesInvalid(): boolean {
    return false;
  }

  override _invalidChanged(value: boolean): void {
    if (this.inputElement) this.inputElement.invalid = value;
    if (this._container) this._container.invalid = value;
    super._invalidChanged(value);
  }

  /**
   * Va directo al campo, con el cursor donde se dejó. Por `delegatesFocus`, el
   * navegador seleccionaría lo escrito y la primera tecla lo borraría.
   */
  override focus(options?: FocusOptions): void {
    if (this.nativeInput) this.nativeInput.focus(options);
    else super.focus(options);
  }

  /** `true` si el campo o su contenido tienen el foco. */
  get focused(): boolean {
    return this._focused;
  }

  /** Valida y marca el campo: manda el control interior. */
  override validate(): boolean {
    this._flush();
    const custom = Boolean(this._customMessage) && this.willValidate;
    if (custom) this._markInvalid(true);
    const valid = !custom && (this.inputElement?.validate() ?? true);
    this._syncForm();
    return valid;
  }

  /** Dice si vale. Si no, lo marca y emite `invalid`. */
  override checkValidity(): boolean {
    this._flush();
    return super.checkValidity();
  }

  /** Como `checkValidity()` y, si no vale, le lleva el foco. */
  override reportValidity(): boolean {
    this._flush();
    return super.reportValidity();
  }

  /** Cambia el valor sin mover el cursor al final. */
  updateValueAndPreserveCaret(value: string): void {
    const input = this.nativeInput;
    const start = input?.selectionStart ?? null;
    this.value = value;
    if (input && start !== null) input.setSelectionRange(start, start);
  }

  override _saveDefault(): void {
    this._defaultValue = this.value;
  }

  formResetCallback(): void {
    const input = this.nativeInput;
    if (input?.type === 'file') input.value = '';
    this.value = this._defaultValue;
    this.invalid = false;
    this._syncForm();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._defaultValue ??= this.value;
  }

  protected override willUpdate(): void {
    // Antes de deshabilitar el `<input>`, para que llegue el `focusout`.
    if (this._isDisabled) (this.shadowRoot?.activeElement as HTMLElement | null)?.blur();
  }

  protected override firstUpdated(): void {
    this._takeAutofocus();
  }

  protected override updated(changed: PropertyValues): void {
    if (changed.has('disabled') || changed.has('_formDisabled')) {
      if (this._isDisabled || this.hasAttribute('aria-disabled')) this.setAttribute('aria-disabled', String(this._isDisabled));
    }
    this.toggleAttribute('focused', this._focused);
    this._syncForm();
  }

  protected get _errorText(): string | undefined {
    return this._customMessage || this.errorMessage;
  }

  protected get _floatLabel(): boolean {
    return this.alwaysFloatLabel || Boolean(this.placeholder);
  }

  /** Toma el foco si se pidió `autofocus` y nadie lo tiene. */
  protected _takeAutofocus(): void {
    if (!this.autofocus) return;
    const active = document.activeElement;
    if (!active || active === document.body || active === document.documentElement) this.nativeInput?.focus();
  }

  protected _renderLabel() {
    return html`<label id="label" part="label" for="input" slot="label" aria-hidden="true" ?hidden=${!this.label}
      >${this.label}</label
    >`;
  }

  protected _renderAddons() {
    const error = this._errorText;
    return html`${error
      ? html`<paper-input-error id="error" part="error" aria-live="assertive" slot="add-on"
          >${error}</paper-input-error
        >`
      : nothing}
    ${this.charCounter
      ? html`<paper-input-char-counter id="char-counter" part="char-counter" slot="add-on"></paper-input-char-counter>`
      : nothing}`;
  }

  private get _container(): PaperInputContainer | null {
    return this.renderRoot?.querySelector('paper-input-container') ?? null;
  }

  /** Aplica ya los cambios pendientes: los atributos del control deciden la validez. */
  protected _flush(): void {
    if (this.hasUpdated && this.isUpdatePending) this.performUpdate();
  }

  protected _onBindValue(event: Event): void {
    this.value = (event as CustomEvent<{ value: string }>).detail.value;
  }

  protected _onInvalid(event: Event): void {
    this._markInvalid((event as CustomEvent<{ value: boolean }>).detail.value);
  }

  override _syncForm(): void {
    const input = this.nativeInput;
    if (input instanceof HTMLInputElement && input.type === 'file') {
      const data = new FormData();
      for (const file of input.files ?? []) data.append(this.name ?? '', file);
      this._internals.setFormValue(this.name ? data : null);
    } else {
      this._internals.setFormValue(this.value);
    }
    if (!input) return;

    // Sin ningún `title`, el navegador enseña su mensaje al pasar el ratón por un campo que no vale.
    if (!input.title) input.toggleAttribute('title', !input.validity.valid && !hasTitle(this));

    if (!input.validity.valid) {
      const flags: ValidityStateFlags = {};
      for (const flag of VALIDITY_FLAGS) if (input.validity[flag]) flags[flag] = true;
      this._setValidity(flags, this.errorMessage || input.validationMessage || 'Invalid value', input);
    } else if (!this._passesValidator(this.value)) {
      this._setValidity({ customError: true }, this.errorMessage || 'Invalid value', input);
    } else {
      this._setValidity(null);
    }
  }

  /** Pulsar la etiqueta o alrededor del campo le da el foco, también sin seleccionar. */
  private _onMouseDown(event: MouseEvent): void {
    if (this._focused || !this.value) return;
    const inside = event.composedPath().slice(0, event.composedPath().indexOf(this));
    if (inside.some((node) => node instanceof Element && isControl(node))) return;
    event.preventDefault();
    this.focus();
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
