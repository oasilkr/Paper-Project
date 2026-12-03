/**
 * `PaperCheckedElementBehavior` como clase base sobre Lit.
 *
 * Comportamiento tomado de `@polymer/paper-behaviors` e `@polymer/iron-checked-element-behavior` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import type { PropertyDeclarations, PropertyValues } from 'lit';
import type { PaperRipple } from '../paper-ripple/paper-ripple.js';
import { PaperInkyFocusBehavior } from './paper-inky-focus-behavior.js';

/**
 * Base de los elementos que se marcan (casilla, opción, interruptor).
 *
 * Atributos: `checked`, `value` (`on`), `name`, `required`, `invalid`; `toggles`
 * viene puesto. `checked` y `active` van a la par. Participa en formularios: se
 * envía solo si está marcado. La onda lleva `checked` cuando lo está.
 *
 * Eventos: `checked-changed` (`detail.value`, no burbujea) e `iron-change`.
 */
export abstract class PaperCheckedElementBehavior extends PaperInkyFocusBehavior {
  static formAssociated = true;

  static override properties: PropertyDeclarations = {
    checked: { type: Boolean, noAccessor: true },
    value: { type: String, noAccessor: true },
    name: { type: String, reflect: true },
    required: { type: Boolean, noAccessor: true },
    invalid: { type: Boolean, noAccessor: true },
  };

  declare name: string | undefined;
  protected readonly _internals: ElementInternals;

  private _checked = false;
  private _value = 'on';
  private _required = false;
  private _invalid = false;
  private _defaultChecked: boolean | undefined;

  constructor() {
    super();
    this._internals = this.attachInternals();
    this.toggles = true;
    this.addEventListener('active-changed', () => {
      if (!this.disabled) this.checked = this.active;
    });
    this.addEventListener('invalid', () => (this.invalid = true));
  }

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

  get value(): string {
    return this._value;
  }

  set value(value: string | null | undefined) {
    const old = this._value;
    this._value = value ?? 'on';
    this._syncForm();
    this.requestUpdate('value', old);
  }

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

  get invalid(): boolean {
    return this._invalid;
  }

  set invalid(value: boolean) {
    if (value === this._invalid) return;
    this._invalid = value;
    this.toggleAttribute('invalid', value);
    this.requestUpdate('invalid', !value);
    this.dispatchEvent(new CustomEvent('invalid-changed', { detail: { value } }));
  }

  get form(): HTMLFormElement | null {
    return this._internals.form;
  }

  get validity(): ValidityState {
    return this._internals.validity;
  }

  validate(): boolean {
    const valid = this._isValid;
    this.invalid = !valid;
    return valid;
  }

  checkValidity(): boolean {
    this._syncForm();
    return this._internals.checkValidity();
  }

  reportValidity(): boolean {
    this._syncForm();
    return this._internals.reportValidity();
  }

  formResetCallback(): void {
    this.checked = this._defaultChecked ?? false;
    this.invalid = false;
  }

  formStateRestoreCallback(state: unknown): void {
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
      if (this.required) this.setAttribute('aria-required', 'true');
      else this.removeAttribute('aria-required');
    }
    if (changed.has('disabled')) this._syncForm();
  }

  private get _isValid(): boolean {
    return this.disabled || !this.required || this.checked;
  }

  private _syncForm(): void {
    this._internals.setFormValue(this.checked ? this.value : null);
    if (this._isValid) this._internals.setValidity({});
    else this._internals.setValidity({ valueMissing: true }, 'Invalid value');
  }
}
