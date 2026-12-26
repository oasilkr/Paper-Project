/**
 * `app-indexeddb-mirror` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/app-storage` 3.x.
 * Valores originales: Copyright (c) 2016 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { AppNetworkStatusMixin } from './app-network-status-behavior.js';
import { ElementLink, dataProperty } from '../iron-behaviors/element-link.js';
import { notify } from '../iron-behaviors/element-link.js';
import { AppStorageMixin } from './app-storage-behavior.js';

// La misma base de datos que el original: los datos guardados sirven igual.
const DB_NAME = 'app-mirror';
const DB_VERSION = 2;
const STORE = 'mirrored_data';
const INTERNAL = 'internal';

let opening: Promise<IDBDatabase> | null = null;

/** `true` si el navegador tiene IndexedDB. */
export const supportsMirroring = typeof indexedDB !== 'undefined';

function openDb(): Promise<IDBDatabase> {
  return (opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (event) => {
      const db = request.result;
      if (event.oldVersion < 1) db.createObjectStore(STORE);
      if (event.oldVersion < 2) db.createObjectStore(INTERNAL);
    };
    request.onsuccess = () => {
      const db = request.result;
      // Otra pestaña con una versión nueva: se cierra para no bloquearla.
      db.onversionchange = () => {
        db.close();
        opening = null;
      };
      resolve(db);
    };
    request.onerror = () => {
      opening = null;
      reject(request.error);
    };
  }));
}

async function operate<R>(store: string, mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<R>): Promise<R | undefined> {
  if (!supportsMirroring) return undefined;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(store, mode);
    const request = run(transaction.objectStore(store));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error);
  });
}

/** Lo guardado en una clave. */
export const getMirrored = (key: string) => operate(STORE, 'readonly', (store) => store.get(key));
/** Guarda un valor (clonable) en una clave. */
export const setMirrored = (key: string, value: unknown) => operate(STORE, 'readwrite', (store) => store.put(value ?? null, key));

let validating: Promise<unknown> = Promise.resolve();

/** Si la sesión cambió, borra todo lo guardado y apunta la nueva. */
export function validateSession(session: string | null | undefined): Promise<unknown> {
  if (session === undefined || session === null) return Promise.resolve();
  validating = validating.then(async () => {
    const current = await operate(INTERNAL, 'readonly', (store) => store.get('session'));
    if (session === current) return;
    if (current !== undefined && current !== null) await operate(STORE, 'readwrite', (store) => store.clear());
    await operate(INTERNAL, 'readwrite', (store) => store.put(session, 'session'));
  });
  return validating;
}

/**
 * Copia sin conexión de datos que llegan de la red. Con conexión,
 * `persistedData` es `data` y cada cambio se guarda en IndexedDB; sin
 * conexión, `persistedData` es la última copia guardada (solo lectura),
 * también al volver a abrir la página.
 *
 *     <iron-ajax id="gatos" url="/api/gatos" handle-as="json" auto></iron-ajax>
 *     <app-indexeddb-mirror key="gatos" from="gatos" for="lista"></app-indexeddb-mirror>
 *     <iron-list id="lista">…</iron-list>
 *
 * El original hacía el trabajo en un Worker; aquí va en la página: IndexedDB
 * ya es asíncrono. Usa la misma base de datos (`app-mirror`).
 *
 * Eventos: `data-changed` (llegan datos nuevos; `detail.value`),
 * `persisted-data-changed` (cambia lo que se puede enseñar; `detail.value`),
 * `online-changed` (se va o vuelve la conexión; `detail.value`). No se ve.
 */
export class AppIndexeddbMirror extends AppStorageMixin(AppNetworkStatusMixin(LitElement)) {
  static override styles = css`
    :host {
      display: none !important;
    }
  `;

  static override properties: PropertyDeclarations = {
    key: { type: String, noAccessor: true },
    session: { type: String, noAccessor: true },
    data: { attribute: false, noAccessor: true },
    log: { type: Boolean, noAccessor: true },
    sequentialTransactions: { type: Boolean, attribute: 'sequential-transactions', noAccessor: true },
    from: { type: String },
    fromProperty: { type: String, attribute: 'from-property' },
    for: { type: String },
    forProperty: { type: String, attribute: 'for-property' },
  };

