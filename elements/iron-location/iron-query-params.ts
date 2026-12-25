/**
 * `iron-query-params` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/iron-location` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, type PropertyDeclarations } from 'lit';

export type QueryParams = Record<string, string | number | boolean | null | undefined>;

/** `a=1&b` → `{ a: '1', b: '' }`. Los `+` son espacios. */
export function decodeParams(text: string | null | undefined): Record<string, string> {
  const params: Record<string, string> = {};
  for (const pair of (text ?? '').replace(/\+/g, '%20').split('&')) {
    const [key = '', value = ''] = pair.split('=');
    if (key) params[decodeURIComponent(key)] = decodeURIComponent(value);
  }
  return params;
}

/** `{ a: 1, b: '' }` → `a=1&b`. Lo vacío queda como clave sola; lo falso, fuera. */
export function encodeParams(params: QueryParams | null | undefined): string {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value === '') parts.push(encodeURIComponent(key));
    else if (value) parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  }
  return parts.join('&').replace(/%3F/g, '?').replace(/%2F/g, '/').replace(/'/g, '%27');
}

/**
 * Traduce entre el texto de la consulta y un objeto. Junto a `iron-location`,
 * para leer y escribir parámetros.
 *
 * Como Lit no ve los cambios dentro de un objeto, para cambiar un parámetro se
 * asigna un objeto nuevo.
 *
 * Eventos: `params-string-changed` (cambia `paramsString`; `detail.value`) y
 * `params-object-changed` (cambia `paramsObject`; `detail.value`).
 */
export class IronQueryParams extends LitElement {
  static override styles = css`
    :host {
      display: none !important;
    }
  `;

  static override properties: PropertyDeclarations = {
    paramsString: { type: String, attribute: 'params-string', noAccessor: true },
    paramsObject: { attribute: false, noAccessor: true },
  };

  private _string: string | undefined;
  private _object: Record<string, unknown> | undefined;

  /** El texto: `a=1&b=2`. */
  get paramsString(): string | undefined {
    return this._string;
  }

  set paramsString(value: string | undefined) {
    if (value === this._string) return;
    const old = this._string;
    this._string = value;
    this.requestUpdate('paramsString', old);
    this.dispatchEvent(new CustomEvent('params-string-changed', { detail: { value } }));
    this._setObject(decodeParams(value));
  }

  /** Lo mismo, en un objeto. Para cambiar algo se asigna otro. */
  get paramsObject(): Record<string, unknown> | undefined {
    return this._object;
  }

  set paramsObject(value: Record<string, unknown> | undefined) {
    this._setObject(value);
    const text = encodeParams(value as QueryParams);
    if (text === this._string) return;
    const old = this._string;
    this._string = text;
    this.requestUpdate('paramsString', old);
    this.dispatchEvent(new CustomEvent('params-string-changed', { detail: { value: text } }));
  }

  private _setObject(value: Record<string, unknown> | undefined): void {
    if (value === this._object) return;
    const old = this._object;
    this._object = value;
    this.requestUpdate('paramsObject', old);
    this.dispatchEvent(new CustomEvent('params-object-changed', { detail: { value } }));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'iron-query-params': IronQueryParams;
  }
}

if (!customElements.get('iron-query-params')) customElements.define('iron-query-params', IronQueryParams);
