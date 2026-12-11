/**
 * `iron-cache-adapters`: almacenamientos persistentes (nivel 2) para
 * `iron-cache-core`. Propio de Paper: no hay original en Polymer. Sin
 * dependencias: Web Storage (`localStorage`, `sessionStorage`), IndexedDB y
 * un `Map` (de ejemplo, para pruebas o para compartir entre cachés).
 *
 *     new CacheCore({ store: webStorageStore({ namespace: 'mi-app' }), version: 3 });
 *     new CacheCore({ store: indexedDbStore({ namespace: 'catalogo' }) });
 *
 * Cada almacenamiento usa solo su espacio de nombres: `clear()` nunca borra
 * lo ajeno. Para Redis, archivos u otro, basta con cumplir `CacheStore`
 * (`get`, `set`, `delete`, `clear` y, si se puede, `keys`), con
 * `cacheJsonCodec` para pasar los registros a texto:
 *
 *     const redisStore = (client, prefix = 'cache:'): CacheStore => ({
 *       get: async (key) => {
 *         const text = await client.get(prefix + key);
 *         return text === null ? undefined : cacheJsonCodec.decode(text);
 *       },
 *       set: async (key, record) => void (await client.set(prefix + key, cacheJsonCodec.encode(record))),
 *       delete: async (key) => void (await client.del(prefix + key)),
 *       clear: async () => {
 *         for await (const key of client.scanIterator({ MATCH: `${prefix}*` })) await client.del(key);
 *       },
 *     });
 */
import type { CacheRecord, CacheStore } from '../iron-cache-core/iron-cache-core.js';

/** Pasa registros a texto y de vuelta. Uno propio puede, por ejemplo, cifrar. */
export interface CacheCodec {
  encode(record: CacheRecord): string;
  decode(text: string): CacheRecord;
}

/* ---------- Códec JSON ---------- */

const TAG = '$t';

const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  if (value === null || typeof value !== 'object') return false;
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
};

/**
 * A JSON con marcas para lo que JSON pierde. Las marcas son objetos con la
 * clave `$t`; las claves propias que empiezan por `$` llevan otro `$` delante,
 * así que ningún dato puede hacerse pasar por una marca.
 */
function toPlain(value: unknown, seen: Set<object>): unknown {
  switch (typeof value) {
    case 'string':
    case 'boolean':
      return value;
    case 'number':
      if (Number.isNaN(value)) return { [TAG]: 'NaN' };
      if (value === Infinity) return { [TAG]: 'Infinity' };
      if (value === -Infinity) return { [TAG]: '-Infinity' };
      if (Object.is(value, -0)) return { [TAG]: '-0' };
      return value;
    case 'bigint':
      return { [TAG]: 'BigInt', v: value.toString() };
    case 'undefined':
      return { [TAG]: 'undefined' };
    case 'object': {
      if (value === null) return null;
      if (seen.has(value)) throw new TypeError('iron-cache: no se puede guardar un valor que se contiene a sí mismo');
      seen.add(value);
      try {
        if (Array.isArray(value)) return Array.from(value, (item) => toPlain(item, seen));
        if (value instanceof Date) return { [TAG]: 'Date', v: Number.isNaN(value.getTime()) ? null : value.toISOString() };
        if (value instanceof Map) return { [TAG]: 'Map', v: [...value].map(([k, v]) => [toPlain(k, seen), toPlain(v, seen)]) };
        if (value instanceof Set) return { [TAG]: 'Set', v: [...value].map((item) => toPlain(item, seen)) };
        if (isPlainObject(value)) {
          const out: Record<string, unknown> = {};
          for (const name of Object.keys(value)) {
            // `__proto__` como clave propia no se guarda: al leerlo podría cambiar el prototipo de algo.
            if (name === '__proto__') continue;
            out[name.startsWith('$') ? `$${name}` : name] = toPlain(value[name], seen);
          }
          return out;
        }
        throw new TypeError(`iron-cache: no se puede guardar ${Object.prototype.toString.call(value)} como texto`);
      } finally {
        seen.delete(value);
      }
    }
    default:
      throw new TypeError(`iron-cache: no se puede guardar un valor de tipo ${typeof value} como texto`);
  }
}

