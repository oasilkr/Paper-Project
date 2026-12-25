/**
 * `iron-ajax` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/iron-ajax` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, type PropertyDeclarations, type PropertyValues } from 'lit';
import { applyCacheControl, isPersonalRequest, type CacheLoadContext, type CacheProvider } from '../iron-behaviors/cached-request.js';
import { changedEvent } from '../iron-behaviors/element-link.js';
import './iron-request.js';
import type { IronRequest, IronRequestOptions, RequestProgress } from './iron-request.js';

export interface IronAjaxError {
  request: IronRequest;
  error: unknown;
  status: number;
  statusText: string;
  response: unknown;
}

/** Lo que, al cambiar, lanza otra petición con `auto`. */
const REQUEST_OPTIONS = [
  'url', 'method', 'params', 'headers', 'contentType', 'body', 'sync', 'handleAs', 'jsonPrefix', 'withCredentials', 'timeout', 'auto',
] as const;

/**
 * Pide datos a un servidor desde el marcado.
 *
 *     <iron-ajax auto url="/datos.json" params='{"q": "gato"}' handle-as="json"></iron-ajax>
 *
 * Con `auto`, pide cada vez que cambia `url`, `params` u otra opción (y
 * `debounce-duration` junta los cambios seguidos); si no, `generateRequest()`.
 *
 * `loading` se escribe también como atributo (añadido propio): el CSS puede
 * mostrar un indicador sin script.
 *
 * Eventos: `iron-ajax-presend` (va a pedir; se puede cancelar), `request` (ha
 * pedido), `iron-ajax-request` (lo mismo que `request`), `response` (ha llegado
 * la respuesta; `detail` es la petición), `iron-ajax-response` (lo mismo que
 * `response`), `error` (ha fallado; `detail.request` y `detail.error`),
 * `iron-ajax-error` (lo mismo que `error`), `last-request-changed` (cambia
 * `lastRequest`; `detail.value`), `last-response-changed` (cambia
 * `lastResponse`; `detail.value`), `last-error-changed` (cambia `lastError`;
 * `detail.value`), `last-progress-changed` (cambia `lastProgress`;
 * `detail.value`), `loading-changed` (cambia `loading`; `detail.value`),
 * `active-requests-changed` (cambia `activeRequests`; `detail.value`) y
 * `debounce-duration-changed` (cambia `debounceDuration`; `detail.value`).
 *
 * Con una caché, añadido propio, las peticiones `GET`
 * (`handle-as` `json` o `text`) se sirven desde ella mientras estén frescas;
 * si caducaron dentro de su `stale`, llega lo guardado al momento y después
 * lo nuevo (dos `response`); varias piezas que piden lo mismo a la vez hacen
 * una sola petición (la que no la hizo recibe `fromCache`). Nunca se guarda
 * una respuesta `no-store` o `no-cache`, ni una que no sea 2xx; las
 * `private`, las pedidas con `with-credentials` y las que llevan cabeceras
 * propias (salvo `accept`, `accept-language`, `content-type` y
 * `content-language`) solo se guardan en memoria.
 */
export class IronAjax extends LitElement {
  static override styles = css`
    :host {
      display: none !important;
    }
  `;

  static override properties: PropertyDeclarations = {
    url: { type: String },
    params: { type: Object },
    method: { type: String },
    headers: { type: Object },
    contentType: { type: String, attribute: 'content-type' },
    body: { type: Object },
    sync: { type: Boolean },
    handleAs: { type: String, attribute: 'handle-as' },
    withCredentials: { type: Boolean, attribute: 'with-credentials' },
    timeout: { type: Number },
    auto: { type: Boolean },
    verbose: { type: Boolean },
    debounceDuration: { type: Number, attribute: 'debounce-duration' },
    jsonPrefix: { type: String, attribute: 'json-prefix' },
    bubbles: { type: Boolean },
    rejectWithRequest: { type: Boolean, attribute: 'reject-with-request' },
    cache: { type: String },
  };

