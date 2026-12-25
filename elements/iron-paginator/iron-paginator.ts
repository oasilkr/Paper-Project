/**
 * `iron-paginator`: el motor de `iron-paginate`. Propio de Paper: no hay
 * original en Polymer. Sin dependencias (ni Lit): sirve en cualquier
 * proyecto de JavaScript, en el navegador o en Node.
 *
 *     paginate(personas, 2, 10);                       // una página de una lista, al momento
 *
 *     const pager = new Paginator(fetchSource({ url: '/api/personas?page={page}&size={pageSize}', total: 'meta.total' }));
 *     pager.subscribe(({ items, info }) => …);
 *     await pager.goTo(1);
 *     await pager.next();
 *
 *     const feed = new Paginator(fetchSource({ url: '/api/feed?after={cursor}', nextCursor: 'next' }), { cursor: true, append: true });
 *     await feed.loadMore();
 */

/** Lo que pide el paginador a la fuente. */
export interface PageRequest {
  /** Página (desde 1). En modo cursor, la posición en el historial. */
  page: number;
  pageSize: number;
  /** Cuántos elementos saltar: `(page - 1) * pageSize`. */
  offset: number;
  /** Igual que `pageSize`. */
  limit: number;
  /** En modo cursor, el que devolvió la página anterior (`null` en la primera). */
  cursor: string | null;
  /** Hacia dónde se va: `initial`, `next`, `previous` o `jump`. */
  direction: 'initial' | 'next' | 'previous' | 'jump';
  /** Se cancela cuando otra navegación la deja sin efecto. */
  signal: AbortSignal;
}

/** Lo que devuelve la fuente. Basta con `items`; lo demás, si se sabe. */
export interface PageResult<T> {
  items: T[];
  /** Total de elementos, o `null` si no se sabe. */
  total?: number | null | undefined;
  nextCursor?: string | null | undefined;
  previousCursor?: string | null | undefined;
  hasNext?: boolean | undefined;
  hasPrevious?: boolean | undefined;
}

/** Una fuente: síncrona o asíncrona; puede devolver solo el arreglo. */
export type PageSource<T> = (request: PageRequest) => PageResult<T> | T[] | Promise<PageResult<T> | T[]>;

/** Metadatos de la página actual. */
export interface PageInfo {
  page: number;
  pageSize: number;
  offset: number;
  /** `null` si la fuente no lo dice. */
  total: number | null;
  pageCount: number | null;
  /** Posición (desde 1) del primer y último elemento a la vista; 0 si no hay. */
  from: number;
  to: number;
  /** Cuántos hay a la vista (en `append`, todos los cargados). */
  count: number;
  empty: boolean;
  hasNext: boolean;
  hasPrevious: boolean;
  isFirst: boolean;
  isLast: boolean;
  /** En `append`: la primera y la última página cargadas. */
  firstLoaded: number;
  lastLoaded: number;
  cursor: string | null;
  nextCursor: string | null;
  previousCursor: string | null;
  /** Números de página para dibujar botones; `null` es un hueco («…»). */
  pages: (number | null)[];
  loading: boolean;
  error: unknown;
}

export interface PageState<T> {
  items: T[];
  info: PageInfo;
}

export interface PaginatorOptions {
  /** Elementos por página. 10 por defecto. */
  pageSize?: number | undefined;
  /** Paginación por cursores en vez de páginas. */
  cursor?: boolean | undefined;
  /** Carga progresiva: `loadMore` y `loadPrevious` añaden en vez de cambiar. */
  append?: boolean | undefined;
  /** Recuerda las páginas ya traídas (por defecto sí). */
  cache?: boolean | undefined;
  /** Trae la página siguiente por adelantado (solo fuentes asíncronas). */
  prefetch?: boolean | undefined;
  /** Para `pages`: cuántos números a cada lado de la actual (1) y en los extremos (1). */
  siblings?: number | undefined;
  boundaries?: number | undefined;
}

