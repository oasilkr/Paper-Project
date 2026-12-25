/**
 * `iron-paginate` sobre Lit. Elemento propio de Paper: no hay original en
 * Polymer.
 */
import { LitElement, css, type PropertyDeclarations, type PropertyValues } from 'lit';
import { applyCacheControl, isPersonalRequest, type CacheLoadContext, type CacheProvider } from '../iron-behaviors/cached-request.js';
import { ElementLink, IdWatch, dataProperty, guessProperty, notify } from '../iron-behaviors/element-link.js';
import { splitList } from '../iron-behaviors/lists.js';
import { Paginator, fetchSource, type PageInfo, type PageResult, type PageSource, type PageState } from '../iron-paginator/iron-paginator.js';

export { Paginator, arraySource, fetchSource, iterableSource, pageWindow, paginate } from '../iron-paginator/iron-paginator.js';
export type { FetchSourceOptions, PageInfo, PageRequest, PageResult, PageSource, PageState, PaginatorOptions } from '../iron-paginator/iron-paginator.js';

type Linked = HTMLElement & Record<string, unknown>;
type Action = 'next' | 'previous' | 'first' | 'last' | 'more';

/**
 * Pagina datos locales o remotos sin dibujar nada.
 *
 *     <iron-paginate from="filtro" page-size="10" for="lista"
 *                    previous-from="antes" next-from="después" info-to="estado"></iron-paginate>
 *     <iron-list id="lista">…</iron-list>
 *     <paper-button id="antes">Anterior</paper-button> <span id="estado"></span>
 *     <paper-button id="después">Siguiente</paper-button>
 *
 * Los datos llegan de `items`, de `from` (un `iron-ajax`, `iron-filter`,
 * `iron-sort`, `iron-group`…), de `src` (una dirección con `{page}`,
 * `{pageSize}`, `{offset}`, `{limit}`, `{cursor}`, que se pide con `fetch`) o
 * de `source` (un adaptador propio, síncrono o asíncrono). La página va a la
 * propiedad `items` de `for` y a `paged`.
 *
 * Va por páginas; con `cursor`, por cursores, con historial para volver; con
 * `append`, las páginas se van sumando, también hacia atrás con
 * `loadPrevious()`.
 *
 * Los botones de `next-from`, `previous-from`, `first-from`, `last-from` y
 * `more-from` (varios, separados por comas) se desactivan cuando no hay adónde
 * ir. Un `iron-scroll-threshold` en `more-from` o `next-from` carga al llegar al
 * final (y en `previous-from`, al principio). En `info-format` valen `{from}`,
 * `{to}`, `{total}`, `{page}`, `{pageCount}`, `{pageSize}` y `{count}`.
 *
 * Con `cache`, las páginas de `src` se guardan en un `iron-cache` con sus
 * reglas: volver a una página no la pide otra vez mientras esté fresca y, si se
 * renueva en segundo plano, la lista se actualiza sola. Las respuestas
 * `no-store` y `no-cache` no se guardan; con credenciales, cabeceras propias o
 * `private`, solo en memoria.
 *
 * Lleva los atributos `loading`, `empty`, `at-start` y `at-end`, para el estilo
 * (`:has(iron-paginate[loading])`).
 *
 * Eventos: `paged-changed` (cambia lo que se ve; `detail.value`),
 * `info-changed` (cambia algo de la página; `detail.value`), `page-changed`
 * (cambia `page`; `detail.value`) e `iron-paginate-error` (ha fallado una
 * página, y se queda lo que había; `detail.error`).
 *
 * El motor (`Paginator` y sus fuentes) está en `iron-paginator`, sin
 * dependencias.
 */
export class IronPaginate extends LitElement {
  static override styles = css`
    :host {
      display: none !important;
    }
  `;

