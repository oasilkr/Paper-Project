/**
 * `iron-cache` sobre Lit. Elemento propio de Paper: no hay original en
 * Polymer.
 */
import { LitElement, css, type PropertyDeclarations } from 'lit';
import { notify } from '../iron-behaviors/element-link.js';
import {
  CacheCore,
  parseCacheDuration,
  parseCacheSize,
  type CacheEntryInfo,
  type CacheKey,
  type CacheLoadOptions,
  type CacheLoader,
  type CacheLoaderContext,
  type CachePolicyName,
  type CacheSelector,
  type CacheSetOptions,
  type CacheStats,
  type CacheStore,
  type CacheWrapOptions,
} from '../iron-cache-core/iron-cache-core.js';
import { indexedDbStore, webStorageStore } from '../iron-cache-adapters/iron-cache-adapters.js';

export { CacheCore, cacheKey, cachePolicy, estimateCacheSize, parseCacheDuration, parseCacheSize } from '../iron-cache-core/iron-cache-core.js';
export type {
  CacheDeleteReason,
  CacheEntryInfo,
  CacheEventMap,
  CacheKey,
  CacheLoadOptions,
  CacheLoader,
  CacheLoaderContext,
  CacheOptions,
  CachePolicy,
  CachePolicyName,
  CachePolicyNode,
  CacheRecord,
  CacheScheduler,
  CacheSelector,
  CacheSetOptions,
  CacheStats,
  CacheStore,
  CacheWrapOptions,
} from '../iron-cache-core/iron-cache-core.js';
export { cacheJsonCodec, indexedDbStore, mapStore, webStorageStore } from '../iron-cache-adapters/iron-cache-adapters.js';
export type { CacheCodec, IndexedDbStoreOptions, WebStorageStoreOptions } from '../iron-cache-adapters/iron-cache-adapters.js';

type Action = 'clear' | 'invalidate' | 'prune';

const ids = (value: string | null | undefined): string[] =>
  (value ?? '')
    .split(/[\s,]+/)
    .map((one) => one.trim())
    .filter(Boolean);

/** Un `id` como espacio de nombres: lo que no vale se cambia por «_». */
const asNamespace = (value: string): string => value.replace(/[^\w.-]/g, '_').slice(0, 64);

/**
 * Caché compartida, sin dibujar nada. Otras piezas la usan con su atributo
 * `cache`:
 *
 *     <iron-cache id="api" ttl="1m" stale="10m" persist="local" stats-to="estado"></iron-cache>
 *     <iron-ajax auto url="/api/productos" cache="api"></iron-ajax>
 *     <iron-paginate src="/api/pagina/{page}" cache="api" for="lista"></iron-paginate>
 *     <span id="estado"></span>
 *
 * `iron-ajax` sirve desde aquí las respuestas `GET` y, si varias piezas piden
 * lo mismo a la vez, hace una sola petición; `iron-paginate` guarda aquí las
 * páginas que trae con `src`.
 *
 * Atributos: `ttl` (cuánto dura fresco: `30s`, `5m`, `1h`, `2d`; sin él,
 * siempre), `stale` (después de caducar, se sirve al momento y se renueva en
 * segundo plano), `stale-if-error` (después de caducar, se sirve si falla la
 * carga), `max-entries` (1000), `max-size` (`5MB`; peso aproximado en
 * memoria), `max-entry-size`, `policy` (`lru`, `lfu`, `fifo`, `sieve` o
 * `none`: sin expulsión, lo nuevo se rechaza al llenarse), `persist`
 * (`local`, `session` o `indexeddb`: guarda también fuera de la memoria),
 * `namespace` (el espacio en el almacenamiento; por defecto, el `id`),
 * `version` (lo guardado con otra versión se descarta), `clone` (copia los
 * valores: nadie cambia lo guardado sin querer), `jitter` (0–1), `timeout`,
 * `error-ttl` (cuánto se recuerda un fallo), `prune-interval` (limpieza
 * periódica).
 *
 * Sin script: `clear-from`, `invalidate-from` y `prune-from` llevan los `id`
 * de botones que vacían, marcan todo como caducado o limpian. `stats-to`
 * escribe en un elemento el texto de `stats-format` (`{entries}`, `{hits}`,
 * `{misses}`, `{hitRate}` en %, `{staleHits}`, `{loads}`, `{coalesced}`,
 * `{refreshes}`, `{evictions}`, `{size}`, `{pending}`…). Refleja `loading`
 * mientras carga algo, para el estilo (`:has(iron-cache[loading])`).
 *
 * Métodos (los del motor): `load(clave, cargar)`, `get`, `set`, `has`,
 * `peek`, `read`, `delete`, `invalidate` (clave o `{ tag }`, `{ prefix }`,
 * `{ where }`; `{}` es todo), `clear`, `prune`, `wrap`, `wrapSync`,
 * `loadSync`, `info`, `flush`. Solo lectura: `cache` (el `CacheCore`),
 * `stats`, `size`.
 *
 * Eventos: `stats-changed` (`detail.value`), `iron-cache-refresh` (`detail`:
 * `key`, `value`; una renovación en segundo plano terminó) e
 * `iron-cache-error` (`detail`: `key`, `error`, `during`).
 *
 * Seguridad: con `persist`, lo guardado queda en el navegador hasta que
 * caduque; para datos de una sesión, vacía la caché al salir (`clear-from`
 * en el botón de salir) o cambia `version`. `iron-ajax` nunca guarda fuera de
 * la memoria las respuestas `private`, las pedidas con credenciales o con
 * cabeceras propias, y nunca guarda las `no-store`.
 *
 * El motor está en `iron-cache-core` y los almacenamientos en
 * `iron-cache-adapters`, sin dependencias.
 */
