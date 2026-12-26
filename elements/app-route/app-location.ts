/**
 * `app-location` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/app-route` 3.x.
 * Valores originales: Copyright (c) 2016 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import '../iron-location/iron-location.js';
import type { IronLocation } from '../iron-location/iron-location.js';
import { decodeParams, encodeParams } from '../iron-location/iron-query-params.js';
import { AppRouteConverterMixin } from './app-route-converter-behavior.js';

export type { AppRouteObject } from './app-route-converter-behavior.js';

/**
 * La dirección de la página como ruta, el principio de una cadena de
 * `app-route`:
 *
 *     <app-location id="ubicacion" use-hash-as-path></app-location>
 *     <app-route from="ubicacion" pattern="/:pagina" for="paginas"></app-route>
 *
 * `route` cambia con la dirección (enlaces, atrás, adelante) y cambiarla
 * cambia la dirección sin recargar. Los clics en enlaces del mismo sitio no
 * recargan la página.
 *
 * Eventos: `route-changed` (cambia la ruta; `detail.value`), `path-changed`
 * (cambia la dirección; `detail.value`), `query-params-changed` (cambian los
 * parámetros de la consulta; `detail.value`). No se ve.
 */
export class AppLocation extends AppRouteConverterMixin(LitElement) {
  static override styles = css`
    :host {
      display: none !important;
    }
  `;

  static override properties: PropertyDeclarations = {
    useHashAsPath: { type: Boolean, attribute: 'use-hash-as-path' },
    urlSpaceRegex: { type: String, attribute: 'url-space-regex' },
    dwellTime: { type: Number, attribute: 'dwell-time' },
    path: { type: String, noAccessor: true },
    queryParams: { attribute: false, noAccessor: true },
    route: { attribute: false, noAccessor: true },
  };

  /** Toma la ruta de lo que va tras `#`: no hay que preparar el servidor. */
  declare useHashAsPath: boolean;
  /** Qué enlaces no recargan la página. Vacío, todos los del sitio. */
  declare urlSpaceRegex: string | RegExp;
  /** Los milisegundos que tiene que durar una dirección para que Atrás vuelva a ella. */
  declare dwellTime: number;

  private readonly _location = document.createElement('iron-location') as IronLocation;
  private _ready = false;

  constructor() {
    super();
    this.useHashAsPath = false;
    this.urlSpaceRegex = '';
    this.dwellTime = 2000;
    this._location.addEventListener('path-changed', () => this._computeRoutePath());
    this._location.addEventListener('hash-changed', () => this._computeRoutePath());
    this._location.addEventListener('query-changed', () => this._readQuery());
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._applyOptions();
    if (this._location.parentNode !== this.renderRoot) this.renderRoot.append(this._location);
    this._computeRoutePath();
    this._readQuery();
    // Con la dirección vacía no hubo cambio, pero la ruta hace falta igual.
    this._locationChanged();
    this._ready = true;
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._ready = false;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    this._applyOptions();
    if (changed.has('useHashAsPath') && this.isConnected) this._computeRoutePath();
  }

  override render() {
    return nothing;
  }

  override _pathChanged(): void {
    if (!this._ready) return;
    if (this.useHashAsPath) this._location.hash = this.path;
    else this._location.path = this.path;
  }

  override _queryParamsChanged(): void {
    if (!this._ready) return;
    this._location.query = encodeParams(this.queryParams);
  }

  private _applyOptions(): void {
    this._location.urlSpaceRegex = this.urlSpaceRegex;
    this._location.dwellTime = this.dwellTime;
  }

  private _computeRoutePath(): void {
    this.path = this.useHashAsPath ? this._location.hash : this._location.path;
  }

  private _readQuery(): void {
    const query = this._location.query;
    // Los mismos parámetros en otro objeto no son un cambio.
    if (encodeParams(this.queryParams) === encodeParams(decodeParams(query))) return;
    this.queryParams = decodeParams(query);
  }
}

customElements.define('app-location', AppLocation);

declare global {
  interface HTMLElementTagNameMap {
    'app-location': AppLocation;
  }
}
