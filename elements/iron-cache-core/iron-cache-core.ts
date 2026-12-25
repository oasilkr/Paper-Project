/**
 * `iron-cache-core`: el núcleo de `iron-cache`. Propio de Paper: no hay
 * original en Polymer. Sin dependencias (ni Lit): sirve en cualquier
 * proyecto de JavaScript, en el navegador o en Node.
 *
 *     const cache = new CacheCore({ ttl: 60_000, stale: 600_000 });
 *     const user = await cache.load(['user', id], ({ signal }) => fetch(`/api/users/${id}`, { signal }).then((r) => r.json()));
 *
 *     const area = cache.wrapSync((w: number, h: number) => w * h, { name: 'area' });
 *
 * Dos niveles: la memoria (nivel 1: síncrona, con límites y una política de
 * expulsión) y, si se da `store`, un almacenamiento persistente (nivel 2,
 * síncrono o asíncrono; los de `iron-cache-adapters` u otro que cumpla
 * `CacheStore`). Lo que no está en memoria se busca en el nivel 2 y, si
 * está, sube a memoria; si no, se carga y se guarda en los dos.
 *
 * Cada instancia guarda su propio estado: no hay registros globales ni
 * temporizadores que no se pidan.
 */

/* ---------- Tipos ---------- */

/**
 * Clave: texto, número, booleano, bigint, `null` o un arreglo (que puede
 * llevar dentro objetos simples, fechas, `Map` y `Set`). Se convierte en un
 * texto canónico sin colisiones: `1` y `'1'` son claves distintas;
 * `{a: 1, b: 2}` y `{b: 2, a: 1}`, la misma.
 */
export type CacheKey = string | number | boolean | bigint | null | readonly unknown[];

/**
 * Lo que una política ve de cada entrada. `older`, `newer` y `mark` son
 * campos libres para ella (las de serie los usan para enlazar los nodos sin
 * estructuras aparte).
 */
export interface CachePolicyNode {
  readonly key: string;
  older: CachePolicyNode | null;
  newer: CachePolicyNode | null;
  mark: number;
}

/** Política de expulsión: decide qué entrada sale cuando no cabe otra. */
export interface CachePolicy {
  readonly name: string;
  /** Entrada nueva. */
  insert(node: CachePolicyNode): void;
  /** Lectura válida. */
  access(node: CachePolicyNode): void;
  /** Valor nuevo en una entrada que ya estaba. */
  update(node: CachePolicyNode): void;
  /** La entrada salió (por cualquier motivo). */
  remove(node: CachePolicyNode): void;
  /** La que debe salir ahora; `undefined` si ninguna (la caché rechaza entonces lo nuevo). */
  victim(): CachePolicyNode | undefined;
  clear(): void;
}

/** `lru` (la menos usada hace más tiempo), `lfu` (la menos usada, con envejecimiento), `fifo` (la más vieja), `sieve` (lecturas sin reordenar) o `none` (sin expulsión: lo nuevo se rechaza al llenarse). */
export type CachePolicyName = 'lru' | 'lfu' | 'fifo' | 'sieve' | 'none';

/** Lo que se guarda en el nivel 2. Los tiempos `null` son infinitos. */
export interface CacheRecord<V = unknown> {
  value: V;
  /** Cuándo se guardó (ms). */
  created: number;
  /** Cuándo deja de estar fresco (ms); `null`, nunca. */
  expires: number | null;
  /** Cuánto tiempo después de caducar se sirve mientras se renueva. */
  stale: number | null;
  /** Cuánto tiempo después de caducar se conserva (para servirlo si falla la carga). */
  keep: number | null;
  tags?: string[] | undefined;
  version?: string | number | undefined;
}

type MaybePromise<T> = T | PromiseLike<T>;

/**
 * Almacenamiento del nivel 2. Puede responder al momento o con promesas;
 * con `sync: true` (y respuestas al momento) también lo consultan `get()`,
 * `has()` y `loadSync()`.
 */
export interface CacheStore {
  readonly sync?: boolean | undefined;
  get(key: string): MaybePromise<CacheRecord | undefined>;
  set(key: string, record: CacheRecord): MaybePromise<void>;
  delete(key: string): MaybePromise<void>;
  /** Borra solo lo suyo (su espacio de nombres), nunca todo el almacenamiento. */
  clear(): MaybePromise<void>;
  /** Para invalidar por prefijo, etiqueta o condición, y para `prune()`. */
  keys?(): MaybePromise<Iterable<string>>;
  /** Avisa de cambios hechos desde fuera (otra pestaña): `null` es «todo». Devuelve cómo dejar de oír. */
  subscribe?(listener: (key: string | null) => void): () => void;
}

/** Quien hace la limpieza programada: por defecto, `setInterval`. */
export interface CacheScheduler {
  every(ms: number, task: () => void): () => void;
}

export interface CacheOptions<V> {
  /** Entradas como máximo en memoria (1000). `Infinity`: sin límite. */
  maxEntries?: number | undefined;
  /** Peso total como máximo en memoria, medido con `sizeOf` (sin límite). */
  maxSize?: number | undefined;
  /** Una entrada más pesada no se guarda, para que no vacíe la caché (sin límite aparte de `maxSize`). */
  maxEntrySize?: number | undefined;
  /** Peso de un valor; por defecto, bytes aproximados (`estimateCacheSize`) si hay límite de peso, si no 1. */
  sizeOf?: ((value: V, key: string) => number) | undefined;
  /** Cuánto dura fresco un valor, en ms (`Infinity`: siempre). `0`: caduca al momento (útil con `stale`). */
  ttl?: number | undefined;
  /** Tiempo tras caducar en que `load()` lo sirve y lo renueva en segundo plano (stale-while-revalidate). */
  stale?: number | undefined;
  /** Tiempo tras caducar en que se sirve si la carga falla (stale-if-error). */
  staleIfError?: number | undefined;
  /** Variación aleatoria del ttl (0–1), para que no caduquen todas a la vez. */
  jitter?: number | undefined;
  /** Política de expulsión (`lru`). Una propia: un objeto `CachePolicy` (uno por caché) o una función que lo crea. */
  policy?: CachePolicyName | CachePolicy | (() => CachePolicy) | undefined;
  /** Nivel 2, persistente. */
  store?: CacheStore | null | undefined;
  /** Versión de los datos: lo guardado con otra versión se descarta. */
  version?: string | number | undefined;
  /** Copia los valores al guardarlos y al leerlos (`structuredClone`), para que nadie cambie lo guardado sin querer. */
  clone?: boolean | undefined;
  /** Reloj en ms (`Date.now`). */
  now?: (() => number) | undefined;
  /** Limpieza automática cada tantos ms (apagada). */
  pruneInterval?: number | undefined;
  scheduler?: CacheScheduler | undefined;
  /** Tiempo máximo de una carga, en ms (sin límite). */
  timeout?: number | undefined;
  /** Cuánto se recuerda un fallo de carga, en ms (0): mientras, `load()` falla sin volver a llamar. */
  errorTtl?: number | undefined;
}

/** Opciones de una entrada. */
export interface CacheSetOptions {
  ttl?: number | undefined;
  stale?: number | undefined;
  staleIfError?: number | undefined;
  /** Etiquetas para invalidar en grupo: `invalidate({ tag: 'usuarios' })`. */
  tags?: Iterable<string> | undefined;
  /** Peso, si se sabe (si no, `sizeOf`). */
  size?: number | undefined;
  /** `false`: solo en memoria, nunca en el nivel 2 (para datos delicados). */
  persist?: boolean | undefined;
}

/** Lo que recibe una función de carga. Puede cambiar cómo se guarda lo que devuelve. */
export interface CacheLoaderContext<V> {
  readonly key: string;
  /** Se cancela si nadie espera ya el resultado o si se agota `timeout`. */
  readonly signal: AbortSignal;
  /** El valor anterior (caducado), si lo hay: sirve para pedir solo si cambió. */
  readonly previous: V | undefined;
  ttl: number | undefined;
  stale: number | undefined;
  staleIfError: number | undefined;
  tags: string[] | undefined;
  /** `false`: solo en memoria. */
  persist: boolean;
  /** `false`: no se guarda (por ejemplo, el servidor dijo `no-store`). */
  cacheable: boolean;
}

export type CacheLoader<V> = (context: CacheLoaderContext<V>) => V | PromiseLike<V>;

export interface CacheLoadOptions extends CacheSetOptions {
  /** Deja de esperar; la carga sigue si otros la esperan, y se cancela si no queda nadie. */
  signal?: AbortSignal | undefined;
  timeout?: number | undefined;
  /** Carga aunque haya un valor fresco (y lo reemplaza). */
  force?: boolean | undefined;
  /** `false`: un valor caducado dentro de `stale` se sirve sin renovarlo. */
  revalidate?: boolean | undefined;
}