/* ---------- Utilidades ---------- */

const isThenable = <V>(value: unknown): value is Promise<V> =>
  typeof value === 'object' && value !== null && typeof (value as { then?: unknown }).then === 'function';

function normalize<T>(result: PageResult<T> | T[] | null | undefined): PageResult<T> {
  if (Array.isArray(result)) return { items: result };
  if (!result || typeof result !== 'object') return { items: [] };
  return { ...result, items: Array.isArray(result.items) ? result.items : [] };
}

/** Lee una ruta con puntos (`meta.total`, `links.next.href`). */
function readPath(value: unknown, path: string): unknown {
  let current = value;
  for (const key of path.split('.')) {
    if (current === null || current === undefined) return undefined;
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}

/**
 * Los números de página a mostrar, con `null` donde hay un hueco:
 * `pageWindow(7, 20)` → `[1, null, 6, 7, 8, null, 20]`. Sin total
 * (`count` `null`), hasta la actual y, si hay más, la siguiente.
 */
export function pageWindow(page: number, count: number | null, options: { siblings?: number | undefined; boundaries?: number | undefined; hasNext?: boolean | undefined } = {}): (number | null)[] {
  const siblings = Math.max(0, options.siblings ?? 1);
  const boundaries = Math.max(0, options.boundaries ?? 1);
  const range = (a: number, b: number) => (a > b ? [] : Array.from({ length: b - a + 1 }, (_, i) => a + i));
  if (count === null) {
    const end = page + (options.hasNext ? 1 : 0);
    const start = Math.max(1, page - siblings);
    return [...(start > 1 ? [...range(1, Math.min(boundaries, start - 1)), ...(start > boundaries + 1 ? [null] : [])] : []), ...range(start, end)];
  }
  if (count <= 0) return [];
  if (count <= boundaries * 2 + siblings * 2 + 3) return range(1, count);
  const startPages = range(1, Math.min(boundaries, count));
  const endPages = range(Math.max(count - boundaries + 1, boundaries + 1), count);
  const siblingsStart = Math.max(Math.min(page - siblings, count - boundaries - siblings * 2 - 1), boundaries + 2);
  const siblingsEnd = Math.min(Math.max(page + siblings, boundaries + siblings * 2 + 2), count - boundaries - 1);
  return [
    ...startPages,
    ...(siblingsStart > boundaries + 2 ? [null] : boundaries + 1 < count - boundaries ? [boundaries + 1] : []),
    ...range(siblingsStart, siblingsEnd),
    ...(siblingsEnd < count - boundaries - 1 ? [null] : count - boundaries > boundaries ? [count - boundaries] : []),
    ...endPages,
  ];
}

function makeInfo(fields: {
  page: number;
  pageSize: number;
  total: number | null;
  count: number;
  firstLoaded: number;
  lastLoaded: number;
  hasNext: boolean;
  hasPrevious: boolean;
  cursor: string | null;
  nextCursor: string | null;
  previousCursor: string | null;
  loading: boolean;
  error: unknown;
  siblings?: number | undefined;
  boundaries?: number | undefined;
}): PageInfo {
  const { page, pageSize, total, count } = fields;
  const pageCount = total === null ? null : Math.max(1, Math.ceil(total / pageSize));
  const offset = (fields.firstLoaded - 1) * pageSize;
  return {
    page,
    pageSize,
    offset,
    total,
    pageCount,
    from: count ? offset + 1 : 0,
    to: count ? offset + count : 0,
    count,
    empty: count === 0,
    hasNext: fields.hasNext,
    hasPrevious: fields.hasPrevious,
    isFirst: !fields.hasPrevious,
    isLast: !fields.hasNext,
    firstLoaded: fields.firstLoaded,
    lastLoaded: fields.lastLoaded,
    cursor: fields.cursor,
    nextCursor: fields.nextCursor,
    previousCursor: fields.previousCursor,
    pages: pageWindow(page, pageCount, { siblings: fields.siblings, boundaries: fields.boundaries, hasNext: fields.hasNext }),
    loading: fields.loading,
    error: fields.error,
  };
}

/** Una página de una lista, al momento. */
export function paginate<T>(items: Iterable<T>, page = 1, pageSize = 10): PageState<T> {
  const list = Array.isArray(items) ? (items as T[]) : Array.from(items);
  const size = Math.max(1, Math.floor(pageSize));
  const pageCount = Math.max(1, Math.ceil(list.length / size));
  const current = Math.min(Math.max(1, Math.floor(page)), pageCount);
  const slice = list.slice((current - 1) * size, current * size);
  return {
    items: slice,
    info: makeInfo({
      page: current,
      pageSize: size,
      total: list.length,
      count: slice.length,
      firstLoaded: current,
      lastLoaded: current,
      hasNext: current < pageCount,
      hasPrevious: current > 1,
      cursor: null,
      nextCursor: null,
      previousCursor: null,
      loading: false,
      error: null,
    }),
  };
}

/* ---------- Fuentes ---------- */

/** Una lista local. Con cursores, el cursor es la posición. */
export function arraySource<T>(items: Iterable<T>): PageSource<T> {
  const list = Array.isArray(items) ? (items as T[]) : Array.from(items);
  return ({ offset, limit, cursor }) => {
    const start = cursor !== null && /^\d+$/.test(cursor) ? Number(cursor) : offset;
    const end = Math.min(list.length, start + limit);
    return {
      items: list.slice(start, end),
      total: list.length,
      nextCursor: end < list.length ? String(end) : null,
      previousCursor: start > 0 ? String(Math.max(0, start - limit)) : null,
    };
  };
}

/**
 * Un iterable o iterable asíncrono (un generador, un flujo): se va leyendo
 * solo lo necesario. El total se sabe al llegar al final.
 */
export function iterableSource<T>(iterable: Iterable<T> | AsyncIterable<T>): PageSource<T> {
  const buffer: T[] = [];
  let done = false;
  const iterator =
    Symbol.asyncIterator in (iterable as object)
      ? (iterable as AsyncIterable<T>)[Symbol.asyncIterator]()
      : (iterable as Iterable<T>)[Symbol.iterator]();
  const asynchronous = Symbol.asyncIterator in (iterable as object);
  const result = (start: number, limit: number): PageResult<T> => {
    const end = Math.min(buffer.length, start + limit);
    return {
      items: buffer.slice(start, end),
      total: done ? buffer.length : null,
      hasNext: !done || end < buffer.length,
      nextCursor: !done || end < buffer.length ? String(end) : null,
      previousCursor: start > 0 ? String(Math.max(0, start - limit)) : null,
    };
  };
  return ({ offset, limit, cursor }) => {
    const start = cursor !== null && /^\d+$/.test(cursor) ? Number(cursor) : offset;
    // Uno más de los pedidos, para saber si hay siguiente.
    const want = start + limit + 1;
    if (!asynchronous) {
      const sync = iterator as Iterator<T>;
      while (!done && buffer.length < want) {
        const step = sync.next();
        if (step.done) done = true;
        else buffer.push(step.value);
      }
      return result(start, limit);
    }
    return (async () => {
      const it = iterator as AsyncIterator<T>;
      while (!done && buffer.length < want) {
        const step = await it.next();
        if (step.done) done = true;
        else buffer.push(step.value);
      }
      return result(start, limit);
    })();
  };
}

export interface FetchSourceOptions {
  /**
   * La dirección, con `{page}`, `{pageSize}`, `{offset}`, `{limit}`,
   * `{cursor}` y los nombres de `params`; `{cursor|inicio}` pone `inicio`
   * cuando está vacío. Si el cursor es una dirección
   * (`/…` o `http…`), se pide esa directamente.
   */
  url: string | ((request: PageRequest) => string);
  /** Más valores para la plantilla (`{q}`). */
  params?: Readonly<Record<string, unknown>> | undefined;
  /** Rutas en la respuesta. Sin `items`: la respuesta si es un arreglo, o `items`, `data`, `results`. */
  items?: string | undefined;
  total?: string | undefined;
  nextCursor?: string | undefined;
  previousCursor?: string | undefined;
  hasNext?: string | undefined;
  /** Opciones de `fetch` (cabeceras, credenciales…). */
  init?: RequestInit | undefined;
  fetch?: typeof fetch | undefined;
}

/** Fuente remota con `fetch`; la respuesta debe ser JSON. */
export function fetchSource<T>(options: FetchSourceOptions): PageSource<T> {
  return async (request) => {
    let url: string;
    if (request.cursor && /^(\/|https?:)/.test(request.cursor)) url = request.cursor;
    else if (typeof options.url === 'function') url = options.url(request);
    else {
      const values: Record<string, unknown> = {
        ...options.params,
        page: request.page,
        pageSize: request.pageSize,
        offset: request.offset,
        limit: request.limit,
        cursor: request.cursor ?? '',
      };
      url = options.url.replace(/\{([\w$]+)(?:\|([^}]*))?\}/g, (_, name: string, fallback: string | undefined) => {
        const value = values[name];
        return value === undefined || value === null || value === '' ? (fallback ?? '') : encodeURIComponent(String(value));
      });
    }
    const run = options.fetch ?? fetch;
    const response = await run(url, { ...options.init, signal: request.signal });
    if (!response.ok) throw new Error(`iron-paginate: ${response.status} ${response.statusText} en ${url}`);
    const body: unknown = await response.json();
    const read = (path: string | undefined) => (path ? readPath(body, path) : undefined);
    const items = options.items
      ? read(options.items)
      : Array.isArray(body)
        ? body
        : ['items', 'data', 'results'].map((key) => (body as Record<string, unknown>)?.[key]).find(Array.isArray);
    const total = read(options.total);
    const hasNext = read(options.hasNext);
    const asCursor = (value: unknown) => (value === null || value === undefined || value === '' ? null : String(value));
    return {
      items: Array.isArray(items) ? (items as T[]) : [],
      total: total === undefined || total === null || total === '' ? null : Number(total),
      nextCursor: options.nextCursor ? asCursor(read(options.nextCursor)) : undefined,
      previousCursor: options.previousCursor ? asCursor(read(options.previousCursor)) : undefined,
      hasNext: hasNext === undefined ? undefined : Boolean(hasNext),
    };
  };
}

