/**
 * `iron-meta` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/iron-meta` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, type PropertyDeclarations, type PropertyValues } from 'lit';

export interface IronMetaOptions {
  type?: string | null | undefined;
  key?: string | null | undefined;
  value?: unknown;
}

/** Registro común a toda la página: tipo → clave → valor. */
const registry = new Map<string, Map<string, unknown>>();

/**
 * Acceso al registro compartido. Cualquier instancia ve lo que registran las
 * demás; escribir `null` o `undefined` borra la entrada.
 */
export class IronMeta {
  /** La clase de dato. */
  type: string;
  /** Su nombre dentro del tipo. */
  key: string | null | undefined;

  constructor(options: IronMetaOptions = {}) {
    this.type = options.type || 'default';
    this.key = options.key;
    if ('value' in options) this.value = options.value;
  }

  /** El dato, o `undefined` si no hay ninguno con esa clave. */
  get value(): unknown {
    return this.key ? registry.get(this.type)?.get(this.key) : undefined;
  }

  set value(value: unknown) {
    if (!this.key) return;
    let entries = registry.get(this.type);
    if (value === null || value === undefined) {
      entries?.delete(this.key);
      return;
    }
    if (!entries) registry.set(this.type, (entries = new Map()));
    entries.set(this.key, value);
  }

  /** Todos los valores del tipo. */
  get list(): unknown[] {
    return [...(registry.get(this.type)?.values() ?? [])];
  }

  /** El valor de otra clave del mismo tipo. */
  byKey(key: string): unknown {
    this.key = key;
    return this.value;
  }
}

/**
 * Registra o lee un dato compartido desde el marcado.
 *
 * Con `value`, lo registra; sin él, lee el que haya. En JavaScript, lo mismo se
 * hace con la clase `IronMeta`.
 *
 * Eventos: `value-changed` (cambia el valor; el nuevo, en `detail.value`).
 */
export class IronMetaElement extends LitElement {
  static override properties: PropertyDeclarations = {
    type: { type: String },
    key: { type: String },
    value: { type: String },
    self: { type: Boolean },
  };

  /** La clase de dato. Dos iguales de clave no se pisan si son de tipos distintos. */
  declare type: string;
  /** Su nombre dentro del tipo. */
  declare key: string | undefined;
  /** El valor es el propio elemento. */
  declare self: boolean;

  private _value: unknown;
  /** `true` si el valor lo puso quien usa el elemento, no una lectura. */
  private _provided = false;

  constructor() {
    super();
    this.type = 'default';
    this.self = false;
  }

  /** El dato. Desde el HTML es siempre un texto; con JavaScript, lo que sea. */
  get value(): unknown {
    return this._value;
  }

  set value(value: unknown) {
    this._provided = value !== undefined;
    this._setValue(value);
  }

  /** Todos los valores del mismo tipo. */
  get list(): unknown[] {
    return new IronMeta({ type: this.type }).list;
  }

  /** El valor de otra clave del mismo tipo. */
  byKey(key: string): unknown {
    return new IronMeta({ type: this.type, key }).value;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.hidden = true;
    // En el primer montaje se registra ya, sin esperar al ciclo de Lit.
    if (!this.hasUpdated) this._sync();
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (['type', 'key', 'value', 'self'].some((name) => changed.has(name))) this._sync();
  }

  private _sync(): void {
    if (this.self) this.value = this;
    if (!this.key) return;
    const meta = new IronMeta({ type: this.type, key: this.key });
    // Una lectura nunca escribe: así cambiar `key` no copia el valor leído.
    if (!this._provided) this._setValue(meta.value);
    else if (meta.value !== this._value) meta.value = this._value;
  }

  private _setValue(value: unknown): void {
    if (value === this._value) return;
    this._value = value;
    this.dispatchEvent(new CustomEvent('value-changed', { detail: { value } }));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'iron-meta': IronMetaElement;
  }
}

if (!customElements.get('iron-meta')) customElements.define('iron-meta', IronMetaElement);