export interface CacheWrapOptions<A extends unknown[]> extends CacheLoadOptions {
  /** Nombre fijo de la función en las claves. Obligatorio con nivel 2, para que las claves no cambien entre visitas. */
  name?: string | undefined;
  /** Clave a partir de los argumentos (por defecto, los argumentos). */
  key?: ((...args: A) => CacheKey) | undefined;
}

/** Selección para `delete()` e `invalidate()`; con varias condiciones, deben cumplirse todas. */
export interface CacheSelector<V> {
  /** Con alguna de estas etiquetas. */
  tag?: string | readonly string[] | undefined;
  /** Claves de texto que empiezan así, o claves arreglo que empiezan por estos elementos. */
  prefix?: string | readonly unknown[] | undefined;
  where?: ((value: V, key: string) => boolean) | undefined;
}

/** Una entrada vista desde fuera. */
export interface CacheEntryInfo<V> {
  key: string;
  value: V;
  created: number;
  expires: number;
  /** Fresca: se sirve sin más. */
  fresh: boolean;
  /** Caducada pero dentro de `stale`: `load()` la sirve y la renueva. */
  stale: boolean;
  tags: string[];
  size: number;
  persist: boolean;
}

export interface CacheStats {
  /** Entradas en memoria. */
  entries: number;
  /** Peso total en memoria (o el número de entradas, si no se pesa). */
  size: number;
  /** Cargas en curso. */
  pending: number;
  /** Lecturas servidas desde la caché (frescas o caducadas). */
  hits: number;
  staleHits: number;
  misses: number;
  /** De 0 a 1. */
  hitRate: number;
  loads: number;
  loadErrors: number;
  /** Cargas que se unieron a otra igual en curso, en vez de repetirla. */
  coalesced: number;
  /** Renovaciones en segundo plano terminadas. */
  refreshes: number;
  sets: number;
  deletes: number;
  evictions: number;
  expirations: number;
  rejections: number;
  storeHits: number;
  storeMisses: number;
  storeErrors: number;
}

export type CacheDeleteReason = 'delete' | 'evict' | 'expire' | 'clear' | 'external';

export interface CacheEventMap<V> {
  hit: { key: string; value: V; stale: boolean };
  miss: { key: string };
  set: { key: string; value: V };
  delete: { key: string; value: V; reason: CacheDeleteReason };
  invalidate: { key: string };
  load: { key: string; value: V; ms: number; background: boolean };
  /** Una renovación en segundo plano terminó y guardó el valor nuevo. */
  refresh: { key: string; value: V };
  error: { key: string | null; error: unknown; during: 'load' | 'refresh' | 'store' };
  reject: { key: string; reason: 'full' | 'too-big' };
  clear: Record<string, never>;
  /** Cambió el número de cargas en curso. */
  pending: { count: number };
}

type Listener = (detail: never) => void;
type Listeners = { [K in keyof CacheEventMap<unknown>]: Set<Listener> | undefined };

/* ---------- Claves ---------- */

const ESCAPE = '\u0001';

const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  if (value === null || typeof value !== 'object') return false;
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
};

/** Forma canónica: los textos van entre comillas y lo demás no, así que dos valores distintos nunca dan el mismo texto. */
function canonical(value: unknown, seen: Set<object>): string {
  switch (typeof value) {
    case 'string':
      return JSON.stringify(value);
    case 'number':
      return value === 0 ? '0' : String(value);
    case 'bigint':
      return `${value}n`;
    case 'boolean':
      return value ? 'true' : 'false';
    case 'undefined':
      return 'undefined';
    case 'object': {
      if (value === null) return 'null';
      if (seen.has(value)) throw new TypeError('iron-cache: una clave no puede contenerse a sí misma');
      seen.add(value);
      let text: string;
      if (Array.isArray(value)) {
        const parts: string[] = [];
        for (let i = 0; i < value.length; i++) parts.push(canonical(value[i], seen));
        text = `[${parts.join(',')}]`;
      } else if (value instanceof Date) {
        const time = value.getTime();
        text = `D(${Number.isNaN(time) ? 'NaN' : value.toISOString()})`;
      } else if (value instanceof Map) {
        text = `M{${[...value].map(([k, v]) => `${canonical(k, seen)}=>${canonical(v, seen)}`).sort().join(',')}}`;
      } else if (value instanceof Set) {
        text = `S{${[...value].map((one) => canonical(one, seen)).sort().join(',')}}`;
      } else if (isPlainObject(value)) {
        const parts: string[] = [];
        for (const name of Object.keys(value).sort()) {
          const item = value[name];
          if (item !== undefined) parts.push(`${JSON.stringify(name)}:${canonical(item, seen)}`);
        }
        text = `{${parts.join(',')}}`;
      } else {
        throw new TypeError(`iron-cache: clave no válida (${Object.prototype.toString.call(value)}); usa valores simples, arreglos y objetos simples`);
      }
      seen.delete(value);
      return text;
    }
    default:
      throw new TypeError(`iron-cache: clave no válida (${typeof value})`);
  }
}

/**
 * El texto con que se guarda una clave. Un texto queda igual (salvo si
 * empieza por `\u0001`, que se escapa); lo demás va en forma canónica tras
 * `\u0001`.
 */
export function cacheKey(key: CacheKey): string {
  if (typeof key === 'string') return key.charCodeAt(0) === 1 ? `${ESCAPE}s${key}` : key;
  return ESCAPE + canonical(key, new Set());
}

const toKey = (key: CacheKey): string => (typeof key === 'string' && key.charCodeAt(0) !== 1 ? key : cacheKey(key));

/* ---------- Duraciones y tamaños ---------- */

const TIME_UNITS: Record<string, number> = { ms: 1, s: 1_000, m: 60_000, h: 3_600_000, d: 86_400_000, w: 604_800_000 };
const SIZE_UNITS: Record<string, number> = { b: 1, kb: 1_024, mb: 1_048_576, gb: 1_073_741_824 };

function parseAmount(value: unknown, units: Record<string, number>, pattern: RegExp, what: string): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  if (typeof value === 'number') {
    if (value >= 0) return value;
    throw new RangeError(`iron-cache: ${what} no válido: ${value}`);
  }
  const text = String(value).trim().toLowerCase();
  if (text === 'infinity' || text === 'never' || text === 'nunca' || text === 'sin límite') return Infinity;
  if (/^\d+(\.\d+)?$/.test(text)) return Number(text);
  let total = 0;
  const rest = text.replace(pattern, (_, amount: string, unit: string) => {
    total += Number(amount) * units[unit]!;
    return '';
  });
  if (rest.trim() !== '' || total === 0 && !/\d/.test(text)) throw new RangeError(`iron-cache: ${what} no válido: «${String(value)}»`);
  return total;
}

/** `'500ms'`, `'30s'`, `'5m'`, `'1h30m'`, `'2d'`, `'1w'`, un número (ms), `'never'` (∞). Vacío: `undefined`. */
export function parseCacheDuration(value: unknown): number | undefined {
  return parseAmount(value, TIME_UNITS, /(\d+(?:\.\d+)?)\s*(ms|s|m|h|d|w)(?![a-z])/g, 'tiempo');
}

/** `'512'` (bytes), `'64KB'`, `'5 MB'`, `'1GB'` (en potencias de 1024). Vacío: `undefined`. */
export function parseCacheSize(value: unknown): number | undefined {
  return parseAmount(value, SIZE_UNITS, /(\d+(?:\.\d+)?)\s*(kb|mb|gb|b)(?![a-z])/g, 'tamaño');
}

/** Bytes aproximados que ocupa un valor en memoria (textos, números, objetos, arreglos, Map, Set, búferes). */
export function estimateCacheSize(value: unknown): number {
  const seen = new Set<object>();
  const visit = (item: unknown): number => {
    switch (typeof item) {
      case 'string':
        return 12 + item.length * 2;
      case 'number':
        return 8;
      case 'boolean':
        return 4;
      case 'bigint':
        return 16 + Math.ceil(item.toString(16).length / 2);
      case 'object': {
        if (item === null || seen.has(item)) return 0;
        seen.add(item);
        if (ArrayBuffer.isView(item)) return 32 + item.byteLength;
        if (item instanceof ArrayBuffer) return 16 + item.byteLength;
        if (typeof Blob !== 'undefined' && item instanceof Blob) return 32 + item.size;
        if (item instanceof Date) return 24;
        let total = 32;
        if (item instanceof Map) for (const [k, v] of item) total += 16 + visit(k) + visit(v);
        else if (item instanceof Set) for (const v of item) total += 8 + visit(v);
        else if (Array.isArray(item)) for (const v of item) total += 8 + visit(v);
        else for (const name of Object.keys(item)) total += 8 + name.length * 2 + visit((item as Record<string, unknown>)[name]);
        return total;
      }
      default:
        return 0;
    }
  };
  return visit(value);
}