/* ---------- Paginador ---------- */

type Loaded<T> = { page: number; items: T[]; result: PageResult<T>; cursor: string | null };

/**
 * Lleva la página actual de una fuente. Cada navegación devuelve una promesa
 * con el nuevo estado; con fuentes síncronas, el estado ya cambió al volver.
 * Una navegación nueva cancela la anterior.
 */
export class Paginator<T> {
  private _source: PageSource<T>;
  private readonly _options: PaginatorOptions;
  private _pageSize: number;
  private _loaded: Loaded<T>[] = [];
  private _total: number | null = null;
  /** Modo cursor: el cursor con que se pide cada página (índice = página - 1). */
  private _cursors: (string | null)[] = [null];
  private _cache = new Map<string, PageResult<T> | Promise<PageResult<T>>>();
  private _controller: AbortController | null = null;
  private _loading = false;
  private _error: unknown = null;
  private _state: PageState<T>;
  private readonly _listeners = new Set<(state: PageState<T>) => void>();
  private _ticket = 0;

  constructor(source: PageSource<T> | Iterable<T> | AsyncIterable<T>, options: PaginatorOptions = {}) {
    this._options = options;
    this._pageSize = Math.max(1, Math.floor(options.pageSize ?? 10));
    this._source = Paginator._toSource(source);
    this._state = this._build();
  }

