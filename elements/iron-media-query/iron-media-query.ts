/**
 * `iron-media-query` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/iron-media-query` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, type PropertyDeclarations, type PropertyValues } from 'lit';

/**
 * Dice si la página cumple una consulta de medios.
 *
 * `<iron-media-query query="min-width: 600px"></iron-media-query>`
 *
 * Atributos: `query` (sin paréntesis se los pone, salvo con `full`, que la
 * toma tal cual: `full query="print and (orientation: landscape)"`).
 *
 * Propiedad de solo lectura `queryMatches`, que además se refleja en el
 * atributo `query-matches` (añadido propio: así el CSS de la página puede
 * mirarlo con `:has()` sin script). Evento `query-matches-changed`
 * (`detail.value`, no burbujea).
 */
export class IronMediaQuery extends LitElement {
  static override styles = css`
    :host {
      display: none !important;
    }
  `;

  static override properties: PropertyDeclarations = {
    query: { type: String },
    full: { type: Boolean },
  };

  declare query: string | undefined;
  declare full: boolean;

  private _matches = false;
  private _mq: MediaQueryList | null = null;

  constructor() {
    super();
    this.full = false;
  }

  get queryMatches(): boolean {
    return this._matches;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._queryChanged();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._remove();
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('query') || changed.has('full')) this._queryChanged();
  }

  private _remove(): void {
    this._mq?.removeEventListener('change', this._onChange);
    this._mq = null;
  }

  private _queryChanged(): void {
    this._remove();
    if (!this.isConnected || !this.query) return;
    const query = !this.full && !this.query.startsWith('(') ? `(${this.query})` : this.query;
    this._mq = window.matchMedia(query);
    this._mq.addEventListener('change', this._onChange);
    this._set(this._mq.matches);
  }

  private readonly _onChange = (event: MediaQueryListEvent): void => this._set(event.matches);

  private _set(matches: boolean): void {
    this.toggleAttribute('query-matches', matches);
    if (matches === this._matches) return;
    this._matches = matches;
    this.dispatchEvent(new CustomEvent('query-matches-changed', { detail: { value: matches } }));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'iron-media-query': IronMediaQuery;
  }
}

if (!customElements.get('iron-media-query')) customElements.define('iron-media-query', IronMediaQuery);
