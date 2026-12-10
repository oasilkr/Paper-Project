/**
 * `app-storage-behavior` sobre Lit: base de los elementos que guardan `data`
 * en algún almacén (localStorage, IndexedDB…).
 *
 * Comportamiento tomado de `@polymer/app-storage` 3.x.
 * Valores originales: Copyright (c) 2016 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { notify } from '../iron-behaviors/element-link.js';

/** Lo que ofrece quien usa el comportamiento. */
export interface AppStorage {
  /** Lo guardado. Asignarlo lo guarda; evento `data-changed`. */
  data: unknown;
  /** Hace las operaciones de una en una, cada una tras la anterior. */
  sequentialTransactions: boolean;
  /** Escribe en la consola lo que hace. */
  log: boolean;
  /** `true` mientras no hay dónde guardar (por ejemplo, sin clave). */
  readonly isNew: boolean;
  /** Se cumple cuando acaban las operaciones pendientes. */
  readonly transactionsComplete: Promise<unknown>;
  /** Valor de `data` cuando no hay nada guardado. */
  readonly zeroValue: unknown;
  /** Guarda `data` ya, aunque sea nuevo (con `key`, en esa clave). */
  saveValue(key?: string | null): Promise<void>;
  /** Deja el elemento como nuevo, sin tocar lo guardado. */
  reset(): void;
  /** Borra lo guardado. */
  destroy(): Promise<void>;
  /** Carga lo guardado en `data`, o guarda `data` si no había nada. */
  initializeStoredValue(): Promise<void>;
  /** Lee del almacén lo que hay en una ruta (`data`, `data.nombre`). */
  getStoredValue(path: string): Promise<unknown>;
  /** Escribe en el almacén. */
  setStoredValue(path: string, value: unknown): Promise<unknown>;
  /** Cambia `data` con lo que llega del almacén, sin volver a guardarlo. */
  syncToMemory(operation: () => void): void;
  /** `true` con `null`, `undefined`, `[]` o `{}`. */
  valueIsEmpty(value: unknown): boolean;
  /** Prepara el valor guardado; no se repite mientras está en marcha. */
  _initializeStoredValue(): Promise<unknown> | null;
  /** Pone una operación en la cola. */
  _enqueueTransaction(transaction: () => unknown): Promise<unknown>;
  _log(...args: unknown[]): void;
}

type Constructor<T> = abstract new (...args: any[]) => T;

/** El valor de una ruta con puntos dentro de un objeto: `data.lista.0`. */
export function getPath(root: unknown, path: string): unknown {
  let value = root;
  for (const part of path.split('.').filter(Boolean)) {
    if (value === null || value === undefined) return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  return value;
}

/**
 * Añade el comportamiento a cualquier elemento. Quien lo usa redefine
 * `isNew`, `zeroValue`, `getStoredValue`, `setStoredValue`, `saveValue`,
 * `reset` y `destroy`, y llama a `_initializeStoredValue()` al estar listo.
 *
 * Como Lit no ve los cambios dentro de un objeto, para guardar un cambio se
 * asigna un objeto nuevo a `data`.
 */
export function AppStorageMixin<T extends Constructor<HTMLElement>>(Base: T): T & Constructor<AppStorage> {
  const Parent = Base as unknown as new (...args: any[]) => HTMLElement;
  class Storage extends Parent implements AppStorage {
    sequentialTransactions = false;
    log = false;
    _data: unknown;
    _initialized = false;
    _syncingToMemory = false;
    _initializingStoredValue: Promise<void> | null = null;
    _initializeAgain = false;
    _transactionQueueAdvances: Promise<unknown> = Promise.resolve();

    constructor(...args: any[]) {
      super(...args);
      this._data = this.zeroValue;
    }

    get data(): unknown {
      return this._data;
    }

    set data(value: unknown) {
      if (value === this._data) return;
      this._data = value;
      notify(this, 'data-changed', value);
      this._dataChanged();
    }

    get isNew(): boolean {
      return true;
    }

    get transactionsComplete(): Promise<unknown> {
      return this._transactionQueueAdvances;
    }

    get zeroValue(): unknown {
      return undefined;
    }

    saveValue(_key?: string | null): Promise<void> {
      return Promise.resolve();
    }

    reset(): void {}

    destroy(): Promise<void> {
      this.data = this.zeroValue;
      return this.saveValue();
    }

    initializeStoredValue(): Promise<void> {
      if (this.isNew) return Promise.resolve();
      return this.getStoredValue('data').then(async (data) => {
        this._log('Valor guardado:', data, this.data);
        if (data === null || data === undefined) await this.setStoredValue('data', this.data ?? this.zeroValue);
        else this.syncToMemory(() => (this.data = data));
      });
    }

    getStoredValue(_path: string): Promise<unknown> {
      return Promise.resolve();
    }

    setStoredValue(_path: string, value: unknown): Promise<unknown> {
      return Promise.resolve(value);
    }

    syncToMemory(operation: () => void): void {
      if (this._syncingToMemory) return;
      this._syncingToMemory = true;
      try {
        operation.call(this);
      } finally {
        this._syncingToMemory = false;
      }
    }

    valueIsEmpty(value: unknown): boolean {
      if (Array.isArray(value)) return value.length === 0;
      if (value !== null && typeof value === 'object') return Object.keys(value).length === 0;
      return value === null || value === undefined;
    }

    _initializeStoredValue(): Promise<unknown> | null {
      if (this._initializingStoredValue) {
        // Cambió la clave a medias: se repite al acabar (el original no lo hacía).
        this._initializeAgain = true;
        return null;
      }
      const initializing = (this._initializingStoredValue = this.initializeStoredValue()
        .then(() => {
          this._initialized = true;
        })
        .catch((error: unknown) => this._error('No se pudo preparar el valor guardado.', error))
        .finally(() => {
          this._initializingStoredValue = null;
          if (!this._initializeAgain) return;
          this._initializeAgain = false;
          void this._initializeStoredValue();
        }));
      return this._enqueueTransaction(() => initializing);
    }

    _enqueueTransaction(transaction: () => unknown): Promise<unknown> {
      let step = transaction;
      if (!this.sequentialTransactions) {
        const result = transaction.call(this);
        step = () => result;
      }
      return (this._transactionQueueAdvances = this._transactionQueueAdvances
        .then(step)
        .catch((error: unknown) => this._error('Falló una operación de la cola.', error)));
    }

    _dataChanged(): void {
      if (this.isNew || this._syncingToMemory || !this._initialized) return;
      const value = this._data;
      void this._enqueueTransaction(() => {
        this._log('Guardando data:', value);
        return this.setStoredValue('data', value);
      });
    }

    _log(...args: unknown[]): void {
      if (this.log) console.log(...args);
    }

    _error(...args: unknown[]): void {
      if (this.log) console.error(...args);
    }
  }
  return Storage as unknown as T & Constructor<AppStorage>;
}