  /** El `id` de quien trae los datos, como un `iron-ajax`. */
  declare from: string | null | undefined;
  /** De qué propiedad suya se toman. Sin él se adivina: lo que responde un `iron-ajax`, lo que ordena un `iron-sort`… */
  declare fromProperty: string | null | undefined;
  /** El `id` de quien los enseña, como un `iron-list`. */
  declare for: string | null | undefined;
  /** En qué propiedad suya se ponen. Sin él, en `items`. */
  declare forProperty: string | null | undefined;

  private _key = 'app-mirror-default-key';
  private _session: string | null | undefined;
  private _persistedData: unknown;
  private _ready = false;
  private readonly _source = new ElementLink(this, (value) => (this.data = value));
  private readonly _target = new ElementLink(this, () => {}, () => this._toTarget());

  constructor() {
    super();
    this.addEventListener('data-changed', () => this._updatePersistedData());
  }

  /** El nombre de la copia. Cada una necesita el suyo. */
  get key(): string {
    return this._key;
  }

  set key(value: string) {
    const next = value ?? 'app-mirror-default-key';
    if (next === this._key) return;
    this._key = next;
    this._updatePersistedData();
  }

  /** De quién son los datos. Al cambiar se borran todas las copias, para que no pasen de una persona a otra. */
  get session(): string | null | undefined {
    return this._session;
  }

  set session(value: string | null | undefined) {
    if (value === this._session) return;
    this._session = value;
    this._updatePersistedData();
  }

  /** `data` con conexión; sin ella, la copia guardada. Solo lectura. */
  get persistedData(): unknown {
    return this._persistedData;
  }

  /** `true` si se puede guardar (hay IndexedDB). */
  get supportsMirroring(): boolean {
    return supportsMirroring;
  }

  /** Siempre `false`: el espejo tiene clave desde el principio. */
  override get isNew(): boolean {
    return false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._ready = true;
    void this._initializeStoredValue();
    this._connectLinks();
    this._updatePersistedData();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._source.disconnect();
    this._target.disconnect();
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('from') || changed.has('fromProperty') || changed.has('for') || changed.has('forProperty')) {
      this._connectLinks();
    }
  }

  override render() {
    return nothing;
  }

  /** Borra la copia. */
  override destroy(): Promise<void> {
    return setMirrored(this._key, null).then(() => undefined);
  }

  /** Guarda la copia, si hay conexión. */
  override setStoredValue(_path: string, value: unknown): Promise<unknown> {
    if (this.online) return setMirrored(this._key, this.data);
    return Promise.resolve(value);
  }

  /** Lee la copia. */
  override getStoredValue(): Promise<unknown> {
    return getMirrored(this._key);
  }

  /** Aquí no hace nada: la copia se lee al irse la conexión. */
  override initializeStoredValue(): Promise<void> {
    return Promise.resolve();
  }

  override _onlineChanged(): void {
    this._updatePersistedData();
  }

  private _connectLinks(): void {
    if (this._source.connect(this.from, this.fromProperty, dataProperty)) {
      const value = this._source.value;
      if (value !== undefined) this.data = value;
    }
    if (this._target.connect(this.for, this.forProperty, () => 'items')) this._toTarget();
  }

  private _updatePersistedData(): void {
    if (!this._ready) return;
    const session = this._session;
    void this._enqueueTransaction(() => validateSession(session));
    if (this.online) {
      this._setPersistedData(this.data);
      return;
    }
    const key = this._key;
    void this._enqueueTransaction(() =>
      this.getStoredValue().then((value) => {
        if (this.online || !supportsMirroring || key !== this._key) return;
        this._setPersistedData(value);
      }),
    );
  }

  private _setPersistedData(value: unknown): void {
    if (value === this._persistedData) return;
    this._persistedData = value;
    notify(this, 'persisted-data-changed', value);
    this._toTarget();
  }

  private _toTarget(): void {
    if (this._target.element && this._persistedData !== undefined) this._target.value = this._persistedData ?? [];
  }
}

customElements.define('app-indexeddb-mirror', AppIndexeddbMirror);

declare global {
  interface HTMLElementTagNameMap {
    'app-indexeddb-mirror': AppIndexeddbMirror;
  }
}
