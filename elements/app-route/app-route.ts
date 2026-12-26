/**
 * `app-route` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/app-route` 3.x.
 * Valores originales: Copyright (c) 2016 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import type { QueryParams } from '../iron-location/iron-query-params.js';
import { IdWatch, notify } from '../iron-behaviors/element-link.js';
import type { AppRouteObject } from './app-route-converter-behavior.js';

export type { AppRouteObject } from './app-route-converter-behavior.js';

export type AppRouteData = Record<string, string>;

type Selectable = HTMLElement & { selected?: unknown };
type RouteSource = HTMLElement & { route?: AppRouteObject | null; tail?: AppRouteObject | null };

const emptyTail = (): AppRouteObject => ({ prefix: null, path: null, __queryParams: null });

/**
 * Compara una ruta con un patrón de segmentos separados por `/`. Con el patrón
 * `/:pagina` y la ruta `/personas/ana`: `active` es `true`, `data` es
 * `{ pagina: 'personas' }` y `tail` lleva `/ana`, el resto, para la ruta
 * siguiente. `/foo` encaja con `/foo` y `/foo/bar`, no con `/foobar`.
 *
 * Cambiar `data` cambia la ruta (y suelta el resto); cambiar `tail` o
 * `queryParams`, también. Todo sube por la cadena hasta la dirección.
 *
 *     <app-location id="ubicacion" use-hash-as-path></app-location>
 *     <app-route id="raiz" from="ubicacion" pattern="/:pagina" for="pestanas paginas" auto-activate></app-route>
 *     <app-route from="raiz" pattern="/:nombre" for="personas"></app-route>
 *
 * Eventos: `route-changed` (cambia la ruta; `detail.value`), `data-changed`
 * (cambian los valores del patrón; `detail.value`), `tail-changed` (cambia el
 * resto; `detail.value`), `query-params-changed` (cambian los parámetros de la
 * consulta; `detail.value`), `active-changed` (empieza o deja de encajar;
 * `detail.value`). No se ve.
 */
export class AppRoute extends LitElement {
  static override styles = css`
    :host {
      display: none !important;
    }
  `;

  static override properties: PropertyDeclarations = {
    pattern: { type: String, noAccessor: true },
    route: { attribute: false, noAccessor: true },
    data: { attribute: false, noAccessor: true },
    tail: { attribute: false, noAccessor: true },
    queryParams: { attribute: false, noAccessor: true },
    autoActivate: { type: Boolean, attribute: 'auto-activate', noAccessor: true },
    from: { type: String },
    for: { type: String },
    forKey: { type: String, attribute: 'for-key' },
  };

  /** El `id` de quien da la ruta: un `app-location`, un `app-route-converter` u otro `app-route`, del que toma el resto. */
  declare from: string | null | undefined;
  /** Los `id`, separados por espacios, de lo que se elige con la ruta: unas páginas, unas pestañas, una lista. Elegir ahí cambia la ruta. */
  declare for: string | null | undefined;
  /** Qué valor del patrón se elige en `for`. Sin él, el primero. */
  declare forKey: string | null | undefined;

  private _route: AppRouteObject | null = null;
  private _pattern = '';
  private _data: AppRouteData = {};
  private _tail: AppRouteObject = emptyTail();
  private _queryParams: QueryParams = {};
  private _active = false;
  private _autoActivate = false;
  /** Lo que el patrón consumió de la ruta, o `null` si no encaja. */
  private _matched: string | null = '';
  /** Los valores de `data` que había en la dirección. */
  private _dataInUrl: AppRouteData = {};
  private _queryParamsUpdating = false;
  private _settingTargets = false;
  private _source: RouteSource | null = null;
  private _targets: Selectable[] = [];

  /** La ruta que llega. Con `from` no hace falta ponerla. */
  get route(): AppRouteObject | null {
    return this._route;
  }

  set route(value: AppRouteObject | null) {
    if (value === this._route) return;
    this._route = value ?? null;
    notify(this, 'route-changed', this._route);
    this._routeChanged();
  }

  /** Con qué se compara: `/pedidos/:numero`. Lo que empieza por `:` es un valor. */
  get pattern(): string {
    return this._pattern;
  }

  set pattern(value: string) {
    const next = value ?? '';
    if (next === this._pattern) return;
    this._pattern = next;
    this._tryToMatch();
  }

  /** Trata la ruta vacía como `/`. */
  get autoActivate(): boolean {
    return this._autoActivate;
  }

  set autoActivate(value: boolean) {
    if (Boolean(value) === this._autoActivate) return;
    this._autoActivate = Boolean(value);
    this._tryToMatch();
  }

