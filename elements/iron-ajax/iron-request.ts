/**
 * `iron-request` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/iron-ajax` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css } from 'lit';

export type HandleAs = 'json' | 'text' | 'xml' | 'blob' | 'document' | 'arraybuffer' | '';

export interface IronRequestOptions {
  url: string;
  method?: string | undefined;
  async?: boolean | undefined;
  body?: unknown;
  headers?: Record<string, string> | undefined;
  handleAs?: HandleAs | string | undefined;
  jsonPrefix?: string | undefined;
  withCredentials?: boolean | undefined;
  timeout?: number | undefined;
  rejectWithRequest?: boolean | undefined;
}

export interface RequestProgress {
  lengthComputable?: boolean;
  loaded?: number;
  total?: number;
}

const ACCEPT: Record<string, string> = {
  json: 'application/json',
  text: 'text/plain',
  html: 'text/html',
  xml: 'application/xml',
  arraybuffer: 'application/octet-stream',
};

type Xhr = XMLHttpRequest & { _responseType?: string; _jsonPrefix?: string };

/**
 * Una petición `XMLHttpRequest`. La usa `iron-ajax`; también se puede crear a
 * mano y llamar a `send(opciones)`, que devuelve la promesa `completes`.
 *
 * Eventos: `iron-request-progress-changed` (cambia `progress`; `detail.value`).
 *
 * Propio: `respondWith()` y `failWith()` la terminan sin red, con lo que dio
 * la caché u otra petición igual (las usa `iron-ajax` con `cache`).
 */
export class IronRequest extends LitElement {
  static override styles = css`
    :host {
      display: none !important;
    }
  `;

  /** El `XMLHttpRequest` de dentro. */
  readonly xhr: Xhr = new XMLHttpRequest();
  /** La respuesta, ya leída. */
  response: unknown = null;
  /** El código del servidor: 200, 404… */
  status = 0;
  /** Lo que dice el servidor junto al código. */
  statusText = '';
  /** Cuánto ha llegado: `loaded` y `total`. */
  progress: RequestProgress = {};
  /** Se canceló. */
  aborted = false;
  /** No hubo conexión. */
  errored = false;
  /** Se pasó del tiempo. */
  timedOut = false;
  /** La dirección a la que se pidió. */
  url = '';
  /** La respuesta no vino de la red para esta petición: la dio la caché o la compartió otra igual. */
  fromCache = false;
  /** Lo que hace `abort()` además de cancelar `xhr` (en las que termina la caché). */
  abortHandler: (() => void) | null = null;
  private _settled = false;
  /** Da por buena la petición. */
  resolveCompletes!: (request: IronRequest) => void;
  /** Da por fallida la petición. */
  rejectCompletes!: (reason: unknown) => void;
  /** La promesa: se cumple con la petición, o falla. */
  readonly completes: Promise<IronRequest> = new Promise((resolve, reject) => {
    this.resolveCompletes = resolve;
    this.rejectCompletes = reject;
  });

  /** Ha ido bien: un código de 200 a 299. */
  get succeeded(): boolean {
    if (this.errored || this.aborted || this.timedOut) return false;
    // Las que terminó la caché no usaron su `xhr`.
    const status = (this._settled ? this.status : this.xhr.status) || 0;
    return status === 0 || (status >= 200 && status < 300);
  }

  /** Envía la petición. Devuelve `null` si ya se había enviado. */
  send(options: IronRequestOptions): Promise<IronRequest> | null {
    const xhr = this.xhr;
    if (xhr.readyState > 0) return null;
    const reject = (error: unknown) => this.rejectCompletes(options.rejectWithRequest ? { error, request: this } : error);
    xhr.addEventListener('progress', (event) => {
      this.progress = { lengthComputable: event.lengthComputable, loaded: event.loaded, total: event.total };
      this.dispatchEvent(new CustomEvent('iron-request-progress-changed', { detail: { value: this.progress } }));
    });
    xhr.addEventListener('error', (error) => {
      this.errored = true;
      this._updateStatus();
      reject(error);
    });
    xhr.addEventListener('timeout', (error) => {
      this.timedOut = true;
      this._updateStatus();
      reject(error);
    });
    xhr.addEventListener('abort', () => {
      this._updateStatus();
      reject(new Error('Request aborted.'));
    });
    xhr.addEventListener('loadend', () => {
      this._updateStatus();
      this.response = this.parseResponse();
      if (!this.succeeded) {
        reject(new Error(`The request failed with status code: ${this.xhr.status}`));
        return;
      }
      this.resolveCompletes(this);
    });

    this.url = options.url;
    const async = options.async !== false;
    xhr.open(options.method || 'GET', options.url, async);
    const headers: Record<string, string> = {};
    for (const [key, value] of Object.entries(options.headers ?? {})) headers[key.toLowerCase()] = value;
    const accept = ACCEPT[options.handleAs ?? ''];
    if (accept && !headers['accept']) headers['accept'] = accept;
    for (const [key, value] of Object.entries(headers)) xhr.setRequestHeader(key, value);
    if (async) {
      xhr.timeout = options.timeout ?? 0;
      const handleAs = options.jsonPrefix || !options.handleAs ? 'text' : options.handleAs;
      xhr.responseType = handleAs === 'xml' || handleAs === 'html' ? '' : (handleAs as XMLHttpRequestResponseType);
      xhr._responseType = handleAs;
      if (options.jsonPrefix) xhr._jsonPrefix = options.jsonPrefix;
    }
    xhr.withCredentials = Boolean(options.withCredentials);
    xhr.send(encodeBody(options.body, headers['content-type']) as XMLHttpRequestBodyInit | null);
    return this.completes;
  }

