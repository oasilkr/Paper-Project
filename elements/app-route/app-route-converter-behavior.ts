/**
 * `app-route-converter-behavior` sobre Lit: traduce entre una dirección
 * (`path` y `queryParams`) y un objeto de ruta (`route`).
 *
 * Comportamiento tomado de `@polymer/app-route` 3.x.
 * Valores originales: Copyright (c) 2016 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { notify } from '../iron-behaviors/element-link.js';
import type { QueryParams } from '../iron-location/iron-query-params.js';

/**
 * Lo que pasa de una pieza a otra: `prefix` es lo ya consumido por las rutas de
 * arriba y `path` lo que queda. `__queryParams` son los parámetros de la
 * consulta, compartidos por toda la cadena. Se tratan como valores: para
 * cambiar algo se crea un objeto nuevo.
 */
export interface AppRouteObject {
  prefix: string | null;
  path: string | null;
  __queryParams: QueryParams | null;
}

/** Lo que ofrece quien usa el comportamiento. */
export interface AppRouteConverter {
  /** La ruta; asignarla cambia `path` y `queryParams`. Evento `route-changed`. */
  route: AppRouteObject | null;
  /** Dirección completa (`prefix` + `path`). Evento `path-changed`. */
  path: string;
  /** Parámetros de la consulta. Evento `query-params-changed`. */
  queryParams: QueryParams;
  /** Se llama tras cambiar `path`; lo redefine quien la guarda en otro sitio. */
  _pathChanged(): void;
  /** Se llama tras cambiar `queryParams`. */
  _queryParamsChanged(): void;
  /** Crea la ruta que corresponde a `path` y `queryParams`, si cambió. */
  _locationChanged(): void;
}

type Constructor<T> = abstract new (...args: any[]) => T;

/**
 * Añade el comportamiento a cualquier elemento. Quien lo usa puede redefinir
 * `_pathChanged()` y `_queryParamsChanged()` para enterarse de los cambios que
 * llegan por la ruta.
 */
export function AppRouteConverterMixin<T extends Constructor<HTMLElement>>(Base: T): T & Constructor<AppRouteConverter> {
  const Parent = Base as unknown as new (...args: any[]) => HTMLElement;
  class Converter extends Parent implements AppRouteConverter {
    _route: AppRouteObject | null = null;
    _path = '';
    _queryParams: QueryParams = {};
    /** Mientras se copia la ruta en `path` y `queryParams`. */
    _fromRoute = false;

    get route(): AppRouteObject | null {
      return this._route;
    }

    set route(value: AppRouteObject | null) {
      if (value === this._route) return;
      this._route = value ?? null;
      notify(this, 'route-changed', this._route);
      if (!value) return;
      this._fromRoute = true;
      try {
        this.path = (value.prefix ?? '') + (value.path ?? '');
        this.queryParams = value.__queryParams ?? {};
      } finally {
        this._fromRoute = false;
      }
    }

    get path(): string {
      return this._path;
    }

    set path(value: string) {
      const next = value ?? '';
      if (next === this._path) return;
      this._path = next;
      notify(this, 'path-changed', next);
      this._pathChanged();
      this._locationChanged();
    }

    get queryParams(): QueryParams {
      return this._queryParams;
    }

    set queryParams(value: QueryParams) {
      const next = value ?? {};
      if (next === this._queryParams) return;
      this._queryParams = next;
      notify(this, 'query-params-changed', next);
      this._queryParamsChanged();
      this._locationChanged();
    }

    /** Lo redefine quien guarda la dirección en otro sitio. */
    _pathChanged(): void {}

    /** Lo redefine quien guarda la consulta en otro sitio. */
    _queryParamsChanged(): void {}

    /** Una dirección nueva crea una ruta nueva, sin prefijo. */
    _locationChanged(): void {
      if (this._fromRoute) return;
      const route = this._route;
      if (route && route.path === this._path && route.__queryParams === this._queryParams) return;
      this.route = { prefix: '', path: this._path, __queryParams: this._queryParams };
    }
  }
  return Converter as unknown as T & Constructor<AppRouteConverter>;
}