  private static _toSource<T>(source: PageSource<T> | Iterable<T> | AsyncIterable<T>): PageSource<T> {
    if (typeof source === 'function') return source;
    if (Array.isArray(source)) return arraySource(source as T[]);
    return iterableSource(source as Iterable<T> | AsyncIterable<T>);
  }

  /** Lo que hay a la vista: `items` e `info`. */
  get state(): PageState<T> {
    return this._state;
  }

  /** Cuántos elementos lleva cada página. */
  get pageSize(): number {
    return this._pageSize;
  }

  /** `true` si va por cursores y no por números. */
  get cursorMode(): boolean {
    return Boolean(this._options.cursor);
  }

  /** Avisa de cada cambio (también al empezar y terminar de cargar). Devuelve cómo dejar de oír. */
  subscribe(listener: (state: PageState<T>) => void): () => void {
    this._listeners.add(listener);
    return () => this._listeners.delete(listener);
  }

  /** Cambia la fuente y vuelve a la página indicada (1). */
  setSource(source: PageSource<T> | Iterable<T> | AsyncIterable<T>, page = 1): Promise<PageState<T>> {
    this._source = Paginator._toSource(source);
    return this.reset(page);
  }

  /** Olvida lo cargado y carga la página indicada (1). */
  reset(page = 1): Promise<PageState<T>> {
    this._loaded = [];
    this._total = null;
    this._cursors = [null];
    this._cache.clear();
    // Si la página ya no existe (hay menos datos), a la última.
    return this._fetch(this.cursorMode ? 1 : Math.max(1, Math.floor(page)), 'initial', 'replace').then((state) => {
      const { empty, total, page: current, pageCount } = state.info;
      return empty && total && pageCount !== null && current > pageCount ? this.goTo(pageCount) : state;
    });
  }

