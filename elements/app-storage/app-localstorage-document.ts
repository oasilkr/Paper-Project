/**
 * `app-localstorage-document` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/app-storage` 3.x.
 * Valores originales: Copyright (c) 2016 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { ElementLink } from '../iron-behaviors/element-link.js';
import { notify } from '../iron-behaviors/element-link.js';
import { AppStorageMixin, getPath } from './app-storage-behavior.js';

/**
 * Guarda `data` en `localStorage` (o `sessionStorage` con `session-only`) bajo
 * la clave `key`, como JSON. Al ponerle clave carga lo guardado; si no había
 * nada, guarda lo que tenga `data`. Asignar `data` lo guarda.
 *
 *     <app-localstorage-document key="preferencias" data='{"tema": "claro"}'></app-localstorage-document>
 *
 * El atributo `data` (JSON) es el valor inicial si no hay nada guardado. Como
 * Lit no ve los cambios dentro de un objeto, para guardar se asigna uno nuevo.
 *
 * Los cambios de otras pestañas y de otros documentos con la misma clave en
 * esta página llegan solos.
 *
 * Eventos: `data-changed` (cambia lo guardado; `detail.value`), `key-changed`
 * (cambia la clave; `detail.value`). Evento interno: `app-local-storage-changed` (en
 * la ventana, para los otros documentos con la misma clave). No se ve.
 */
export class AppLocalstorageDocument extends AppStorageMixin(LitElement) {
  static override styles = css`
    :host {
      display: none !important;
    }
  `;

  static override properties: PropertyDeclarations = {
    key: { type: String, noAccessor: true },
    sessionOnly: { type: Boolean, attribute: 'session-only', noAccessor: true },
    data: { type: Object, noAccessor: true },
    log: { type: Boolean, noAccessor: true },
    sequentialTransactions: { type: Boolean, attribute: 'sequential-transactions', noAccessor: true },
    for: { type: String },
    property: { type: String },
  };

  /** El `id` de un control: guarda lo que se escribe o se elige, y lo devuelve al volver. */
  declare for: string | null | undefined;
  /** Qué propiedad del control se guarda. Sin él se adivina: `checked`, `selected`, `items` o `value`. */
  declare property: string | null | undefined;

  private _key: string | null = null;
  private _sessionOnly = false;
  private _ready = false;
  private readonly _link = new ElementLink(
    this,
    (value) => {
      if (value !== this.data) this.data = value;
    },
    () => this._toControl(),
  );

  constructor() {
    super();
    this.addEventListener('data-changed', () => this._toControl());
  }

  /** Con qué nombre se guarda. Sin clave no se guarda nada. */
  get key(): string | null {
    return this._key;
  }

  set key(value: string | null) {
    const next = value ?? null;
    if (next === this._key) return;
    this._key = next;
    notify(this, 'key-changed', next);
    this._storageSourceChanged();
  }

  /** Guarda solo hasta cerrar la pestaña. */
  get sessionOnly(): boolean {
    return this._sessionOnly;
  }

  set sessionOnly(value: boolean) {
    if (Boolean(value) === this._sessionOnly) return;
    this._sessionOnly = Boolean(value);
    this._storageSourceChanged();
  }

  /** `localStorage`, o `sessionStorage` con `session-only`. */
  get storage(): Storage {
    return this._sessionOnly ? sessionStorage : localStorage;
  }

  /** `true` mientras no tiene clave. */
  override get isNew(): boolean {
    return !this._key;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener('storage', this._onStorage);
    if (sameOrigin(window.top)) window.top!.addEventListener('app-local-storage-changed', this._onLocalStorageChanged);
    this._ready = true;
    this._storageSourceChanged();
    this._connectLink();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener('storage', this._onStorage);
    if (sameOrigin(window.top)) window.top!.removeEventListener('app-local-storage-changed', this._onLocalStorageChanged);
    this._link.disconnect();
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('for') || changed.has('property')) this._connectLink();
  }

  override render() {
    return nothing;
  }

  /** Guarda ahora. Con una clave, la adopta. */
  override saveValue(key?: string | null): Promise<void> {
    try {
      this._setStorageValue(key ?? this._key, this.data);
    } catch (error) {
      return Promise.reject(error);
    }
    if (key) this.key = key;
    return Promise.resolve();
  }

  /** Quita la clave, sin borrar lo guardado. */
  override reset(): void {
    this.key = null;
  }

  /** Borra lo guardado y quita la clave. */
  override destroy(): Promise<void> {
    try {
      if (this._key) this.storage.removeItem(this._key);
      this.reset();
    } catch (error) {
      return Promise.reject(error);
    }
    return Promise.resolve();
  }

  /** Lee lo guardado: `data`, o una parte, como `data.nombre`. */
  override getStoredValue(path: string): Promise<unknown> {
    let value: unknown;
    if (this._key !== null) {
      try {
        const stored = this._parseValueFromStorage();
        value = stored === null || stored === undefined ? undefined : getPath({ data: stored }, path);
      } catch (error) {
        return Promise.reject(error);
      }
    }
    return Promise.resolve(value);
  }

  /** Guarda `data` y avisa a los que tengan la misma clave. */
  override setStoredValue(_path: string, value: unknown): Promise<unknown> {
    if (this._key !== null) {
      try {
        this._setStorageValue(this._key, this.data);
      } catch (error) {
        return Promise.reject(error);
      }
      if (sameOrigin(window.top)) {
        window.top!.dispatchEvent(new CustomEvent('app-local-storage-changed', { detail: this }));
      }
    }
    return Promise.resolve(value);
  }

  private _storageSourceChanged(): void {
    if (this._ready) void this._initializeStoredValue();
  }

  private _connectLink(): void {
    if (this._link.connect(this.for, this.property)) this._toControl();
  }

  private _toControl(): void {
    if (this.data !== undefined && this.data !== null) this._link.value = this.data;
  }

  private readonly _onStorage = (event: StorageEvent): void => {
    if (event.key !== this._key || event.storageArea !== this.storage) return;
    this.syncToMemory(() => (this.data = this._parseValueFromStorage()));
  };

  private readonly _onLocalStorageChanged = (event: Event): void => {
    const other = (event as CustomEvent<AppLocalstorageDocument>).detail;
    if (other === this || other.key !== this._key || other.storage !== this.storage) return;
    this.syncToMemory(() => (this.data = other.data));
  };

  private _parseValueFromStorage(): unknown {
    try {
      return JSON.parse(this.storage.getItem(this._key ?? '') ?? 'null');
    } catch {
      console.error('No se pudo leer el valor guardado en', this._key);
      return undefined;
    }
  }

  private _setStorageValue(key: string | null, value: unknown): void {
    if (key === null) return;
    this.storage.setItem(key, JSON.stringify(value === undefined ? null : value));
  }
}

function sameOrigin(other: Window | null): boolean {
  try {
    return !!other && location.host === other.location.host;
  } catch {
    return false;
  }
}

customElements.define('app-localstorage-document', AppLocalstorageDocument);

declare global {
  interface HTMLElementTagNameMap {
    'app-localstorage-document': AppLocalstorageDocument;
  }
}
