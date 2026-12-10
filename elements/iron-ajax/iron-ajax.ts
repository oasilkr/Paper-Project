/**
 * `iron-ajax` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/iron-ajax` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, type PropertyDeclarations, type PropertyValues } from 'lit';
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
 * Atributos: `url`, `params` (JSON, se añaden a la dirección), `method`
 * (`GET`), `headers` (JSON), `content-type`, `body` (con
 * `application/json` o `application/x-www-form-urlencoded` se codifica),
 * `handle-as` (`json`, `text`, `xml`, `blob`, `document`, `arraybuffer`),
 * `json-prefix`, `with-credentials`, `timeout` (ms), `sync`, `bubbles` (los
 * eventos suben hasta `window`), `reject-with-request`, `verbose`.
 *
 * Solo lectura: `lastRequest`, `lastResponse`, `lastError`, `lastProgress`,
 * `loading` (también como atributo, añadido propio: el CSS puede mostrar un
 * indicador sin script), `activeRequests`.
 *
 * Eventos: `iron-ajax-presend` (cancelable), `request`/`iron-ajax-request`,
 * `response`/`iron-ajax-response` (`detail`: la petición), `error` /
 * `iron-ajax-error` (`detail.request` y `error`), y `*-changed` de las de solo
 * lectura y de `debounce-duration`.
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
  };

  declare url: string | undefined | null;
  declare params: Record<string, unknown>;
  declare method: string;
  declare headers: Record<string, unknown>;
  declare contentType: string | null;
  declare body: unknown;
  declare sync: boolean;
  declare handleAs: string;
  declare withCredentials: boolean;
  declare timeout: number;
  declare auto: boolean;
  declare verbose: boolean;
  declare debounceDuration: number;
  declare jsonPrefix: string;
  declare bubbles: boolean;
  declare rejectWithRequest: boolean;

  lastRequest: IronRequest | undefined;
  lastResponse: unknown;
  lastError: IronAjaxError | null | undefined;
  lastProgress: RequestProgress | null | undefined;
  loading = false;
  activeRequests: IronRequest[] = [];

  private _debounce = 0;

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
    request.send(options);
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
  }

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
      this._setReadOnly('lastError', {
        request,
        error,
        status: request.xhr.status,
        statusText: request.xhr.statusText,
        response: request.xhr.response,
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
    this[key] = value;
    if (key === 'loading') this.toggleAttribute('loading', Boolean(value));
    const name = key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
    this.dispatchEvent(new CustomEvent(`${name}-changed`, { detail: { value } }));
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