  static override properties: PropertyDeclarations = {
    items: { attribute: false },
    source: { attribute: false },
    params: { attribute: false },
    fetchOptions: { attribute: false },
    src: { type: String },
    page: { type: Number },
    pageSize: { type: Number, attribute: 'page-size' },
    cursor: { type: Boolean },
    appendMode: { type: Boolean, attribute: 'append' },
    keepPage: { type: Boolean, attribute: 'keep-page' },
    noCache: { type: Boolean, attribute: 'no-cache' },
    prefetch: { type: Boolean },
    itemsPath: { type: String, attribute: 'items-path' },
    totalPath: { type: String, attribute: 'total-path' },
    nextCursorPath: { type: String, attribute: 'next-cursor-path' },
    previousCursorPath: { type: String, attribute: 'previous-cursor-path' },
    hasNextPath: { type: String, attribute: 'has-next-path' },
    cache: { type: String },
    for: { type: String },
    from: { type: String },
    fromProperty: { type: String, attribute: 'from-property' },
    toProperty: { type: String, attribute: 'to-property' },
    nextFrom: { type: String, attribute: 'next-from' },
    previousFrom: { type: String, attribute: 'previous-from' },
    firstFrom: { type: String, attribute: 'first-from' },
    lastFrom: { type: String, attribute: 'last-from' },
    moreFrom: { type: String, attribute: 'more-from' },
    pageFrom: { type: String, attribute: 'page-from' },
    pageSizeFrom: { type: String, attribute: 'page-size-from' },
    infoTo: { type: String, attribute: 'info-to' },
    infoFormat: { type: String, attribute: 'info-format' },
  };

  /** Los datos, si no salen de `from`. */
  declare items: Iterable<unknown> | null | undefined;
  /** Una función propia que trae cada página. */
  declare source: PageSource<unknown> | null | undefined;
  /** Más valores para escribir en `src`. */
  declare params: Readonly<Record<string, unknown>> | null | undefined;
  /** Cabeceras y demás opciones de `fetch()`, para `src`. */
  declare fetchOptions: RequestInit | null | undefined;
  /** La dirección de cada página: `/api/pedidos?pagina={page}`. */
  declare src: string | null | undefined;
  /** La página, desde 1. */
  declare page: number;
  /** Cuántos van en cada página. */
  declare pageSize: number;
  /** El servidor da un cursor en vez de un número de página. */
  declare cursor: boolean;
  /** Atributo `append`: lo nuevo se suma a lo que ya se ve. */
  declare appendMode: boolean;
  /** Al cambiar los datos sigue en la misma página, en vez de volver a la primera. */
  declare keepPage: boolean;
  /** Pide cada página otra vez, aunque ya se haya visto. */
  declare noCache: boolean;
  /** Pide la siguiente por adelantado. */
  declare prefetch: boolean;
  /** En la respuesta de `src`, dónde está la lista: `datos.filas`. */
  declare itemsPath: string | null | undefined;
  /** En la respuesta, dónde está el total. */
  declare totalPath: string | null | undefined;
  /** En la respuesta, dónde está el cursor siguiente. */
  declare nextCursorPath: string | null | undefined;
  /** En la respuesta, dónde está el cursor anterior. */
  declare previousCursorPath: string | null | undefined;
  /** En la respuesta, dónde dice si hay más. */
  declare hasNextPath: string | null | undefined;
  /** El `id` de un `iron-cache` donde guardar las páginas de `src`. */
  declare cache: string | null | undefined;
  /** El `id` de la lista que recibe la página. Puede llegar después. */
  declare for: string | null | undefined;
  /** El `id` de dónde salen los datos. */
  declare from: string | null | undefined;
  /** Qué propiedad de `from` los lleva, si no es la suya de siempre. */
  declare fromProperty: string | null | undefined;
  /** Qué propiedad de `for` la recibe, si no es `items`. */
  declare toProperty: string | null | undefined;
  /** El `id` de los botones que pasan a la siguiente. */
  declare nextFrom: string | null | undefined;
  /** El `id` de los botones que vuelven a la anterior. */
  declare previousFrom: string | null | undefined;
  /** El `id` de los botones que van a la primera. */
  declare firstFrom: string | null | undefined;
  /** El `id` de los botones que van a la última. */
  declare lastFrom: string | null | undefined;
  /** El `id` de lo que carga más: un botón o un `iron-scroll-threshold`. */
  declare moreFrom: string | null | undefined;
  /** El `id` de un control con el número de página, en los dos sentidos. */
  declare pageFrom: string | null | undefined;
  /** El `id` de un control que dice cuántos van en cada página. */
  declare pageSizeFrom: string | null | undefined;
  /** El `id` de dónde se escribe por qué página va. */
  declare infoTo: string | null | undefined;
  /** Cómo se escribe: `{from}–{to} de {total}`. */
  declare infoFormat: string | null | undefined;

