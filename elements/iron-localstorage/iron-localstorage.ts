/**
 * `iron-localstorage` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/iron-localstorage` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, type PropertyDeclarations, type PropertyValues } from 'lit';
import { ElementLink } from '../iron-behaviors/element-link.js';

/**
 * Guarda un valor en `localStorage` y lo carga al entrar.
 *
 *     <iron-localstorage name="preferencias"></iron-localstorage>
 *
 * Como Lit no ve los cambios dentro de un objeto, tras modificarlo hay que
 * volver a asignarlo o llamar a `save()`. Si otra pestaña cambia la clave, se
 * vuelve a cargar.
 *
 * Añadido propio, sin script: con `for`, guarda lo que se escribe o elige en
 * ese control y lo devuelve al volver a la página.
 *
 * Eventos: `value-changed` (cambia `value`; `detail.value`),
 * `iron-localstorage-load` (ha leído lo guardado; `detail.externalChange` dice
 * si lo cambió otra pestaña), `iron-localstorage-load-empty` (no había nada
 * guardado) y `error-message-changed` (cambia `errorMessage`; `detail.value`).
 */
export class IronLocalstorage extends LitElement {
  static override styles = css`
    :host {
      display: none !important;
    }
  `;

  static override properties: PropertyDeclarations = {
    name: { type: String },
    useRaw: { type: Boolean, attribute: 'use-raw' },
    autoSaveDisabled: { type: Boolean, attribute: 'auto-save-disabled' },
    errorMessage: { type: String, attribute: false },
    for: { type: String },
    property: { type: String },
  };

  /** La clave con la que se guarda. */
  declare name: string;
  /** Guarda el texto tal cual, sin pasarlo a JSON. */
  declare useRaw: boolean;
  /** No guarda sola: hay que llamar a `save()`. */
  declare autoSaveDisabled: boolean;
  /** Por qué no se pudo leer o guardar. */
  declare errorMessage: string | undefined;
  /** El `id` del control cuyo valor se guarda y se devuelve. */
  declare for: string | undefined;
  /** Qué propiedad del control. Sin ella, `checked`, `selected` o `value`, según cuál tenga. */
  declare property: string | undefined;

  private _value: unknown;
  private _loaded = false;
  private _loading = false;
  private _saveTask = 0;
  private readonly _link = new ElementLink(
    this,
    (value) => {
      if (value !== this._value) this.value = value ?? null;
    },
    () => this._toControl(),
  );

  constructor() {
    super();
    this.name = '';
    this.useRaw = false;
    this.autoSaveDisabled = false;
  }

  /** Lo guardado. Al cambiarlo se guarda solo; `null` borra la clave. */
  get value(): unknown {
    return this._value;
  }

  set value(value: unknown) {
    this._value = value;
    this.dispatchEvent(new CustomEvent('value-changed', { detail: { value } }));
    if (!this._loading) {
      this._toControl();
      this._trySave();
    }
  }

  override connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener('storage', this._onStorage);
    this._connectLink();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener('storage', this._onStorage);
    this._link.disconnect();
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('name') || changed.has('useRaw')) this.reload();
    if (changed.has('for') || changed.has('property')) this._connectLink();
    if (changed.has('autoSaveDisabled') && changed.get('autoSaveDisabled') !== undefined) this._trySave();
  }

  /** Vuelve a leer la clave, p. ej. si se cambió `localStorage` desde script. */
  reload(): void {
    this._loaded = false;
    this._load(false);
  }

  /** Guarda ahora. `null` o `undefined` borran la clave. */
  save(): void {
    cancelAnimationFrame(this._saveTask);
    this._saveTask = 0;
    try {
      if (this._value === null || this._value === undefined) localStorage.removeItem(this.name);
      else localStorage.setItem(this.name, this.useRaw ? String(this._value) : JSON.stringify(this._value));
    } catch (error) {
      // Navegación privada o almacenamiento lleno.
      this._setError((error as Error).message);
    }
  }

  private _trySave(): void {
    if (!this._loaded || this.autoSaveDisabled || this._saveTask) return;
    // Varios cambios seguidos se guardan una sola vez.
    this._saveTask = requestAnimationFrame(() => {
      this._saveTask = 0;
      this.save();
    });
  }

  private _load(externalChange: boolean): void {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(this.name);
    } catch (error) {
      this._setError((error as Error).message);
    }
    let value: unknown = raw;
    if (raw !== null && !this.useRaw) {
      try {
        value = JSON.parse(raw);
      } catch {
        this._setError('No se pudo leer el valor guardado');
        value = null;
      }
    }
    this._loaded = true;
    this._loading = true;
    this.value = value;
    this._loading = false;
    if (value !== null) this._toControl();
    this.dispatchEvent(new CustomEvent(raw === null ? 'iron-localstorage-load-empty' : 'iron-localstorage-load', { detail: { externalChange }, bubbles: true, composed: true }));
  }

  private _setError(message: string): void {
    this.errorMessage = message;
    this.dispatchEvent(new CustomEvent('error-message-changed', { detail: { value: message } }));
  }

  private readonly _onStorage = (event: StorageEvent): void => {
    if (event.key === this.name) this._load(true);
  };

  private _connectLink(): void {
    if (this._link.connect(this.for, this.property) && this._loaded) this._toControl();
  }

  private _toControl(): void {
    if (this._value !== null && this._value !== undefined) this._link.value = this._value;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'iron-localstorage': IronLocalstorage;
  }
}

if (!customElements.get('iron-localstorage')) customElements.define('iron-localstorage', IronLocalstorage);