  /** Cambia el tamaño de página; sigue a la vista el primer elemento que se veía. */
  setPageSize(size: number): Promise<PageState<T>> {
    const next = Math.max(1, Math.floor(size));
    if (next === this._pageSize) return Promise.resolve(this._state);
    const offset = this._state.info.offset;
    this._pageSize = next;
    return this.reset(this.cursorMode ? 1 : Math.floor(offset / next) + 1);
  }

  /** ¿Se puede ir a esa página? (en modo cursor, solo a las ya visitadas y la siguiente). */
  canGoTo(page: number): boolean {
    if (!Number.isFinite(page) || page < 1) return false;
    if (!this._loaded.length) return true;
    if (this.cursorMode) return page <= this._cursors.length;
    const { pageCount, page: current, hasNext } = this._state.info;
    return pageCount === null ? page <= current + (hasNext ? 1 : 0) : page <= pageCount;
  }

  /** Va a una página. Con cursores, solo a una ya vista o a la siguiente. */
  goTo(page: number): Promise<PageState<T>> {
    const target = Math.max(1, Math.floor(page));
    const count = this._state.info.pageCount;
    const clamped = !this.cursorMode && count !== null && this._loaded.length ? Math.min(target, count) : target;
    if (this.cursorMode && clamped > this._cursors.length) return Promise.reject(new Error(`iron-paginate: con cursores no se puede saltar a la página ${clamped}`));
    const current = this._state.info.page;
    return this._fetch(clamped, clamped > current ? 'next' : clamped < current ? 'previous' : 'jump', 'replace');
  }

  /** Va a la página siguiente, si la hay. */
  next(): Promise<PageState<T>> {
    if (!this._state.info.hasNext) return Promise.resolve(this._state);
    return this._fetch(this._lastPage() + 1, 'next', 'replace');
  }

  /** Va a la página anterior, si la hay. */
  previous(): Promise<PageState<T>> {
    if (!this._state.info.hasPrevious) return Promise.resolve(this._state);
    return this._fetch(this._firstPage() - 1, 'previous', 'replace');
  }

