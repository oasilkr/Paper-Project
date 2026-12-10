/**
 * `iron-paginate` sobre Lit. Elemento propio de Paper: no hay original en
 * Polymer.
 */
import { LitElement, css, type PropertyDeclarations, type PropertyValues } from 'lit';
import { ElementLink, dataProperty, guessProperty, notify } from '../iron-behaviors/element-link.js';
import { Paginator, fetchSource, type PageInfo, type PageSource, type PageState } from '../iron-paginator/iron-paginator.js';

export { Paginator, arraySource, fetchSource, iterableSource, pageWindow, paginate } from '../iron-paginator/iron-paginator.js';
export type { FetchSourceOptions, PageInfo, PageRequest, PageResult, PageSource, PageState, PaginatorOptions } from '../iron-paginator/iron-paginator.js';

type Linked = HTMLElement & Record<string, unknown>;
type Action = 'next' | 'previous' | 'first' | 'last' | 'more';

const ids = (value: string | null | undefined): string[] =>
  (value ?? '')
    .split(/[\s,]+/)
    .map((one) => one.trim())
    .filter(Boolean);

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
 * propiedad `items` de `for` (o `to-property`) y a `paged`.
 *
 * Modos: por páginas (por defecto), `cursor` (por cursores, con historial
 * para volver), `append` (cargar más: las páginas se van sumando; también
 * hacia atrás con `loadPrevious`).
 *
 * Sin script: `next-from`, `previous-from`, `first-from`, `last-from` y
 * `more-from` llevan los `id` de botones (separados por comas), que se
 * desactivan cuando no hay adónde ir; un `iron-scroll-threshold` en
 * `more-from` o `next-from` carga al llegar al final (y en `previous-from`,
 * al principio). `page-from` y `page-size-from` toman la página y el tamaño
 * de un control (y le devuelven la página). `info-to` escribe en un elemento
 * el texto de `info-format`: `{from}–{to} de {total}` (también `{page}`,
 * `{pageCount}`, `{pageSize}`, `{count}`).
 *
 * Atributos: `page`, `page-size` (10), `cursor`, `append`, `keep-page` (no
 * vuelve a la primera página cuando cambian los datos), `no-cache`,
 * `prefetch` (trae la siguiente por adelantado), `src`, `items-path`,
 * `total-path`, `next-cursor-path`, `previous-cursor-path`, `has-next-path`,
 * `for`, `from`, `from-property`, `to-property`. Refleja `loading`, `empty`,
 * `at-start` y `at-end`, para el estilo (`:has(iron-paginate[loading])`).
 *
 * Propiedades: `items`, `source`, `params` (más valores para `src`),
 * `fetchOptions` (cabeceras…). Solo lectura: `paged`, `info` (todos los
 * metadatos, con `pages` para botones de página), `total`, `pageCount`,
 * `hasNext`, `hasPrevious`, `loading`, `error`. Métodos: `next()`,
 * `previous()`, `first()`, `last()`, `goTo(page)`, `loadMore()`,
 * `loadPrevious()`, `reload()`, `reset()`.
 *
 * Eventos (`detail.value`, sin burbujeo): `paged-changed`, `info-changed`,
 * `page-changed`. Con un fallo, `iron-paginate-error` (`detail.error`) y se
 * queda lo que había.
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

  declare items: Iterable<unknown> | null | undefined;
  declare source: PageSource<unknown> | null | undefined;
  declare params: Readonly<Record<string, unknown>> | null | undefined;
  declare fetchOptions: RequestInit | null | undefined;
  declare src: string | null | undefined;
  declare page: number;
  declare pageSize: number;
  declare cursor: boolean;
  /** Atributo `append` (la propiedad no puede llamarse así: `append()` es de todos los elementos). */
  declare appendMode: boolean;
  declare keepPage: boolean;
  declare noCache: boolean;
  declare prefetch: boolean;
  declare itemsPath: string | null | undefined;
  declare totalPath: string | null | undefined;
  declare nextCursorPath: string | null | undefined;
  declare previousCursorPath: string | null | undefined;
  declare hasNextPath: string | null | undefined;
  declare for: string | null | undefined;
  declare from: string | null | undefined;
  declare fromProperty: string | null | undefined;
  declare toProperty: string | null | undefined;
  declare nextFrom: string | null | undefined;
  declare previousFrom: string | null | undefined;
  declare firstFrom: string | null | undefined;
  declare lastFrom: string | null | undefined;
  declare moreFrom: string | null | undefined;
  declare pageFrom: string | null | undefined;
  declare pageSizeFrom: string | null | undefined;
  declare infoTo: string | null | undefined;
  declare infoFormat: string | null | undefined;

  private _pager: Paginator<unknown> | null = null;
  private _unsubscribe: (() => void) | null = null;
  private _state: PageState<unknown> | null = null;
  private _pending = false;
  private _rebuild = true;
  private _dataChanged = false;
  private _target: Linked | null = null;
  private _controls: Array<{ element: HTMLElement; action: Action; type: string; handler: EventListener }> = [];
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

  get info(): PageInfo | null {
    return this._state?.info ?? null;
  }

  get total(): number | null {
    return this.info?.total ?? null;
  }

  get pageCount(): number | null {
    return this.info?.pageCount ?? null;
  }

  get hasNext(): boolean {
    return this.info?.hasNext ?? false;
  }

  get hasPrevious(): boolean {
    return this.info?.hasPrevious ?? false;
  }

  get loading(): boolean {
    return this.info?.loading ?? false;
  }

  get error(): unknown {
    return this.info?.error ?? null;
  }

  /* ---------- Navegación ---------- */

  next(): Promise<unknown> {
    return this._go((pager) => pager.next());
  }

  previous(): Promise<unknown> {
    return this._go((pager) => pager.previous());
  }

  first(): Promise<unknown> {
    return this._go((pager) => pager.first());
  }

  last(): Promise<unknown> {
    return this._go((pager) => pager.last());
  }

  goTo(page: number): Promise<unknown> {
    return this._go((pager) => pager.goTo(page));
  }

  loadMore(): Promise<unknown> {
    return this._go((pager) => pager.loadMore());
  }

  loadPrevious(): Promise<unknown> {
    return this._go((pager) => pager.loadPrevious());
  }

  reload(): Promise<unknown> {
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
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._source.disconnect();
    this._pageLink.disconnect();
    this._sizeLink.disconnect();
    this._unbindControls();
    this._pager?.abort();
    this._target = null;
  }

  protected override updated(changed: PropertyValues<this>): void {
    const links = ['for', 'from', 'fromProperty', 'pageFrom', 'pageSizeFrom', 'nextFrom', 'previousFrom', 'firstFrom', 'lastFrom', 'moreFrom', 'infoTo'] as const;
    if (links.some((key) => changed.has(key))) this._connectLinks();
    const rebuild = ['source', 'src', 'params', 'fetchOptions', 'cursor', 'appendMode', 'noCache', 'prefetch', 'itemsPath', 'totalPath', 'nextCursorPath', 'previousCursorPath', 'hasNextPath', 'from', 'fromProperty'] as const;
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
    this._target = this.for ? ((root.getElementById?.(this.for) ?? null) as Linked | null) : null;
    if (this._target && !this._target.matches(':defined')) void customElements.whenDefined(this._target.localName).then(() => this._output());
    this._bindControls(root);
    this._writeInfo();
  }

  private _bindControls(root: Document | ShadowRoot): void {
    this._unbindControls();
    const add = (list: string | null | undefined, action: Action) => {
      for (const id of ids(list)) {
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
    if (this.source) return this.source;
    if (this.src) {
      return fetchSource({
        url: this.src,
        params: this.params ?? undefined,
        items: this.itemsPath || undefined,
        total: this.totalPath || undefined,
        nextCursor: this.nextCursorPath || undefined,
        previousCursor: this.previousCursorPath || undefined,
        hasNext: this.hasNextPath || undefined,
        init: this.fetchOptions ?? undefined,
      });
    }
    if (this.items) return Array.from(this.items);
    if (this.from) {
      const value = this._source.value;
      return Array.isArray(value) ? value : value === null || value === undefined ? [] : [value];
    }
    return null;
  }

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
        cache: !this.noCache,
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