/* ---------- Políticas ---------- */

/** Lista doble sobre los nodos: `head` el más nuevo, `tail` el más viejo. */
class NodeList {
  head: CachePolicyNode | null = null;
  tail: CachePolicyNode | null = null;
  size = 0;

  push(node: CachePolicyNode): void {
    node.older = this.head;
    node.newer = null;
    if (this.head) this.head.newer = node;
    else this.tail = node;
    this.head = node;
    this.size++;
  }

  unlink(node: CachePolicyNode): void {
    if (node.newer) node.newer.older = node.older;
    else this.head = node.older;
    if (node.older) node.older.newer = node.newer;
    else this.tail = node.newer;
    node.older = node.newer = null;
    this.size--;
  }

  clear(): void {
    this.head = this.tail = null;
    this.size = 0;
  }
}

class LruPolicy implements CachePolicy {
  readonly name = 'lru';
  private readonly _list = new NodeList();
  insert(node: CachePolicyNode): void {
    this._list.push(node);
  }
  access(node: CachePolicyNode): void {
    if (this._list.head === node) return;
    this._list.unlink(node);
    this._list.push(node);
  }
  update(node: CachePolicyNode): void {
    this.access(node);
  }
  remove(node: CachePolicyNode): void {
    this._list.unlink(node);
  }
  victim(): CachePolicyNode | undefined {
    return this._list.tail ?? undefined;
  }
  clear(): void {
    this._list.clear();
  }
}

class FifoPolicy implements CachePolicy {
  readonly name = 'fifo';
  private readonly _list = new NodeList();
  insert(node: CachePolicyNode): void {
    this._list.push(node);
  }
  access(): void {}
  update(): void {}
  remove(node: CachePolicyNode): void {
    this._list.unlink(node);
  }
  victim(): CachePolicyNode | undefined {
    return this._list.tail ?? undefined;
  }
  clear(): void {
    this._list.clear();
  }
}

/**
 * SIEVE (Zhang y otros, NSDI 2024): una cola por orden de llegada con una
 * marca de «visitada». Leer solo pone la marca, sin mover nada; para
 * expulsar, una mano recorre de la más vieja a la más nueva quitando marcas
 * hasta dar con una sin marca.
 */
class SievePolicy implements CachePolicy {
  readonly name = 'sieve';
  private readonly _list = new NodeList();
  private _hand: CachePolicyNode | null = null;
  insert(node: CachePolicyNode): void {
    node.mark = 0;
    this._list.push(node);
  }
  access(node: CachePolicyNode): void {
    node.mark = 1;
  }
  update(node: CachePolicyNode): void {
    node.mark = 1;
  }
  remove(node: CachePolicyNode): void {
    if (this._hand === node) this._hand = node.newer;
    this._list.unlink(node);
  }
  victim(): CachePolicyNode | undefined {
    let node = this._hand ?? this._list.tail;
    while (node && node.mark) {
      node.mark = 0;
      node = node.newer ?? this._list.tail;
    }
    this._hand = node;
    return node ?? undefined;
  }
  clear(): void {
    this._list.clear();
    this._hand = null;
  }
}

/**
 * LFU en O(1): una lista por frecuencia (en `mark`) y la menor a mano. Entre
 * las igual de usadas sale la más vieja. Cada `agingInterval` lecturas las
 * frecuencias se reducen a la mitad, para que lo que fue popular y ya no lo
 * es acabe saliendo.
 */
class LfuPolicy implements CachePolicy {
  readonly name = 'lfu';
  private _buckets = new Map<number, NodeList>();
  private _min = 0;
  private _count = 0;
  private _accesses = 0;

  constructor(private readonly _agingInterval: number) {}

  private _bucket(frequency: number): NodeList {
    let list = this._buckets.get(frequency);
    if (!list) {
      list = new NodeList();
      this._buckets.set(frequency, list);
    }
    return list;
  }

  insert(node: CachePolicyNode): void {
    node.mark = 1;
    this._bucket(1).push(node);
    this._min = 1;
    this._count++;
  }

  access(node: CachePolicyNode): void {
    const frequency = node.mark;
    const from = this._buckets.get(frequency);
    if (!from) return;
    from.unlink(node);
    if (from.size === 0) {
      this._buckets.delete(frequency);
      if (this._min === frequency) this._min = frequency + 1;
    }
    node.mark = frequency + 1;
    this._bucket(frequency + 1).push(node);
    if (++this._accesses >= this._agingInterval) this._age();
  }

  update(node: CachePolicyNode): void {
    this.access(node);
  }

  remove(node: CachePolicyNode): void {
    const list = this._buckets.get(node.mark);
    if (!list) return;
    list.unlink(node);
    if (list.size === 0) this._buckets.delete(node.mark);
    this._count--;
  }

  victim(): CachePolicyNode | undefined {
    if (this._count === 0) return undefined;
    if (!this._buckets.has(this._min)) this._min = this._lowest();
    return this._buckets.get(this._min)?.tail ?? undefined;
  }

  clear(): void {
    this._buckets.clear();
    this._min = this._count = this._accesses = 0;
  }

  private _lowest(): number {
    let lowest = Infinity;
    for (const frequency of this._buckets.keys()) if (frequency < lowest) lowest = frequency;
    return lowest === Infinity ? 0 : lowest;
  }

  private _age(): void {
    this._accesses = 0;
    const old = [...this._buckets].sort((a, b) => a[0] - b[0]);
    this._buckets = new Map();
    for (const [frequency, list] of old) {
      const aged = Math.max(1, frequency >> 1);
      // De la más vieja a la más nueva, para no perder el orden de llegada.
      for (let node = list.tail; node; ) {
        const next: CachePolicyNode | null = node.newer;
        node.mark = aged;
        this._bucket(aged).push(node);
        node = next;
      }
    }
    this._min = this._lowest();
  }
}

class NoEvictionPolicy implements CachePolicy {
  readonly name = 'none';
  insert(): void {}
  access(): void {}
  update(): void {}
  remove(): void {}
  victim(): undefined {
    return undefined;
  }
  clear(): void {}
}

/** Crea una de las políticas de serie. `capacity` ajusta el envejecimiento de `lfu`. */
export function cachePolicy(name: CachePolicyName, options: { capacity?: number | undefined } = {}): CachePolicy {
  switch (name) {
    case 'lru':
      return new LruPolicy();
    case 'lfu': {
      const capacity = options.capacity ?? 1000;
      return new LfuPolicy(Number.isFinite(capacity) ? Math.max(64, capacity * 8) : 10_000);
    }
    case 'fifo':
      return new FifoPolicy();
    case 'sieve':
      return new SievePolicy();
    case 'none':
      return new NoEvictionPolicy();
    default:
      throw new TypeError(`iron-cache: política desconocida «${String(name)}» (lru, lfu, fifo, sieve o none)`);
  }
}

const makePolicy = (policy: CacheOptions<unknown>['policy'], capacity: number): CachePolicy => {
  if (policy === undefined) return new LruPolicy();
  if (typeof policy === 'string') return cachePolicy(policy, { capacity });
  if (typeof policy === 'function') return policy();
  return policy;
};

/* ---------- Núcleo ---------- */

interface Entry<V> extends CachePolicyNode {
  value: V;
  created: number;
  expires: number;
  stale: number;
  keep: number;
  size: number;
  tags: string[] | null;
  persist: boolean;
}

interface Flight<V> {
  promise: Promise<V>;
  controller: AbortController;
  waiters: number;
  /** Alguien espera sin poder cancelar: nunca se cancela. */
  pinned: boolean;
  abandoned: boolean;
  background: boolean;
  tags: string[] | undefined;
}

interface PutOptions {
  created: number;
  expires: number;
  stale: number;
  keep: number;
  tags: string[] | null;
  persist: boolean;
  size: number | undefined;
  /** Escribir también en el nivel 2. */
  write: boolean;
}

const noop = () => undefined;
const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  value !== null && (typeof value === 'object' || typeof value === 'function') && typeof (value as PromiseLike<unknown>).then === 'function';
const finiteOrNull = (value: number): number | null => (value === Infinity ? null : value);
/** Un texto suelto es una etiqueta (no sus letras). */
const tagList = (tags: Iterable<string> | undefined): string[] | undefined =>
  tags === undefined ? undefined : typeof tags === 'string' ? [tags] : [...new Set(tags)];
const NEVER = new AbortController().signal;