  /** Va a la primera página. */
  first(): Promise<PageState<T>> {
    return this._fetch(1, 'previous', 'replace');
  }

  /** A la última página; hace falta saber el total (no en modo cursor). */
  last(): Promise<PageState<T>> {
    const count = this._state.info.pageCount;
    if (this.cursorMode || count === null) return Promise.resolve(this._state);
    return this._fetch(count, 'next', 'replace');
  }

  /** Añade la página siguiente a lo cargado (en `append`; si no, igual que `next`). */
  loadMore(): Promise<PageState<T>> {
    if (!this._state.info.hasNext || this._loading) return Promise.resolve(this._state);
    return this._fetch(this._lastPage() + 1, 'next', this._options.append ? 'append' : 'replace');
  }

  /** Añade la página anterior delante de lo cargado (en `append`; si no, igual que `previous`). */
  loadPrevious(): Promise<PageState<T>> {
    if (!this._state.info.hasPrevious || this._loading) return Promise.resolve(this._state);
    return this._fetch(this._firstPage() - 1, 'previous', this._options.append ? 'prepend' : 'replace');
  }

  /** Vuelve a pedir lo que se ve, sin usar lo recordado. */
  reload(): Promise<PageState<T>> {
    this._cache.clear();
    const first = this._firstPage();
    const pages = this._loaded.map((one) => one.page);
    if (pages.length <= 1) return this._fetch(first || 1, 'jump', 'replace');
    // En `append`, se vuelven a pedir todas las cargadas.
    return pages.reduce<Promise<PageState<T>>>(
      (chain, page, i) => chain.then(() => this._fetch(page, 'jump', i === 0 ? 'replace' : 'append')),
      Promise.resolve(this._state),
    );
  }

  /** Cancela lo que se esté cargando. */
  abort(): void {
    this._controller?.abort();
    this._controller = null;
    if (this._loading) {
      this._loading = false;
      this._emit();
    }
  }

  private _firstPage(): number {
    return this._loaded[0]?.page ?? 0;
  }

  private _lastPage(): number {
    return this._loaded.at(-1)?.page ?? 0;
  }

  private _request(page: number, direction: PageRequest['direction'], signal: AbortSignal): PageRequest {
    const size = this._pageSize;
    return {
      page,
      pageSize: size,
      offset: (page - 1) * size,
      limit: size,
      cursor: this.cursorMode ? (this._cursors[page - 1] ?? null) : null,
      direction,
      signal,
    };
  }

  private _key(request: PageRequest): string {
    return `${request.pageSize}|${this.cursorMode ? `c:${request.cursor ?? ''}` : `p:${request.page}`}`;
  }

  private _call(request: PageRequest): PageResult<T> | Promise<PageResult<T>> {
    const key = this._key(request);
    const cached = this._options.cache === false ? undefined : this._cache.get(key);
    if (cached) return cached;
    const raw = this._source(request);
    const result = isThenable<PageResult<T> | T[]>(raw) ? raw.then(normalize) : normalize(raw);
    if (this._options.cache !== false) {
      this._cache.set(key, result);
      if (isThenable(result)) result.then((done) => this._cache.get(key) === result && this._cache.set(key, done), () => this._cache.delete(key));
    }
    return result;
  }

  private _fetch(page: number, direction: PageRequest['direction'], mode: 'replace' | 'append' | 'prepend'): Promise<PageState<T>> {
    this._controller?.abort();
    const controller = new AbortController();
    this._controller = controller;
    const ticket = ++this._ticket;
    const request = this._request(page, direction, controller.signal);
    let result: PageResult<T> | Promise<PageResult<T>>;
    try {
      result = this._call(request);
    } catch (error) {
      return Promise.resolve(this._fail(error, ticket));
    }
    if (!isThenable(result)) return Promise.resolve(this._apply(request, result, mode, ticket));
    this._loading = true;
    this._error = null;
    this._emit();
    return result.then(
      (done) => (ticket === this._ticket ? this._apply(request, done, mode, ticket) : this._state),
      (error: unknown) => (ticket === this._ticket && !controller.signal.aborted ? this._fail(error, ticket) : this._state),
    );
  }