/** Deshace `toPlain` sobre lo que dio `JSON.parse` (sin reviver: un reviver borra lo que vuelve `undefined`). */
function fromPlain(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(fromPlain);
  if (!isPlainObject(value)) return value;
  if (Object.prototype.hasOwnProperty.call(value, TAG)) {
    const v = value['v'];
    switch (value[TAG]) {
      case 'NaN':
        return NaN;
      case 'Infinity':
        return Infinity;
      case '-Infinity':
        return -Infinity;
      case '-0':
        return -0;
      case 'undefined':
        return undefined;
      case 'BigInt':
        if (typeof v === 'string' && /^-?\d+$/.test(v)) return BigInt(v);
        break;
      case 'Date':
        if (v === null || typeof v === 'string') return new Date(v === null ? NaN : v);
        break;
      case 'Map':
        if (Array.isArray(v) && v.every((pair) => Array.isArray(pair) && pair.length === 2)) {
          return new Map((v as Array<[unknown, unknown]>).map(([key, item]) => [fromPlain(key), fromPlain(item)]));
        }
        break;
      case 'Set':
        if (Array.isArray(v)) return new Set(v.map(fromPlain));
        break;
    }
    throw new TypeError(`iron-cache: marca desconocida o dañada (${String(value[TAG])}) en el almacenamiento`);
  }
  const out: Record<string, unknown> = {};
  for (const name of Object.keys(value)) {
    // Las claves propias que empiezan por `$` llevan otro delante; `__proto__` nunca se crea (cambiaría el prototipo).
    const own = name.startsWith('$') ? name.slice(1) : name;
    if (own === '__proto__') continue;
    out[own] = fromPlain(value[name]);
  }
  return out;
}

/**
 * JSON que conserva fechas, `Map`, `Set`, `BigInt`, `undefined`, `NaN`,
 * `±Infinity` y `-0`. Rechaza funciones, símbolos e instancias de clases (no
 * se podrían devolver tal cual) y nunca crea claves `__proto__`.
 */
export const cacheJsonCodec: CacheCodec = {
  encode: (record) => JSON.stringify(toPlain(record, new Set())),
  decode: (text) => fromPlain(JSON.parse(text)) as CacheRecord,
};

/* ---------- Espacios de nombres ---------- */

function checkNamespace(namespace: string): string {
  if (!/^[\w.-]{1,64}$/.test(namespace)) {
    throw new TypeError(`iron-cache: espacio de nombres no válido «${namespace}» (hasta 64 letras, números, «_», «.» o «-»)`);
  }
  return namespace;
}

/* ---------- Web Storage ---------- */

export interface WebStorageStoreOptions {
  /** `localStorage` por defecto; también `sessionStorage` u otro `Storage`. */
  storage?: Storage | undefined;
  /** Espacio de nombres (`default`): las claves quedan como `iron-cache:<espacio>:<clave>`. */
  namespace?: string | undefined;
  codec?: CacheCodec | undefined;
  /** Oír lo que cambian otras pestañas (sí). */
  listen?: boolean | undefined;
}

const isQuotaError = (error: unknown): boolean =>
  error instanceof DOMException && (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED' || error.code === 22);

/**
 * Nivel 2 síncrono sobre Web Storage. Si el almacenamiento se llena, quita lo
 * más viejo de su espacio (una cuarta parte) y vuelve a intentarlo. Avisa a
 * la caché de lo que cambian otras pestañas (evento `storage`).
 */
export function webStorageStore(options: WebStorageStoreOptions = {}): CacheStore {
  const storage = options.storage ?? (globalThis as { localStorage?: Storage }).localStorage;
  if (!storage) throw new TypeError('iron-cache: no hay Web Storage en este entorno');
  const prefix = `iron-cache:${checkNamespace(options.namespace ?? 'default')}:`;
  const codec = options.codec ?? cacheJsonCodec;

  const ours = (): string[] => {
    const names: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const name = storage.key(i);
      if (name?.startsWith(prefix)) names.push(name);
    }
    return names;
  };

  /** Quita la cuarta parte más vieja de lo suyo (lo dañado, primero). */
  const free = (): boolean => {
    const records = ours().map((name) => {
      let created = -1;
      try {
        created = codec.decode(storage.getItem(name) ?? '').created;
      } catch {
        /* dañado: sale primero */
      }
      return { name, created };
    });
    if (!records.length) return false;
    records.sort((a, b) => a.created - b.created);
    for (const { name } of records.slice(0, Math.max(1, Math.ceil(records.length / 4)))) storage.removeItem(name);
    return true;
  };

  return {
    sync: true,
    get(key) {
      const text = storage.getItem(prefix + key);
      return text === null ? undefined : codec.decode(text);
    },
    set(key, record) {
      const text = codec.encode(record);
      for (let attempt = 0; ; attempt++) {
        try {
          storage.setItem(prefix + key, text);
          return;
        } catch (error) {
          if (!isQuotaError(error) || attempt >= 3 || !free()) throw error;
        }
      }
    },
    delete(key) {
      storage.removeItem(prefix + key);
    },
    clear() {
      for (const name of ours()) storage.removeItem(name);
    },
    keys() {
      return ours().map((name) => name.slice(prefix.length));
    },
    subscribe(listener) {
      if (options.listen === false || typeof window === 'undefined') return () => undefined;
      const onStorage = (event: StorageEvent) => {
        if (event.storageArea !== storage) return;
        if (event.key === null) listener(null);
        else if (event.key.startsWith(prefix)) listener(event.key.slice(prefix.length));
      };
      window.addEventListener('storage', onStorage);
      return () => window.removeEventListener('storage', onStorage);
    },
  };
}