function checkTime(value: number | undefined, name: string, fallback: number): number {
  if (value === undefined) return fallback;
  if (typeof value !== 'number' || !(value >= 0)) throw new RangeError(`iron-cache: ${name} debe ser un número de ms ≥ 0 (o Infinity), no ${String(value)}`);
  return value;
}

const report = (error: unknown) => {
  const global = globalThis as { reportError?: (error: unknown) => void };
  if (typeof global.reportError === 'function') global.reportError(error);
  else console.error(error);
};

const defaultScheduler: CacheScheduler = {
  every(ms, task) {
    const id = setInterval(task, ms) as unknown as { unref?: () => void };
    id.unref?.();
    return () => clearInterval(id as unknown as number);
  },
};

/**
 * Caché de dos niveles. Síncrona en memoria (`get`, `set`, `has`, `peek`,
 * `loadSync`, `wrapSync`) y asíncrona a través de todos los niveles
 * (`read`, `load`, `wrap`).
 *
 * `load(clave, cargar)`: si está fresco, lo da; si caducó hace menos de
 * `stale`, lo da y lo renueva en segundo plano; si no, carga (una sola vez
 * aunque lo pidan muchos a la vez) y lo guarda. Si la carga falla y hay un
 * valor anterior dentro de `staleIfError` (o de `stale`), da ese.
 *
 * Caducar no es borrar: `invalidate()` marca como caducado (sigue sirviendo
 * para `stale`), `delete()` borra, `prune()` limpia lo que ya no sirve.
 */
export class CacheCore<V = unknown> {
  /** Cuánto está fresco lo nuevo, en ms. */
  ttl: number;
  /** Cuánto más se sirve lo caducado mientras se renueva por detrás, en ms. */
  stale: number;
  /** Cuánto más se sirve lo caducado si la carga falla, en ms. */
  staleIfError: number;
  /** Cuánto varía al azar la caducidad, de 0 a 1. */
  jitter: number;
  /** Cuánto se espera una carga, en ms. */
  timeout: number;
  /** Cuánto se recuerda un fallo sin volver a intentarlo, en ms. */
  errorTtl: number;
  /** Copia los valores al guardarlos y al leerlos. */
  clone: boolean;

  private readonly _now: () => number;
  private readonly _entries = new Map<string, Entry<V>>();
  private readonly _tagIndex = new Map<string, Set<string>>();
  private readonly _flights = new Map<string, Flight<V>>();
  private readonly _errors = new Map<string, { error: unknown; until: number }>();
  private readonly _reads = new Map<string, { cancelled: boolean }>();
  private readonly _listeners: Listeners = {
    hit: undefined,
    miss: undefined,
    set: undefined,
    delete: undefined,
    invalidate: undefined,
    load: undefined,
    refresh: undefined,
    error: undefined,
    reject: undefined,
    clear: undefined,
    pending: undefined,
  };
  private readonly _counters = {
    hits: 0,
    staleHits: 0,
    misses: 0,
    loads: 0,
    loadErrors: 0,
    coalesced: 0,
    refreshes: 0,
    sets: 0,
    deletes: 0,
    evictions: 0,
    expirations: 0,
    rejections: 0,
    storeHits: 0,
    storeMisses: 0,
    storeErrors: 0,
  };
  private _policy: CachePolicy;
  private _maxEntries: number;
  private _maxSize: number;
  private _maxEntrySize: number;
  private readonly _sizeOf: ((value: V, key: string) => number) | null;
  private _size = 0;
  private _running = 0;
  private _nextDeath = Infinity;
  private _l2: CacheStore | null = null;
  private _unsubscribe: (() => void) | null = null;
  private _tail: Promise<void> | null = null;
  private _wraps = 0;
  private _pruneInterval = 0;
  private _version: string | number | undefined;
  private _stopPrune: (() => void) | null = null;
  private readonly _scheduler: CacheScheduler;

  constructor(options: CacheOptions<V> = {}) {
    this._now = options.now ?? Date.now;
    this.ttl = checkTime(options.ttl, 'ttl', Infinity);
    this.stale = checkTime(options.stale, 'stale', 0);
    this.staleIfError = checkTime(options.staleIfError, 'staleIfError', 0);
    this.timeout = checkTime(options.timeout, 'timeout', 0);
    this.errorTtl = checkTime(options.errorTtl, 'errorTtl', 0);
    this.jitter = Math.min(1, Math.max(0, options.jitter ?? 0));
    this.clone = options.clone ?? false;
    this._version = options.version;
    this._maxEntries = this._checkLimit(options.maxEntries, 'maxEntries', 1000);
    this._maxSize = this._checkLimit(options.maxSize, 'maxSize', Infinity);
    this._maxEntrySize = this._checkLimit(options.maxEntrySize, 'maxEntrySize', Infinity);
    this._sizeOf = options.sizeOf ?? null;
    this._policy = makePolicy(options.policy, this._maxEntries);
    this._scheduler = options.scheduler ?? defaultScheduler;
    this.store = options.store ?? null;
    this.pruneInterval = options.pruneInterval ?? 0;
  }

  /* ---------- Configuración ---------- */

  /** Cuántas entradas caben en memoria. */
  get maxEntries(): number {
    return this._maxEntries;
  }

  set maxEntries(value: number) {
    this._maxEntries = this._checkLimit(value, 'maxEntries', 1000);
    this._shrink();
  }

  /** Cuánto pueden pesar todas juntas. */
  get maxSize(): number {
    return this._maxSize;
  }

  set maxSize(value: number) {
    const weighed = this._weighs();
    this._maxSize = this._checkLimit(value, 'maxSize', Infinity);
    if (!weighed && this._weighs()) this._reweigh();
    this._shrink();
  }

  /** Cuánto puede pesar una sola: si pesa más, no se guarda. */
  get maxEntrySize(): number {
    return this._maxEntrySize;
  }

  set maxEntrySize(value: number) {
    const weighed = this._weighs();
    this._maxEntrySize = this._checkLimit(value, 'maxEntrySize', Infinity);
    if (!weighed && this._weighs()) this._reweigh();
  }

  /** Versión de los datos: lo del nivel 2 con otra versión se descarta. Al cambiarla se vacía la memoria. */
  get version(): string | number | undefined {
    return this._version;
  }

  set version(value: string | number | undefined) {
    if (value === this._version) return;
    this._version = value;
    for (const entry of [...this._entries.values()]) this._remove(entry, 'clear');
    this._flights.clear();
  }

  /** Nombre de la política. Al cambiarla, las entradas pasan a la nueva en orden de llegada. */
  get policy(): string {
    return this._policy.name;
  }

  set policy(value: CachePolicyName | CachePolicy | (() => CachePolicy)) {
    const next = makePolicy(value, this._maxEntries);
    this._policy.clear();
    for (const entry of this._entries.values()) {
      entry.older = entry.newer = null;
      entry.mark = 0;
      next.insert(entry);
    }
    this._policy = next;
    this._shrink();
  }

  get store(): CacheStore | null {
    return this._l2;
  }

  /** Cambia el nivel 2 (lo guardado en el anterior se queda allí). */
  set store(store: CacheStore | null) {
    this._unsubscribe?.();
    this._unsubscribe = null;
    this._l2 = store;
    if (store?.subscribe) this._unsubscribe = store.subscribe((key) => this._external(key));
  }

  /** Limpieza automática cada tantos ms; 0 la apaga. */
  get pruneInterval(): number {
    return this._pruneInterval;
  }

  set pruneInterval(ms: number) {
    this._stopPrune?.();
    this._stopPrune = null;
    this._pruneInterval = checkTime(ms, 'pruneInterval', 0);
    if (this._pruneInterval > 0 && this._pruneInterval < Infinity) this._stopPrune = this._scheduler.every(this._pruneInterval, () => this.prune());
  }

  /* ---------- Lectura ---------- */

  /** Entradas en memoria (también las caducadas que aún se conservan). */
  get size(): number {
    return this._entries.size;
  }

  /** Las cuentas: aciertos, fallos, cargas y lo que ocupa. */
  get stats(): CacheStats {
    const counters = this._counters;
    const served = counters.hits + counters.misses;
    return { entries: this._entries.size, size: this._size, pending: this._running, ...counters, hitRate: served ? counters.hits / served : 0 };
  }

  /** Pone las cuentas a cero. */
  resetStats(): void {
    const counters = this._counters as Record<string, number>;
    for (const name of Object.keys(counters)) counters[name] = 0;
  }

  /** El texto con que se guarda una clave. */
  keyOf(key: CacheKey): string {
    return toKey(key);
  }

  /** Claves en memoria. */
  keys(): IterableIterator<string> {
    return this._entries.keys();
  }