  /** La dirección. */
  declare url: string | undefined | null;
  /** Lo que se añade a la dirección, tras `?`. En el atributo, en JSON. */
  declare params: Record<string, unknown>;
  /** `GET`, `POST`, `PUT`, `PATCH` o `DELETE`. */
  declare method: string;
  /** Cabeceras. En el atributo, en JSON. */
  declare headers: Record<string, unknown>;
  /** El formato de `body`. Con `application/json` o `application/x-www-form-urlencoded`, un objeto se codifica solo. */
  declare contentType: string | null;
  /** Lo que se envía con `POST`, `PUT` o `PATCH`. */
  declare body: unknown;
  /** Espera la respuesta sin dejar hacer nada más. No lo use: congela la página. */
  declare sync: boolean;
  /** Cómo se lee la respuesta: `json`, `text`, `xml`, `blob`, `document` o `arraybuffer`. */
  declare handleAs: string;
  /** Manda las cookies también a otro dominio. */
  declare withCredentials: boolean;
  /** Cuántos milisegundos espera antes de darla por perdida. Con 0, los que hagan falta. */
  declare timeout: number;
  /** Pide sola al cambiar `url`, `params` u otra opción. */
  declare auto: boolean;
  /** Escribe los errores en la consola. */
  declare verbose: boolean;
  /** Con `auto`, junta los cambios que lleguen en estos milisegundos. */
  declare debounceDuration: number;
  /** Lo que el servidor pone delante del JSON, y hay que quitar. */
  declare jsonPrefix: string;
  /** Sus eventos suben por la página. */
  declare bubbles: boolean;
  /** Si falla, la promesa de `generateRequest()` da también la petición. */
  declare rejectWithRequest: boolean;
  /** El `id` de un `iron-cache` del que servirse. */
  declare cache: string | null | undefined;

  /** La última petición. */
  readonly lastRequest: IronRequest | undefined;
  /** La última respuesta. */
  readonly lastResponse: unknown;
  /** Por qué falló la última. `null` si fue bien. */
  readonly lastError: IronAjaxError | null | undefined;
  /** Cuánto ha llegado de la última. */
  readonly lastProgress: RequestProgress | null | undefined;
  /** Hay una petición en marcha. */
  readonly loading: boolean = false;
  /** Las que aún no han terminado. */
  readonly activeRequests: IronRequest[] = [];

  private _debounce = 0;
  /** Clave en la caché de la última petición que pasó por ella. */
  private _cacheKey: string | null = null;
  private _cacheElement: HTMLElement | null = null;

  constructor() {
    super();
    this.params = {};
    this.method = 'GET';
    this.headers = {};
    this.contentType = null;
    this.body = null;
    this.sync = false;
    this.handleAs = 'json';
    this.withCredentials = false;
    this.timeout = 0;
    this.auto = false;
    this.verbose = false;
    this.debounceDuration = 0;
    this.jsonPrefix = '';
    this.bubbles = false;
    this.rejectWithRequest = false;
  }

  /** `params` como texto de consulta. */
  get queryString(): string {
    const parts: string[] = [];
    for (const [rawKey, value] of Object.entries(this.params ?? {})) {
      const key = encodeURIComponent(rawKey);
      if (Array.isArray(value)) for (const one of value) parts.push(`${key}=${encodeURIComponent(String(one))}`);
      else if (value !== null) parts.push(`${key}=${encodeURIComponent(String(value))}`);
      else parts.push(key);
    }
    return parts.join('&');
  }

  /** `url` con la consulta de `params`. */
  get requestUrl(): string {
    const query = this.queryString;
    const url = this.url || '';
    return query ? `${url}${url.includes('?') ? '&' : '?'}${query}` : url;
  }

  /** `content-type` y después `headers`, que tiene preferencia. */
  get requestHeaders(): Record<string, string> {
    const headers: Record<string, string> = {};
    let contentType = this.contentType;
    if (contentType == null && typeof this.body === 'string') contentType = 'application/x-www-form-urlencoded';
    if (contentType) headers['content-type'] = contentType;
    if (this.headers && typeof this.headers === 'object') {
      for (const [key, value] of Object.entries(this.headers)) headers[key] = String(value);
    }
    return headers;
  }

