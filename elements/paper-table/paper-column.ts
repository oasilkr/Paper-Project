/**
 * `paper-column` sobre Lit: una columna de `paper-table`.
 *
 * No está en los originales de Polymer. Las columnas declaradas siguen a
 * `matColumnDef` de Angular Material (MIT); sin dibujo propio.
 */
import { LitElement, css, html, nothing, type PropertyDeclarations } from 'lit';
import '../iron-media-query/iron-media-query.js';
import type { IronMediaQuery } from '../iron-media-query/iron-media-query.js';

/**
 * Qué va en una columna de `paper-table`: su cabecera, cómo se escribe cada
 * celda y su pie. No se ve: la tabla dibuja las celdas.
 *
 *     <paper-column key="total" label="Total" format="number:2" sortable footer="{sum}"></paper-column>
 *     <paper-column key="estado" label="Estado">
 *       <template><paper-chip mini colors="Pagado: #43a047">[[item.estado]]</paper-chip></template>
 *     </paper-column>
 *
 * - `key`: la ruta del valor en cada dato (`cliente.nombre`). `name` la
 *   nombra en `columns` de la tabla si no tiene `key` (una de botones).
 * - `label`: la cabecera; sin él, el texto de la columna. Si no lleva rótulo
 *   (una de botones), `aria-label` la nombra para el lector de pantalla.
 * - `format`: `number:2`, `integer`, `percent`, `currency:CRC`,
 *   `unit:day`, `plural:vencida:vencidas`, `date`, `datetime:24h`, `time`,
 *   `relative`… (ver `formatCellValue`). Los de números van a la derecha.
 *   Con formato, el texto de la celda no se parte en líneas: si no cabe, la
 *   tabla se desplaza a lo ancho.
 * - `secondary` y `secondary-format`: una segunda línea, más pequeña y gris.
 * - `placeholder`: lo que se ve si no hay valor (`—`). `prefix`, `suffix`.
 * - `icon`: un icono delante del valor.
 * - `<template>`: la celda a medida, con `[[item.…]]`, `[[index]]`,
 *   `[[count]]`, `[[first]]`, `[[last]]`, `[[even]]`, `[[odd]]`,
 *   `[[selected]]`, `[[expanded]]` y `[[text.id]]` (el texto formateado de
 *   otra columna).
 * - `align` (`start`, `center`, `end`), `width` (una pista de la rejilla:
 *   `120px`, `2fr`, `minmax(8rem, 1fr)`; por defecto `auto`, nunca más
 *   estrecha que su rótulo y su pie), `strong` (letra media), `mono` (de
 *   ancho fijo y gris, para códigos), `nowrap` (el texto no se parte),
 *   `locale`.
 * - `sortable`: se ordena al pulsar la cabecera; `sort-key`, otra ruta.
 * - `sticky` (al inicio) o `sticky="end"`: queda fija al desplazar de lado.
 * - `footer`: el pie, con `{sum}`, `{avg}`, `{min}`, `{max}` o `{count}`
 *   de las filas a la vista, con el formato de la columna.
 * - `hidden`: no se muestra; su texto sigue en `[[text.id]]` de las
 *   plantillas (una fecha formateada para el detalle, por ejemplo).
 * - `media`: solo se muestra si la pantalla cumple esa consulta, como en
 *   `<link media>`: `media="(min-width: 600px)"`.
 *
 * Avisa a la tabla con `paper-column-change` (burbujea) al cambiar.
 */
export class PaperColumn extends LitElement {
  static override styles = css`
    :host {
      display: none !important;
    }
  `;

  static override properties: PropertyDeclarations = {
    key: { type: String },
    name: { type: String },
    label: { type: String },
    format: { type: String },
    secondary: { type: String },
    secondaryFormat: { type: String, attribute: 'secondary-format' },
    placeholder: { type: String },
    valuePrefix: { type: String, attribute: 'prefix' },
    valueSuffix: { type: String, attribute: 'suffix' },
    icon: { type: String },
    align: { type: String },
    width: { type: String },
    nowrap: { type: Boolean },
    strong: { type: Boolean },
    mono: { type: Boolean },
    locale: { type: String },
    sortable: { type: Boolean },
    sortKey: { type: String, attribute: 'sort-key' },
    sticky: { type: String },
    footer: { type: String },
    media: { type: String },
  };

  declare key: string | null | undefined;
  declare name: string | null | undefined;
  declare label: string | null | undefined;
  declare format: string | null | undefined;
  declare secondary: string | null | undefined;
  declare secondaryFormat: string | null | undefined;
  declare placeholder: string | null | undefined;
  /** `prefix`: delante del valor (`#`). */
  declare valuePrefix: string | null | undefined;
  /** `suffix`: detrás del valor. */
  declare valueSuffix: string | null | undefined;
  declare icon: string | null | undefined;
  declare align: string | null | undefined;
  declare width: string | null | undefined;
  declare strong: boolean;
  declare mono: boolean;
  declare locale: string | null | undefined;
  declare sortable: boolean;
  declare sortKey: string | null | undefined;
  declare sticky: string | null | undefined;
  /** El texto de sus celdas no se parte en líneas (los de `format`, nunca). */
  declare nowrap: boolean;
  declare footer: string | null | undefined;
  /** La consulta de medios que la deja ver (`(min-width: 600px)`). */
  declare media: string | null | undefined;

  constructor() {
    super();
    this.strong = false;
    this.mono = false;
    this.sortable = false;
    this.nowrap = false;
  }

  /** Cómo se la nombra en `columns`: `name` o `key`. */
  get columnId(): string {
    return (this.name || this.key || '').trim();
  }

  /** La cabecera: `label` o el texto propio, sin el de la plantilla. */
  get headerText(): string {
    if (this.label !== null && this.label !== undefined) return this.label;
    return [...this.childNodes]
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => node.textContent)
      .join('')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /** Si toca mostrarla: sin `hidden` y, con `media`, si la pantalla la cumple. */
  get shown(): boolean {
    if (this.hidden) return false;
    return !this.media || (this.renderRoot?.querySelector<IronMediaQuery>('iron-media-query')?.queryMatches ?? false);
  }

  /** La plantilla de la celda, si la tiene. */
  get template(): HTMLTemplateElement | null {
    return [...this.children].find((child): child is HTMLTemplateElement => child instanceof HTMLTemplateElement) ?? null;
  }

  /** `start`, `end` o nada: `sticky` sin valor es al inicio. */
  get stickySide(): 'start' | 'end' | null {
    if (this.sticky === null || this.sticky === undefined) return null;
    return this.sticky.trim().toLowerCase() === 'end' ? 'end' : 'start';
  }

  protected override updated(): void {
    this._changed();
  }

  override render() {
    return this.media
      ? html`<iron-media-query full .query=${this.media} @query-matches-changed=${this._changed}></iron-media-query>`
      : nothing;
  }

  private _changed(): void {
    this.dispatchEvent(new Event('paper-column-change', { bubbles: true }));
  }
}

if (!customElements.get('paper-column')) customElements.define('paper-column', PaperColumn);

declare global {
  interface HTMLElementTagNameMap {
    'paper-column': PaperColumn;
  }
}
