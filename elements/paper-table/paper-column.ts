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
 * Los formatos de número van a la derecha, y con formato el texto de la celda no
 * se parte en líneas: si no cabe, la tabla se desplaza a lo ancho.
 *
 * Con un `<template>` dentro, la celda es a medida y ve lo que cuenta
 * `paper-table`. Una columna sin rótulo, como una de botones, se nombra con
 * `aria-label` para el lector de pantalla. Con `hidden` no se muestra, y su texto
 * sigue en `[[text.id]]` de las plantillas.
 *
 * Eventos: `paper-column-change` (ha cambiado algo suyo; es el aviso para la
 * tabla y burbujea).
 *
 * @slot - El rótulo, si no hay `label`, y la plantilla de la celda.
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

  /** La ruta del valor en cada dato (`cliente.nombre`). */
  declare key: string | null | undefined;
  /** Cómo la llama `columns` de la tabla, si no tiene `key`: una de botones. */
  declare name: string | null | undefined;
  /** La cabecera. Sin él, el texto de dentro. */
  declare label: string | null | undefined;
  /** Cómo se escribe el valor: `number:2`, `integer`, `percent`, `currency:CRC`, `unit:day`, `plural:vencida:vencidas`, `date`, `datetime:24h`, `time`, `relative`. */
  declare format: string | null | undefined;
  /** La ruta de una segunda línea, más pequeña y gris. */
  declare secondary: string | null | undefined;
  /** El formato de la segunda línea. */
  declare secondaryFormat: string | null | undefined;
  /** Lo que se ve si no hay valor. */
  declare placeholder: string | null | undefined;
  /** Lo que va delante del valor. */
  declare valuePrefix: string | null | undefined;
  /** Lo que va detrás del valor. */
  declare valueSuffix: string | null | undefined;
  /** Un icono delante del valor. */
  declare icon: string | null | undefined;
  /** A qué lado va: `start`, `center` o `end`. Sin él, los números a `end`. */
  declare align: string | null | undefined;
  /** El ancho: `120px`, `2fr`, `minmax(8rem, 1fr)`. Sin él, lo que pida el contenido, y nunca menos que su rótulo y su pie. */
  declare width: string | null | undefined;
  /** La letra, media. */
  declare strong: boolean;
  /** La letra, de ancho fijo y gris: para códigos. */
  declare mono: boolean;
  /** El idioma de esta columna, si no es el de la tabla. */
  declare locale: string | null | undefined;
  /** Se ordena al pulsar su cabecera: sube, baja y sin orden. */
  declare sortable: boolean;
  /** La ruta por la que se ordena, si no es la del valor. */
  declare sortKey: string | null | undefined;
  /** Queda fija al desplazar de lado: al inicio, o con `end`, al final. */
  declare sticky: string | null | undefined;
  /** El texto no se parte en líneas. Con `format`, nunca. */
  declare nowrap: boolean;
  /** El pie: un texto, con `{sum}`, `{avg}`, `{min}`, `{max}` o `{count}` de las filas a la vista. */
  declare footer: string | null | undefined;
  /** Solo se ve si la pantalla cumple esa consulta (`(min-width: 600px)`). */
  declare media: string | null | undefined;

  constructor() {
    super();
    this.strong = false;
    this.mono = false;
    this.sortable = false;
    this.nowrap = false;
  }

  /** Su nombre: `name` o `key`. */
  get columnId(): string {
    return (this.name || this.key || '').trim();
  }

  /** Lo que se lee en la cabecera. */
  get headerText(): string {
    if (this.label !== null && this.label !== undefined) return this.label;
    return [...this.childNodes]
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => node.textContent)
      .join('')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /** Se ve: no tiene `hidden`, y la pantalla cumple `media`. */
  get shown(): boolean {
    if (this.hidden) return false;
    return !this.media || (this.renderRoot?.querySelector<IronMediaQuery>('iron-media-query')?.queryMatches ?? false);
  }

  /** La plantilla de la celda, si la tiene. */
  get template(): HTMLTemplateElement | null {
    return [...this.children].find((child): child is HTMLTemplateElement => child instanceof HTMLTemplateElement) ?? null;
  }

  /** A qué lado queda fija, o `null`. */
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