  /** Todo lo que se va a pedir, junto. */
  toRequestOptions(): IronRequestOptions {
    return {
      url: this.requestUrl || '',
      method: this.method,
      headers: this.requestHeaders,
      body: this.body,
      async: !this.sync,
      handleAs: this.handleAs,
      jsonPrefix: this.jsonPrefix,
      withCredentials: this.withCredentials,
      timeout: this.timeout,
      rejectWithRequest: this.rejectWithRequest,
    };
  }

  /** Hace la petición ahora. */
  generateRequest(): IronRequest {
    const request = document.createElement('iron-request');
    const options = this.toRequestOptions();
    this._setReadOnly('activeRequests', [...this.activeRequests, request]);
    request.completes
      .then((done) => this._handleResponse(done))
      .catch((error) => this._handleError(request, error))
      .then(() => this._discardRequest(request));
    const presend = this._fire('iron-ajax-presend', { request, options }, true);
    if (presend.defaultPrevented) {
      request.abort();
      request.rejectCompletes(request);
      return request;
    }
    this.lastRequest?.removeEventListener('iron-request-progress-changed', this._onProgress);
    request.addEventListener('iron-request-progress-changed', this._onProgress);
    this._cacheKey = null;
    if (this.cache && this._cacheable(options)) this._sendCached(request, options);
    else request.send(options);
    this._setReadOnly('lastProgress', null);
    this._setReadOnly('lastRequest', request);
    this._setReadOnly('loading', true);
    this._fire('request', { request, options });
    this._fire('iron-ajax-request', { request, options });
    return request;
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('debounceDuration')) {
      this.dispatchEvent(new CustomEvent('debounce-duration-changed', { detail: { value: this.debounceDuration } }));
    }
    if (REQUEST_OPTIONS.some((key) => changed.has(key))) this._requestOptionsChanged();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    clearTimeout(this._debounce);
    this._cacheElement?.removeEventListener('iron-cache-refresh', this._onCacheRefresh);
    this._cacheElement = null;
  }

  /* ---------- Caché (propio) ---------- */

  private _cacheable(options: IronRequestOptions): boolean {
    return (options.method || 'GET').toUpperCase() === 'GET' && options.async !== false && ['json', 'text', ''].includes(options.handleAs ?? '');
  }

  private _sendCached(request: IronRequest, options: IronRequestOptions): void {
    request.url = options.url;
    const root = this.getRootNode() as Document | ShadowRoot;
    const found = (root.getElementById?.(this.cache!) ?? null) as (HTMLElement & Partial<CacheProvider>) | null;
    if (found && typeof found.load !== 'function' && !found.matches(':defined')) {
      // Mientras se define, abortar también la termina.
      request.abortHandler = () => request.failWith(new Error('Request aborted.'));
      void customElements.whenDefined(found.localName).then(() => {
        if (!request.aborted) this._sendCached(request, options);
      });
      return;
    }
    if (!found || typeof found.load !== 'function' || typeof found.keyOf !== 'function') {
      request.send(options);
      return;
    }
    const provider = found as CacheProvider;
    const headers: Record<string, string> = {};
    for (const [name, value] of Object.entries(options.headers ?? {})) headers[name.toLowerCase()] = value;
    const memoryOnly = isPersonalRequest(headers, Boolean(options.withCredentials));
    // Con credenciales la respuesta puede ser de quien pide: otra clave.
    const key = ['iron-ajax', options.url, options.handleAs ?? '', options.jsonPrefix ?? '', headers, Boolean(options.withCredentials)];
    this._cacheKey = provider.keyOf(key);
    if (this._cacheElement !== provider) {
      this._cacheElement?.removeEventListener('iron-cache-refresh', this._onCacheRefresh);
      this._cacheElement = provider;
      provider.addEventListener('iron-cache-refresh', this._onCacheRefresh);
    }
    const controller = new AbortController();
    request.abortHandler = () => controller.abort(new DOMException('Request aborted.', 'AbortError'));
    // La petición de verdad, si la hizo esta pieza: su estado (200, 404…) pasa a la de esta pieza.
    let ran: IronRequest | null = null;
    let failed: IronRequest | null = null;
    const loader = (context: CacheLoadContext) => {
      // La petición de verdad; la de esta pieza termina con su resultado.
      const network = document.createElement('iron-request');
      context.signal.addEventListener('abort', () => network.abort(), { once: true });
      network.addEventListener('iron-request-progress-changed', (event) => {
        if (request.settled) return;
        request.progress = network.progress;
        request.dispatchEvent(new CustomEvent('iron-request-progress-changed', { detail: (event as CustomEvent).detail }));
      });
      network.send(options);
      return network.completes.then(
        (done) => {
          applyCacheControl(context, done.xhr.getResponseHeader('cache-control'));
          if (done.status < 200 || done.status >= 300 || done.response == null) context.cacheable = false;
          if (memoryOnly) context.persist = false;
          ran = done;
          return done.response;
        },
        (error: unknown) => {
          failed = network;
          throw error;
        },
      );
    };
    // Se responde cuando la caché ya lo tiene: quien reaccione a `response` y pida lo mismo, lo encuentra.
    provider.load(key, loader, { signal: controller.signal, persist: !memoryOnly }).then(
      (value) => request.respondWith(value, ran),
      (error: unknown) => request.failWith(request.aborted ? new Error('Request aborted.') : error, failed),
    );
  }

  /** La caché renovó en segundo plano la respuesta que se ve: llega como otra `response`. */
  private readonly _onCacheRefresh = (event: Event): void => {
    const { key, value } = (event as CustomEvent<{ key: string; value: unknown }>).detail;
    if (!this._cacheKey || key !== this._cacheKey || !this.isConnected) return;
    const request = document.createElement('iron-request');
    request.url = this.lastRequest?.url ?? '';
    request.respondWith(value);
    request.fromCache = false;
    this._setReadOnly('lastRequest', request);
    this._handleResponse(request);
  };

  private _requestOptionsChanged(): void {
    clearTimeout(this._debounce);
    this._debounce = window.setTimeout(() => {
      if (this.url == null || !this.auto || !this.isConnected) return;
      this.generateRequest();
    }, this.debounceDuration);
  }

  private readonly _onProgress = (event: Event): void => {
    this._setReadOnly('lastProgress', (event as CustomEvent<{ value: RequestProgress }>).detail.value);
  };

  private _handleResponse(request: IronRequest): void {
    if (request === this.lastRequest) {
      this._setReadOnly('lastResponse', request.response);
      this._setReadOnly('lastError', null);
      this._setReadOnly('loading', false);
    }
    this._fire('response', request);
    this._fire('iron-ajax-response', request);
  }

  private _handleError(request: IronRequest, error: unknown): void {
    if (this.verbose) console.error(error);
    if (request === this.lastRequest) {
      // Las que terminó la caché no usaron su `xhr`: su estado está en la petición.
      const sent = request.xhr.readyState > 0;
      this._setReadOnly('lastError', {
        request,
        error,
        status: sent ? request.xhr.status : request.status,
        statusText: sent ? request.xhr.statusText : request.statusText,
        response: sent ? request.xhr.response : request.response,
      });
      this._setReadOnly('lastResponse', null);
      this._setReadOnly('loading', false);
    }
    this._fire('iron-ajax-error', { request, error });
    // El original lo lanza también como `error`, que nunca sale de una raíz de sombra.
    this._fire('error', { request, error });
  }

  private _discardRequest(request: IronRequest): void {
    if (this.activeRequests.includes(request)) {
      this._setReadOnly('activeRequests', this.activeRequests.filter((one) => one !== request));
    }
  }

  private _setReadOnly<K extends 'lastRequest' | 'lastResponse' | 'lastError' | 'lastProgress' | 'loading' | 'activeRequests'>(
    key: K,
    value: this[K],
  ): void {
    if (this[key] === value) return;
    (this as { -readonly [P in K]: this[P] })[key] = value;
    if (key === 'loading') this.toggleAttribute('loading', Boolean(value));
    this.dispatchEvent(new CustomEvent(changedEvent(key), { detail: { value: value as unknown } }));
  }

  private _fire(type: string, detail: unknown, cancelable = false): CustomEvent {
    const event = new CustomEvent(type, { detail, bubbles: this.bubbles, composed: true, cancelable });
    this.dispatchEvent(event);
    return event;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'iron-ajax': IronAjax;
  }
}

if (!customElements.get('iron-ajax')) customElements.define('iron-ajax', IronAjax);