/* ---------- IndexedDB ---------- */

export interface IndexedDbStoreOptions {
  /** Base de datos (`iron-cache`). */
  database?: string | undefined;
  /** Espacio de nombres (`default`). */
  namespace?: string | undefined;
  indexedDB?: IDBFactory | undefined;
  /** Avisar y oír a otras pestañas con `BroadcastChannel` (sí). */
  listen?: boolean | undefined;
}

const OBJECT_STORE = 'entries';

/**
 * Nivel 2 asíncrono sobre IndexedDB: guarda los valores tal cual (fechas,
 * `Map`, `Set`, búferes, `Blob`…), sin pasarlos a texto. Las claves son
 * `[espacio, clave]` en un solo almacén, así que vaciar un espacio no toca
 * los demás.
 */
export function indexedDbStore(options: IndexedDbStoreOptions = {}): CacheStore & { close(): void } {
  const factory = options.indexedDB ?? (globalThis as { indexedDB?: IDBFactory }).indexedDB;
  if (!factory) throw new TypeError('iron-cache: no hay IndexedDB en este entorno');
  const name = options.database ?? 'iron-cache';
  const namespace = checkNamespace(options.namespace ?? 'default');
  const listen = options.listen !== false && typeof BroadcastChannel !== 'undefined';
  let opening: Promise<IDBDatabase> | null = null;
  // El mismo canal avisa y oye: un canal no recibe sus propios mensajes.
  let channel: BroadcastChannel | null = null;
  const listeners = new Set<(key: string | null) => void>();

  const open = (): Promise<IDBDatabase> =>
    (opening ??= new Promise<IDBDatabase>((resolve, reject) => {
      const request = factory.open(name, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(OBJECT_STORE)) request.result.createObjectStore(OBJECT_STORE);
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          opening = null;
        };
        resolve(db);
      };
      request.onerror = () => {
        opening = null;
        reject(request.error ?? new DOMException('iron-cache: no se pudo abrir IndexedDB', 'UnknownError'));
      };
    }));

  const run = async <T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T> | void): Promise<T> => {
    const db = await open();
    return new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(OBJECT_STORE, mode);
      let request: IDBRequest<T> | void;
      try {
        request = work(transaction.objectStore(OBJECT_STORE));
      } catch (error) {
        transaction.abort();
        reject(error);
        return;
      }
      transaction.oncomplete = () => resolve(request ? request.result : (undefined as T));
      transaction.onerror = () => reject(transaction.error ?? request?.error);
      transaction.onabort = () => reject(transaction.error ?? new DOMException('iron-cache: transacción cancelada', 'AbortError'));
    });
  };

  const connect = (): BroadcastChannel | null => {
    if (!listen) return null;
    if (!channel) {
      channel = new BroadcastChannel(`iron-cache:${name}:${namespace}`);
      channel.onmessage = (event: MessageEvent<unknown>) => {
        const key = event.data;
        if (key === null || typeof key === 'string') for (const listener of [...listeners]) listener(key);
      };
    }
    return channel;
  };
  const post = (key: string | null) => connect()?.postMessage(key);
  const range = () => IDBKeyRange.bound([namespace], [namespace, []]);

  return {
    get: (key) => run<CacheRecord | undefined>('readonly', (store) => store.get([namespace, key]) as IDBRequest<CacheRecord | undefined>),
    set: (key, record) => run('readwrite', (store) => void store.put(record, [namespace, key])).then(() => post(key)),
    delete: (key) => run('readwrite', (store) => void store.delete([namespace, key])).then(() => post(key)),
    clear: () => run('readwrite', (store) => void store.delete(range())).then(() => post(null)),
    keys: () => run('readonly', (store) => store.getAllKeys(range())).then((keys) => keys.map((key) => String((key as IDBValidKey[])[1]))),
    subscribe(listener) {
      if (!listen) return () => undefined;
      connect();
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    close() {
      channel?.close();
      channel = null;
      listeners.clear();
      void opening?.then((db) => db.close(), () => undefined);
      opening = null;
    },
  };
}

/* ---------- Map ---------- */

/**
 * Nivel 2 síncrono sobre un `Map`: de ejemplo para escribir otros, para
 * pruebas o para que varias cachés de una página compartan datos. Guarda los
 * registros tal cual (sin copiarlos).
 */
export function mapStore(map: Map<string, CacheRecord> = new Map()): CacheStore {
  return {
    sync: true,
    get: (key) => map.get(key),
    set: (key, record) => void map.set(key, record),
    delete: (key) => void map.delete(key),
    clear: () => map.clear(),
    keys: () => [...map.keys()],
  };
}
