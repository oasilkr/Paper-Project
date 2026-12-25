/**
 * `iron-location` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/iron-location` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, type PropertyDeclarations } from 'lit';

const decode = (text: string) => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};

/**
 * Enlaza la dirección de la página en las dos direcciones. Con
 * `/buscar?q=583#detalle`: `path` = `/buscar`, `query` = `q=583`, `hash` =
 * `detalle`. Cambiar una propiedad cambia la dirección (sin recargar) y
 * viceversa.
 *
 * Mientras está en la página, los clics en enlaces del mismo sitio no recargan:
 * solo cambian la dirección (no los de otra ventana, descarga, botón central o
 * con Ctrl/Cmd/Mayús).
 *
 * Cuando cambia la dirección lanza `location-changed` en `window`.
 *
 * Eventos: `path-changed` (cambia `path`; `detail.value`), `query-changed`
 * (cambia `query`; `detail.value`) y `hash-changed` (cambia `hash`;
 * `detail.value`).
 */
export class IronLocation extends LitElement {
  static override styles = css`
    :host {
      display: none !important;
    }
  `;

  static override properties: PropertyDeclarations = {
    path: { type: String, noAccessor: true },
    query: { type: String, noAccessor: true },
    hash: { type: String, noAccessor: true },
    dwellTime: { type: Number, attribute: 'dwell-time' },
    urlSpaceRegex: { type: String, attribute: 'url-space-regex' },
    encodeSpaceAsPlusInQuery: { type: Boolean, attribute: 'encode-space-as-plus-in-query' },
  };

  /** Si la dirección anterior duró menos milisegundos, el historial no guarda las dos. Negativo: las guarda siempre. */
  declare dwellTime: number;
  /** Qué enlaces atiende sin recargar, como expresión regular: `^/app/`. Vacío, todos los del sitio. */
  declare urlSpaceRegex: string | RegExp;
  /** Escribe los espacios de `query` como `+`. */
  declare encodeSpaceAsPlusInQuery: boolean;

  private _path = decode(location.pathname);
  private _query = location.search.slice(1);
  private _hash = decode(location.hash.slice(1));
  private _lastChangedAt = 0;
  private _initialized = false;
  private _dontUpdateUrl = false;

  constructor() {
    super();
    this.dwellTime = 2000;
    this.urlSpaceRegex = '';
    this.encodeSpaceAsPlusInQuery = false;
  }

  /** La ruta de la dirección. */
  get path(): string {
    return this._path;
  }

  set path(value: string) {
    this._set('path', value ?? '');
  }

  /** Lo que va tras `?`, sin él. */
  get query(): string {
    return this._query;
  }

  set query(value: string) {
    this._set('query', value ?? '');
  }

  /** Lo que va tras `#`, sin él. */
  get hash(): string {
    return this._hash;
  }

  set hash(value: string) {
    this._set('hash', value ?? '');
  }

  override connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener('hashchange', this._hashChanged);
    window.addEventListener('location-changed', this._urlChanged);
    window.addEventListener('popstate', this._urlChanged);
    document.body.addEventListener('click', this._globalOnClick);
    // La primera escritura no cuenta como visita breve.
    this._lastChangedAt = performance.now() - (this.dwellTime - 200);
    this._initialized = true;
    this._urlChanged();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener('hashchange', this._hashChanged);
    window.removeEventListener('location-changed', this._urlChanged);
    window.removeEventListener('popstate', this._urlChanged);
    document.body.removeEventListener('click', this._globalOnClick);
    this._initialized = false;
  }

  private _set(key: 'path' | 'query' | 'hash', value: string): void {
    const field = `_${key}` as const;
    if (this[field] === value) return;
    const old = this[field];
    this[field] = value;
    this.requestUpdate(key, old);
    this.dispatchEvent(new CustomEvent(`${key}-changed`, { detail: { value } }));
    this._updateUrl();
  }

  private readonly _hashChanged = (): void => {
    this.hash = decode(location.hash.slice(1));
  };

  private readonly _urlChanged = (): void => {
    this._dontUpdateUrl = true;
    this._hashChanged();
    this.path = decode(location.pathname);
    this.query = location.search.slice(1);
    this._dontUpdateUrl = false;
    this._updateUrl();
  };

  /** La dirección que corresponde a `path`, `query` y `hash`. */
  private _getUrl(): string {
    const path = encodeURI(this._path).replace(/#/g, '%23').replace(/\?/g, '%3F');
    let query = '';
    if (this._query) {
      query = `?${this._query.replace(/#/g, '%23')}`;
      query = this.encodeSpaceAsPlusInQuery
        ? query.replace(/\+/g, '%2B').replace(/ /g, '+').replace(/%20/g, '+')
        : query.replace(/\+/g, '%2B').replace(/ /g, '%20');
    }
    const hash = this._hash ? `#${encodeURI(this._hash)}` : '';
    return path + query + hash;
  }

  private _updateUrl(): void {
    if (this._dontUpdateUrl || !this._initialized) return;
    if (
      this._path === decode(location.pathname) &&
      this._query === location.search.slice(1) &&
      this._hash === decode(location.hash.slice(1))
    ) {
      return;
    }
    const url = new URL(this._getUrl(), `${location.protocol}//${location.host}`).href;
    const now = performance.now();
    // Negativo desactiva la sustitución (el original aún sustituía el primer cambio).
    const replace = this.dwellTime >= 0 && this._lastChangedAt + this.dwellTime > now;
    this._lastChangedAt = now;
    if (replace) history.replaceState({}, '', url);
    else history.pushState({}, '', url);
    window.dispatchEvent(new CustomEvent('location-changed'));
  }

  private readonly _globalOnClick = (event: MouseEvent): void => {
    if (event.defaultPrevented) return;
    const href = this._sameOriginHref(event);
    if (!href) return;
    event.preventDefault();
    if (href === location.href) return;
    history.pushState({}, '', href);
    window.dispatchEvent(new CustomEvent('location-changed'));
  };

  private _sameOriginHref(event: MouseEvent): string | null {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return null;
    const anchor = event.composedPath().find((node): node is HTMLAnchorElement => node instanceof HTMLAnchorElement && Boolean(node.href));
    if (!anchor) return null;
    if (anchor.target === '_blank' || anchor.hasAttribute('download')) return null;
    if ((anchor.target === '_top' || anchor.target === '_parent') && window.top !== window) return null;
    const url = new URL(anchor.href, document.baseURI);
    if (url.origin !== location.origin) return null;
    let normalized = url.pathname + url.search + url.hash;
    if (!normalized.startsWith('/')) normalized = `/${normalized}`;
    const space = this.urlSpaceRegex instanceof RegExp ? this.urlSpaceRegex : new RegExp(this.urlSpaceRegex || '');
    if (!space.test(normalized)) return null;
    return new URL(normalized, location.href).href;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'iron-location': IronLocation;
  }
}

if (!customElements.get('iron-location')) customElements.define('iron-location', IronLocation);