export class IronCache extends LitElement {
  static override styles = css`
    :host {
      display: none !important;
    }
  `;

  static override properties: PropertyDeclarations = {
    ttl: {},
    stale: {},
    staleIfError: { attribute: 'stale-if-error' },
    jitter: { type: Number },
    maxEntries: { type: Number, attribute: 'max-entries' },
    maxSize: { attribute: 'max-size' },
    maxEntrySize: { attribute: 'max-entry-size' },
    policy: { type: String },
    persist: { type: String },
    namespace: { type: String },
    version: { type: String },
    clone: { type: Boolean },
    timeout: {},
    errorTtl: { attribute: 'error-ttl' },
    pruneInterval: { attribute: 'prune-interval' },
    clearFrom: { type: String, attribute: 'clear-from' },
    invalidateFrom: { type: String, attribute: 'invalidate-from' },
    pruneFrom: { type: String, attribute: 'prune-from' },
    statsTo: { type: String, attribute: 'stats-to' },
    statsFormat: { type: String, attribute: 'stats-format' },
  };

  declare ttl: string | number | null | undefined;
  declare stale: string | number | null | undefined;
  declare staleIfError: string | number | null | undefined;
  declare jitter: number | null | undefined;
  declare maxEntries: number | null | undefined;
  declare maxSize: string | number | null | undefined;
  declare maxEntrySize: string | number | null | undefined;
  declare policy: string | null | undefined;
  declare persist: string | null | undefined;
  declare namespace: string | null | undefined;
  declare version: string | null | undefined;
  declare clone: boolean;
  declare timeout: string | number | null | undefined;
  declare errorTtl: string | number | null | undefined;
  declare pruneInterval: string | number | null | undefined;
  declare clearFrom: string | null | undefined;
  declare invalidateFrom: string | null | undefined;
  declare pruneFrom: string | null | undefined;
  declare statsTo: string | null | undefined;
  declare statsFormat: string | null | undefined;

  /** El motor. Los atributos se le aplican antes de cada operación. */
  readonly cache = new CacheCore<unknown>();

  private _dirty = true;
  private _storeKey: string | null = null;
  private _statsPending = false;
  private _controls: Array<{ element: HTMLElement; handler: EventListener }> = [];

  constructor() {
    super();
    this.clone = false;
    const cache = this.cache;
    const changed = () => this._scheduleStats();
    for (const type of ['hit', 'miss', 'set', 'delete', 'invalidate', 'load', 'reject', 'clear'] as const) cache.on(type, changed);
    cache.on('pending', ({ count }) => {
      this.toggleAttribute('loading', count > 0);
      changed();
    });
    cache.on('refresh', ({ key, value }) => {
      changed();
      this.dispatchEvent(new CustomEvent('iron-cache-refresh', { detail: { key, value } }));
    });
    cache.on('error', (detail) => {
      changed();
      this.dispatchEvent(new CustomEvent('iron-cache-error', { detail, bubbles: true, composed: true }));
    });
  }

  /* ---------- Lectura ---------- */

  get stats(): CacheStats {
    this._configure();
    return this.cache.stats;
  }

  get size(): number {
    return this.cache.size;
  }

  /* ---------- Operaciones (las del motor) ---------- */

