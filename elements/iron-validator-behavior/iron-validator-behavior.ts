/**
 * `iron-validator-behavior` sobre Lit: convierte un elemento en un validador
 * que los demás eligen por su nombre (`validator="mi-validador"`).
 *
 * Comportamiento tomado de `@polymer/iron-validator-behavior` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import type { LitElement } from 'lit';
import { IronMeta } from '../iron-meta/iron-meta.js';
import type { IronValidatorLike } from '../iron-validatable-behavior/iron-validatable-behavior.js';

export interface IronValidatorElement extends IronValidatorLike {
  /** Nombre con el que se registra: la etiqueta del elemento. */
  readonly validatorName: string;
  /** Dice si un valor vale. Se redefine; sin redefinirlo, todo vale. */
  validate(value: any): boolean;
}

type Constructor<T> = abstract new (...args: any[]) => T;

type Lifecycle = LitElement & { connectedCallback(): void };

/**
 * Añade el comportamiento a un elemento, que debe redefinir `validate(value)`.
 * Se registra al ponerlo en la página, una vez por etiqueta, y no se muestra.
 * Sin redefinirlo, todo es válido.
 */
export function IronValidatorMixin<T extends Constructor<LitElement>>(Base: T): T & Constructor<IronValidatorElement> {
  const Parent = Base as unknown as new (...args: any[]) => Lifecycle;

  class Validator extends Parent implements IronValidatorElement {
    get validatorName(): string {
      return this.localName;
    }

    override connectedCallback(): void {
      super.connectedCallback();
      // No tiene nada que enseñar.
      this.hidden = true;
      new IronMeta({ type: 'validator', key: this.validatorName, value: this });
    }

    validate(_value: unknown): boolean {
      return true;
    }
  }

  return Validator as unknown as T & Constructor<IronValidatorElement>;
}