  /** Un valor fresco o `undefined`. Mira la memoria y, si el nivel 2 es síncrono, también ese. */
  get(key: CacheKey): V | undefined {
    const k = toKey(key);
    const entry = this._entries.get(k) ?? (this._l2?.sync === true ? this._readStoreSync(k) : undefined);
    if (entry !== undefined) {
      if (entry.expires === Infinity || this._now() < entry.expires) {
        this._counters.hits++;
        this._policy.access(entry);
        const hit = this._listeners.hit;
        if (hit) this._dispatch(hit, { key: k, value: entry.value, stale: false });
        return this.clone ? structuredClone(entry.value) : entry.value;
      }
      this._expireIfDead(entry, this._now());
    }
    this._miss(k);
    return undefined;
  }

  /** Como `get`, pero solo en memoria y sin contar ni mover nada. */
  peek(key: CacheKey): V | undefined {
    const entry = this._entries.get(toKey(key));
    if (entry === undefined || !(entry.expires === Infinity || this._now() < entry.expires)) return undefined;
    return this.clone ? structuredClone(entry.value) : entry.value;
  }

  /** ¿Hay un valor fresco? Sin contar ni mover nada. */
  has(key: CacheKey): boolean {
    const k = toKey(key);
    const entry = this._entries.get(k);
    if (entry) return entry.expires === Infinity || this._now() < entry.expires;
    if (this._l2?.sync !== true) return false;
    try {
      const record = this._l2.get(k);
      if (isThenable(record) || !this._valid(record) || record.version !== this.version) return false;
      return record.expires === null || this._now() < record.expires;
    } catch {
      return false;
    }
  }

  /** Datos de una entrada en memoria (también caducada, mientras se conserve). */
  info(key: CacheKey): CacheEntryInfo<V> | undefined {
    const entry = this._entries.get(toKey(key));
    if (!entry) return undefined;
    const now = this._now();
    if (now >= entry.expires + entry.keep) return undefined;
    const fresh = now < entry.expires;
    return {
      key: entry.key,
      value: entry.value,
      created: entry.created,
      expires: entry.expires,
      fresh,
      stale: !fresh && now < entry.expires + entry.stale,
      tags: entry.tags ? [...entry.tags] : [],
      size: entry.size,
      persist: entry.persist,
    };
  }

  /** Un valor fresco de cualquier nivel, o `undefined`. */
  async read(key: CacheKey): Promise<V | undefined> {
    const k = toKey(key);
    const entry = this._entries.get(k) ?? (this._l2 ? await this._readStore(k) : undefined);
    if (entry && (entry.expires === Infinity || this._now() < entry.expires)) {
      this._counters.hits++;
      this._policy.access(entry);
      const hit = this._listeners.hit;
      if (hit) this._dispatch(hit, { key: k, value: entry.value, stale: false });
      return this.clone ? structuredClone(entry.value) : entry.value;
    }
    this._miss(k);
    return undefined;
  }

  /* ---------- Escritura ---------- */

  /** Guarda un valor; `undefined` borra. Devuelve `false` si no cupo. */
  set(key: CacheKey, value: V, options: CacheSetOptions = {}): boolean {
    const k = toKey(key);
    if (value === undefined) {
      this._deleteKey(k);
      return false;
    }
    const now = this._now();
    const ttl = checkTime(options.ttl, 'ttl', this.ttl);
    const stale = checkTime(options.stale, 'stale', this.stale);
    const keep = Math.max(stale, checkTime(options.staleIfError, 'staleIfError', this.staleIfError));
    const entry = this._put(k, this.clone ? structuredClone(value) : value, {
      created: now,
      expires: now + this._jittered(ttl),
      stale,
      keep,
      tags: tagList(options.tags) ?? null,
      persist: options.persist ?? true,
      size: options.size,
      write: true,
    });
    return entry !== undefined;
  }

  /** Borra una clave o lo que cumpla una selección (`{ tag }`, `{ prefix }`, `{ where }`). Devuelve cuántas había en memoria; el nivel 2 se limpia también (espera con `flush()`). */
  delete(target: CacheKey | CacheSelector<V>): number {
    if (isPlainObject(target)) return this._select(target as CacheSelector<V>, 'delete');
    return this._deleteKey(toKey(target as CacheKey));
  }

  private _deleteKey(k: string): number {
    this._flights.delete(k);
    this._errors.delete(k);
    this._cancelRead(k);
    const entry = this._entries.get(k);
    if (entry) {
      this._counters.deletes++;
      this._remove(entry, 'delete');
    }
    if (this._l2) this._queue(k, () => this._l2!.delete(k));
    return entry ? 1 : 0;
  }

  /**
   * Marca como caducada una clave o una selección: deja de ser fresca pero se
   * conserva (`load()` la sirve dentro de `stale` mientras la renueva). Lo
   * que se estaba cargando para ella ya no se guarda.
   */
  invalidate(target: CacheKey | CacheSelector<V>): number {
    if (isPlainObject(target)) return this._select(target as CacheSelector<V>, 'invalidate');
    const k = toKey(target as CacheKey);
    const now = this._now();
    this._flights.delete(k);
    this._cancelRead(k);
    const entry = this._entries.get(k);
    if (entry) this._invalidateEntry(entry, now);
    if (this._l2) this._queue(k, () => this._invalidateRecord(k, now));
    return entry ? 1 : 0;
  }

  /** Vacía la caché (en el nivel 2, solo lo suyo). */
  clear(): void {
    this._entries.clear();
    this._tagIndex.clear();
    this._policy.clear();
    this._flights.clear();
    this._errors.clear();
    for (const read of this._reads.values()) read.cancelled = true;
    this._size = 0;
    this._nextDeath = Infinity;
    if (this._l2) this._queue(null, () => this._l2!.clear());
    const clear = this._listeners.clear;
    if (clear) this._dispatch(clear, {});
  }

  /** Quita lo que ya no sirve (caducado y fuera de `stale` y `staleIfError`). Devuelve cuántas quitó de memoria. */
  prune(): number {
    const now = this._now();
    let removed = 0;
    let next = Infinity;
    for (const entry of this._entries.values()) {
      const death = entry.expires + entry.keep;
      if (now >= death) {
        this._expire(entry);
        removed++;
      } else if (death < next) next = death;
    }
    this._nextDeath = next;
    for (const [key, failure] of this._errors) if (now >= failure.until) this._errors.delete(key);
    if (this._l2?.keys) this._queue(null, () => this._pruneStore(now));
    return removed;
  }

  /** Espera a que el nivel 2 termine lo pendiente. */
  async flush(): Promise<void> {
    while (this._tail) await this._tail;
  }

  /** Para la limpieza programada, deja de oír al nivel 2 y suelta las cargas en curso. */
  dispose(): void {
    this.pruneInterval = 0;
    this._unsubscribe?.();
    this._unsubscribe = null;
    for (const flight of this._flights.values()) {
      flight.abandoned = true;
      flight.controller.abort(new DOMException('iron-cache: caché desechada', 'AbortError'));
    }
    this._flights.clear();
    for (const name of Object.keys(this._listeners) as Array<keyof Listeners>) this._listeners[name] = undefined;
  }

  /* ---------- Carga ---------- */

  /**
   * El valor de una clave, cargándolo con `loader` si hace falta. Varias
   * llamadas a la vez con la misma clave comparten una sola carga.
   */
  async load(key: CacheKey, loader: CacheLoader<V>, options: CacheLoadOptions = {}): Promise<V> {
    const k = toKey(key);
    options.signal?.throwIfAborted();
    if (!options.force) {
      const entry = this._entries.get(k) ?? (this._l2 ? await this._readStore(k) : undefined);
      if (entry) {
        const now = this._now();
        if (entry.expires === Infinity || now < entry.expires) return this._hit(k, entry, false);
        if (now < entry.expires + entry.stale) {
          if (options.revalidate !== false && !this._flights.has(k)) this._start(k, loader, options, entry.value, true);
          return this._hit(k, entry, true);
        }
      }
      const failure = this._errors.get(k);
      if (failure) {
        if (this._now() < failure.until) {
          this._miss(k);
          throw failure.error;
        }
        this._errors.delete(k);
      }
    }
    this._miss(k);
    let flight = this._flights.get(k);
    if (flight) this._counters.coalesced++;
    else flight = this._start(k, loader, options, this._entries.get(k)?.value, false);
    try {
      const value = await this._wait(flight, options.signal);
      return this.clone ? structuredClone(value) : value;
    } catch (error) {
      const entry = this._entries.get(k);
      if (entry && !flight.abandoned && !options.signal?.aborted && this._now() < entry.expires + entry.keep) return this._rescue(k, entry);
      throw error;
    }
  }