  get(key: CacheKey): unknown {
    this._configure();
    return this.cache.get(key);
  }

  set(key: CacheKey, value: unknown, options?: CacheSetOptions): boolean {
    this._configure();
    return this.cache.set(key, value, options);
  }

  has(key: CacheKey): boolean {
    this._configure();
    return this.cache.has(key);
  }

  peek(key: CacheKey): unknown {
    this._configure();
    return this.cache.peek(key);
  }

  info(key: CacheKey): CacheEntryInfo<unknown> | undefined {
    this._configure();
    return this.cache.info(key);
  }

  read(key: CacheKey): Promise<unknown> {
    this._configure();
    return this.cache.read(key);
  }

  load<T = unknown>(key: CacheKey, loader: CacheLoader<T>, options?: CacheLoadOptions): Promise<T> {
    this._configure();
    return this.cache.load(key, loader as CacheLoader<unknown>, options) as Promise<T>;
  }

  loadSync<T = unknown>(key: CacheKey, loader: (context: CacheLoaderContext<T>) => T, options?: CacheSetOptions & { force?: boolean | undefined }): T {
    this._configure();
    return this.cache.loadSync(key, loader as (context: CacheLoaderContext<unknown>) => unknown, options) as T;
  }

  wrap<A extends unknown[], T>(fn: (...args: A) => T | PromiseLike<T>, options?: CacheWrapOptions<A>): (...args: A) => Promise<T> {
    this._configure();
    return this.cache.wrap(fn, options) as (...args: A) => Promise<T>;
  }

  wrapSync<A extends unknown[], T>(fn: (...args: A) => T, options?: CacheWrapOptions<A>): (...args: A) => T {
    this._configure();
    return this.cache.wrapSync(fn, options) as (...args: A) => T;
  }

  delete(target: CacheKey | CacheSelector<unknown>): number {
    this._configure();
    return this.cache.delete(target);
  }

  invalidate(target: CacheKey | CacheSelector<unknown>): number {
    this._configure();
    return this.cache.invalidate(target);
  }

  clear(): void {
    this._configure();
    this.cache.clear();
  }

  prune(): number {
    this._configure();
    return this.cache.prune();
  }

  flush(): Promise<void> {
    return this.cache.flush();
  }

  resetStats(): void {
    this.cache.resetStats();
    this._scheduleStats();
  }

  keyOf(key: CacheKey): string {
    return this.cache.keyOf(key);
  }

  /* ---------- Ciclo ---------- */

  override requestUpdate(name?: PropertyKey, oldValue?: unknown, options?: Parameters<LitElement['requestUpdate']>[2]): void {
    // Lo que cambia se aplica al motor antes de la próxima operación, sin esperar al dibujo.
    if (name !== undefined) this._dirty = true;
    super.requestUpdate(name, oldValue, options);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._dirty = true;
    this._configure();
    this._bindControls();
    this._writeStats();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._unbindControls();
    this._statsPending = false;
    // Sin temporizadores ni oídos abiertos mientras está fuera de la página.
    this.cache.pruneInterval = 0;
    const store = this.cache.store as (CacheStore & { close?: () => void }) | null;
    this.cache.store = null;
    store?.close?.();
    this._storeKey = null;
    this._dirty = true;
  }

  protected override updated(): void {
    this._configure();
    this._bindControls();
    this._writeStats();
  }

