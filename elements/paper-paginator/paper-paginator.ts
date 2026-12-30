/**
 * `paper-paginator` sobre Lit: los controles de una paginación.
 *
 * No está en los originales de Polymer. El funcionamiento sigue a
 * `mat-paginator` de Angular Material (MIT): filas por página, «1–10 de 100»
 * y los botones para pasar de página; el aspecto es el de Paper.
 */
import { LitElement, css, html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { IdWatch } from '../iron-behaviors/element-link.js';
import { splitList } from '../iron-behaviors/lists.js';
import '../iron-icon/iron-icon.js';
import '../paper-dropdown-menu/paper-dropdown-menu.js';
import '../paper-icon-button/paper-icon-button.js';
import '../paper-item/paper-item.js';
import '../paper-listbox/paper-listbox.js';
import { paperFontCommonBase } from '../paper-styles/typography.js';
import './paper-paginator-icons.js';

/** Lo que `for` necesita ofrecer: un `iron-paginate` o algo que se le parezca. */
type Source = HTMLElement & {
  info?: Partial<PageNumbers> | null;
  pageSize?: number;
  first?: () => unknown;
  previous?: () => unknown;
  next?: () => unknown;
  last?: () => unknown;
};

interface PageNumbers {
  page: number;
  pageSize: number;
  total: number | null;
  pageCount: number | null;
  from: number;
  to: number;
  hasPrevious: boolean;
  hasNext: boolean;
}

type Move = 'first' | 'previous' | 'next' | 'last';

/**
 * Los controles para pasar de página de unos datos: filas por página, qué
 * filas se ven y los botones.
 *
 *     <iron-paginate id="paginas" from="datos" page-size="10"></iron-paginate>
 *     <paper-paginator for="paginas" page-sizes="5, 10, 25"></paper-paginator>
 *
 * Va bien debajo de una lista o en la barra de abajo de una `paper-table`, en su
 * `slot="summary-end"`.
 *
 * Eventos: `page-changed` (sin `for`, se pide otra página u otro tamaño;
 * `detail.page` y `detail.pageSize`).
 *
 * Variables: `--paper-paginator-color` (el color del texto) y
 * `--paper-paginator-size-width` (el ancho del selector de filas).
 *
 * Partes: `root` (el conjunto), `size` (el rótulo y el selector de filas), `info`
 * (el texto de qué se ve) y `buttons` (los botones).
 */
export class PaperPaginator extends LitElement {
  static override styles = [
    paperFontCommonBase,
    css`
      :host {
        display: inline-flex;
        align-items: center;
        justify-content: flex-end;
        flex-wrap: wrap;
        gap: 4px 24px;
        box-sizing: border-box;
        min-height: 40px;
        font-size: 12px;
        color: var(--paper-paginator-color, var(--secondary-text-color, light-dark(#737373, #bcbcbc)));
      }

      :host([hidden]) {
        display: none !important;
      }

      .size {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }

      paper-dropdown-menu {
        width: var(--paper-paginator-size-width, 72px);
        --paper-input-container-input: {
          font-size: 12px;
        };
      }

      .info {
        white-space: nowrap;
        min-width: 4em;
        text-align: center;
      }

      .buttons {
        display: inline-flex;
        align-items: center;
      }
    `,
  ];

  static override properties: PropertyDeclarations = {
    for: { type: String },
    pageSizes: { type: String, attribute: 'page-sizes' },
    pageSizeLabel: { type: String, attribute: 'page-size-label' },
    infoFormat: { type: String, attribute: 'info-format' },
    firstLast: { type: Boolean, attribute: 'first-last' },
    firstLabel: { type: String, attribute: 'first-label' },
    previousLabel: { type: String, attribute: 'previous-label' },
    nextLabel: { type: String, attribute: 'next-label' },
    lastLabel: { type: String, attribute: 'last-label' },
    label: { type: String },
    total: { type: Number },
    page: { type: Number },
    pageSize: { type: Number, attribute: 'page-size' },
  };

  /** El `id` de un `iron-paginate`: muestra sus datos y le pide los cambios. */
  declare for: string | null | undefined;
  /** Los tamaños que se pueden elegir, como `5, 10, 25`. Sin ellos no hay selector. */
  declare pageSizes: string | null | undefined;
  /** El rótulo del selector de filas. */
  declare pageSizeLabel: string;
  /**
   * El texto de qué se ve. Valen `{from}`, `{to}`, `{total}`, `{page}`, `{pageCount}` y
   * `{pageSize}`; sin él, `{from}–{to} de {total}`.
   */
  declare infoFormat: string | null | undefined;
  /** Con los botones de la primera y la última página. */
  declare firstLast: boolean;
  /** El nombre del botón de la primera página. */
  declare firstLabel: string;
  /** El nombre del botón de la página anterior. */
  declare previousLabel: string;
  /** El nombre del botón de la página siguiente. */
  declare nextLabel: string;
  /** El nombre del botón de la última página. */
  declare lastLabel: string;
  /** El nombre del conjunto, para el lector de pantalla. */
  declare label: string;
  /** Sin `for`: cuántos datos hay (`null`: no se sabe). */
  declare total: number | null;
  /** Sin `for`: la página, desde 1. */
  declare page: number;
  /** Sin `for`: cuántos por página. */
  declare pageSize: number;

  private _source: Source | null = null;
  /** El botón que tenía el foco antes de pintar. */
  private _focused: HTMLElement | null = null;

  constructor() {
    super();
    this.pageSizeLabel = 'Filas por página';
    this.firstLast = false;
    this.firstLabel = 'Primera página';
    this.previousLabel = 'Página anterior';
    this.nextLabel = 'Página siguiente';
    this.lastLabel = 'Última página';
    this.label = 'Paginación';
    this.total = null;
    this.page = 1;
    this.pageSize = 10;
  }

  /** Lo que se ve ahora: de `for`, o de las propias `total`, `page` y `page-size`. */
  get info(): PageNumbers {
    const own = this._source?.info;
    if (own) {
      const size = own.pageSize ?? this._source?.pageSize ?? this.pageSize;
      return {
        page: own.page ?? 1,
        pageSize: size,
        total: own.total ?? null,
        pageCount: own.pageCount ?? null,
        from: own.from ?? 0,
        to: own.to ?? 0,
        hasPrevious: own.hasPrevious ?? false,
        hasNext: own.hasNext ?? false,
      };
    }
    const size = Math.max(1, Math.floor(this.pageSize) || 1);
    const total = this.total;
    const pageCount = total === null ? null : Math.max(1, Math.ceil(total / size));
    const page = Math.max(1, Math.min(Math.floor(this.page) || 1, pageCount ?? Number.MAX_SAFE_INTEGER));
    const from = total === 0 ? 0 : (page - 1) * size + 1;
    const to = total === null ? page * size : Math.min(total, page * size);
    return { page, pageSize: size, total, pageCount, from, to, hasPrevious: page > 1, hasNext: pageCount === null || page < pageCount };
  }

  /** Va a otra página (`first`, `previous`, `next`, `last`). */
  go(move: Move): void {
    const source = this._source;
    if (source) {
      void source[move]?.();
      return;
    }
    const { page, pageCount } = this.info;
    const target = { first: 1, previous: page - 1, next: page + 1, last: pageCount ?? page }[move];
    this._setOwn(Math.max(1, Math.min(target, pageCount ?? target)), this.info.pageSize);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._link();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._targetWatch.stop();
    this._watch(null);
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('for') && this.hasUpdated) this._link();
    this._focused = (this.shadowRoot?.activeElement as HTMLElement | null) ?? null;
  }

  /** Si el botón que tenía el foco se queda sin página, lo toma el contrario. */
  protected override updated(): void {
    const buttons = [...this.renderRoot.querySelectorAll<HTMLElement>('paper-icon-button')];
    const at = this._focused ? buttons.indexOf(this._focused) : -1;
    if (at < 0 || !this._focused!.hasAttribute('disabled')) return;
    const middle = buttons.length / 2;
    buttons[at < middle ? middle : middle - 1]?.focus();
  }

  override render() {
    const info = this.info;
    const sizes = this._sizes(info.pageSize);
    return html`<div
      part="root"
      style="display: contents"
      role="group"
      aria-label=${this.label}
      aria-busy=${this._source?.hasAttribute('loading') ? 'true' : 'false'}
    >
      ${sizes.length
        ? html`<span class="size" part="size"
            ><span>${this.pageSizeLabel}</span
            ><paper-dropdown-menu no-label-float no-animations .label=${this.pageSizeLabel} @change=${(event: Event) => event.stopPropagation()}
              ><paper-listbox
                slot="dropdown-content"
                attr-for-selected="value"
                .selected=${String(info.pageSize)}
                @selected-changed=${this._onSize}
                >${sizes.map((size) => html`<paper-item value=${String(size)}>${size}</paper-item>`)}</paper-listbox
              ></paper-dropdown-menu
            ></span
          >`
        : nothing}
      <span class="info" part="info" aria-live="polite">${this._text(info)}</span>
      <span class="buttons" part="buttons">
        ${this.firstLast ? this._button('first', 'first-page', this.firstLabel, !info.hasPrevious) : nothing}
        ${this._button('previous', 'chevron-left', this.previousLabel, !info.hasPrevious)}
        ${this._button('next', 'chevron-right', this.nextLabel, !info.hasNext)}
        ${this.firstLast ? this._button('last', 'last-page', this.lastLabel, !info.hasNext || info.pageCount === null) : nothing}
      </span>
    </div>`;
  }

  private _button(move: Move, icon: string, label: string, disabled: boolean) {
    return html`<paper-icon-button
      icon="paper-paginator:${icon}"
      aria-label=${label}
      ?disabled=${disabled}
      @click=${() => this.go(move)}
    ></paper-icon-button>`;
  }

  /** Los tamaños que se ofrecen, con el de ahora aunque no esté en la lista. */
  private _sizes(current: number): number[] {
    const listed = splitList(this.pageSizes)
      .map(Number)
      .filter((size) => Number.isFinite(size) && size >= 1)
      .map(Math.floor);
    if (!listed.length) return [];
    return [...new Set([...listed, current])].sort((a, b) => a - b);
  }

  private _text(info: PageNumbers): string {
    const format = this.infoFormat || (info.total === null ? '{from}–{to}' : '{from}–{to} de {total}');
    const values: Record<string, unknown> = { ...info, total: info.total ?? '?', pageCount: info.pageCount ?? '?' };
    return format.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? ''));
  }

  private readonly _onSize = (event: Event): void => {
    const value = Number((event as CustomEvent<{ value: unknown }>).detail.value);
    if (!Number.isFinite(value) || value < 1 || value === this.info.pageSize) return;
    const source = this._source;
    if (source) source.pageSize = value;
    else {
      // Se sigue viendo el primer dato de ahora.
      const first = Math.max(0, this.info.from - 1);
      this._setOwn(Math.floor(first / value) + 1, value);
    }
  };

  private _setOwn(page: number, pageSize: number): void {
    const same = page === this.page && pageSize === this.pageSize;
    this.page = page;
    this.pageSize = pageSize;
    if (!same) this.dispatchEvent(new CustomEvent('page-changed', { detail: { page, pageSize }, bubbles: true, composed: true }));
  }

  /* ---------- Enlace con for ---------- */

  /** El destino puede llegar después, o cambiarse por otro. */
  private readonly _targetWatch = new IdWatch(this, () => this._link());

  private _link(): void {
    if (!this.isConnected) return;
    this._watch((this._targetWatch.watch([this.for])[0] as Source | undefined) ?? null);
  }

  private _watch(source: Source | null): void {
    if (source === this._source) return;
    for (const type of ['info-changed', 'page-changed']) {
      this._source?.removeEventListener(type, this._refresh);
      source?.addEventListener(type, this._refresh);
    }
    this._source = source;
    this.requestUpdate();
  }

  private readonly _refresh = (): void => this.requestUpdate();
}

if (!customElements.get('paper-paginator')) customElements.define('paper-paginator', PaperPaginator);

declare global {
  interface HTMLElementTagNameMap {
    'paper-paginator': PaperPaginator;
  }
}