  /** Como `load`, todo síncrono: memoria, nivel 2 si es síncrono y `loader` (que no debe devolver promesas). */
  loadSync(key: CacheKey, loader: (context: CacheLoaderContext<V>) => V, options: CacheSetOptions & { force?: boolean | undefined } = {}): V {
    const k = toKey(key);
    if (!options.force) {
      const entry = this._entries.get(k) ?? (this._l2?.sync === true ? this._readStoreSync(k) : undefined);
      if (entry && (entry.expires === Infinity || this._now() < entry.expires)) return this._hit(k, entry, false);
      const failure = this._errors.get(k);
      if (failure && this._now() < failure.until) {
        this._miss(k);
        throw failure.error;
      }
    }
    this._miss(k);
    const context = this._context(k, options, this._entries.get(k)?.value, NEVER);
    const started = this._now();
    let value: V;
    try {
      value = loader(context);
      if (isThenable(value)) {
        (value as PromiseLike<unknown>).then(noop, noop);
        throw new TypeError('iron-cache: loadSync() recibió una promesa; usa load()');
      }
    } catch (error) {
      this._failed(k, error, false, true);
      const entry = this._entries.get(k);
      if (entry && this._now() < entry.expires + entry.keep) return this._rescue(k, entry);
      throw error;
    }
    this._loaded(k, value, context, started, false, true);
    return value;
  }

  /**
   * Envuelve una función asíncrona: cada combinación de argumentos se carga
   * una vez y se recuerda. Con nivel 2 hace falta `name`.
   */
  wrap<A extends unknown[]>(fn: (...args: A) => V | PromiseLike<V>, options: CacheWrapOptions<A> = {}): (...args: A) => Promise<V> {
    const { name, key, ...rest } = options;
    const prefix = this._wrapName(name);
    return (...args: A) => this.load(key ? [prefix, key(...args)] : [prefix, ...args], () => fn(...args), rest);
  }

  /** Como `wrap`, para funciones síncronas (memoización). */
  wrapSync<A extends unknown[]>(fn: (...args: A) => V, options: CacheWrapOptions<A> = {}): (...args: A) => V {
    const { name, key, signal: _signal, timeout: _timeout, revalidate: _revalidate, ...rest } = options;
    const prefix = this._wrapName(name);
    return (...args: A) => this.loadSync(key ? [prefix, key(...args)] : [prefix, ...args], () => fn(...args), rest);
  }

  /* ---------- Eventos ---------- */

  /** Oye un evento; devuelve cómo dejar de oírlo. Un error en quien oye no afecta a la caché. */
  on<T extends keyof CacheEventMap<V>>(type: T, listener: (detail: CacheEventMap<V>[T]) => void): () => void {
    if (!Object.prototype.hasOwnProperty.call(this._listeners, type)) throw new TypeError(`iron-cache: evento desconocido «${String(type)}»`);
    if (typeof listener !== 'function') throw new TypeError('iron-cache: on() necesita una función');
    const set = (this._listeners[type] ??= new Set());
    set.add(listener as Listener);
    return () => this.off(type, listener);
  }

  /** Deja de oír un evento. */
  off<T extends keyof CacheEventMap<V>>(type: T, listener: (detail: CacheEventMap<V>[T]) => void): void {
    if (!Object.prototype.hasOwnProperty.call(this._listeners, type)) return;
    const set = this._listeners[type];
    if (!set) return;
    set.delete(listener as Listener);
    if (!set.size) this._listeners[type] = undefined;
  }

  /* ---------- Interno: entradas ---------- */

  private _checkLimit(value: number | undefined, name: string, fallback: number): number {
    if (value === undefined) return fallback;
    if (typeof value !== 'number' || !(value >= 1)) throw new RangeError(`iron-cache: ${name} debe ser ≥ 1 (o Infinity), no ${String(value)}`);
    return value;
  }

  private _weighs(): boolean {
    return this._sizeOf !== null || this._maxSize !== Infinity || this._maxEntrySize !== Infinity;
  }

  private _weigh(value: V, key: string, hint: number | undefined): number {
    const size = hint ?? (this._sizeOf ? this._sizeOf(value, key) : this._weighs() ? estimateCacheSize(value) : 1);
    if (typeof size !== 'number' || !(size >= 0) || size === Infinity) throw new RangeError(`iron-cache: peso no válido (${String(size)}) para «${key}»`);
    return size;
  }

  private _reweigh(): void {
    this._size = 0;
    for (const entry of this._entries.values()) {
      entry.size = this._weigh(entry.value, entry.key, undefined);
      this._size += entry.size;
    }
  }

  private _jittered(ttl: number): number {
    return ttl === Infinity || !this.jitter ? ttl : ttl * (1 - this.jitter * Math.random());
  }

  private _put(k: string, value: V, options: PutOptions): Entry<V> | undefined {
    const size = this._weigh(value, k, options.size);
    let entry = this._entries.get(k);
    if (size > Math.min(this._maxEntrySize, this._maxSize)) {
      // Lo anterior ya no vale: se quita para no servir algo viejo.
      if (entry) this._remove(entry, 'delete');
      if (options.write && this._l2) this._queue(k, () => this._l2!.delete(k));
      this._reject(k, 'too-big');
      return undefined;
    }
    if (entry && this._size + size - entry.size > this._maxSize && !this._roomFor(entry, size)) {
      if (this._entries.get(k) === entry) this._remove(entry, 'delete');
      if (options.write && this._l2) this._queue(k, () => this._l2!.delete(k));
      this._reject(k, 'full');
      return undefined;
    }
    if (entry) {
      this._size += size - entry.size;
      this._untag(entry);
      entry.value = value;
      entry.created = options.created;
      entry.expires = options.expires;
      entry.stale = options.stale;
      entry.keep = options.keep;
      entry.size = size;
      entry.tags = options.tags;
      entry.persist = options.persist;
      this._tag(entry);
      this._policy.update(entry);
    } else {
      if (!this._makeRoom(size)) {
        this._reject(k, 'full');
        if (options.write && this._l2 && options.persist) this._queue(k, () => this._l2!.delete(k));
        return undefined;
      }
      entry = {
        key: k,
        older: null,
        newer: null,
        mark: 0,
        value,
        created: options.created,
        expires: options.expires,
        stale: options.stale,
        keep: options.keep,
        size,
        tags: options.tags,
        persist: options.persist,
      };
      this._entries.set(k, entry);
      this._size += size;
      this._tag(entry);
      this._policy.insert(entry);
    }
    const death = entry.expires + entry.keep;
    if (death < this._nextDeath) this._nextDeath = death;
    this._counters.sets++;
    const set = this._listeners.set;
    if (set) this._dispatch(set, { key: k, value });
    if (options.write) {
      this._errors.delete(k);
      this._cancelRead(k);
      if (this._l2) {
        if (entry.persist) {
          const record: CacheRecord<V> = {
            value: entry.value,
            created: entry.created,
            expires: finiteOrNull(entry.expires),
            stale: finiteOrNull(entry.stale),
            keep: finiteOrNull(entry.keep),
          };
          if (entry.tags) record.tags = entry.tags;
          if (this.version !== undefined) record.version = this.version;
          this._queue(k, () => this._l2!.set(k, record as CacheRecord));
        } else this._queue(k, () => this._l2!.delete(k));
      }
    }
    return entry;
  }

  /** Hace sitio para un peso más: primero quita lo muerto, después lo que diga la política. */
  private _makeRoom(size: number): boolean {
    if (this._entries.size < this._maxEntries && this._size + size <= this._maxSize) return true;
    if (this._now() >= this._nextDeath) this._pruneMemory();
    while (this._entries.size >= this._maxEntries || this._size + size > this._maxSize) {
      const victim = this._policy.victim() as Entry<V> | undefined;
      if (!victim) return false;
      this._remove(victim, 'evict');
    }
    return true;
  }

  /** Para reemplazar `entry` por algo de peso `size`: saca otras (nunca ella) hasta que quepa. */
  private _roomFor(entry: Entry<V>, size: number): boolean {
    const target = this._maxSize - size + entry.size;
    this._policy.remove(entry);
    let victim: Entry<V> | undefined;
    while (this._size > target && (victim = this._policy.victim() as Entry<V> | undefined)) this._remove(victim, 'evict');
    this._policy.insert(entry);
    return this._size <= target;
  }

  private _shrink(): void {
    while (this._entries.size > this._maxEntries || this._size > this._maxSize) {
      const victim = this._policy.victim() as Entry<V> | undefined;
      if (!victim) return;
      this._remove(victim, 'evict');
    }
  }

  private _pruneMemory(): void {
    const now = this._now();
    let next = Infinity;
    for (const entry of this._entries.values()) {
      const death = entry.expires + entry.keep;
      if (now >= death) this._expire(entry);
      else if (death < next) next = death;
    }
    this._nextDeath = next;
  }

