/**
 * `iron-localstorage` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/iron-localstorage` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, type PropertyDeclarations, type PropertyValues } from 'lit';

type Control = HTMLElement & Record<string, unknown>;

/**
 * Guarda un valor en `localStorage` y lo carga al entrar.
 *
 *     <iron-localstorage name="preferencias"></iron-localstorage>
 *
 * Atributos: `name` (la clave), `use-raw` (sin JSON), `auto-save-disabled`
 * (solo guarda con `save()`). Propiedad `value`: al cambiarla se guarda sola;
 * `null` borra la clave. Como Lit no ve los cambios dentro de un objeto, tras
 * modificarlo hay que volver a asignarlo o llamar a `save()`.
 *
 * Añadido propio, sin script: `for="id"` guarda lo que se escribe o elige en
 * ese control y lo devuelve al volver a la página. La propiedad se adivina
 * (`checked` en casillas e interruptores, `selected` en listas y pestañas,
 * `value` en lo demás) o se indica con `property`.
 *
 * Si otra pestaña cambia la clave, se vuelve a cargar.
 *
 * Eventos: `value-changed` (`detail.value`), `iron-localstorage-load` y
 * `iron-localstorage-load-empty` (`detail.externalChange`, burbujean),
 * `error-message-changed`.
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

  declare name: string;
  declare useRaw: boolean;
  declare autoSaveDisabled: boolean;
  declare errorMessage: string | undefined;
  declare for: string | undefined;
  declare property: string | undefined;

  private _value: unknown;
  private _loaded = false;
  private _loading = false;
  private _saveTask = 0;
  private _control: Control | null = null;
  private _controlProperty = 'value';

  constructor() {
    super();
    this.name = '';
    this.useRaw = false;
    this.autoSaveDisabled = false;
  }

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
    this._bindControl();
    if (this.for && !this._control && document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this._bindControl(true), { once: true });
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener('storage', this._onStorage);
    this._unbindControl();
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('name') || changed.has('useRaw')) this.reload();
    if (changed.has('for') || changed.has('property')) this._bindControl(true);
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
    const type = raw === null ? 'iron-localstorage-load-empty' : 'iron-localstorage-load';
    this.dispatchEvent(new CustomEvent(type, { detail: { externalChange }, bubbles: true, composed: true }));
  }

  private _setError(message: string): void {
    this.errorMessage = message;
    this.dispatchEvent(new CustomEvent('error-message-changed', { detail: { value: message } }));
  }

  private readonly _onStorage = (event: StorageEvent): void => {
    if (event.key === this.name) this._load(true);
  };

  private _bindControl(force = false): void {
    if (!this.isConnected || (!force && this._control)) return;
    this._unbindControl();
    if (!this.for) return;
    const root = this.getRootNode() as Document | ShadowRoot;
    const control = (root.getElementById?.(this.for) ?? null) as Control | null;
    if (!control) return;
    this._control = control;
    this._controlProperty = this.property || guessProperty(control);
    for (const type of eventsFor(this._controlProperty)) control.addEventListener(type, this._fromControl);
    if (this._loaded && this._value !== null && this._value !== undefined) this._toControl();
  }

  private _unbindControl(): void {
    if (!this._control) return;
    for (const type of eventsFor(this._controlProperty)) this._control.removeEventListener(type, this._fromControl);
    this._control = null;
  }

  private readonly _fromControl = (): void => {
    const next = this._control?.[this._controlProperty];
    if (next === this._value) return;
    this.value = next ?? null;
  };

  private _toControl(): void {
    const control = this._control;
    if (!control || this._value === null || this._value === undefined) return;
    if (control[this._controlProperty] !== this._value) control[this._controlProperty] = this._value;
  }
}

function guessProperty(control: Control): string {
  if (typeof control['checked'] === 'boolean') return 'checked';
  if ('selected' in control && 'items' in control) return 'selected';
  return 'value';
}

const eventsFor = (property: string): string[] => [`${property}-changed`, 'change', 'input'];

declare global {
  interface HTMLElementTagNameMap {
    'iron-localstorage': IronLocalstorage;
  }
}

if (!customElements.get('iron-localstorage')) customElements.define('iron-localstorage', IronLocalstorage);