  private _pager: Paginator<unknown> | null = null;
  private _unsubscribe: (() => void) | null = null;
  private _state: PageState<unknown> | null = null;
  private _pending = false;
  private _rebuild = true;
  private _dataChanged = false;
  private _target: Linked | null = null;
  private _controls: Array<{ element: HTMLElement; action: Action; type: string; handler: EventListener }> = [];
  private _cacheElement: CacheProvider | null = null;
  /** Principio de las claves de estas páginas en la caché. */
  private _cachePrefix: unknown[] | null = null;
  private _refreshing = false;
  /** Lo que nombran `for` y los demás puede llegar después, o cambiarse. */
  private readonly _named = new IdWatch(this, () => {
    this._connectLinks();
    this._output();
  });
  private readonly _source = new ElementLink(this, () => {
    this._dataChanged = true;
    this._schedule();
  });
  private readonly _pageLink = new ElementLink(this, (value) => {
    const page = Number(value);
    if (Number.isFinite(page) && page >= 1 && page !== this.page) this.page = Math.floor(page);
  });
  private readonly _sizeLink = new ElementLink(this, (value) => {
    const size = Number(value);
    if (Number.isFinite(size) && size >= 1) this.pageSize = Math.floor(size);
  });

  constructor() {
    super();
    this.page = 1;
    this.pageSize = 10;
    this.cursor = false;
    this.appendMode = false;
    this.keepPage = false;
    this.noCache = false;
    this.prefetch = false;
  }

  /* ---------- Lectura ---------- */

  /** Lo que se ve: la página actual o, con `append`, todo lo cargado. */
  get paged(): unknown[] {
    return this._state?.items ?? [];
  }

  /** Todo sobre la página: `page`, `from`, `to`, `total`, `pages` y lo demás. */
  get info(): PageInfo | null {
    return this._state?.info ?? null;
  }

  /** Cuántos hay en total. `null` si no se sabe. */
  get total(): number | null {
    return this.info?.total ?? null;
  }

  /** Cuántas páginas hay. `null` si no se sabe. */
  get pageCount(): number | null {
    return this.info?.pageCount ?? null;
  }

  /** Hay otra detrás. */
  get hasNext(): boolean {
    return this.info?.hasNext ?? false;
  }

  /** Hay otra delante. */
  get hasPrevious(): boolean {
    return this.info?.hasPrevious ?? false;
  }

  /** Está trayendo una página. */
  get loading(): boolean {
    return this.info?.loading ?? false;
  }

  /** Por qué falló la última página, o `null`. */
  get error(): unknown {
    return this.info?.error ?? null;
  }

  /* ---------- Navegación ---------- */

  /** Pasa a la siguiente. */
  next(): Promise<unknown> {
    return this._go((pager) => pager.next());
  }

  /** Vuelve a la anterior. */
  previous(): Promise<unknown> {
    return this._go((pager) => pager.previous());
  }

  /** Va a la primera. */
  first(): Promise<unknown> {
    return this._go((pager) => pager.first());
  }

  /** Va a la última, si se sabe cuál es. */
  last(): Promise<unknown> {
    return this._go((pager) => pager.last());
  }

  /** Va a esa página. */
  goTo(page: number): Promise<unknown> {
    return this._go((pager) => pager.goTo(page));
  }

  /** Trae la siguiente y la suma a lo que se ve. */
  loadMore(): Promise<unknown> {
    return this._go((pager) => pager.loadMore());
  }

  /** Trae la anterior y la pone delante de lo que se ve. */
  loadPrevious(): Promise<unknown> {
    return this._go((pager) => pager.loadPrevious());
  }

  /** Vuelve a pedir lo que se ve, sin usar lo recordado (tampoco lo de la caché). */
  reload(): Promise<unknown> {
    this._ensure();
    if (this._cacheElement && this._cachePrefix) this._cacheElement.delete({ prefix: this._cachePrefix });
    return this._go((pager) => pager.reload());
  }

  /** Olvida lo cargado y vuelve a la primera página. */
  reset(): Promise<unknown> {
    return this._go((pager) => pager.reset(1));
  }

  private _go(step: (pager: Paginator<unknown>) => Promise<PageState<unknown>>): Promise<unknown> {
    this._ensure();
    if (!this._pager) return Promise.resolve(this.paged);
    return step(this._pager).then(
      () => this.paged,
      (error: unknown) => {
        this._error(error);
        return this.paged;
      },
    );
  }

