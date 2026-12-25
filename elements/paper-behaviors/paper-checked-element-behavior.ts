/**
 * `PaperCheckedElementBehavior` como clase base sobre Lit.
 *
 * Comportamiento tomado de `@polymer/paper-behaviors` e `@polymer/iron-checked-element-behavior` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import type { PropertyDeclarations, PropertyValues } from 'lit';
import type { PaperRipple } from '../paper-ripple/paper-ripple.js';
import { IronFormFieldMixin, type IronFormField } from '../iron-behaviors/iron-form-field.js';
import { IronValidatableMixin, type IronValidatable } from '../iron-validatable-behavior/iron-validatable-behavior.js';
import { PaperInkyFocusBehavior } from './paper-inky-focus-behavior.js';

/**
 * La base de lo que se marca y se envía en un formulario: una casilla, una
 * opción, un interruptor.
 *
 * Atributos: `checked`, `value` (`on`), `name`, `required`, `invalid`,
 * `validator`; `toggles` viene puesto. `checked` y `active` van a la par.
 * Participa en formularios: se envía solo si está marcado. La onda lleva
 * `checked` cuando lo está. Con `invalid` pone `aria-invalid`. Un `validator`
 * recibe lo que iría al formulario: `value` si está marcado, y si no `null`.
 *
 * Eventos: `checked-changed` (cambió `checked`; no burbujea) e `iron-change`
 * (cambió, por cualquier vía).
 */
export abstract class PaperCheckedElementBehavior
  extends IronFormFieldMixin(IronValidatableMixin(PaperInkyFocusBehavior))
  implements IronFormField, IronValidatable
{
  static override properties: PropertyDeclarations = {
    checked: { type: Boolean, noAccessor: true },
    value: { type: String, noAccessor: true },
    name: { type: String, reflect: true },
    required: { type: Boolean, noAccessor: true },
  };

  /** Con qué nombre va en el formulario. Sin él, no se envía. */
  declare name: string | undefined;

  private _checked = false;
  private _value = 'on';
  private _required = false;
  private _defaultChecked: boolean | undefined;

  constructor() {
    super();
    this.toggles = true;
    this.addEventListener('active-changed', () => {
      if (!this.disabled) this.checked = this.active;
    });
  }

  /** Si está marcado. `active` va siempre a la par. */
  get checked(): boolean {
    return this._checked;
  }

  set checked(value: boolean) {
    const next = Boolean(value);
    if (next === this._checked) return;
    this._checked = next;
    this.toggleAttribute('checked', next);
    this.active = next;
    if (this.hasRipple()) this.getRipple().toggleAttribute('checked', next);
    this._syncForm();
    this.requestUpdate('checked', !next);
    this.dispatchEvent(new CustomEvent('checked-changed', { detail: { value: next } }));
    this.dispatchEvent(new CustomEvent('iron-change', { bubbles: true, composed: true }));
  }

  /** Lo que se envía si está marcado. */
  get value(): string {
    return this._value;
  }

  set value(value: string | null | undefined) {
    const old = this._value;
    this._value = value ?? 'on';
    this._syncForm();
    this.requestUpdate('value', old);
  }

  /** Hay que marcarlo para poder enviar el formulario. */
  get required(): boolean {
    return this._required;
  }

  set required(value: boolean) {
    if (value === this._required) return;
    this._required = value;
    this.toggleAttribute('required', value);
    this._syncForm();
    this.requestUpdate('required', !value);
  }

  override _saveDefault(): void {
    this._defaultChecked = this.checked;
  }

  formResetCallback(): void {
    this.checked = this._defaultChecked ?? false;
    this.invalid = false;
  }

  override formStateRestoreCallback(state: unknown): void {
    this.checked = state !== null;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._defaultChecked ??= this.checked;
    this._syncForm();
  }

  protected override _createRipple(): PaperRipple {
    const ripple = super._createRipple();
    ripple.toggleAttribute('checked', this.checked);
    return ripple;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('required')) {
      // Un botón no lo admite.
      if (this.required && this.getAttribute('role') !== 'button') this.setAttribute('aria-required', 'true');
      else this.removeAttribute('aria-required');
    }
    if (changed.has('disabled') || changed.has('_formDisabled') || changed.has('validator')) this._syncForm();
  }

  override get _validationValue(): unknown {
    return this.checked ? this.value : null;
  }

  /** Deshabilitado vale siempre; si no, `required` y después `validator`. */
  override _getValidity(value: unknown): boolean {
    return this._isDisabled || (this._hasRequired && this._passesValidator(value));
  }

  protected get _hasRequired(): boolean {
    return !this.required || this.checked;
  }

  override _syncForm(): void {
    this._internals.setFormValue(this.checked ? this.value : null);
    if (this._getValidity(this._validationValue)) this._setValidity(null);
    else this._setValidity(this._hasRequired ? { customError: true } : { valueMissing: true }, 'Invalid value');
  }
}