  private _expire(entry: Entry<V>): void {
    this._remove(entry, 'expire');
    if (entry.persist && this._l2) this._queue(entry.key, () => this._l2!.delete(entry.key));
  }

  private _expireIfDead(entry: Entry<V>, now: number): void {
    if (now >= entry.expires + entry.keep) this._expire(entry);
  }

  private _remove(entry: Entry<V>, reason: CacheDeleteReason): void {
    this._entries.delete(entry.key);
    this._size -= entry.size;
    this._untag(entry);
    this._policy.remove(entry);
    if (reason === 'evict') this._counters.evictions++;
    else if (reason === 'expire') this._counters.expirations++;
    const listeners = this._listeners.delete;
    if (listeners) this._dispatch(listeners, { key: entry.key, value: entry.value, reason });
  }

  private _invalidateEntry(entry: Entry<V>, now: number): void {
    if (entry.expires > now) entry.expires = now;
    const death = entry.expires + entry.keep;
    if (death < this._nextDeath) this._nextDeath = death;
    const listeners = this._listeners.invalidate;
    if (listeners) this._dispatch(listeners, { key: entry.key });
  }

  private _tag(entry: Entry<V>): void {
    if (!entry.tags) return;
    for (const tag of entry.tags) {
      let keys = this._tagIndex.get(tag);
      if (!keys) this._tagIndex.set(tag, (keys = new Set()));
      keys.add(entry.key);
    }
  }

  private _untag(entry: Entry<V>): void {
    if (!entry.tags) return;
    for (const tag of entry.tags) {
      const keys = this._tagIndex.get(tag);
      if (!keys) continue;
      keys.delete(entry.key);
      if (!keys.size) this._tagIndex.delete(tag);
    }
  }

  private _hit(k: string, entry: Entry<V>, stale: boolean): V {
    this._counters.hits++;
    if (stale) this._counters.staleHits++;
    this._policy.access(entry);
    const hit = this._listeners.hit;
    if (hit) this._dispatch(hit, { key: k, value: entry.value, stale });
    return this.clone ? structuredClone(entry.value) : entry.value;
  }

  /** La carga falló y se sirve lo anterior: lo que se contó como fallo pasa a acierto. */
  private _rescue(k: string, entry: Entry<V>): V {
    this._counters.misses--;
    return this._hit(k, entry, true);
  }

  private _miss(k: string): void {
    this._counters.misses++;
    const miss = this._listeners.miss;
    if (miss) this._dispatch(miss, { key: k });
  }

  private _reject(k: string, reason: 'full' | 'too-big'): void {
    this._counters.rejections++;
    const reject = this._listeners.reject;
    if (reject) this._dispatch(reject, { key: k, reason });
  }

  /* ---------- Interno: selecciones ---------- */

  private _matcher(selector: CacheSelector<V>): (key: string, value: V | undefined, tags: string[] | null | undefined) => boolean {
    for (const name of Object.keys(selector)) {
      if (name !== 'tag' && name !== 'prefix' && name !== 'where') throw new TypeError(`iron-cache: selección desconocida «${name}» (tag, prefix o where)`);
    }
    const tags = selector.tag === undefined ? null : typeof selector.tag === 'string' ? [selector.tag] : [...selector.tag];
    const prefix = selector.prefix === undefined ? null : prefixMatcher(selector.prefix);
    const where = selector.where ?? null;
    return (key, value, entryTags) =>
      (!prefix || prefix(key)) && (!tags || (!!entryTags && tags.some((tag) => entryTags.includes(tag)))) && (!where || (value !== undefined && where(value, key)));
  }

  private _select(selector: CacheSelector<V>, action: 'delete' | 'invalidate'): number {
    const match = this._matcher(selector);
    const now = this._now();
    let candidates: Iterable<string> = this._entries.keys();
    if (selector.tag !== undefined) {
      const keys = new Set<string>();
      for (const tag of typeof selector.tag === 'string' ? [selector.tag] : selector.tag) for (const key of this._tagIndex.get(tag) ?? []) keys.add(key);
      candidates = keys;
    }
    let total = 0;
    for (const key of [...candidates]) {
      const entry = this._entries.get(key);
      if (!entry || !match(key, entry.value, entry.tags)) continue;
      total++;
      this._flights.delete(key);
      this._cancelRead(key);
      if (action === 'delete') {
        this._counters.deletes++;
        this._errors.delete(key);
        this._remove(entry, 'delete');
      } else this._invalidateEntry(entry, now);
    }
    // Las cargas en curso que coinciden ya no se guardan (lo que traen es de antes).
    if (!selector.where) {
      for (const [key, flight] of [...this._flights]) if (match(key, undefined, flight.tags)) this._flights.delete(key);
    }
    if (this._l2?.keys) this._queue(null, () => this._selectStore(match, selector, action, now));
    return total;
  }

  /* ---------- Interno: cargas ---------- */

  private _context(k: string, options: CacheSetOptions, previous: V | undefined, signal: AbortSignal): CacheLoaderContext<V> {
    return {
      key: k,
      signal,
      previous,
      ttl: options.ttl,
      stale: options.stale,
      staleIfError: options.staleIfError,
      tags: tagList(options.tags),
      persist: options.persist ?? true,
      cacheable: true,
    };
  }

  private _start(k: string, loader: CacheLoader<V>, options: CacheLoadOptions, previous: V | undefined, background: boolean): Flight<V> {
    const timeout = checkTime(options.timeout, 'timeout', this.timeout);
    const controller = new AbortController();
    const context = this._context(k, options, previous, controller.signal);
    const flight: Flight<V> = { promise: undefined!, controller, waiters: 0, pinned: false, abandoned: false, background, tags: context.tags };
    const started = this._now();
    this._flights.set(k, flight);
    this._setRunning(+1);
    flight.promise = this._run(loader, context, controller, timeout).then(
      (value) => {
        const current = this._flights.get(k) === flight;
        if (current) this._flights.delete(k);
        this._setRunning(-1);
        this._loaded(k, value, context, started, background, current);
        return value;
      },
      (error: unknown) => {
        const current = this._flights.get(k) === flight;
        if (current) this._flights.delete(k);
        this._setRunning(-1);
        if (!flight.abandoned) this._failed(k, error, background, current);
        throw error;
      },
    );
    // Los fallos se cuentan y se avisan con el evento `error`; nadie más tiene por qué oírlos.
    flight.promise.then(noop, noop);
    return flight;
  }

  private _run(loader: CacheLoader<V>, context: CacheLoaderContext<V>, controller: AbortController, timeout: number): Promise<V> {
    let result: V | PromiseLike<V>;
    try {
      result = loader(context);
    } catch (error) {
      return Promise.reject(error);
    }
    const promise = Promise.resolve(result);
    if (!(timeout > 0 && timeout < Infinity)) return promise;
    return new Promise<V>((resolve, reject) => {
      const timer = setTimeout(() => {
        const error = new DOMException(`iron-cache: la carga de «${context.key}» tardó más de ${timeout} ms`, 'TimeoutError');
        controller.abort(error);
        reject(error);
      }, timeout);
      promise.then(
        (value) => {
          clearTimeout(timer);
          resolve(value);
        },
        (error: unknown) => {
          clearTimeout(timer);
          reject(error);
        },
      );
    });
  }

  private _wait(flight: Flight<V>, signal: AbortSignal | undefined): Promise<V> {
    if (!signal) {
      flight.pinned = true;
      return flight.promise;
    }
    flight.waiters++;
    return new Promise<V>((resolve, reject) => {
      const abort = () => {
        flight.waiters--;
        reject(signal.reason);
        if (flight.waiters === 0 && !flight.pinned && !flight.background) {
          flight.abandoned = true;
          flight.controller.abort(signal.reason);
        }
      };
      signal.addEventListener('abort', abort, { once: true });
      flight.promise.then(
        (value) => {
          signal.removeEventListener('abort', abort);
          resolve(value);
        },
        (error: unknown) => {
          signal.removeEventListener('abort', abort);
          reject(error);
        },
      );
    });
  }