  /* ---------- Ciclo ---------- */

  override connectedCallback(): void {
    super.connectedCallback();
    this._connectLinks();
    // De vuelta en la página: otra vez atenta a lo que renueve la caché.
    if (this._cachePrefix) this._watchCache(this._cacheProvider());
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._named.stop();
    this._source.disconnect();
    this._pageLink.disconnect();
    this._sizeLink.disconnect();
    this._unbindControls();
    this._pager?.abort();
    this._target = null;
    this._watchCache(null);
  }

  protected override updated(changed: PropertyValues<this>): void {
    const links = ['for', 'from', 'fromProperty', 'pageFrom', 'pageSizeFrom', 'nextFrom', 'previousFrom', 'firstFrom', 'lastFrom', 'moreFrom', 'infoTo'] as const;
    if (links.some((key) => changed.has(key))) this._connectLinks();
    const rebuild = ['source', 'src', 'cache', 'params', 'fetchOptions', 'cursor', 'appendMode', 'noCache', 'prefetch', 'itemsPath', 'totalPath', 'nextCursorPath', 'previousCursorPath', 'hasNextPath', 'from', 'fromProperty'] as const;
    if (rebuild.some((key) => changed.has(key))) this._rebuild = true;
    if (changed.has('items')) this._dataChanged = true;
    if (changed.has('pageSize') && this._pager && !this._rebuild) void this._pager.setPageSize(this.pageSize).catch((error: unknown) => this._error(error));
    if (changed.has('page') && this._pager && !this._rebuild && !this._dataChanged && this.page !== this._state?.info.page) {
      const target = this.page;
      void this._pager.goTo(target).catch((error: unknown) => this._error(error));
    }
    if (changed.has('infoFormat')) this._writeInfo();
    this._schedule();
  }

  private _connectLinks(): void {
    if (!this.isConnected) return;
    this._source.connect(this.from, this.fromProperty, dataProperty);
    if (this._pageLink.connect(this.pageFrom, null, guessProperty)) {
      const page = Number(this._pageLink.value);
      if (Number.isFinite(page) && page >= 1) this.page = Math.floor(page);
    }
    if (this._sizeLink.connect(this.pageSizeFrom, null, guessProperty)) {
      const size = Number(this._sizeLink.value);
      if (Number.isFinite(size) && size >= 1) this.pageSize = Math.floor(size);
    }
    const root = this.getRootNode() as Document | ShadowRoot;
    const controls = [this.nextFrom, this.previousFrom, this.firstFrom, this.lastFrom, this.moreFrom].flatMap(splitList);
    const [target] = this._named.watch([this.for || null, this.infoTo, ...controls]);
    this._target = this.for ? ((target ?? null) as Linked | null) : null;
    if (this._target && !this._target.matches(':defined')) void customElements.whenDefined(this._target.localName).then(() => this._output());
    this._bindControls(root);
    this._writeInfo();
  }

  private _bindControls(root: Document | ShadowRoot): void {
    this._unbindControls();
    const add = (list: string | null | undefined, action: Action) => {
      for (const id of splitList(list)) {
        const element = root.getElementById?.(id) as HTMLElement | null;
        if (!element) continue;
        const threshold = element.localName === 'iron-scroll-threshold';
        const type = threshold ? (action === 'previous' || action === 'first' ? 'upper-threshold' : 'lower-threshold') : 'click';
        const handler: EventListener = () => {
          if (!threshold && (element as HTMLElement & { disabled?: boolean }).disabled) return;
          const run =
            action === 'more' || (threshold && action === 'next')
              ? this.loadMore()
              : threshold && action === 'previous'
                ? this.loadPrevious()
                : this[action as 'next' | 'previous' | 'first' | 'last']();
          if (threshold) {
            // El aviso vuelve a vigilar cuando lo nuevo ya está dibujado.
            void run.then(() => requestAnimationFrame(() => (element as HTMLElement & { clearTriggers?: () => void }).clearTriggers?.()));
          }
        };
        element.addEventListener(type, handler);
        this._controls.push({ element, action, type, handler });
      }
    };
    add(this.nextFrom, 'next');
    add(this.previousFrom, 'previous');
    add(this.firstFrom, 'first');
    add(this.lastFrom, 'last');
    add(this.moreFrom, 'more');
    this._updateControls();
  }