  /** Valores de los segmentos `:nombre`. Asignar un objeto nuevo cambia la ruta. */
  get data(): AppRouteData {
    return this._data;
  }

  set data(value: AppRouteData) {
    const next = value ?? {};
    if (next === this._data) return;
    this._data = next;
    notify(this, 'data-changed', next);
    this._updatePathOnDataChange();
    this._syncTargets();
  }

  /** Lo que queda de la ruta, para la ruta siguiente. */
  get tail(): AppRouteObject {
    return this._tail;
  }

  set tail(value: AppRouteObject) {
    const next = value ?? emptyTail();
    if (next === this._tail) return;
    this._tail = next;
    notify(this, 'tail-changed', next);
    this._tailChanged();
  }

  /** Parámetros de la consulta mientras la ruta está activa. */
  get queryParams(): QueryParams {
    return this._queryParams;
  }

  set queryParams(value: QueryParams) {
    const next = value ?? {};
    if (next === this._queryParams) return;
    this._queryParams = next;
    notify(this, 'query-params-changed', next);
    if (!this._active || this._queryParamsUpdating || !this._route) return;
    this._setRoute({ ...this._route, __queryParams: next });
  }

  /** `true` si la ruta encaja con el patrón. Solo lectura. */
  get active(): boolean {
    return this._active;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._connectSource();
    this._connectTargets();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._sourceWatch.stop();
    this._targetsWatch.stop();
    this._listenSource(null);
    this._listenTargets([]);
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('from')) this._connectSource();
    if (changed.has('for') || changed.has('forKey')) this._connectTargets();
  }

  override render() {
    return nothing;
  }

  // Ruta que llega.

  private _routeChanged(): void {
    this._tryToMatch();
    this._routeQueryParamsChanged();
  }

  private _tryToMatch(): void {
    const route = this._route;
    if (!route) return;
    let path = route.path;
    if (this._autoActivate && path === '') path = '/';
    if (!this._pattern) return;
    if (!path) {
      this._reset();
      return;
    }
    const remaining = path.split('/');
    const matched: string[] = [];
    const named: AppRouteData = {};
    for (const piece of this._pattern.split('/')) {
      const pathPiece = remaining.shift();
      if (pathPiece === undefined) {
        this._reset();
        return;
      }
      matched.push(pathPiece);
      if (piece.startsWith(':')) named[piece.slice(1)] = pathPiece;
      else if (piece !== pathPiece) {
        this._reset();
        return;
      }
    }
    this._matched = matched.join('/');
    const tailPrefix = (route.prefix ?? '') + this._matched;
    const tailPath = remaining.length ? `/${remaining.join('/')}` : '';
    this._setActive(true);
    if (this._tail.prefix !== tailPrefix || this._tail.path !== tailPath) {
      this._setTail({ prefix: tailPrefix, path: tailPath, __queryParams: route.__queryParams });
    }
    this._dataInUrl = { ...named };
    if (!sameData(named, this._data)) {
      this._data = named;
      notify(this, 'data-changed', named);
    }
    this._syncTargets();
  }

  private _reset(): void {
    this._matched = null;
    if (this._setActive(false)) this._syncTargets();
  }

  private _setActive(value: boolean): boolean {
    if (value === this._active) return false;
    this._active = value;
    notify(this, 'active-changed', value);
    return true;
  }

  private _setTail(value: AppRouteObject): void {
    this._tail = value;
    notify(this, 'tail-changed', value);
  }

  private _routeQueryParamsChanged(): void {
    const queryParams = this._route?.__queryParams;
    if (!queryParams) return;
    if (this._tail.__queryParams !== queryParams) this._setTail({ ...this._tail, __queryParams: queryParams });
    if (!this._active || this._queryParamsUpdating) return;
    const current = this._queryParams;
    const keys = new Set([...Object.keys(queryParams), ...Object.keys(current)]);
    if ([...keys].every((key) => key in queryParams && key in current && queryParams[key] === current[key])) return;
    this._queryParamsUpdating = true;
    try {
      this.queryParams = { ...queryParams };
    } finally {
      this._queryParamsUpdating = false;
    }
  }

  // Cambios que salen.

  private _tailChanged(): void {
    if (!this._active || !this._route || this._matched === null) return;
    let tailPath = this._tail.path;
    let path = this._matched;
    if (tailPath) {
      if (!tailPath.startsWith('/')) tailPath = `/${tailPath}`;
      path += tailPath;
    }
    const queryParams = this._tail.__queryParams ?? this._route.__queryParams;
    if (path === this._route.path && queryParams === this._route.__queryParams) return;
    this._setRoute({ ...this._route, path, __queryParams: queryParams });
  }

  private _updatePathOnDataChange(): void {
    if (!this._route || !this._active) return;
    const path = this._getLink({});
    if (path === this._getLink(this._dataInUrl)) return;
    this._setRoute({ ...this._route, path });
  }

  /** El patrón con los valores de `data` y `values`; el resto se pierde. */
  private _getLink(values: AppRouteData): string {
    const all: AppRouteData = { ...this._data, ...values };
    return this._pattern
      .split('/')
      .map((piece) => (piece.startsWith(':') ? all[piece.slice(1)] : piece))
      .join('/');
  }

  /** Cambia la ruta, la devuelve a su origen y vuelve a comparar. */
  private _setRoute(route: AppRouteObject): void {
    this._route = route;
    notify(this, 'route-changed', route);
    const source = this._source;
    if (source) {
      if (source.localName === 'app-route') source.tail = route;
      else source.route = route;
    }
    this._routeChanged();
  }

  // `from`

  /** Pueden llegar después, o cambiarse por otros. */
  private readonly _sourceWatch = new IdWatch(this, () => this._connectSource());
  private readonly _targetsWatch = new IdWatch(this, () => this._connectTargets());

  private _connectSource(): void {
    if (!this.isConnected) return;
    this._listenSource(this._sourceWatch.watch([this.from])[0] ?? null);
  }

  private _listenSource(source: RouteSource | null): void {
    if (source === this._source) return;
    this._source?.removeEventListener('route-changed', this._onSourceChanged);
    this._source?.removeEventListener('tail-changed', this._onSourceChanged);
    this._source = source;
    if (!source) return;
    source.addEventListener(source.localName === 'app-route' ? 'tail-changed' : 'route-changed', this._onSourceChanged);
    if (source.matches(':defined')) this._onSourceChanged();
    else void customElements.whenDefined(source.localName).then(() => this._source === source && this._onSourceChanged());
  }

  private readonly _onSourceChanged = (): void => {
    const source = this._source;
    if (!source) return;
    const route = source.localName === 'app-route' ? source.tail : source.route;
    if (route) this.route = route;
  };

  // `for`

  private _connectTargets(): void {
    if (!this.isConnected) return;
    const found = this._targetsWatch.watch((this.for ?? '').split(/\s+/));
    this._listenTargets(found.filter((one): one is HTMLElement => one !== null));
    this._syncTargets();
  }

  private _listenTargets(targets: Selectable[]): void {
    for (const target of this._targets) target.removeEventListener('selected-changed', this._onTargetSelected);
    this._targets = targets;
    for (const target of targets) {
      target.addEventListener('selected-changed', this._onTargetSelected);
      if (!target.matches(':defined')) {
        void customElements.whenDefined(target.localName).then(() => this._targets.includes(target) && this._syncTargets());
      }
    }
  }

  private _key(): string | undefined {
    return this.forKey || this._pattern.split('/').find((piece) => piece.startsWith(':'))?.slice(1);
  }

  private _syncTargets(): void {
    const key = this._key();
    if (!key || !this._targets.length || this._settingTargets) return;
    const wanted = this._active ? this._data[key] : undefined;
    let chosen: unknown;
    this._settingTargets = true;
    try {
      for (const target of this._targets) {
        if (!target.matches(':defined')) continue;
        target.selected = wanted;
        // Con el segmento vacío, lo que el elemento eligió por su cuenta.
        if (this._active && !wanted && target.selected != null && target.selected !== '') chosen ??= target.selected;
      }
    } finally {
      this._settingTargets = false;
    }
    if (chosen !== undefined) this._choose(key, String(chosen));
  }

  private readonly _onTargetSelected = (event: Event): void => {
    if (this._settingTargets) return;
    const key = this._key();
    const value = (event.currentTarget as Selectable).selected;
    if (!key || value == null || value === '') return;
    this._choose(key, String(value));
  };

  private _choose(key: string, value: string): void {
    if (this._active) {
      if (this._data[key] !== value) this.data = { ...this._data, [key]: value };
      else this._syncTargets();
      return;
    }
    // Inactiva: se activa con el patrón, si se conocen todos sus valores.
    const route = this._route;
    if (!route || route.path === null) return;
    const data = { ...this._data, [key]: value };
    const pieces = this._pattern.split('/').filter((piece) => piece.startsWith(':'));
    if (pieces.some((piece) => data[piece.slice(1)] === undefined)) return;
    this._data = data;
    notify(this, 'data-changed', data);
    this._setRoute({ ...route, path: this._getLink({}) });
  }
}

function sameData(a: AppRouteData, b: AppRouteData): boolean {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => key in b && a[key] === b[key]);
}

customElements.define('app-route', AppRoute);

declare global {
  interface HTMLElementTagNameMap {
    'app-route': AppRoute;
  }
}