  private _loaded(k: string, value: V, context: CacheLoaderContext<V>, started: number, background: boolean, current: boolean): void {
    const now = this._now();
    this._counters.loads++;
    let stored = false;
    if (current && value !== undefined && context.cacheable) {
      const ttl = checkTime(context.ttl, 'ttl', this.ttl);
      const stale = checkTime(context.stale, 'stale', this.stale);
      stored =
        this._put(k, this.clone ? structuredClone(value) : value, {
          created: now,
          expires: now + this._jittered(ttl),
          stale,
          keep: Math.max(stale, checkTime(context.staleIfError, 'staleIfError', this.staleIfError)),
          tags: context.tags ?? null,
          persist: context.persist,
          size: undefined,
          write: true,
        }) !== undefined;
    } else if (current && !context.cacheable) {
      // El resultado dice que no se guarde: tampoco debe quedar lo anterior.
      const entry = this._entries.get(k);
      if (entry) this._remove(entry, 'delete');
      if (this._l2) this._queue(k, () => this._l2!.delete(k));
    }
    if (current) this._errors.delete(k);
    const load = this._listeners.load;
    if (load) this._dispatch(load, { key: k, value, ms: now - started, background });
    if (background && stored) {
      this._counters.refreshes++;
      const refresh = this._listeners.refresh;
      if (refresh) this._dispatch(refresh, { key: k, value });
    }
  }

  private _failed(k: string, error: unknown, background: boolean, current: boolean): void {
    this._counters.loadErrors++;
    if (current && this.errorTtl > 0) {
      // Con tope, como las entradas: muchas claves distintas que fallan no llenan la memoria. Sale el más viejo.
      this._errors.delete(k);
      if (this._errors.size >= Math.min(this._maxEntries, 10_000)) this._errors.delete(this._errors.keys().next().value!);
      this._errors.set(k, { error, until: this._now() + this.errorTtl });
    }
    const listeners = this._listeners.error;
    if (listeners) this._dispatch(listeners, { key: k, error, during: background ? 'refresh' : 'load' });
  }

  private _setRunning(delta: number): void {
    this._running += delta;
    const pending = this._listeners.pending;
    if (pending) this._dispatch(pending, { count: this._running });
  }

  private _wrapName(name: string | undefined): string {
    if (name) return name;
    if (this._l2) throw new TypeError('iron-cache: con nivel 2, wrap() necesita `name` (para que las claves no cambien entre visitas)');
    return `#${++this._wraps}`;
  }

  /* ---------- Interno: nivel 2 ---------- */

  /** Las escrituras van en orden, una tras otra; si el almacenamiento es síncrono, al momento. */
  private _queue(key: string | null, operation: () => MaybePromise<unknown>): void {
    const run = (): Promise<void> | void => {
      let result: unknown;
      try {
        result = operation();
      } catch (error) {
        this._storeError(key, error);
        return;
      }
      if (isThenable(result)) return Promise.resolve(result).then(noop, (error: unknown) => this._storeError(key, error));
    };
    if (this._tail) {
      const next: Promise<void> = this._tail.then(run);
      this._tail = next;
      void next.then(() => {
        if (this._tail === next) this._tail = null;
      });
      return;
    }
    const first = run();
    if (first) {
      this._tail = first;
      void first.then(() => {
        if (this._tail === first) this._tail = null;
      });
    }
  }

  private _storeError(key: string | null, error: unknown): void {
    this._counters.storeErrors++;
    const listeners = this._listeners.error;
    if (listeners) this._dispatch(listeners, { key, error, during: 'store' });
  }

  private _valid(record: unknown): record is CacheRecord<V> {
    if (!record || typeof record !== 'object') return false;
    const r = record as Record<string, unknown>;
    const time = (value: unknown) => value === null || (typeof value === 'number' && value >= 0);
    return (
      'value' in r &&
      typeof r['created'] === 'number' &&
      time(r['expires']) &&
      time(r['stale']) &&
      time(r['keep']) &&
      (r['tags'] === undefined || (Array.isArray(r['tags']) && r['tags'].every((tag) => typeof tag === 'string')))
    );
  }

  /** Sube a memoria un registro del nivel 2, si vale. */
  private _promote(k: string, record: unknown): Entry<V> | undefined {
    if (record === undefined || record === null) {
      this._counters.storeMisses++;
      return undefined;
    }
    if (!this._valid(record)) {
      this._storeError(k, new TypeError(`iron-cache: registro dañado para «${k}»; se descarta`));
      this._queue(k, () => this._l2?.delete(k));
      return undefined;
    }
    const expires = record.expires ?? Infinity;
    const stale = record.stale ?? Infinity;
    const keep = Math.max(stale, record.keep ?? Infinity);
    if (record.version !== this.version || this._now() >= expires + keep) {
      this._counters.storeMisses++;
      this._queue(k, () => this._l2?.delete(k));
      return undefined;
    }
    this._counters.storeHits++;
    return (
      this._entries.get(k) ??
      this._put(k, record.value, {
        created: record.created,
        expires,
        stale,
        keep,
        tags: record.tags ? [...record.tags] : null,
        persist: true,
        size: undefined,
        write: false,
      })
    );
  }

  private _readStoreSync(k: string): Entry<V> | undefined {
    let record: unknown;
    try {
      record = this._l2!.get(k);
    } catch (error) {
      this._unreadable(k, error);
      return undefined;
    }
    if (isThenable(record)) {
      record.then(noop, noop);
      return undefined;
    }
    return this._promote(k, record);
  }

  private async _readStore(k: string): Promise<Entry<V> | undefined> {
    const store = this._l2!;
    const token = { cancelled: false };
    this._reads.set(k, token);
    try {
      if (this._tail) await this._tail;
      const record: unknown = await store.get(k);
      // Mientras se leía, la clave cambió en memoria: manda la memoria.
      if (token.cancelled || store !== this._l2) return this._entries.get(k);
      return this._promote(k, record);
    } catch (error) {
      this._unreadable(k, error);
      return undefined;
    } finally {
      if (this._reads.get(k) === token) this._reads.delete(k);
    }
  }

  /** No se pudo leer: si es que el registro está dañado (no se entiende), se quita. */
  private _unreadable(k: string, error: unknown): void {
    this._storeError(k, error);
    if (error instanceof SyntaxError || error instanceof TypeError) this._queue(k, () => this._l2?.delete(k));
  }

  private _cancelRead(k: string): void {
    const token = this._reads.get(k);
    if (token) token.cancelled = true;
  }

  private async _invalidateRecord(k: string, now: number): Promise<void> {
    const store = this._l2;
    if (!store) return;
    const record: unknown = await store.get(k);
    if (!this._valid(record) || (record.expires !== null && record.expires <= now)) return;
    await store.set(k, { ...record, expires: now });
  }

  private async _selectStore(
    match: (key: string, value: V | undefined, tags: string[] | null | undefined) => boolean,
    selector: CacheSelector<V>,
    action: 'delete' | 'invalidate',
    now: number,
  ): Promise<void> {
    const store = this._l2;
    if (!store?.keys) return;
    const onlyPrefix = selector.tag === undefined && selector.where === undefined;
    for (const key of [...(await store.keys())]) {
      if (onlyPrefix) {
        if (!match(key, undefined, null)) continue;
        if (action === 'delete') await store.delete(key);
        else await this._invalidateRecord(key, now);
        continue;
      }
      const record: unknown = await store.get(key);
      if (!this._valid(record) || !match(key, record.value, record.tags)) continue;
      if (action === 'delete') await store.delete(key);
      else if (record.expires === null || record.expires > now) await store.set(key, { ...record, expires: now });
    }
  }

  private async _pruneStore(now: number): Promise<void> {
    const store = this._l2;
    if (!store?.keys) return;
    for (const key of [...(await store.keys())]) {
      let record: unknown;
      try {
        record = await store.get(key);
      } catch {
        record = null;
      }
      const dead =
        !this._valid(record) ||
        record.version !== this.version ||
        (record.expires !== null && now >= record.expires + Math.max(record.stale ?? Infinity, record.keep ?? Infinity));
      if (dead) await store.delete(key);
    }
  }

  /** Otra pestaña cambió el nivel 2: lo que hay en memoria para esa clave ya no vale. */
  private _external(key: string | null): void {
    if (key === null) {
      for (const entry of [...this._entries.values()]) this._remove(entry, 'external');
      return;
    }
    const entry = this._entries.get(key);
    if (entry) this._remove(entry, 'external');
  }

  private _dispatch(listeners: Set<Listener>, detail: unknown): void {
    for (const listener of [...listeners]) {
      try {
        (listener as (detail: unknown) => void)(detail);
      } catch (error) {
        report(error);
      }
    }
  }
}

/** Claves de texto que empiezan así, o claves arreglo que empiezan por estos elementos. */
function prefixMatcher(prefix: string | readonly unknown[]): (key: string) => boolean {
  if (typeof prefix === 'string') {
    const start = cacheKey(prefix);
    return (key) => key.startsWith(start) && (key.charCodeAt(0) !== 1 || key.charCodeAt(1) === 115);
  }
  const whole = cacheKey(prefix as readonly unknown[]);
  if (prefix.length === 0) return (key) => key.startsWith(`${ESCAPE}[`);
  const open = `${whole.slice(0, -1)},`;
  return (key) => key === whole || key.startsWith(open);
}