  private _unbindControls(): void {
    for (const { element, type, handler } of this._controls) element.removeEventListener(type, handler);
    this._controls = [];
  }

  private _updateControls(): void {
    const info = this.info;
    for (const { element, action } of this._controls) {
      if (element.localName === 'iron-scroll-threshold' || !('disabled' in element)) continue;
      const loading = info?.loading ?? false;
      const can =
        action === 'next' || action === 'more'
          ? Boolean(info?.hasNext) && !(action === 'more' && loading)
          : action === 'previous' || action === 'first'
            ? Boolean(info?.hasPrevious)
            : Boolean(info?.hasNext) && info?.pageCount !== null && !this.cursor;
      (element as HTMLElement & { disabled: boolean }).disabled = !can;
    }
  }

  /** Varios cambios seguidos se resuelven una sola vez. */
  private _schedule(): void {
    if (this._pending) return;
    this._pending = true;
    queueMicrotask(() => {
      this._pending = false;
      this._ensure();
    });
  }

  private _currentSource(): PageSource<unknown> | unknown[] | null {
    this._cachePrefix = null;
    if (this.source) return this.source;
    if (this.src) {
      const provider = this._cacheProvider();
      this._watchCache(provider);
      // Lo que dice el servidor de guardar cada respuesta llega a su carga en la caché.
      const contexts = new WeakMap<AbortSignal, CacheLoadContext>();
      const base = fetchSource<unknown>({
        url: this.src,
        params: this.params ?? undefined,
        items: this.itemsPath || undefined,
        total: this.totalPath || undefined,
        nextCursor: this.nextCursorPath || undefined,
        previousCursor: this.previousCursorPath || undefined,
        hasNext: this.hasNextPath || undefined,
        init: this.fetchOptions ?? undefined,
        fetch: provider
          ? (input, init) =>
              fetch(input, init).then((response) => {
                const context = init?.signal ? contexts.get(init.signal) : undefined;
                if (context) applyCacheControl(context, response.headers.get('cache-control'));
                return response;
              })
          : undefined,
      });
      if (!provider) return base;
      const init = this.fetchOptions ?? {};
      const headers: Record<string, string> = {};
      new Headers(init.headers ?? {}).forEach((value, name) => (headers[name] = value));
      const memoryOnly = isPersonalRequest(headers, init.credentials === 'include');
      const prefix: unknown[] = [
        'iron-paginate',
        this.src,
        this.params ?? null,
        this.itemsPath ?? null,
        this.totalPath ?? null,
        this.nextCursorPath ?? null,
        this.previousCursorPath ?? null,
        this.hasNextPath ?? null,
        headers,
        init.credentials ?? 'same-origin',
      ];
      this._cachePrefix = prefix;
      const cursor = this.cursor;
      return (request) =>
        provider.load(
          [...prefix, cursor ? request.cursor : request.page, request.pageSize],
          (context) => {
            contexts.set(context.signal, context);
            return base({ ...request, signal: context.signal });
          },
          { signal: request.signal, persist: !memoryOnly, revalidate: !this._refreshing },
        ) as Promise<PageResult<unknown>>;
    }
    if (this.items) return Array.from(this.items);
    if (this.from) {
      const value = this._source.value;
      return Array.isArray(value) ? value : value === null || value === undefined ? [] : [value];
    }
    return null;
  }

  private _cacheProvider(): CacheProvider | null {
    if (!this.cache || !this.isConnected) return null;
    const root = this.getRootNode() as Document | ShadowRoot;
    const found = (root.getElementById?.(this.cache) ?? null) as (HTMLElement & Partial<CacheProvider>) | null;
    if (!found) return null;
    if (typeof found.load !== 'function') {
      // Aún sin definir: se rehace la fuente cuando lo esté.
      if (!found.matches(':defined')) {
        void customElements.whenDefined(found.localName).then(() => {
          this._rebuild = true;
          this._schedule();
        });
      }
      return null;
    }
    return found as CacheProvider;
  }

  private _watchCache(provider: CacheProvider | null): void {
    if (provider === this._cacheElement) return;
    this._cacheElement?.removeEventListener('iron-cache-refresh', this._onCacheRefresh);
    this._cacheElement = provider;
    provider?.addEventListener('iron-cache-refresh', this._onCacheRefresh);
  }