  /** Pasa los atributos al motor. Un valor que no vale se avisa y se deja el de antes. */
  private _configure(): void {
    if (!this._dirty) return;
    this._dirty = false;
    const cache = this.cache;
    const apply = (what: string, step: () => void) => {
      try {
        step();
      } catch (error) {
        this._error(error instanceof Error ? error : new Error(`${what}: ${String(error)}`));
      }
    };
    apply('ttl', () => (cache.ttl = parseCacheDuration(this.ttl) ?? Infinity));
    apply('stale', () => (cache.stale = parseCacheDuration(this.stale) ?? 0));
    apply('stale-if-error', () => (cache.staleIfError = parseCacheDuration(this.staleIfError) ?? 0));
    apply('timeout', () => (cache.timeout = parseCacheDuration(this.timeout) ?? 0));
    apply('error-ttl', () => (cache.errorTtl = parseCacheDuration(this.errorTtl) ?? 0));
    apply('jitter', () => (cache.jitter = Math.min(1, Math.max(0, Number(this.jitter) || 0))));
    cache.clone = this.clone;
    apply('max-entries', () => {
      const value = this.maxEntries ?? 1000;
      if (cache.maxEntries !== value) cache.maxEntries = value;
    });
    apply('max-size', () => {
      const value = parseCacheSize(this.maxSize) ?? Infinity;
      if (cache.maxSize !== value) cache.maxSize = value;
    });
    apply('max-entry-size', () => {
      const value = parseCacheSize(this.maxEntrySize) ?? Infinity;
      if (cache.maxEntrySize !== value) cache.maxEntrySize = value;
    });
    apply('policy', () => {
      const value = (this.policy || 'lru').trim().toLowerCase() as CachePolicyName;
      if (cache.policy !== value) cache.policy = value;
    });
    apply('version', () => (cache.version = this.version || undefined));
    if (!this.isConnected) return;
    apply('prune-interval', () => {
      const value = parseCacheDuration(this.pruneInterval) ?? 0;
      if (cache.pruneInterval !== value) cache.pruneInterval = value;
    });
    apply('persist', () => {
      const namespace = this.namespace || (this.id ? asNamespace(this.id) : 'default');
      const kind = (this.persist ?? '').trim().toLowerCase();
      const key = `${kind}|${namespace}`;
      if (key === this._storeKey) return;
      this._storeKey = key;
      const previous = cache.store as (CacheStore & { close?: () => void }) | null;
      cache.store = null;
      previous?.close?.();
      cache.store = this._makeStore(kind, namespace);
    });
  }

  private _makeStore(kind: string, namespace: string): CacheStore | null {
    switch (kind) {
      case '':
      case 'none':
      case 'memory':
        return null;
      case 'local':
      case 'localstorage':
        return webStorageStore({ storage: localStorage, namespace });
      case 'session':
      case 'sessionstorage':
        return webStorageStore({ storage: sessionStorage, namespace });
      case 'indexeddb':
      case 'idb':
        return indexedDbStore({ namespace });
      default:
        throw new TypeError(`iron-cache: persist="${String(this.persist)}" no válido (local, session o indexeddb)`);
    }
  }

  /* ---------- Controles y texto ---------- */

  private _bindControls(): void {
    this._unbindControls();
    if (!this.isConnected) return;
    const root = this.getRootNode() as Document | ShadowRoot;
    const add = (list: string | null | undefined, action: Action) => {
      for (const id of ids(list)) {
        const element = root.getElementById?.(id) as HTMLElement | null;
        if (!element) continue;
        const handler: EventListener = () => {
          if ((element as HTMLElement & { disabled?: boolean }).disabled) return;
          if (action === 'clear') this.clear();
          else if (action === 'invalidate') this.invalidate({});
          else this.prune();
          this._scheduleStats();
        };
        element.addEventListener('click', handler);
        this._controls.push({ element, handler });
      }
    };
    add(this.clearFrom, 'clear');
    add(this.invalidateFrom, 'invalidate');
    add(this.pruneFrom, 'prune');
  }

  private _unbindControls(): void {
    for (const { element, handler } of this._controls) element.removeEventListener('click', handler);
    this._controls = [];
  }

  /** Muchos cambios seguidos se escriben una vez por cuadro (o a los 100 ms, si no hay cuadros: pestaña sin dibujar). */
  private _scheduleStats(): void {
    if (this._statsPending || !this.isConnected) return;
    this._statsPending = true;
    const write = () => {
      if (!this._statsPending) return;
      this._statsPending = false;
      if (!this.isConnected) return;
      this._writeStats();
      notify(this, 'stats-changed', this.cache.stats);
    };
    requestAnimationFrame(write);
    setTimeout(write, 100);
  }

  private _writeStats(): void {
    if (!this.statsTo || !this.isConnected) return;
    const root = this.getRootNode() as Document | ShadowRoot;
    const target = root.getElementById?.(this.statsTo);
    if (!target) return;
    const stats = this.cache.stats;
    const values: Record<string, unknown> = { ...stats, hitRate: Math.round(stats.hitRate * 100) };
    const format = this.statsFormat || '{entries} guardadas · {hits} aciertos · {misses} fallos · {hitRate} %';
    target.textContent = format.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? ''));
  }

  private _error(error: unknown): void {
    this.dispatchEvent(new CustomEvent('iron-cache-error', { detail: { key: null, error, during: 'config' }, bubbles: true, composed: true }));
  }
}

customElements.define('iron-cache', IronCache);

declare global {
  interface HTMLElementTagNameMap {
    'iron-cache': IronCache;
  }
}