  private _fail(error: unknown, ticket: number): PageState<T> {
    if (ticket !== this._ticket) return this._state;
    this._loading = false;
    this._error = error;
    this._controller = null;
    this._emit();
    return this._state;
  }

  private _apply(request: PageRequest, result: PageResult<T>, mode: 'replace' | 'append' | 'prepend', ticket: number): PageState<T> {
    if (ticket !== this._ticket) return this._state;
    this._controller = null;
    this._loading = false;
    this._error = null;
    if (result.total !== undefined && result.total !== null) this._total = Math.max(0, Number(result.total));
    const entry: Loaded<T> = { page: request.page, items: result.items, result, cursor: request.cursor };
    if (mode === 'append') this._loaded = [...this._loaded, entry];
    else if (mode === 'prepend') this._loaded = [entry, ...this._loaded];
    else this._loaded = [entry];
    if (this.cursorMode) {
      // El historial de cursores: el de la página siguiente es el que dio esta.
      // Si cambió, lo que venía después ya no vale.
      const next = result.nextCursor ?? null;
      if ((this._cursors[request.page] ?? null) !== next) {
        this._cursors = this._cursors.slice(0, request.page);
        if (next !== null) this._cursors[request.page] = next;
      }
    }
    // Sin total, una página incompleta (o `hasNext: false`) dice dónde se acaba.
    if (!this.cursorMode && this._total === null && mode !== 'prepend' && (result.hasNext === false || (result.hasNext === undefined && result.items.length < request.pageSize))) {
      this._total = request.offset + result.items.length;
    }
    this._emit();
    if (this._options.prefetch && this._state.info.hasNext) this._prefetch();
    return this._state;
  }

  private _prefetch(): void {
    const page = this._lastPage() + 1;
    if (this.cursorMode && page > this._cursors.length) return;
    const request = this._request(page, 'next', new AbortController().signal);
    if (this._cache.has(this._key(request))) return;
    try {
      const result = this._call(request);
      // Solo para fuentes asíncronas; los errores se olvidan (se pedirá de nuevo).
      if (isThenable(result)) result.catch(() => undefined);
    } catch {
      /* la fuente falló al adelantar: se pedirá al llegar */
    }
  }

  private _build(): PageState<T> {
    const items = this._loaded.flatMap((one) => one.items);
    const first = this._loaded[0];
    const last = this._loaded.at(-1);
    const page = last?.page ?? 1;
    const firstPage = first?.page ?? 1;
    const size = this._pageSize;
    const total = this._total;
    let hasNext: boolean;
    let hasPrevious: boolean;
    if (!last) {
      hasNext = false;
      hasPrevious = false;
    } else if (this.cursorMode) {
      hasNext = last.result.hasNext ?? (last.result.nextCursor !== undefined ? last.result.nextCursor !== null : false);
      hasPrevious = firstPage > 1;
    } else {
      hasNext = last.result.hasNext ?? (total !== null ? page * size < total : last.items.length >= size);
      hasPrevious = firstPage > 1;
    }
    return {
      items,
      info: makeInfo({
        page,
        pageSize: size,
        total,
        count: items.length,
        firstLoaded: firstPage,
        lastLoaded: page,
        hasNext,
        hasPrevious,
        cursor: last?.cursor ?? null,
        nextCursor: last?.result.nextCursor ?? null,
        previousCursor: first?.result.previousCursor ?? null,
        loading: this._loading,
        error: this._error,
        siblings: this._options.siblings,
        boundaries: this._options.boundaries,
      }),
    };
  }

  private _emit(): void {
    this._state = this._build();
    for (const listener of [...this._listeners]) listener(this._state);
  }
}
