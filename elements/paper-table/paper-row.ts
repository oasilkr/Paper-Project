/**
 * `paper-row` sobre Lit: una fila de `paper-table`.
 *
 * No está en los originales de Polymer. Las filas que se abren siguen al
 * ejemplo «Table with expandable rows» de Angular Material (MIT); el aspecto
 * es el de Paper.
 */
import { LitElement, css, html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import '../iron-collapse/iron-collapse.js';
import '../paper-checkbox/paper-checkbox.js';

/**
 * Una fila: sus `paper-cell` y, si las hay, una casilla para elegirla y un
 * detalle que se abre debajo.
 *
 *     <paper-row>
 *       <paper-cell>Día</paper-cell><paper-cell>₡3 000,00</paper-cell>
 *       <div slot="detail">…</div>
 *     </paper-row>
 *
 * Va dentro de `paper-table`, que la ordena en columnas y le dice si lleva
 * casilla y si se elige o se abre.
 *
 * Eventos: `selected-changed` (se ha elegido o dejado de elegir;
 * `detail.value`), `expanded-changed` (se ha abierto o cerrado; `detail.value`).
 * Eventos internos: `paper-row-select`, `paper-row-expand` y `paper-row-cells`
 * (para la tabla que la contiene).
 *
 * Variables: `--paper-row-background` (el fondo),
 * `--paper-row-hover-background` (el fondo con el puntero encima),
 * `--paper-row-selected-background` (el fondo elegida),
 * `--paper-row-selected-hover-background` (el fondo elegida y con el puntero
 * encima), `--paper-row-expanded-background` (el fondo abierta, #f1f1f1),
 * `--paper-row-expanded-bar-color` (la raya de la fila abierta; sin ella, el
 * color principal), `--paper-row-detail-padding` (el margen del detalle, 4px
 * 16px 16px), `--paper-table-row-height` (el alto mínimo, 42px) y
 * `--paper-table-divider-color` (la raya de abajo; sin ella, la del tema).
 *
 * Partes: `summary` (las celdas), `select` (la celda de la casilla), `checkbox`
 * (la casilla), `detail` (lo que se abre) y `detail-content` (el contenido del
 * detalle).
 *
 * @slot - Sus celdas, `paper-cell`.
 * @slot detail - El detalle. Con él, la fila se puede abrir.
 */
export class PaperRow extends LitElement {
  static override styles = css`
    :host {
      display: grid;
      grid-template-columns: subgrid;
      grid-column: 1 / -1;
      position: relative;
      background: var(--_paper-row-fill);
      border-bottom: 1px solid var(--paper-table-divider-color, var(--divider-color, light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.16))));
      outline: none;
      --_paper-row-fill: var(--paper-row-background, transparent);
    }

    :host([hidden]) {
      display: none !important;
    }

    :host([interactive]) {
      cursor: pointer;
    }

    :host([interactive]:hover) {
      --_paper-row-fill: var(--paper-row-hover-background, color-mix(in srgb, currentColor 4%, var(--paper-row-background, transparent)));
    }

    /* Elegida y abierta mandan sobre «encima». */
    :host([selected]),
    :host([selected][interactive]:hover) {
      --_paper-row-fill: var(--paper-row-selected-background, color-mix(in srgb, var(--primary-color, light-dark(#3f51b5, #9fa8da)) 8%, transparent));
    }

    :host([selected][interactive]:hover) {
      --_paper-row-fill: var(--paper-row-selected-hover-background, color-mix(in srgb, var(--primary-color, light-dark(#3f51b5, #9fa8da)) 12%, transparent));
    }

    :host([expanded]),
    :host([expanded][interactive]:hover),
    :host([expanded][selected][interactive]:hover) {
      --_paper-row-fill: var(--paper-row-expanded-background, light-dark(#f1f1f1, #3a3a3a));
    }

    :host([disabled]) {
      cursor: default;
      color: var(--disabled-text-color, light-dark(#9b9b9b, #8a8a8a));
    }

    :host(:focus-visible) {
      box-shadow: inset 0 0 0 2px var(--primary-color, light-dark(#3f51b5, #9fa8da));
    }

    #summary {
      display: grid;
      grid-template-columns: subgrid;
      grid-column: 1 / -1;
      grid-auto-rows: minmax(var(--paper-table-row-height, 42px), auto);
      position: relative;
    }

    /* Una raya a la izquierda de la fila abierta. */
    :host([expanded]) #summary::before {
      content: '';
      position: absolute;
      inset-inline-start: 0;
      top: 22%;
      bottom: 22%;
      width: 3px;
      border-start-end-radius: 3px;
      border-end-end-radius: 3px;
      background: var(--paper-row-expanded-bar-color, var(--primary-color, light-dark(#3f51b5, #9fa8da)));
    }

    .select {
      display: flex;
      align-items: center;
      padding: var(--paper-cell-padding, 4px 16px);
      padding-block: 0;
      padding-inline-end: 12px;
    }

    /* Deshabilitada no toma el puntero, pero su motivo se lee al pasar por ella. */
    paper-checkbox[title] {
      pointer-events: auto;
    }

    :host([sticky-select]) .select {
      position: sticky;
      inset-inline-start: 0;
      z-index: 1;
      background: linear-gradient(var(--_paper-row-fill, transparent), var(--_paper-row-fill, transparent)),
        var(--paper-table-background, var(--primary-background-color, light-dark(#fff, #303030)));
    }

    paper-checkbox {
      --paper-checkbox-unchecked-color: var(--paper-table-checkbox-color, var(--secondary-text-color, light-dark(#737373, #bcbcbc)));
      --paper-checkbox-unchecked-ink-color: var(--paper-table-checkbox-color, var(--secondary-text-color, light-dark(#737373, #bcbcbc)));
    }

    #detail {
      grid-column: 1 / -1;
      cursor: auto;
    }

    .detail-content {
      padding: var(--paper-row-detail-padding, 4px 16px 16px);
    }

    @media (forced-colors: active) {
      :host([selected]) {
        outline: 1px solid Highlight;
        outline-offset: -1px;
      }

      :host([disabled]) {
        color: GrayText;
      }

      :host(:focus-visible) {
        outline: 3px solid Highlight;
        outline-offset: -3px;
      }
    }
  `;

  static override properties: PropertyDeclarations = {
    selected: { type: Boolean, reflect: true },
    expanded: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    checkbox: { type: Boolean, reflect: true },
    selectable: { type: Boolean, reflect: true },
    expandable: { type: Boolean, reflect: true },
    interactive: { type: Boolean, reflect: true },
    selectLabel: { type: String, attribute: 'select-label' },
    noSelect: { type: String, attribute: 'no-select' },
    item: { attribute: false },
  };

  /** Está elegida. Si lo pone la página, cuenta en la tabla. */
  declare selected: boolean;
  /** Está abierta. */
  declare expanded: boolean;
  /** No se puede elegir, abrir ni activar. */
  declare disabled: boolean;
  /** Lleva casilla. Lo pone la tabla. */
  declare checkbox: boolean;
  /** Se puede elegir. Lo pone la tabla. */
  declare selectable: boolean;
  /** Se puede abrir. Lo pone la tabla. */
  declare expandable: boolean;
  /** Pulsarla hace algo. Lo pone la tabla. */
  declare interactive: boolean;
  /** El nombre de su casilla. Sin él, el que diga la tabla. */
  declare selectLabel: string;
  /** No se puede elegir, pero sí abrir y activar. Con texto, es el motivo, y se lee al pasar por la casilla. */
  declare noSelect: string | boolean | null | undefined;
  /** El dato de la fila, si viene de datos. */
  declare item: unknown;

  constructor() {
    super();
    this.selected = false;
    this.expanded = false;
    this.disabled = false;
    this.checkbox = false;
    this.selectable = false;
    this.expandable = false;
    this.interactive = false;
    this.selectLabel = 'Elegir fila';
  }

  /** Sus celdas, en orden. */
  get cells(): Element[] {
    return [...this.children].filter((child) => child.localName === 'paper-cell');
  }

  /** No se puede elegir. */
  get selectBlocked(): boolean {
    return this.noSelect !== null && this.noSelect !== undefined && this.noSelect !== false;
  }

  /** Tiene un detalle que abrir. */
  get hasDetail(): boolean {
    return [...this.children].some((child) => child.getAttribute('slot') === 'detail');
  }

  /** Si `node` está en su detalle. */
  inDetail(node: EventTarget | null): boolean {
    if (!(node instanceof Node)) return false;
    const detail = this.renderRoot.querySelector('#detail');
    if (detail?.contains(node)) return true;
    return [...this.children].some((child) => child.getAttribute('slot') === 'detail' && child.contains(node));
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) this.setAttribute('role', 'row');
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    // Antes de abrir: la tabla pone el detalle de los datos para que se mida.
    if (changed.has('expanded') && changed.get('expanded') !== undefined) {
      this.dispatchEvent(new CustomEvent('paper-row-expand', { detail: { row: this, expanded: this.expanded }, bubbles: true }));
    }
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('expandable') || changed.has('expanded')) {
      if (this.expandable) this.setAttribute('aria-expanded', String(this.expanded));
      else this.removeAttribute('aria-expanded');
    }
    if (changed.has('selectable') || changed.has('checkbox') || changed.has('selected') || changed.has('noSelect')) {
      if ((this.selectable || this.checkbox) && !this.selectBlocked) this.setAttribute('aria-selected', String(this.selected));
      else this.removeAttribute('aria-selected');
    }
    if (changed.has('disabled')) {
      if (this.disabled) this.setAttribute('aria-disabled', 'true');
      else this.removeAttribute('aria-disabled');
    }
    if (changed.has('selected') && changed.get('selected') !== undefined) {
      this.dispatchEvent(new CustomEvent('selected-changed', { detail: { value: this.selected } }));
      // Si la puso la página, la tabla aún no lo sabe.
      this._notifySelect();
    }
    if (changed.has('noSelect') && changed.get('noSelect') !== undefined) this._onCells();
    if (changed.has('expanded') && changed.get('expanded') !== undefined) {
      this.dispatchEvent(new CustomEvent('expanded-changed', { detail: { value: this.expanded } }));
    }
  }

  override render() {
    const cell = this.interactive ? 'gridcell' : 'cell';
    return html`<div id="summary" part="summary">
        ${this.checkbox
          ? html`<div class="select" part="select" role=${cell}>
              <paper-checkbox
                part="checkbox"
                .checked=${this.selected}
                ?disabled=${this.disabled || this.selectBlocked}
                aria-label=${this.selectLabel}
                title=${typeof this.noSelect === 'string' && this.noSelect ? this.noSelect : nothing}
                @change=${this._onCheck}
              ></paper-checkbox>
            </div>`
          : nothing}<slot @slotchange=${this._onCells}></slot>
      </div>
      ${this.expandable
        ? html`<iron-collapse id="detail" part="detail" role=${cell} .opened=${this.expanded}>
            <div class="detail-content" part="detail-content"><slot name="detail"></slot></div>
          </iron-collapse>`
        : html`<slot name="detail" hidden></slot>`}`;
  }

  private _onCheck(event: Event): void {
    const checked = (event.target as HTMLElement & { checked: boolean }).checked;
    this.selected = checked;
    this._notifySelect();
  }

  private _notifySelect(): void {
    this.dispatchEvent(new CustomEvent('paper-row-select', { detail: { row: this, selected: this.selected }, bubbles: true }));
  }

  private _onCells(): void {
    this.dispatchEvent(new Event('paper-row-cells', { bubbles: true }));
  }
}

if (!customElements.get('paper-row')) customElements.define('paper-row', PaperRow);

declare global {
  interface HTMLElementTagNameMap {
    'paper-row': PaperRow;
  }
}