  /** La caché renovó en segundo plano una de estas páginas: se vuelve a leer lo que se ve (sin renovar otra vez). */
  private readonly _onCacheRefresh = (event: Event): void => {
    const provider = this._cacheElement;
    if (!provider || !this._cachePrefix || !this._pager || this._refreshing) return;
    const key = (event as CustomEvent<{ key: string }>).detail.key;
    if (!key.startsWith(provider.keyOf(this._cachePrefix).slice(0, -1) + ',')) return;
    this._refreshing = true;
    void this._pager
      .reload()
      .catch((error: unknown) => this._error(error))
      .finally(() => (this._refreshing = false));
  };

  /**
   * Crea el paginador si cambió la forma de paginar; si solo cambiaron los
   * datos, se los da. La primera vez empieza en `page`; después, con datos
   * nuevos, en la primera (o en la misma, con `keep-page`).
   */
  private _ensure(): void {
    if (!this.isConnected) return;
    if (!this._target && this.for) this._connectLinks();
    if (!this._rebuild && !this._dataChanged) return;
    const dataChanged = this._dataChanged;
    this._dataChanged = false;
    const source = this._currentSource();
    if (!source) {
      this._rebuild = false;
      return;
    }
    const first = !this._pager;
    const start = this.cursor ? 1 : first || this.keepPage ? Math.max(1, this.page) : 1;
    if (this._rebuild || first) {
      this._rebuild = false;
      this._unsubscribe?.();
      this._pager?.abort();
      const pager = new Paginator<unknown>(source, {
        pageSize: this.pageSize,
        cursor: this.cursor,
        append: this.appendMode,
        // Con `iron-cache`, ella decide qué sigue fresco.
        cache: !this.noCache && !this._cachePrefix,
        prefetch: this.prefetch,
      });
      this._pager = pager;
      this._unsubscribe = pager.subscribe((state) => this._update(state));
      void pager.reset(start).catch((error: unknown) => this._error(error));
    } else if (dataChanged) {
      void this._pager!.setSource(source, start).catch((error: unknown) => this._error(error));
    }
  }

  private _update(state: PageState<unknown>): void {
    const previous = this._state;
    this._state = state;
    const info = state.info;
    this.toggleAttribute('loading', info.loading);
    this.toggleAttribute('empty', !info.loading && info.empty && !info.error);
    this.toggleAttribute('at-start', !info.hasPrevious);
    this.toggleAttribute('at-end', !info.hasNext);
    if (info.error && info.error !== previous?.info.error) this._error(info.error);
    if (previous?.items !== state.items) this._output();
    if (info.page !== this.page) {
      this.page = info.page;
      notify(this, 'page-changed', info.page);
    }
    if (this._pageLink.element) this._pageLink.value = this._asControlValue(this._pageLink.value, info.page);
    this._updateControls();
    this._writeInfo();
    notify(this, 'info-changed', info);
  }

  private _output(): void {
    const items = this.paged;
    if (this._target) this._target[this.toProperty || 'items'] = items;
    notify(this, 'paged-changed', items);
  }

  private _error(error: unknown): void {
    this.dispatchEvent(new CustomEvent('iron-paginate-error', { detail: { error }, bubbles: true, composed: true }));
  }

  /** La página con el tipo que usa el control: texto en un campo, número en un deslizador. */
  private _asControlValue(current: unknown, page: number): unknown {
    return typeof current === 'string' ? String(page) : page;
  }

  private _writeInfo(): void {
    if (!this.infoTo || !this.isConnected) return;
    const root = this.getRootNode() as Document | ShadowRoot;
    const target = root.getElementById?.(this.infoTo);
    if (!target) return;
    const info = this.info;
    if (!info) {
      target.textContent = '';
      return;
    }
    const format = this.infoFormat || (info.total === null ? '{from}–{to}' : '{from}–{to} de {total}');
    const values: Record<string, unknown> = { ...info, total: info.total ?? '?', pageCount: info.pageCount ?? '?' };
    target.textContent = format.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? ''));
  }
}

customElements.define('iron-paginate', IronPaginate);

declare global {
  interface HTMLElementTagNameMap {
    'iron-paginate': IronPaginate;
  }
}
