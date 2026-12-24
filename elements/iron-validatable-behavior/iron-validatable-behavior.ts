/**
 * `iron-validatable-behavior` sobre Lit: lo común de lo que se puede validar.
 *
 * Comportamiento tomado de `@polymer/iron-validatable-behavior` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import type { LitElement, PropertyDeclarations } from 'lit';
import { IronMeta } from '../iron-meta/iron-meta.js';

/** Lo que valida: la función `validate` de un objeto o de un elemento. */
export interface IronValidatorLike {
  validate(value: any): boolean;
}

/**
 * Un validador: su nombre (el de un `IronValidatorMixin` o cualquier entrada
 * `validator` de `iron-meta`), una función o un objeto con `validate`.
 */
export type IronValidator = string | ((value: any) => boolean) | IronValidatorLike;

/** El validador que corresponde; `undefined` si el nombre no está registrado. */
export function resolveValidator(validator: IronValidator | null | undefined): IronValidatorLike | undefined {
  if (!validator) return undefined;
  if (typeof validator === 'function') return { validate: validator };
  if (typeof validator !== 'string') return validator;
  const found = new IronMeta({ type: 'validator' }).byKey(validator) as IronValidatorLike | undefined;
  return typeof found?.validate === 'function' ? found : undefined;
}

/**
 * Lo que ofrece quien usa el comportamiento. Los miembros con guion bajo son
 * para redefinirlos en el elemento, no para usarlos desde fuera.
 */
export interface IronValidatable {
  /**
   * Resultado de la última validación; reflejado, con `aria-invalid`. El que pone
   * la página se queda hasta que ella lo quite o se llame a `validate()`.
   */
  invalid: boolean;
  /** Atributo `validator` (un nombre) o propiedad (también función u objeto). */
  validator: IronValidator | undefined;
  /** `true` si `validator` existe. */
  hasValidator(): boolean;
  /** Valida, marca `invalid` y devuelve si es válido. */
  validate(value?: unknown): boolean;
  /** La regla del elemento. Se redefine esto, no `validate()`. */
  _getValidity(value: unknown): boolean;
  /** Lo que dice `validator`; sin él, o con un nombre desconocido, `true`. */
  _passesValidator(value: unknown): boolean;
  /** Lo que se valida cuando `validate()` no recibe nada. */
  readonly _validationValue: unknown;
  /** `false` si ya anuncia el error un control interior. */
  readonly _announcesInvalid: boolean;
  /** Atributos y aviso de un cambio de `invalid`. */
  _invalidChanged(value: boolean): void;
  /** Pone `invalid` el propio elemento, y recuerda que es suyo y no de la página. */
  _markInvalid(value: boolean): void;
  /** Quita `invalid` si es suyo; el de la página se queda. */
  _unmarkInvalid(): void;
}

// Las mezclas de TypeScript exigen este constructor. Abstracto: también valen
// las bases abstractas.
type Constructor<T> = abstract new (...args: any[]) => T;

/**
 * Añade a un elemento `invalid`, `validator` y `validate()`.
 *
 * Evento `invalid-changed` (cambió `invalid`; `detail.value`, no burbujea).
 */
export function IronValidatableMixin<T extends Constructor<LitElement>>(Base: T): T & Constructor<IronValidatable> {
  const Parent = Base as unknown as typeof LitElement;

  class Validatable extends Parent implements IronValidatable {
    static override properties: PropertyDeclarations = {
      invalid: { type: Boolean, noAccessor: true },
      validator: { type: String },
    };

    declare validator: IronValidator | undefined;

    _invalidState = false;
    /** El `invalid` de ahora lo puso el propio elemento, no la página. */
    _ownInvalid = false;

    get invalid(): boolean {
      return this._invalidState;
    }

    set invalid(value: boolean) {
      this._ownInvalid = false;
      const next = Boolean(value);
      if (next === this._invalidState) return;
      this._invalidState = next;
      this._invalidChanged(next);
    }

    get _validationValue(): unknown {
      return (this as unknown as { value?: unknown }).value;
    }

    get _announcesInvalid(): boolean {
      return true;
    }

    hasValidator(): boolean {
      return resolveValidator(this.validator) !== undefined;
    }

    validate(value?: unknown): boolean {
      this._markInvalid(!this._getValidity(value === undefined ? this._validationValue : value));
      // Con un valor dado, no habla del que tiene: que ese valga no lo quita.
      if (value !== undefined) this._ownInvalid = false;
      return !this.invalid;
    }

    _markInvalid(value: boolean): void {
      const own = value && (this._ownInvalid || !this.invalid);
      this.invalid = value;
      // Después: reflejar el atributo vuelve a pasar por `invalid`.
      this._ownInvalid = own;
    }

    _unmarkInvalid(): void {
      if (this._ownInvalid) this.invalid = false;
    }

    _getValidity(value: unknown): boolean {
      return this._passesValidator(value);
    }

    _passesValidator(value: unknown): boolean {
      const validator = resolveValidator(this.validator);
      return validator ? Boolean(validator.validate(value)) : true;
    }

    _invalidChanged(value: boolean): void {
      this.toggleAttribute('invalid', value);
      if (this._announcesInvalid) {
        if (value) this.setAttribute('aria-invalid', 'true');
        else this.removeAttribute('aria-invalid');
      }
      this.requestUpdate('invalid', !value);
      this.dispatchEvent(new CustomEvent('invalid-changed', { detail: { value } }));
    }
  }

  return Validatable as unknown as T & Constructor<IronValidatable>;
}