  /** La respuesta según `handleAs`; `null` si un JSON no se puede leer. */
  parseResponse(): unknown {
    const xhr = this.xhr;
    const type = xhr._responseType ?? xhr.responseType;
    const prefix = xhr._jsonPrefix?.length ?? 0;
    try {
      switch (type) {
        case 'json':
          if (!xhr.responseType || xhr.response === undefined) {
            try {
              return JSON.parse(xhr.responseText);
            } catch {
              return null;
            }
          }
          return xhr.response;
        case 'xml':
          return xhr.responseXML;
        case 'blob':
        case 'document':
        case 'arraybuffer':
          return xhr.response;
        default:
          if (prefix) {
            try {
              return JSON.parse(xhr.responseText.substring(prefix));
            } catch {
              return null;
            }
          }
          return xhr.responseText;
      }
    } catch (error) {
      this.rejectCompletes(new Error(`Could not parse response. ${(error as Error).message}`));
      return null;
    }
  }

  /** La cancela. */
  abort(): void {
    this.aborted = true;
    this.xhr.abort();
    this.abortHandler?.();
  }

  /** Ya terminó con `respondWith()` o `failWith()`. */
  get settled(): boolean {
    return this._settled;
  }

  /**
   * Termina sin red con `response`. Si viene de otra petición (`from`), copia
   * su estado; si no, es de la caché: `fromCache`, 200.
   */
  respondWith(response: unknown, from: IronRequest | null = null): void {
    if (this._settled) return;
    this._settled = true;
    this.response = response;
    this.status = from ? from.status : 200;
    this.statusText = from ? from.statusText : 'OK';
    this.fromCache = !from;
    this.resolveCompletes(this);
  }

  /** Termina sin red con un fallo; si es el de otra petición (`from`), copia su estado. */
  failWith(reason: unknown, from: IronRequest | null = null): void {
    if (this._settled) return;
    this._settled = true;
    if (from) {
      this.status = from.status;
      this.statusText = from.statusText;
      this.response = from.response;
      this.errored = from.errored;
      this.timedOut = from.timedOut;
    } else this.errored = !this.aborted;
    // Con `reject-with-request`, el error lleva la petición: la de esta pieza, no la de verdad.
    const own =
      reason && typeof reason === 'object' && (reason as { request?: unknown }).request instanceof IronRequest ? { ...(reason as object), request: this } : reason;
    this.rejectCompletes(own);
  }

  private _updateStatus(): void {
    this.status = this.xhr.status;
    this.statusText = this.xhr.statusText ?? '';
  }
}

function encodeBody(body: unknown, contentType: string | undefined): unknown {
  if (typeof body === 'string') return body;
  if (contentType === 'application/json') return JSON.stringify(body);
  if (contentType === 'application/x-www-form-urlencoded') {
    if (!body) return '';
    const piece = (value: unknown) =>
      value == null ? '' : encodeURIComponent(String(value).replace(/\r?\n/g, '\r\n')).replace(/%20/g, '+');
    return Object.entries(body as Record<string, unknown>)
      .flatMap(([key, value]) => (Array.isArray(value) ? value : [value]).map((one) => `${piece(key)}=${piece(one)}`))
      .join('&');
  }
  return body ?? null;
}

declare global {
  interface HTMLElementTagNameMap {
    'iron-request': IronRequest;
  }
}

if (!customElements.get('iron-request')) customElements.define('iron-request', IronRequest);
