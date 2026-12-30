/**
 * `paper-table` sobre Lit: una tabla de datos o escrita a mano.
 *
 * No está en los originales de Polymer. El funcionamiento sigue a `mat-table`
 * de Angular Material (MIT): columnas declaradas, orden por cabecera,
 * selección, filas que se abren, pie, cabecera y columnas fijas. El aspecto
 * es el de Paper.
 */
import { LitElement, css, html, nothing, type PropertyDeclarations, type PropertyValues, type TemplateResult } from 'lit';
import { aggregate } from '../iron-aggregate/iron-aggregate.js';
import { fromNestedPopup } from '../iron-behaviors/composition.js';
import { OpenLayers } from '../iron-behaviors/open-layers.js';
import { IdWatch, changedEvent, dataProperty, guessProperty } from '../iron-behaviors/element-link.js';
import { resolveLocale } from '../iron-behaviors/locale.js';
import { isControl, isRowControl } from '../iron-behaviors/row-action.js';
import {
  applyBindings,
  prepareTemplate,
  stampTemplate,
  type PreparedTemplate,
  type StampedTemplate,
  type TemplateModel,
} from '../iron-behaviors/template-stamp.js';
import { readPath } from '../iron-filter-query/iron-filter-query.js';
import '../iron-icon/iron-icon.js';
import { getTabbableNodes, syncScrollerStop } from '../iron-overlay-behavior/iron-focusables-helper.js';
import { compileSort } from '../iron-sort-compare/iron-sort-compare.js';
import '../paper-checkbox/paper-checkbox.js';
import '../paper-item/paper-item-body.js';
import { paperFontCommonBase } from '../paper-styles/typography.js';
import './paper-cell.js';
import type { PaperCell } from './paper-cell.js';
import './paper-column.js';
import type { PaperColumn } from './paper-column.js';
import './paper-row.js';
import type { PaperRow } from './paper-row.js';
import { formatCellValue, isNumericCellFormat, parseCellNumber, toCellNumber } from './paper-table-format.js';
import './paper-table-icons.js';

type Source = HTMLElement & Record<string, unknown> & { loading?: boolean; multi?: boolean };
type Sorter = HTMLElement & { by?: unknown; reverse?: boolean; items?: unknown; from?: string | null };
type Bindings = StampedTemplate['bindings'];
type Aggregate = 'sum' | 'avg' | 'min' | 'max' | 'count';

/** Una columna ya leída: de un `paper-column` o deducida de los datos. */
interface ColumnSpec {
  id: string;
  key: string;
  label: string;
  ariaLabel: string;
  format: string;
  secondary: string;
  secondaryFormat: string;
  placeholder: string;
  prefix: string;
  suffix: string;
  icon: string;
  align: string;
  width: string;
  strong: boolean;
  mono: boolean;
  nowrap: boolean;
  locale: string;
  sortable: boolean;
  sortKey: string;
  sticky: 'start' | 'end' | null;
  footer: string;
  template: HTMLTemplateElement | null;
}

interface SortState {
  id: string;
  desc: boolean;
}

const isObject = (value: unknown): value is object => value !== null && typeof value === 'object';
const AGGREGATES: readonly Aggregate[] = ['sum', 'avg', 'min', 'max', 'count'];
const SUMMARY_SLOTS = ['summary', 'summary-center', 'summary-end'];
/** El nombre de la casilla de una fila que no dice otro. */
const DEFAULT_SELECT_LABEL = 'Elegir fila';

const COLUMNS_EVENTS = ['selected-changed', 'selected-values-changed', 'value-changed', 'iron-select', 'iron-deselect', 'change', 'input'];

/** `vence` o `-vence` → columna y sentido. */
function parseSortBy(value: string | null | undefined): SortState | null {
  const text = (value ?? '').trim();
  if (!text || text === '-') return null;
  return text.startsWith('-') ? { id: text.slice(1).trim(), desc: true } : { id: text.replace(/^\+/, '').trim(), desc: false };
}

/** Copia de una fecha, que se puede cambiar por dentro; lo demás, tal cual. */
const snapshot = (value: unknown): unknown => (value instanceof Date ? new Date(value) : value);

/** Si dos columnas valen lo mismo. Una lista puede haber cambiado por dentro: nunca es igual. */
const sameValues = (a: unknown[], b: unknown[]): boolean =>
  a.length === b.length &&
  a.every((one, i) => {
    const other = b[i];
    if (one instanceof Date && other instanceof Date) return Object.is(one.getTime(), other.getTime());
    return Object.is(one, other) && !Array.isArray(one);
  });

/**
 * Una tabla con columnas alineadas, para datos o para filas escritas
 * (`paper-row`), o las dos a la vez.
 *
 *     <iron-ajax id="ajax" url="apartados.json" auto></iron-ajax>
 *     <paper-table from="ajax" multi sort-by="-vence" row-key="id">
 *       <paper-column key="codigo" label="Código" prefix="#" mono></paper-column>
 *       <paper-column key="cliente" label="Cliente" secondary="cedula" strong sortable></paper-column>
 *       <paper-column key="saldo" label="Saldo" format="number:2" sortable footer="{sum}"></paper-column>
 *       <div slot="empty">Sin apartados</div>
 *     </paper-table>
 *
 * Un `iron-filter`, `iron-sort` o `iron-paginate` con `for` apuntando aquí
 * también le da los datos; con filas escritas, las filtra u ordena. Si los datos
 * pasan por un `iron-sort`, es él quien ordena: todos, no solo la página.
 *
 * Columnas: los `paper-column` hijos, en su orden. Sin ellos, una por cada campo
 * del primer dato. En las filas escritas va una celda por cada `paper-column`:
 * la de una columna que no se ve no se ve, y si cambian de orden, la siguen.
 *
 * Filas que se abren: con `<template slot="detail">` para los datos, o con un
 * `slot="detail"` dentro de un `paper-row`.
 *
 * Las plantillas de celda y de detalle ven `[[item]]`, `[[index]]`, `[[count]]`,
 * `[[first]]`, `[[last]]`, `[[even]]`, `[[odd]]`, `[[selected]]`, `[[expanded]]`
 * y `[[text.id]]`, el texto ya formateado de cada columna, también de las
 * ocultas. La de `slot="summary"` ve `[[count]]`, `[[total]]`, `[[selected]]`, y
 * `[[sum.id]]`, `[[avg.id]]`, `[[min.id]]` y `[[max.id]]` de las filas a la vista;
 * sus piezas van por orden a la izquierda, al centro y a la derecha.
 *
 * Teclado, con filas que se eligen, se abren o se activan: flechas arriba y
 * abajo, Inicio, Fin, Re Pág y Av Pág entre filas; Espacio elige; Intro
 * activa; derecha e izquierda abren y cierran. Si se va la fila que tiene el
 * foco, este pasa a la que ocupa su lugar.
 *
 * Con una altura, la cabecera y el pie quedan fijos al desplazar. Si no cabe y
 * dentro no hay nada que tome el foco, se llega a ella con Tab y las flechas la
 * desplazan.
 *
 * Eventos: `selected-items-changed` (han cambiado los elegidos;
 * `detail.value`), `selected-changed` (ha cambiado el elegido, o el primero;
 * `detail.value`), `sort-by-changed` (ha cambiado la columna que ordena;
 * `detail.value`), `row-toggle` (se ha abierto o cerrado una fila; burbujea) y
 * `row-activate` (se ha pulsado una fila, o Intro en ella, antes de abrirla o
 * elegirla; se puede cancelar).
 *
 * Variables: `--paper-table-background` (el fondo; sin ella, el del tema),
 * `--paper-table-color` (el texto; sin ella, el del tema),
 * `--paper-table-header-color` (el texto de la cabecera),
 * `--paper-table-header-background` (el fondo de la cabecera y del pie; sin
 * ella, el de la tabla), `--paper-table-header-height` (el alto de la cabecera,
 * 42px), `--paper-table-row-height` (el alto mínimo de las filas y del pie,
 * 42px), `--paper-table-divider-color` (las rayas; sin ella, las del tema),
 * `--paper-table-checkbox-color` (las casillas sin marcar) y
 * `--paper-table-max-height` (el alto a partir del que se desplaza). Las de
 * `paper-row` y `paper-cell`, puestas en la tabla, valen para todas.
 *
 * Partes: `scroller` (lo que se desplaza), `grid` (la rejilla), `header` (la
 * cabecera), `header-cell` (cada rótulo de la cabecera), `sort-button` (el botón
 * que ordena), `select-all` (la casilla de todas), `footer` (el pie),
 * `footer-cell` (cada celda del pie), `loading` (la fila de «cargando»), `empty`
 * (la fila de «sin datos») y `summary` (la barra de abajo).
 *
 * @slot - Las columnas, `paper-column`, y las filas escritas, `paper-row`.
 * @slot loading - Lo que se ve mientras cargan los datos.
 * @slot empty - Lo que se ve si no hay filas.
 * @slot detail - Un `<template>` con el detalle de cada dato.
 * @slot summary - La barra de abajo, a la izquierda. También un `<template>`.
 * @slot summary-center - La barra de abajo, al centro.
 * @slot summary-end - La barra de abajo, a la derecha.
 */
export class PaperTable extends LitElement {
  static override styles = css`
    :host {
      display: flex;
      flex-direction: column;
      position: relative;
      box-sizing: border-box;
      min-height: 0;
      ${paperFontCommonBase}
      font-size: 14px;
      line-height: 20px;
      color: var(--paper-table-color, var(--primary-text-color, light-dark(#212121, #fff)));
      background: var(--paper-table-background, var(--primary-background-color, light-dark(#fff, #303030)));
    }

    :host([hidden]) {
      display: none !important;
    }

    #scroller {
      flex: 1 1 auto;
      min-height: 0;
      max-height: var(--paper-table-max-height, none);
      overflow: auto;
      /* Con \`virtual\` los huecos cambian a la vez que las filas: el navegador no debe «corregirlo». */
      overflow-anchor: none;
      /* Las capas de lo fijo son de la tabla: no tapan lo de fuera. */
      isolation: isolate;
    }

    /* Con un menú o un diálogo de una celda abierto: ese sí va por encima de lo que rodea a la tabla. */
    #scroller.open {
      isolation: auto;
    }

    #grid {
      display: grid;
      min-width: 100%;
      position: relative;
    }

    #header,
    #footer {
      display: grid;
      grid-template-columns: subgrid;
      grid-column: 1 / -1;
      position: sticky;
      z-index: 3;
      background: var(--paper-table-header-background, var(--paper-table-background, var(--primary-background-color, light-dark(#fff, #303030))));
    }

    #header {
      top: 0;
      min-height: var(--paper-table-header-height, 42px);
      border-bottom: 1px solid var(--paper-table-divider-color, var(--divider-color, light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.16))));
      color: var(--paper-table-header-color, light-dark(rgba(0, 0, 0, 0.66), rgba(255, 255, 255, 0.7)));
      font-size: 13px;
      font-weight: 500;
    }

    #footer {
      bottom: 0;
      /* Su raya tapa la de la última fila: si no, saldría doble. */
      margin-top: -1px;
      min-height: var(--paper-table-row-height, 42px);
      border-top: 1px solid var(--paper-table-divider-color, var(--divider-color, light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.16))));
      font-weight: 500;
    }

    .th,
    .tf {
      display: flex;
      align-items: center;
      gap: 4px;
      box-sizing: border-box;
      min-width: 0;
      /* A lo ancho, como las celdas. */
      padding: var(--paper-cell-padding, 4px 16px);
      padding-block: 0;
    }

    /* Sin \`width\`, la columna mide al menos lo que su rótulo y su total. */
    .th[auto],
    .tf[auto] {
      min-width: min-content;
    }

    .th[data-align='end'],
    .tf[data-align='end'] {
      justify-content: flex-end;
      text-align: end;
      font-variant-numeric: tabular-nums;
    }

    .th[data-align='center'],
    .tf[data-align='center'] {
      justify-content: center;
      text-align: center;
    }

    .select {
      padding-inline-end: 12px;
    }

    .th[sticky],
    .tf[sticky] {
      position: sticky;
      z-index: 4;
      background: inherit;
    }

    .label {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    /* No se ve, pero el lector de pantalla lo lee. */
    .unseen {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }

    .sort {
      all: unset;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      min-width: 0;
      max-width: 100%;
      cursor: pointer;
      border-radius: 2px;
    }

    .sort:focus-visible {
      outline: 2px solid var(--primary-color, light-dark(#3f51b5, #9fa8da));
      outline-offset: 2px;
    }

    [data-align='end'] > .sort {
      flex-direction: row-reverse;
    }

    .arrow {
      flex: none;
      --iron-icon-width: 16px;
      --iron-icon-height: 16px;
      opacity: 0;
      transition: opacity 150ms, transform 150ms;
    }

    .sort:hover .arrow,
    .sort:focus-visible .arrow {
      opacity: 0.54;
    }

    .sort[active] {
      color: var(--paper-table-color, var(--primary-text-color, light-dark(#212121, #fff)));
    }

    .sort[active] .arrow {
      opacity: 1;
    }

    .sort[descending] .arrow {
      transform: rotate(180deg);
    }

    paper-checkbox {
      --paper-checkbox-unchecked-color: var(--paper-table-checkbox-color, var(--secondary-text-color, light-dark(#737373, #bcbcbc)));
      --paper-checkbox-unchecked-ink-color: var(--paper-table-checkbox-color, var(--secondary-text-color, light-dark(#737373, #bcbcbc)));
    }

    .state,
    .spacer {
      grid-column: 1 / -1;
    }

    .state[hidden],
    #summary[hidden] {
      display: none;
    }

    /* Solo con la casilla: la fila no parece un botón (salvo si se abre o activa). */
    :host([multi][select-by='checkbox']:not([activatable])) ::slotted(paper-row:not([expandable])) {
      cursor: auto;
    }

    /* Con \`virtual\`, una fila recién creada ya ocupa lo que ocupará dibujada. */
    :host([virtual]) ::slotted(paper-row[data-from]) {
      box-sizing: border-box;
      min-height: var(--_paper-table-virtual-row, 0);
    }

    ::slotted(paper-row) {
      /* Lo que tapan la cabecera y el pie, con su raya. */
      scroll-margin-top: calc(var(--paper-table-header-height, 42px) + 1px);
      scroll-margin-bottom: calc(var(--paper-table-row-height, 42px) + 1px);
    }

    ::slotted([slot='empty']) {
      display: block;
      padding: 24px 16px;
      text-align: center;
      color: var(--secondary-text-color, light-dark(#737373, #bcbcbc));
    }

    ::slotted(paper-progress) {
      display: block;
      width: 100%;
    }

    #summary {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0 16px;
      position: relative;
      /* Como en el pie. */
      margin-top: -1px;
      background: var(--paper-table-background, var(--primary-background-color, light-dark(#fff, #303030)));
      min-height: 40px;
      padding: 4px 8px 4px 16px;
      box-sizing: border-box;
      border-top: 1px solid var(--paper-table-divider-color, var(--divider-color, light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.16))));
      font-size: 12px;
      color: var(--secondary-text-color, light-dark(#737373, #bcbcbc));
    }

    /* Cada área ocupa lo que su contenido pide; si no caben, la de la derecha baja a otra línea. */
    .area {
      display: flex;
      flex: 0 1 auto;
      flex-wrap: wrap;
      align-items: center;
      gap: 0 8px;
      min-width: 0;
    }

    .area[hidden] {
      display: none;
    }

    .area.center {
      justify-content: center;
      margin-inline: auto;
    }

    .area.end {
      justify-content: flex-end;
      margin-inline-start: auto;
    }

    @media (prefers-reduced-motion: reduce) {
      .arrow {
        transition: none;
      }
    }
  `;

  static override properties: PropertyDeclarations = {
    items: { attribute: false },
    from: { type: String },
    fromProperty: { type: String, attribute: 'from-property' },
    itemsPath: { type: String, attribute: 'items-path' },
    columns: { converter: { fromAttribute: (value: string | null) => value } },
    columnsFrom: { type: String, attribute: 'columns-from' },
    rowKey: { type: String, attribute: 'row-key' },
    noHeader: { type: Boolean, attribute: 'no-header' },
    multi: { type: Boolean, reflect: true },
    selectable: { type: Boolean, reflect: true },
    activatable: { type: Boolean, reflect: true },
    multiExpand: { type: Boolean, attribute: 'multi-expand' },
    selectBy: { type: String, attribute: 'select-by', reflect: true },
    virtual: { type: Boolean, reflect: true },
    overscan: { type: Number },
    rowHeight: { type: Number, attribute: 'row-height' },
    sortBy: { type: String, attribute: 'sort-by', reflect: true },
    locale: { type: String },
    loading: { type: Boolean, reflect: true },
    selectLabel: { type: String, attribute: 'select-label' },
    selectAllLabel: { type: String, attribute: 'select-all-label' },
  };

  /** Los datos, uno por fila. */
  declare items: unknown[] | null | undefined;
  /** El `id` de la pieza que le da los datos: `iron-ajax`, `iron-filter`, `iron-sort`, `iron-paginate`… */
  declare from: string | null | undefined;
  /** Qué propiedad de esa pieza leer, si no es la suya de siempre. */
  declare fromProperty: string | null | undefined;
  /** Dónde está la lista dentro de lo que llega (`data.filas`). */
  declare itemsPath: string | null | undefined;
  /** Qué columnas se ven y en qué orden, por su `name` o su `key` (`nombre, peso`). */
  declare columns: string | string[] | null | undefined;
  /** El `id` de la pieza que elige las columnas: una lista de elección múltiple, unas pestañas o un campo. */
  declare columnsFrom: string | null | undefined;
  /** La ruta que identifica cada dato. Con ella no se pierde lo elegido ni lo abierto cuando llegan datos nuevos. */
  declare rowKey: string | null | undefined;
  /** Sin cabecera. */
  declare noHeader: boolean;
  /** Se pueden elegir varias filas: una casilla en cada una, y otra en la cabecera para todas. */
  declare multi: boolean;
  /** Se elige una fila al pulsarla. */
  declare selectable: boolean;
  /** Las filas se pueden pulsar y recorrer con el teclado aunque no se elijan ni se abran. */
  declare activatable: boolean;
  /** Puede haber varias filas abiertas a la vez. */
  declare multiExpand: boolean;
  /** Con `multi`, cómo se elige: `row`, pulsando la fila o su casilla; `checkbox`, solo con la casilla. */
  declare selectBy: 'row' | 'checkbox';
  /** Solo crea las filas que se ven. Para miles de datos; todas miden lo mismo y no se abren. */
  declare virtual: boolean;
  /** Con `virtual`, cuántas filas de más crea a cada lado. */
  declare overscan: number;
  /** Con `virtual`, lo que mide cada fila, en píxeles. Sin él, lo que mida la primera. */
  declare rowHeight: number;
  /** La columna por la que se ordena (`vence`, o `-vence` al revés). Pulsar una cabecera lo cambia. */
  declare sortBy: string | null | undefined;
  /** El idioma de las cifras, las fechas y el orden. Sin él, el de la página. */
  declare locale: string | null | undefined;
  /** Está cargando: enseña `slot="loading"`. Con `from`, lo pone ella. */
  declare loading: boolean;
  /** El nombre de la casilla de cada fila, para el lector de pantalla. */
  declare selectLabel: string;
  /** El nombre de la casilla de todas. */
  declare selectAllLabel: string;

  private _specs: ColumnSpec[] = [];
  /** Todas las columnas, también las ocultas: dan `[[text.id]]` a las plantillas. */
  private _allSpecs: ColumnSpec[] = [];
  private _sort: SortState | null = null;
  /** El `sort-by` que vino del `iron-sort`: no se le devuelve. */
  private _fromSorter: string | null = null;
  private _source: Source | null = null;
  private _sourceProperty = '';
  private _chain: HTMLElement[] = [];
  private _sorter: Sorter | null = null;
  /** La pieza de `columns-from`. */
  private _columnsSource: Source | null = null;
  /** Lo que vino de una lista múltiple: va en el orden de la tabla, no en el que se marcó. */
  private _columnsChosen: string[] | null = null;
  /** Una lista puede volverse de elección múltiple después (`paper-dropdown-menu-multi`). */
  private readonly _columnsObserver = new MutationObserver(() => this._onColumnsSource());

  /** Elegidos: la clave de cada fila → su dato (o la fila, si está escrita). */
  private _selection = new Map<unknown, unknown>();
  private _lastSelection: unknown[] = [];
  private _expanded = new Set<unknown>();
  private _focusRow: PaperRow | null = null;
  /** Dónde está el foco: la fila, su puesto, la celda y cuál de sus controles. Por si la fila se va. */
  private _focusPlace: { row: PaperRow; index: number; cell: number; control: number } | null = null;
  /** El idioma de la página. */
  private _language = '';
  private _visibleCount = 0;
  /** Con `virtual`: todos los datos en su orden, y cuáles tienen fila. */
  private _all: unknown[] = [];
  private _start = 0;
  private _end = 0;
  private _before = 0;
  private _after = 0;
  private _measured = 0;
  private _frame = 0;
  private _allState: 'none' | 'some' | 'all' = 'none';
  /** Si hay alguna fila que se pueda elegir. */
  private _choosable = false;
  private _agg: Array<Record<Aggregate, string>> = [];
  /** Los últimos valores calculados, por columna, y su resultado sin formato. */
  private _totals: { values: unknown[][]; result: Record<string, unknown> } | null = null;
  private _hasSummary = false;
  private _summaryUsed = new Set<string>();

  private readonly _rowKeys = new WeakMap<PaperRow, unknown>();
  private readonly _rowPlace = new WeakMap<PaperRow, { index: number; count: number }>();
  private readonly _rowColumns = new WeakMap<PaperRow, string>();
  private readonly _cells = new WeakMap<PaperCell, { template: HTMLTemplateElement | null; bindings: Bindings; signature: string }>();
  private readonly _details = new WeakMap<PaperRow, Bindings>();
  private readonly _prepared = new WeakMap<HTMLTemplateElement, PreparedTemplate>();
  private readonly _written = new WeakMap<Element, Set<string>>();
  private readonly _seen = new WeakSet<PaperRow>();
  /** Lo que la tabla dejó en `selected` y `select-label` de cada fila: si dice otra cosa, es de la página. */
  private readonly _marked = new WeakMap<PaperRow, boolean>();
  private readonly _labelled = new WeakMap<PaperRow, string>();
  private readonly _original = new WeakMap<PaperRow, number>();
  private _originalCount = 0;
  private _markupSorted = false;
  /** Lo que la tabla misma puso en `expanded`: no se avisa con `row-toggle`. */
  private readonly _ack = new WeakMap<PaperRow, boolean>();
  private _summaryTemplate: HTMLTemplateElement | null = null;
  private _summaryBindings: Bindings | null = null;
  private _summaryPieces: Element[] = [];
  private _pending = false;
  /** Ya terminó la primera actualización. */
  private _shown = false;
  /**
   * Un menú o un diálogo de una celda se ve por encima de lo que rodea a la
   * tabla: desde que se abre hasta que termina de cerrarse, la tabla no
   * encierra sus capas.
   */
  private readonly _layers = new OpenLayers(this, (any) => this.renderRoot?.querySelector('#scroller')?.classList.toggle('open', any));
  /** Ya se leyeron las columnas una vez. */
  private _read = false;
  private _sortPending = false;

  private readonly _observer = new MutationObserver((records) => {
    if (records.some((record) => this._relevant(record))) this._schedule();
  });
  private readonly _resize = new ResizeObserver(() => {
    this._layoutSticky();
    this._onScroll();
    this._syncStop();
  });
  private readonly _loadingObserver = new MutationObserver(() => this._onLoading());

  constructor() {
    super();
    this.noHeader = false;
    this.multi = false;
    this.selectable = false;
    this.activatable = false;
    this.multiExpand = false;
    this.selectBy = 'row';
    this.virtual = false;
    this.overscan = 5;
    this.rowHeight = 0;
    this.loading = false;
    this.selectLabel = 'Elegir fila';
    this.selectAllLabel = 'Elegir todas';
    this.addEventListener('click', this._onClick);
    this.addEventListener('keydown', this._onKeyDown);
    this.addEventListener('focusin', this._onFocusIn);
    this.addEventListener('focusout', this._onFocusOut);
    this.addEventListener('paper-row-select', this._onRowSelect);
    this.addEventListener('paper-row-expand', this._onRowExpand);
    this.addEventListener('paper-row-cells', this._onRowCells);
    this.addEventListener('paper-column-change', this._onColumnChange);
  }

  /* ------------------------------------------------------------ lectura */

  /** Las filas, escritas y de datos, en su orden. */
  get rows(): PaperRow[] {
    return [...this.children].filter((child): child is PaperRow => child.localName === 'paper-row');
  }

  /** Las filas a la vista (sin `hidden`). */
  get visibleRows(): PaperRow[] {
    return this.rows.filter((row) => !row.hidden);
  }

  /** Los elegidos: datos, o las filas escritas. */
  get selectedItems(): unknown[] {
    return [...this._selection.values()];
  }

  /** El elegido (el primero, con `multi`); al ponerlo, queda solo él. */
  get selected(): unknown {
    return this.selectedItems[0] ?? null;
  }

  set selected(value: unknown) {
    const key = value === null || value === undefined ? undefined : this._keyOfValue(value);
    const same = key === undefined ? this._selection.size === 0 : this._selection.size === 1 && this._selection.has(key);
    if (same) return;
    this._selection.clear();
    if (key !== undefined) this._selection.set(key, value);
    this._selectionChanged();
  }

  /** Elige todas las filas a la vista; con `virtual`, todos los datos. */
  selectAll(): void {
    for (const [key, value] of this._entries()) this._selection.set(key, value);
    this._selectionChanged();
  }

  /** Lo que se puede elegir, clave y dato: todos los datos con `virtual`, las filas a la vista si no. */
  private _entries(): Array<[unknown, unknown]> {
    if (this.virtual) return this._all.map((item, index) => [this._keyOfItem(item, index), item]);
    return this.visibleRows.filter((row) => !row.disabled && !row.selectBlocked).map((row) => [this._keyFor(row), this._valueFor(row)]);
  }

  /** Deja todo sin elegir. */
  clearSelection(): void {
    for (const row of this.rows) this._learn(row);
    if (!this._selection.size) return;
    this._selection.clear();
    this._selectionChanged();
  }

  /** Elige un dato o una fila (con `multi`, se suma a los elegidos). */
  select(value: unknown): void {
    const key = this._keyOfValue(value);
    if (!this.multi) this._selection.clear();
    this._selection.set(key, value instanceof Element && this._isRow(value) ? this._valueFor(value) : value);
    this._selectionChanged();
  }

  /** Deja de elegir un dato o una fila. */
  deselect(value: unknown): void {
    if (this._selection.delete(this._keyOfValue(value))) this._selectionChanged();
  }

  /** Abre o cierra una fila con detalle, o la de un dato. `force` dice cuál de las dos. */
  toggleRow(target: unknown, force?: boolean): void {
    const row = this._rowOf(target);
    if (!row || !row.expandable || row.disabled) return;
    const open = force ?? !row.expanded;
    if (open === row.expanded) return;
    if (open) this._ensureDetail(row);
    row.expanded = open;
  }

  /** Cierra todas las filas abiertas. */
  collapseAll(): void {
    for (const row of this.rows) if (row.expanded) row.expanded = false;
  }

  /* ------------------------------------------------------------- ciclo */

  override connectedCallback(): void {
    super.connectedCallback();
    this._observer.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'aria-label'] });
    if (this.hasUpdated) {
      this._connectSource();
      this._connectColumns();
      this._watchSize();
    }
    this._schedule();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._observer.disconnect();
    this._resize.disconnect();
    this._disconnectSource();
    this._disconnectColumns();
    this._watchSorter(null);
  }

  protected override firstUpdated(): void {
    this._watchSize();
  }

  private _watchSize(): void {
    for (const area of this.renderRoot.querySelectorAll('#grid, #scroller')) this._resize.observe(area);
  }

  /** Si no cabe y dentro no hay nada que enfocar, Tab llega a lo que se desplaza. */
  private _syncStop(): void {
    const scroller = this.renderRoot.querySelector<HTMLElement>('#scroller');
    if (!scroller) return;
    // Sin recorrer lo de dentro: puede haber miles de celdas.
    const busy = () => this._interactive() || this._specs.some((spec) => spec.sortable) || this.rows.some(isRowControl);
    syncScrollerStop(scroller, this, { role: 'rowgroup', busy });
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    // Antes de dibujar: traen `items`, `loading` y `columns`.
    if (changed.has('from') || changed.has('fromProperty') || changed.has('itemsPath')) this._connectSource();
    if (changed.has('columnsFrom')) this._connectColumns();
    if (changed.has('sortBy')) this._sort = parseSortBy(this.sortBy);
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('sortBy')) {
      const value = this.sortBy ?? '';
      if (value !== (this._fromSorter ?? null)) this._sortWithSorter();
      this._fromSorter = null;
      // El primer valor (el atributo escrito) no es un cambio.
      if (this._shown) this.dispatchEvent(new CustomEvent('sort-by-changed', { detail: { value } }));
    }
    if (changed.has('loading')) {
      if (this.loading) this.setAttribute('aria-busy', 'true');
      else this.removeAttribute('aria-busy');
    }
    const watched = ['items', 'columns', 'rowKey', 'multi', 'selectable', 'activatable', 'multiExpand', 'sortBy', 'locale', 'noHeader', 'selectLabel', 'virtual', 'overscan', 'rowHeight'];
    if (watched.some((name) => changed.has(name as keyof PaperTable))) this._schedule();
    if (this._layers.size > 0) this._layers.sync();
    this._layoutSticky();
    if (this.virtual) this._measure();
    this._syncStop();
    this._shown = true;
  }

  override render() {
    const specs = this._specs;
    const header = specs.length > 0 && !this.noHeader;
    const footer = specs.some((spec) => spec.footer);
    const empty = this._visibleCount === 0 && !this.loading;
    return html`<div id="scroller" part="scroller" @scroll=${this._onScroll}>
        <div id="grid" part="grid" style="grid-template-columns: ${this._tracks()}">
          ${header ? this._renderHeader() : nothing}
          <div class="state" part="loading" role="row" ?hidden=${!this.loading}><div role="cell"><slot name="loading"></slot></div></div>
          ${this.virtual ? html`<div id="before" class="spacer" style="height: ${this._before}px"></div>` : nothing}
          <slot></slot>
          ${this.virtual ? html`<div id="after" class="spacer" style="height: ${this._after}px"></div>` : nothing}
          <div class="state" part="empty" role="row" ?hidden=${!empty}><div role="cell"><slot name="empty"></slot></div></div>
          ${footer ? this._renderFooter() : nothing}
        </div>
      </div>
      <div id="summary" part="summary" role="row" ?hidden=${!this._hasSummary}>
        <div class="area" role="cell" ?hidden=${!this._summaryUsed.has('summary')}><slot name="summary"></slot></div>
        <div class="area center" role="cell" ?hidden=${!this._summaryUsed.has('summary-center')}><slot name="summary-center"></slot></div>
        <div class="area end" role="cell" ?hidden=${!this._summaryUsed.has('summary-end')}><slot name="summary-end"></slot></div>
      </div>`;
  }

  private _renderHeader(): TemplateResult {
    const sort = this._sort;
    const role = 'columnheader';
    return html`<div id="header" part="header" role="row">
      ${this.multi
        ? html`<div class="th select" role=${role} ?sticky=${this._specs[0]?.sticky === 'start'} style=${this._stickyStyle(-1)}>
            <paper-checkbox
              part="select-all"
              .checked=${this._allState === 'all'}
              .indeterminate=${this._allState === 'some'}
              ?disabled=${!this._choosable}
              aria-label=${this.selectAllLabel}
              @change=${this._onSelectAll}
            ></paper-checkbox>
          </div>`
        : nothing}
      ${this._specs.map((spec, index) => {
        const active = sort !== null && sort.id === spec.id;
        const order = active ? (sort.desc ? 'descending' : 'ascending') : 'none';
        const label =
          spec.label || !spec.ariaLabel
            ? html`<span class="label">${spec.label}</span>`
            : html`<span class="unseen">${spec.ariaLabel}</span>`;
        return html`<div
          class="th"
          part="header-cell"
          role=${role}
          data-align=${this._alignOf(spec)}
          aria-label=${(spec.label && spec.ariaLabel) || nothing}
          aria-sort=${spec.sortable ? order : nothing}
          ?sticky=${spec.sticky !== null}
          ?auto=${!spec.width}
          style=${this._stickyStyle(index)}
        >
          ${spec.sortable
            ? html`<button
                class="sort"
                part="sort-button"
                ?active=${active}
                ?descending=${active && sort.desc}
                @click=${() => this._cycleSort(spec)}
              >
                ${label}<iron-icon class="arrow" icon="paper-table:arrow-upward"></iron-icon>
              </button>`
            : label}
        </div>`;
      })}
    </div>`;
  }

  private _renderFooter(): TemplateResult {
    const role = this._interactive() ? 'gridcell' : 'cell';
    return html`<div id="footer" part="footer" role="row">
      ${this.multi ? html`<div class="tf select" role=${role} ?sticky=${this._specs[0]?.sticky === 'start'} style=${this._stickyStyle(-1)}></div>` : nothing}
      ${this._specs.map(
        (spec, index) =>
          html`<div class="tf" part="footer-cell" role=${role} data-align=${this._alignOf(spec)} ?sticky=${spec.sticky !== null} ?auto=${!spec.width} style=${this._stickyStyle(index)}>
            <span class="label">${this._footerText(spec, index)}</span>
          </div>`,
      )}
    </div>`;
  }

  /* ----------------------------------------------------------- columnas */

  private _readColumns(): ColumnSpec[] {
    const elements = [...this.children].filter((child): child is PaperColumn => child.localName === 'paper-column');
    this._allSpecs = elements.length ? elements.map((column, index) => this._specOf(column, index)) : this._autoSpecs();
    let specs = elements.length ? this._allSpecs.filter((_, index) => elements[index]!.shown) : this._allSpecs;
    const wanted = this._wanted();
    if (wanted && this.columns !== null && this.columns === this._columnsChosen) {
      specs = specs.filter((spec) => wanted.includes(spec.id));
    } else if (wanted) {
      const byId = new Map(specs.map((spec) => [spec.id, spec]));
      specs = wanted.map((id) => byId.get(id)).filter((spec): spec is ColumnSpec => spec !== undefined);
    }
    return specs;
  }

  /**
   * `columns-from`: las columnas que diga otra pieza. De una lista de
   * elección múltiple, sus `selectedValues`; de una de una sola (unas
   * pestañas con `value="nombre, peso"`), lo elegido; de un campo, su valor.
   */
  private _connectColumns(): void {
    this._disconnectColumns();
    const id = this.columnsFrom;
    const found = this._columnsWatch.watch([id])[0] as Source | null | undefined;
    if (!found) return;
    if (!found.matches(':defined')) {
      void customElements.whenDefined(found.localName).then(() => this.isConnected && this.columnsFrom === id && this._connectColumns());
      return;
    }
    this._columnsSource = found;
    for (const type of COLUMNS_EVENTS) found.addEventListener(type, this._onColumnsSource);
    this._columnsObserver.observe(found, { attributes: true, attributeFilter: ['multi'] });
    this._onColumnsSource();
  }

  private _disconnectColumns(): void {
    this._columnsWatch.stop();
    const source = this._columnsSource;
    if (source) for (const type of COLUMNS_EVENTS) source.removeEventListener(type, this._onColumnsSource);
    this._columnsObserver.disconnect();
    this._columnsSource = null;
  }

  private readonly _onColumnsSource = (): void => {
    const source = this._columnsSource;
    if (!source) return;
    const multi = (source.multi === true || source.hasAttribute('multi')) && 'selectedValues' in source;
    const value = multi ? source['selectedValues'] : source[guessProperty(source)];
    const next = Array.isArray(value) ? value.map(String) : value === null || value === undefined || value === '' ? null : String(value);
    const now = this.columns;
    const same = Array.isArray(next) && Array.isArray(now) ? next.length === now.length && next.every((one, i) => one === now[i]) : next === now;
    if (same) return;
    this._columnsChosen = multi && Array.isArray(next) ? next : null;
    this.columns = next;
  };

  private _wanted(): string[] | null {
    const value = this.columns;
    const list = Array.isArray(value) ? value : typeof value === 'string' && value.trim() ? value.split(',') : null;
    return list ? list.map((one) => String(one).trim()).filter(Boolean) : null;
  }

  private _specOf(column: PaperColumn, index: number): ColumnSpec {
    const text = (value: string | null | undefined) => (value ?? '').trim();
    return {
      id: column.columnId || `c${index}`,
      key: text(column.key),
      label: column.headerText || text(column.key),
      ariaLabel: text(column.getAttribute('aria-label')),
      format: text(column.format),
      secondary: text(column.secondary),
      secondaryFormat: text(column.secondaryFormat),
      placeholder: column.placeholder ?? '',
      prefix: column.valuePrefix ?? '',
      suffix: column.valueSuffix ?? '',
      icon: text(column.icon),
      align: text(column.align).toLowerCase(),
      width: text(column.width),
      strong: column.strong,
      mono: column.mono,
      nowrap: column.nowrap || Boolean(text(column.format)),
      locale: text(column.locale),
      sortable: column.sortable,
      sortKey: text(column.sortKey),
      sticky: column.stickySide,
      footer: column.footer ?? '',
      template: column.template,
    };
  }

  /** Sin `paper-column`: una columna por campo del primer dato. */
  private _autoSpecs(): ColumnSpec[] {
    const first = this._data()[0];
    if (first === undefined) return [];
    const keys = isObject(first) && !Array.isArray(first) ? Object.keys(first) : [''];
    return keys.map((key, index) => ({
      id: key || `c${index}`,
      key,
      label: key,
      ariaLabel: '',
      format: '',
      secondary: '',
      secondaryFormat: '',
      placeholder: '',
      prefix: '',
      suffix: '',
      icon: '',
      align: '',
      width: '',
      strong: false,
      mono: false,
      nowrap: false,
      locale: '',
      sortable: false,
      sortKey: '',
      sticky: null,
      footer: '',
      template: null,
    }));
  }

  private _tracks(): string {
    const tracks = this.multi ? ['min-content'] : [];
    // Las celdas escritas que no tienen `paper-column` también ocupan su pista.
    const markup = Math.max(0, ...this.rows.filter((row) => !this._isDataRow(row)).map((row) => row.cells.length));
    const count = this._specs.length + Math.max(0, markup - this._allSpecs.length);
    for (let i = 0; i < count; i++) tracks.push(this._specs[i]?.width || 'auto');
    return tracks.join(' ') || 'auto';
  }

  private _alignOf(spec: ColumnSpec): string {
    if (spec.align === 'start' || spec.align === 'center' || spec.align === 'end') return spec.align;
    return isNumericCellFormat(spec.format) ? 'end' : 'start';
  }

  private _localeOf(spec: ColumnSpec): string {
    return spec.locale || this.locale || this._language;
  }

  /** La pista de la rejilla de una columna (`-1`, la de las casillas). */
  private _track(index: number): number {
    return index + (this.multi ? 1 : 0);
  }

  /** Dónde se fija una columna fija: propiedad y valor (`-1`, la de las casillas). */
  private _stickyInset(index: number): [string, string] | null {
    if (index < 0) return this._specs[0]?.sticky === 'start' ? ['inset-inline-start', '0px'] : null;
    const side = this._specs[index]?.sticky;
    if (side === 'start') return ['inset-inline-start', `var(--_paper-table-start-${this._track(index)}, 0px)`];
    if (side === 'end') return ['inset-inline-end', `var(--_paper-table-end-${this._track(index)}, 0px)`];
    return null;
  }

  private _stickyStyle(index: number): string {
    const inset = this._stickyInset(index);
    return inset ? `${inset[0]}: ${inset[1]}` : '';
  }

  /** Las columnas fijas, tras medir: cada una después de las fijas anteriores. */
  private _layoutSticky(): void {
    if (!this._specs.some((spec) => spec.sticky)) return;
    const grid = this.renderRoot.querySelector<HTMLElement>('#grid');
    if (!grid) return;
    const sizes = getComputedStyle(grid).gridTemplateColumns.split(/\s+/).map((size) => parseFloat(size) || 0);
    let start = this.multi && this._specs[0]?.sticky === 'start' ? (sizes[0] ?? 0) : 0;
    this._specs.forEach((spec, index) => {
      if (spec.sticky !== 'start') return;
      const track = this._track(index);
      this.style.setProperty(`--_paper-table-start-${track}`, `${start}px`);
      start += sizes[track] ?? 0;
    });
    let end = 0;
    for (let index = this._specs.length - 1; index >= 0; index--) {
      if (this._specs[index]!.sticky !== 'end') continue;
      const track = this._track(index);
      this.style.setProperty(`--_paper-table-end-${track}`, `${end}px`);
      end += sizes[track] ?? 0;
    }
  }

  /* -------------------------------------------------------------- datos */

  private _data(): unknown[] {
    return Array.isArray(this.items) ? this.items : [];
  }

  /** Pueden llegar después, o cambiarse por otros. */
  private readonly _sourceWatch = new IdWatch(this, () => this._connectSource());
  private readonly _columnsWatch = new IdWatch(this, () => this._connectColumns());

  private _connectSource(): void {
    this._disconnectSource();
    const found = this._sourceWatch.watch([this.from])[0] as Source | null | undefined;
    if (!found) return;
    if (!found.matches(':defined')) {
      void customElements.whenDefined(found.localName).then(() => this.isConnected && this._connectSource());
      return;
    }
    this._source = found;
    this._sourceProperty = this.fromProperty || dataProperty(found);
    found.addEventListener(changedEvent(this._sourceProperty), this._onData);
    // La cadena hacia atrás (`from` de `from`…): quién carga y quién ordena.
    const ids = [this.from];
    const chain: HTMLElement[] = [found];
    for (let one: HTMLElement | null | undefined = found; one && chain.length < 8; ) {
      ids.push(one.getAttribute('from'));
      one = this._sourceWatch.watch(ids)[chain.length];
      if (one && !chain.includes(one)) chain.push(one);
      else break;
    }
    this._chain = chain;
    // Quién carga: por `loading-changed` o por el atributo `loading` que reflejan.
    for (const one of chain) {
      one.addEventListener('loading-changed', this._onLoading);
      this._loadingObserver.observe(one, { attributes: true, attributeFilter: ['loading'] });
    }
    this._onLoading();
    this._readSource();
  }

  private _disconnectSource(): void {
    const source = this._source;
    this._sourceWatch.stop();
    if (source) source.removeEventListener(changedEvent(this._sourceProperty), this._onData);
    for (const one of this._chain) one.removeEventListener('loading-changed', this._onLoading);
    this._loadingObserver.disconnect();
    this._source = null;
    this._chain = [];
  }

  private _readSource(): void {
    const value = this._source?.[this._sourceProperty];
    const list = this.itemsPath ? readPath(value, this.itemsPath) : value;
    if (value === undefined && list === undefined) return;
    this.items = Array.isArray(list) ? list : [];
  }

  private readonly _onData = (): void => this._readSource();

  private readonly _onLoading = (): void => {
    this.loading = this._chain.some((one) => (one as Source).loading === true || one.hasAttribute('loading'));
  };

  /* ------------------------------------------------------------- orden */

  /** El `iron-sort` de los datos: con `for` aquí o en la cadena de `from`. */
  private _findSorter(): Sorter | null {
    const root = this.getRootNode() as Document | ShadowRoot;
    if (this.id) {
      const pointing = root.querySelector?.(`iron-sort[for="${CSS.escape(this.id)}"]`);
      if (pointing) return pointing as Sorter;
    }
    return (this._chain.find((one) => one.localName === 'iron-sort') as Sorter | undefined) ?? null;
  }

  private _watchSorter(sorter: Sorter | null): void {
    if (sorter === this._sorter) return;
    this._sorter?.removeEventListener('sorted-changed', this._onSorted);
    this._sorter = sorter;
    sorter?.addEventListener('sorted-changed', this._onSorted);
  }

  /** El `iron-sort` cambió (otro control, un script): la flecha lo sigue. */
  private readonly _onSorted = (): void => {
    const sorter = this._sorter;
    if (!sorter || typeof sorter.by === 'function') return;
    let next = '';
    if (typeof sorter.by === 'string' && sorter.by.trim()) {
      const first = sorter.by.split(',')[0]!.trim();
      const desc = first.startsWith('-') !== Boolean(sorter.reverse);
      const path = first.replace(/^[-+]/, '').split(':')[0]!.trim();
      const spec = this._specs.find((one) => (one.sortKey || one.key) === path);
      if (spec) next = `${desc ? '-' : ''}${spec.id}`;
    }
    if (next === (this.sortBy ?? '')) return;
    this._fromSorter = next;
    this.sortBy = next;
  };

  private _cycleSort(spec: ColumnSpec): void {
    const sort = this._sort;
    this.sortBy = !sort || sort.id !== spec.id ? spec.id : !sort.desc ? `-${spec.id}` : '';
  }

  /** Con un `iron-sort` en medio, ordena él: los datos enteros o las filas. */
  private _sortWithSorter(): void {
    if (!this._read) {
      // Aún sin columnas: se hace al leerlas.
      this._sortPending = true;
      return;
    }
    this._sortPending = false;
    const sorter = this._findSorter();
    this._watchSorter(sorter);
    if (!sorter) return;
    const sort = this._sort;
    const spec = sort ? this._specs.find((one) => one.id === sort.id) : undefined;
    if (sort && !spec) return;
    sorter.reverse = false;
    if (!sort || !spec) {
      sorter.by = '';
      return;
    }
    if (sorter.items || sorter.from) {
      const path = spec.sortKey || spec.key;
      sorter.by = path ? `${sort.desc ? '-' : ''}${path}` : '';
      return;
    }
    const compare = compileSort(`${sort.desc ? '-' : ''}v`, { locale: this._localeOf(spec) });
    sorter.by = (a: unknown, b: unknown) =>
      compare({ v: this._isRow(a) ? this._valueOf(a, spec) : undefined }, { v: this._isRow(b) ? this._valueOf(b, spec) : undefined });
  }

  /** Los datos en el orden de `sort-by`, si nadie más los ordena. */
  private _ordered(items: unknown[]): unknown[] {
    const sort = this._sort;
    if (!sort || this._sorter) return items;
    const spec = this._specs.find((one) => one.id === sort.id);
    const path = spec ? spec.sortKey || spec.key : '';
    if (!spec || !path) return items;
    return [...items].sort(compileSort(`${sort.desc ? '-' : ''}${path}`, { locale: this._localeOf(spec) }));
  }

  /** Las filas escritas en el orden de `sort-by`; sin él, en el que se escribieron. */
  private _sortMarkup(): void {
    const rows = this.rows.filter((row) => !this._isDataRow(row));
    for (const row of rows) if (!this._original.has(row)) this._original.set(row, this._originalCount++);
    if (!rows.length || this._sorter) return;
    const sort = this._sort;
    const spec = sort ? this._specs.find((one) => one.id === sort.id) : undefined;
    const original = (row: PaperRow) => this._original.get(row) ?? 0;
    let next: PaperRow[];
    if (sort && spec) {
      const compare = compileSort(`${sort.desc ? '-' : ''}v`, { locale: this._localeOf(spec) });
      next = [...rows].sort((a, b) => compare({ v: this._valueOf(a, spec) }, { v: this._valueOf(b, spec) }) || original(a) - original(b));
      this._markupSorted = true;
    } else {
      if (!this._markupSorted) return;
      next = [...rows].sort((a, b) => original(a) - original(b));
      this._markupSorted = false;
    }
    if (next.every((row, i) => row === rows[i])) return;
    this._keepFocus(() => {
      const marks = rows.map((row) => {
        const mark = document.createComment('');
        row.before(mark);
        return mark;
      });
      next.forEach((row, i) => marks[i]!.replaceWith(row));
    });
  }

  /* -------------------------------------------------------------- filas */

  private _isRow(value: unknown): value is PaperRow {
    return value instanceof Element && value.localName === 'paper-row' && value.parentElement === this;
  }

  private _isDataRow(row: Element): boolean {
    return row.hasAttribute('data-from');
  }

  private _dataRows(): PaperRow[] {
    return this.rows.filter((row) => this._isDataRow(row));
  }

  private _keyOfItem(item: unknown, index: number): unknown {
    if (this.rowKey && isObject(item)) {
      const key = readPath(item, this.rowKey);
      if (key !== undefined && key !== null) return `key:${String(key)}`;
    }
    return isObject(item) ? item : `at:${index}:${String(item)}`;
  }

  /** La clave de un dato o de una fila. */
  private _keyOfValue(value: unknown): unknown {
    if (this._isRow(value)) return this._keyFor(value);
    if (this.rowKey && isObject(value)) {
      const key = readPath(value, this.rowKey);
      if (key !== undefined && key !== null) return `key:${String(key)}`;
    }
    if (isObject(value)) return value;
    const index = this._data().indexOf(value);
    return `at:${index}:${String(value)}`;
  }

  private _keyFor(row: PaperRow): unknown {
    return this._isDataRow(row) ? this._rowKeys.get(row) : row;
  }

  private _valueFor(row: PaperRow): unknown {
    return this._isDataRow(row) ? row.item : row;
  }

  private _rowOf(target: unknown): PaperRow | null {
    if (this._isRow(target)) return target;
    const key = this._keyOfValue(target);
    return this.rows.find((row) => this._keyFor(row) === key) ?? null;
  }

  /** Los datos como filas: reutiliza las de antes por su clave. */
  private _syncDataRows(light = false): void {
    const items = light ? this._all : this._ordered(this._data());
    this._all = items;
    const [start, end] = this._window(items.length);
    this._start = start;
    this._end = end;
    const height = this._height();
    this._before = this.virtual ? start * height : 0;
    this._after = this.virtual ? (items.length - end) * height : 0;
    this._applySpacers();
    const old = new Map<unknown, PaperRow>();
    for (const row of this._dataRows()) old.set(this._rowKeys.get(row), row);
    const rows: PaperRow[] = [];
    for (let index = start; index < end; index++) {
      const item = items[index];
      const key = this._keyOfItem(item, index);
      let row = old.get(key);
      if (row) old.delete(key);
      else {
        row = document.createElement('paper-row');
        row.setAttribute('data-from', '');
        this._rowKeys.set(row, key);
        this._mark(row, this._selection.has(key));
        row.expanded = this._expanded.has(key);
      }
      if (this._selection.has(key)) this._selection.set(key, item);
      row.item = item;
      this._rowPlace.set(row, { index, count: items.length });
      this._fillRow(row);
      rows.push(row);
    }
    // Un `iron-sort` que mueve las filas aquí manda en su orden: solo se suman las nuevas.
    const sorter = this._sorter;
    const keep = sorter !== null && !sorter.items && !sorter.from;
    this._keepFocus(() => {
      for (const row of old.values()) row.remove();
      if (keep) {
        this.append(...rows.filter((row) => !row.isConnected));
        return;
      }
      const first = this._dataRows()[0] ?? null;
      let previous: PaperRow | null = null;
      for (const row of rows) {
        if (previous) {
          if (previous.nextSibling !== row) previous.after(row);
        } else if (!first) this.append(row);
        else if (first !== row) first.before(row);
        previous = row;
      }
    });
  }

  /* ------------------------------------------------------ scroll virtual */

  /** Lo que mide cada fila con `virtual`. */
  private _height(): number {
    return this.rowHeight > 0 ? this.rowHeight : this._measured || 42;
  }

  /** Dónde empieza la primera fila en lo que se desplaza (la cabecera queda antes). */
  private _origin(scroller: HTMLElement | null): number {
    const before = this.renderRoot?.querySelector<HTMLElement>('#before');
    if (!scroller || !before) return 0;
    return before.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
  }

  /** Desde qué dato hasta cuál hay fila. */
  private _window(total: number): [number, number] {
    if (!this.virtual) return [0, total];
    const scroller = this.renderRoot?.querySelector<HTMLElement>('#scroller') ?? null;
    const height = this._height();
    const view = scroller?.clientHeight || height * 10;
    const first = Math.min(total, Math.max(0, Math.floor(((scroller?.scrollTop ?? 0) - this._origin(scroller)) / height)));
    const over = Math.max(0, Math.floor(this.overscan) || 0);
    return [Math.max(0, first - over), Math.min(total, first + Math.ceil(view / height) + 1 + over)];
  }

  /** Pone los huecos ya, sin esperar al dibujo: lo que se desplaza no debe encogerse un instante. */
  private _applySpacers(): void {
    const before = this.renderRoot?.querySelector<HTMLElement>('#before');
    const after = this.renderRoot?.querySelector<HTMLElement>('#after');
    if (this.virtual) this.style.setProperty('--_paper-table-virtual-row', `${this._height()}px`);
    else this.style.removeProperty('--_paper-table-virtual-row');
    if (before) before.style.height = `${this._before}px`;
    if (after) after.style.height = `${this._after}px`;
  }

  /** Mide la primera fila, para saber cuánto ocupa el resto. */
  private _measure(): void {
    if (this.rowHeight > 0) return;
    // Una fila recién creada aún no está dibujada: no se mide hasta que lo esté.
    const row = this._dataRows().find((one) => one.hasUpdated && one.cells.length > 0);
    const height = row?.getBoundingClientRect().height ?? 0;
    if (height >= 8 && Math.abs(height - this._measured) > 0.5) {
      this._measured = height;
      this._schedule();
    }
  }

  private readonly _onScroll = (): void => {
    if (!this.virtual || this._frame) return;
    this._frame = requestAnimationFrame(() => {
      this._frame = 0;
      const [start, end] = this._window(this._all.length);
      if (start !== this._start || end !== this._end) this._refresh(true);
    });
  };

  /** Lleva a la vista el dato, o la fila escrita, que esté en `index` y devuelve su fila. */
  scrollToIndex(index: number): PaperRow | null {
    const rows = this.virtual ? [] : this.visibleRows;
    const total = this.virtual ? this._all.length : rows.length;
    if (!total) return null;
    const at = Math.min(Math.max(0, Math.round(index)), total - 1);
    if (!this.virtual) {
      rows[at]!.scrollIntoView({ block: 'nearest' });
      return rows[at]!;
    }
    const scroller = this.renderRoot.querySelector<HTMLElement>('#scroller');
    if (!scroller) return null;
    const height = this._height();
    const origin = this._origin(scroller);
    const top = origin + at * height;
    // Los huecos cambian al cambiar la ventana: se pone el destino otra vez cuando ya miden lo que deben.
    for (let pass = 0; pass < 2; pass++) {
      if (top < scroller.scrollTop + origin) scroller.scrollTop = top - origin;
      else if (top + height > scroller.scrollTop + scroller.clientHeight) scroller.scrollTop = top + height - scroller.clientHeight;
      this._refresh(true);
    }
    return this._dataRows().find((row) => this._rowPlace.get(row)?.index === at) ?? null;
  }

  /** Lo que ve cada plantilla de la fila. */
  private _modelOf(row: PaperRow): TemplateModel {
    const place = this._rowPlace.get(row) ?? { index: this.rows.indexOf(row), count: this.rows.length };
    const key = this._keyFor(row);
    const text: Record<string, string> = {};
    for (const spec of this._allSpecs) {
      Object.defineProperty(text, spec.id, { enumerable: true, get: () => this._cellText(spec, row.item) });
    }
    return {
      item: row.item,
      text,
      index: place.index,
      count: place.count,
      first: place.index === 0,
      last: place.index === place.count - 1,
      even: place.index % 2 === 0,
      odd: place.index % 2 === 1,
      selected: this._selection.has(key),
      expanded: this._expanded.has(key),
    };
  }

  private _template(template: HTMLTemplateElement): PreparedTemplate {
    let prepared = this._prepared.get(template);
    if (!prepared) {
      prepared = prepareTemplate(template);
      this._prepared.set(template, prepared);
    }
    return prepared;
  }

  /** Las celdas de una fila de datos, una por columna. */
  private _fillRow(row: PaperRow): void {
    const signature = this._specs.map((spec) => spec.id).join('\u0000');
    let cells = row.cells as PaperCell[];
    if (this._rowColumns.get(row) !== signature || cells.length !== this._specs.length) {
      for (const cell of cells) cell.remove();
      cells = this._specs.map((spec) => {
        const cell = document.createElement('paper-cell');
        cell.column = spec.id;
        return cell;
      });
      row.prepend(...cells);
      this._rowColumns.set(row, signature);
    }
    const model = this._modelOf(row);
    this._specs.forEach((spec, index) => this._fillCell(cells[index]!, spec, row.item, model));
    const detail = this._details.get(row);
    if (detail) applyBindings(detail, model);
  }

  private _fillCell(cell: PaperCell, spec: ColumnSpec, item: unknown, model: TemplateModel): void {
    const state = this._cells.get(cell);
    if (spec.template) {
      if (state && state.template === spec.template && state.signature === spec.icon) {
        applyBindings(state.bindings, model);
        return;
      }
      const stamped = stampTemplate(this._template(spec.template));
      applyBindings(stamped.bindings, model);
      cell.replaceChildren(...this._icon(spec), stamped.fragment);
      this._cells.set(cell, { template: spec.template, bindings: stamped.bindings, signature: spec.icon });
      return;
    }
    const locale = this._localeOf(spec);
    const primary = this._cellText(spec, item);
    const secondary = spec.secondary ? formatCellValue(readPath(item, spec.secondary), spec.secondaryFormat, { locale }) : '';
    const signature = `${spec.icon}\u0000${primary}\u0000${secondary}`;
    if (state && state.template === null && state.signature === signature) return;
    const nodes: Node[] = this._icon(spec);
    if (secondary) {
      const body = document.createElement('paper-item-body');
      body.setAttribute('two-line', '');
      const first = document.createElement('div');
      first.textContent = primary;
      const second = document.createElement('div');
      second.setAttribute('secondary', '');
      second.textContent = secondary;
      body.append(first, second);
      nodes.push(body);
    } else nodes.push(document.createTextNode(primary));
    cell.replaceChildren(...nodes);
    this._cells.set(cell, { template: null, bindings: [], signature });
  }

  /** El texto de una columna para un dato: con su formato, prefijo y sufijo. */
  private _cellText(spec: ColumnSpec, item: unknown): string {
    const raw = spec.key ? readPath(item, spec.key) : isObject(item) ? undefined : item;
    const value = formatCellValue(raw, spec.format, { locale: this._localeOf(spec) });
    return value ? `${spec.prefix}${value}${spec.suffix}` : spec.placeholder;
  }

  /** El icono de la columna, delante del contenido de la celda. */
  private _icon(spec: ColumnSpec): Node[] {
    if (!spec.icon) return [];
    const icon = document.createElement('iron-icon');
    icon.setAttribute('slot', 'icon');
    icon.setAttribute('icon', spec.icon);
    return [icon];
  }

  private get _detailTemplate(): HTMLTemplateElement | null {
    return this.virtual ? null : this._slotTemplate('detail');
  }

  private _slotTemplate(slot: string): HTMLTemplateElement | null {
    return (
      [...this.children].find(
        (child): child is HTMLTemplateElement => child instanceof HTMLTemplateElement && child.getAttribute('slot') === slot,
      ) ?? null
    );
  }

  /** El detalle de una fila de datos, la primera vez que se abre. */
  private _ensureDetail(row: PaperRow): void {
    if (!this._isDataRow(row) || this._details.has(row)) return;
    const template = this._detailTemplate;
    if (!template) return;
    const stamped = stampTemplate(this._template(template));
    applyBindings(stamped.bindings, this._modelOf(row));
    const box = document.createElement('div');
    box.setAttribute('slot', 'detail');
    box.setAttribute('data-from', '');
    box.append(stamped.fragment);
    row.append(box);
    this._details.set(row, stamped.bindings);
  }

  /** Vuelve a enlazar las plantillas de la fila (`[[selected]]`, `[[expanded]]`). */
  private _rebind(row: PaperRow): void {
    const model = this._modelOf(row);
    for (const cell of row.cells as PaperCell[]) {
      const state = this._cells.get(cell);
      if (state?.template) applyBindings(state.bindings, model);
    }
    const detail = this._details.get(row);
    if (detail) applyBindings(detail, model);
  }

  /**
   * Pone un atributo que dice la columna o la tabla, salvo que el elemento
   * traiga el suyo: lo escrito a mano manda.
   */
  private _inherit(element: Element, name: string, value: string | boolean | null): void {
    let mine = this._written.get(element);
    if (!mine) {
      mine = new Set();
      this._written.set(element, mine);
    }
    if (element.hasAttribute(name) && !mine.has(name)) return;
    if (value === null || value === false) {
      if (mine.delete(name)) element.removeAttribute(name);
      return;
    }
    const text = value === true ? '' : value;
    if (element.getAttribute(name) !== text) element.setAttribute(name, text);
    mine.add(name);
  }

  /** El sitio de una celda escrita cuando las columnas van en otro orden que el suyo. */
  private _place(cell: PaperCell, place: number | null): void {
    const mine = this._written.get(cell)!;
    if (place !== null) {
      cell.style.order = String(place);
      mine.add('order');
    } else if (mine.delete('order')) cell.style.removeProperty('order');
  }

  private _interactive(): boolean {
    return this.multi || this.selectable || this.activatable || this.rows.some((row) => row.expandable);
  }

  /** Lo que cada fila y cada celda toma de la tabla y de sus columnas. */
  private _decorate(rows: PaperRow[]): void {
    const detail = this._detailTemplate !== null;
    for (const row of rows) {
      const data = this._isDataRow(row);
      if (!data && !this._seen.has(row)) {
        // Lo que trae escrito una fila nueva cuenta como elegido o abierto.
        this._seen.add(row);
        if (row.expanded) this._expanded.add(row);
      }
      const key = this._keyFor(row);
      this._learn(row);
      row.checkbox = this.multi;
      row.selectable = this.multi || this.selectable;
      row.expandable = data ? detail || row.hasDetail : row.hasDetail;
      if (row.selectLabel === (this._labelled.get(row) ?? DEFAULT_SELECT_LABEL)) {
        this._labelled.set(row, this.selectLabel);
        row.selectLabel = this.selectLabel;
      }
      const open = this._expanded.has(key) && row.expandable;
      if (row.expanded !== open) {
        this._ack.set(row, open);
        if (open) this._ensureDetail(row);
        row.expanded = open;
      }
    }
    for (const row of rows) this._mark(row, this._selection.has(this._keyFor(row)));
    const interactive = this._interactive();
    const role = interactive ? 'gridcell' : 'cell';
    // Las celdas escritas van con los `paper-column` en su orden; las de datos, con los que se ven.
    const places = this._allSpecs.map((spec) => this._specs.indexOf(spec));
    const moved = places.filter((place) => place >= 0).some((place, i) => place !== i);
    const stickySelect = this.multi && this._specs[0]?.sticky === 'start';
    for (const row of rows) {
      row.interactive = interactive && !row.disabled && (this.activatable || row.expandable || !row.selectBlocked);
      this._inherit(row, 'sticky-select', stickySelect);
      const place = this.virtual ? this._rowPlace.get(row) : undefined;
      this._inherit(row, 'aria-rowindex', place ? String(place.index + (this.noHeader ? 1 : 2)) : null);
      const data = this._isDataRow(row);
      (row.cells as PaperCell[]).forEach((cell, at) => {
        const index = data ? at : (places[at] ?? this._specs.length);
        const spec = this._specs[index];
        this._inherit(cell, 'hidden', index < 0);
        this._place(cell, !data && moved && index >= 0 ? index : null);
        this._inherit(cell, 'role', role);
        this._inherit(cell, 'column', spec ? spec.id : null);
        this._inherit(cell, 'align', spec ? (this._alignOf(spec) === 'start' ? null : this._alignOf(spec)) : null);
        this._inherit(cell, 'strong', spec?.strong ?? false);
        this._inherit(cell, 'mono', spec?.mono ?? false);
        this._inherit(cell, 'nowrap', spec?.nowrap ?? false);
        this._inherit(cell, 'sticky', spec?.sticky ?? null);
        const inset = spec ? this._stickyInset(index) : null;
        const mine = this._written.get(cell)!;
        if (inset || mine.has('style')) {
          cell.style.removeProperty('inset-inline-start');
          cell.style.removeProperty('inset-inline-end');
          if (inset) {
            cell.style.setProperty(inset[0], inset[1]);
            mine.add('style');
          } else mine.delete('style');
        }
      });
    }
    // Solo las filas de un `treegrid` pueden decir si están abiertas.
    this._inherit(this, 'role', this.rows.some((row) => row.expandable) ? 'treegrid' : interactive ? 'grid' : 'table');
    this._inherit(this, 'aria-multiselectable', this.multi ? 'true' : null);
    this._inherit(this, 'aria-rowcount', this.virtual ? String(this._all.length + (this.noHeader ? 0 : 1)) : null);
    this._tabStops(rows, interactive);
  }

  /** Con filas que se usan, una sola parada de Tab: la última enfocada o la primera. */
  private _tabStops(rows = this.rows, interactive = this._interactive()): void {
    const visible = rows.filter((row) => !row.hidden);
    const current = interactive ? (this._focusRow && visible.includes(this._focusRow) ? this._focusRow : (visible[0] ?? null)) : null;
    for (const row of rows) this._inherit(row, 'tabindex', interactive ? (row === current ? '0' : '-1') : null);
  }

  /* ------------------------------------------------------------ cálculo */

  /** El valor de una columna en una fila: del dato, o de la celda escrita. */
  private _valueOfItem(item: unknown, spec: ColumnSpec): unknown {
    const path = spec.sortKey || spec.key;
    return path ? readPath(item, path) : isObject(item) ? undefined : item;
  }

  private _valueOf(row: PaperRow, spec: ColumnSpec): unknown {
    if (this._isDataRow(row)) return this._valueOfItem(row.item, spec);
    const cell = row.cells[this._allSpecs.indexOf(spec)] as PaperCell | undefined;
    if (!cell) return undefined;
    const raw = cell.value !== null && cell.value !== undefined && cell.value !== '' ? cell.value : cell.text;
    return isNumericCellFormat(spec.format) ? (toCellNumber(raw) ?? parseCellNumber(raw) ?? raw) : raw;
  }

  /** Los totales de cada columna; recorre todos los datos, así que solo si algo los enseña. */
  private _aggregate(count: number, valueAt: (record: number, spec: ColumnSpec) => unknown): void {
    const summary = this._slotTemplate('summary') !== null;
    if (!summary && !this._specs.some((spec) => spec.footer)) {
      this._agg = [];
      this._totals = null;
      return;
    }
    // La barra puede enseñar cualquier columna; el pie, solo la suya.
    const values = this._specs.map((spec) =>
      Array.from({ length: summary || spec.footer ? count : 0 }, (_, record) => snapshot(valueAt(record, spec))),
    );
    // Elegir una fila no cambia los datos: leerlos y compararlos cuesta mucho menos que calcular.
    const before = this._totals?.values;
    const same = before?.length === values.length && values.every((column, i) => sameValues(column, before[i]!));
    if (!same) this._totals = { values, result: this._calculate(values, count) };
    const result = this._totals!.result;
    this._agg = this._specs.map((spec, index) => {
      const locale = this._localeOf(spec);
      const numeric = spec.format && isNumericCellFormat(spec.format) ? spec.format : 'number';
      const show = (value: unknown, format: string) => (value === null || value === undefined ? '' : formatCellValue(value, format, { locale }));
      return {
        sum: show(result[`sum${index}`], numeric),
        avg: show(result[`avg${index}`], numeric),
        min: show(result[`min${index}`], spec.format),
        max: show(result[`max${index}`], spec.format),
        count: formatCellValue(count, 'integer', { locale }),
      };
    });
  }

  private _calculate(values: unknown[][], count: number): Record<string, unknown> {
    if (!values.length) return {};
    const records = Array.from({ length: count }, (_, record) => Object.fromEntries(values.map((column, index) => [`c${index}`, column[record]])));
    const fields: Record<string, string> = {};
    values.forEach((_, index) => {
      fields[`sum${index}`] = `sum(c${index})`;
      fields[`avg${index}`] = `avg(c${index})`;
      fields[`min${index}`] = `min(c${index})`;
      fields[`max${index}`] = `max(c${index})`;
    });
    return aggregate(records, fields);
  }

  private _footerText(spec: ColumnSpec, index: number): string {
    const values = this._agg[index];
    return spec.footer.replace(/\{(sum|avg|min|max|count)\}/g, (_, name: Aggregate) => values?.[name] ?? '');
  }

  /**
   * La barra de abajo: la plantilla `slot="summary"` con los totales. Sus
   * piezas van por orden a la izquierda, al centro y a la derecha, salvo que
   * digan su sitio (`slot="summary-end"`).
   */
  private _stampSummary(count: number, total: number): void {
    const template = this._slotTemplate('summary');
    if (template !== this._summaryTemplate) {
      for (const piece of this._summaryPieces) piece.remove();
      this._summaryPieces = [];
      this._summaryBindings = null;
      this._summaryTemplate = template;
    }
    if (template) {
      const model: TemplateModel = { count, total, selected: this._selection.size };
      for (const name of AGGREGATES) {
        if (name === 'count') continue;
        model[name] = Object.fromEntries(this._specs.map((spec, index) => [spec.id, this._agg[index]?.[name] ?? '']));
      }
      if (this._summaryBindings) applyBindings(this._summaryBindings, model);
      else {
        const stamped = stampTemplate(this._template(template));
        applyBindings(stamped.bindings, model);
        this._summaryPieces = [...stamped.fragment.children];
        let place = 0;
        for (const piece of this._summaryPieces) {
          if (!SUMMARY_SLOTS.includes(piece.getAttribute('slot') ?? '')) piece.setAttribute('slot', SUMMARY_SLOTS[Math.min(place++, 2)]!);
          piece.setAttribute('data-from', '');
        }
        this.append(...this._summaryPieces);
        this._summaryBindings = stamped.bindings;
      }
    }
    this._summaryUsed = new Set(
      [...this.children]
        .filter((child) => !(child instanceof HTMLTemplateElement))
        .map((child) => child.getAttribute('slot') ?? '')
        .filter((slot) => SUMMARY_SLOTS.includes(slot)),
    );
    this._hasSummary = this._summaryUsed.size > 0;
  }

  /* ------------------------------------------------------------ dibujo */

  private _schedule(): void {
    if (this._pending) return;
    this._pending = true;
    queueMicrotask(() => {
      this._pending = false;
      if (this.isConnected) this._refresh();
    });
  }

  /** `light`: solo cambia la ventana de filas (el desplazamiento), sin rehacer totales. */
  private _refresh(light = false): void {
    if (light) {
      this._syncDataRows(true);
      this._decorate(this.rows);
      // Una fila que deja de verse al desplazar no se ha ido.
      if (this._focusPlace && !this._isRow(this._focusPlace.row)) this._focusPlace = null;
      this._observer.takeRecords();
      this.requestUpdate();
      return;
    }
    this._language = resolveLocale(null, this);
    this._specs = this._readColumns();
    this._read = true;
    this._watchSorter(this._findSorter());
    if (this._sortPending) this._sortWithSorter();
    this._forget();
    this._syncDataRows();
    this._sortMarkup();
    const rows = this.rows;
    this._decorate(rows);
    const visible = rows.filter((row) => !row.hidden);
    if (this.virtual) {
      this._visibleCount = this._all.length;
      this._aggregate(this._all.length, (record, spec) => this._valueOfItem(this._all[record], spec));
      this._stampSummary(this._all.length, this._all.length);
    } else {
      this._visibleCount = visible.length;
      this._aggregate(visible.length, (record, spec) => this._valueOf(visible[record]!, spec));
      this._stampSummary(visible.length, rows.length);
    }
    const entries = this._entries();
    const chosen = entries.filter(([key]) => this._selection.has(key)).length;
    this._choosable = entries.length > 0;
    this._allState = chosen === 0 ? 'none' : chosen === entries.length ? 'all' : 'some';
    this._notifySelection();
    this._observer.takeRecords();
    this.requestUpdate();
    void this._passFocus();
  }

  /** Mutaciones que cambian filas o columnas, no las de dentro de las celdas. */
  private _relevant(record: MutationRecord): boolean {
    if (record.type === 'childList') {
      if (record.target !== this) return false;
      return [...record.addedNodes, ...record.removedNodes].some((node) => node instanceof Element && !node.hasAttribute('data-from'));
    }
    return record.target instanceof Element && record.target.parentElement === this;
  }

  /** Lo que tiene el foco en el árbol de la tabla. */
  private get _active(): Element | null {
    return (this.getRootNode() as Document | ShadowRoot).activeElement;
  }

  /** Mueve filas sin perder el foco que tenga una de ellas. */
  private _keepFocus(move: () => void): void {
    const active = this._active;
    const row = active?.closest('paper-row');
    move();
    if (row?.isConnected && active instanceof HTMLElement && this._active !== active) active.focus({ preventScroll: true });
  }

  /** Si se ha ido la fila que tenía el foco, pasa al mismo sitio de la que ocupa su lugar. */
  private async _passFocus(): Promise<void> {
    const place = this._focusPlace;
    if (!place) return;
    const rows = this.visibleRows;
    if (this._isRow(place.row)) {
      place.index = rows.indexOf(place.row);
      return;
    }
    this._focusPlace = null;
    const row = rows[Math.min(place.index, rows.length - 1)];
    if (!row) return;
    // Lo de una fila nueva aún no se ha dibujado.
    await Promise.all([row, ...row.querySelectorAll('*')].map((one) => (one as Partial<LitElement>).updateComplete));
    if (!this._isRow(row) || (document.activeElement && document.activeElement !== document.body)) return;
    const cell = row.cells[place.cell];
    const controls = cell ? getTabbableNodes(cell) : [];
    const next = controls[place.control] ?? controls.at(-1) ?? (this._interactive() ? row : getTabbableNodes(row)[0]);
    next?.focus({ preventScroll: true });
  }

  /* --------------------------------------------------------- selección */

  /** Deja `selected` en una fila y lo recuerda. */
  private _mark(row: PaperRow, selected: boolean): void {
    this._marked.set(row, selected);
    row.selected = selected;
  }

  /** Si la página cambió `selected` de una fila (o la trae escrita así), cuenta. */
  private _learn(row: PaperRow): void {
    if (row.selected === (this._marked.get(row) ?? false)) return;
    this._marked.set(row, row.selected);
    const key = this._keyFor(row);
    if (!row.selected) this._selection.delete(key);
    else {
      if (!this.multi && this.selectable) this._selection.clear();
      this._selection.set(key, this._valueFor(row));
    }
  }

  /** Las filas escritas que ya no están aquí dejan de estar elegidas y abiertas. */
  private _forget(): void {
    const gone = (key: unknown) => key instanceof Element && key.localName === 'paper-row' && !this._isRow(key);
    for (const key of this._selection.keys()) {
      if (!gone(key)) continue;
      this._selection.delete(key);
      this._marked.delete(key as PaperRow);
    }
    for (const key of this._expanded) if (gone(key)) this._expanded.delete(key);
  }

  private _selectionChanged(): void {
    // Lo que la página cambió en otras filas a la vez no se pierde.
    for (const row of this.rows) this._learn(row);
    for (const row of this.rows) this._mark(row, this._selection.has(this._keyFor(row)));
    this._notifySelection();
    this._schedule();
  }

  private _notifySelection(): void {
    const items = this.selectedItems;
    const previous = this._lastSelection;
    if (items.length === previous.length && items.every((item, i) => item === previous[i])) return;
    const first = previous[0] ?? null;
    this._lastSelection = items;
    this.dispatchEvent(new CustomEvent('selected-items-changed', { detail: { value: items } }));
    if ((items[0] ?? null) !== first) this.dispatchEvent(new CustomEvent('selected-changed', { detail: { value: items[0] ?? null } }));
  }

  private _toggleSelect(row: PaperRow): void {
    if (row.selectBlocked) return;
    const key = this._keyFor(row);
    if (this._selection.has(key)) this._selection.delete(key);
    else this._selection.set(key, this._valueFor(row));
    this._selectionChanged();
  }

  private _selectOnly(row: PaperRow): void {
    if (row.selectBlocked) return;
    const key = this._keyFor(row);
    if (this._selection.size === 1 && this._selection.has(key)) return;
    this._selection.clear();
    this._selection.set(key, this._valueFor(row));
    this._selectionChanged();
  }

  private _onSelectAll(event: Event): void {
    const checked = (event.target as HTMLElement & { checked: boolean }).checked;
    for (const [key, value] of this._entries()) {
      if (checked) this._selection.set(key, value);
      else this._selection.delete(key);
    }
    this._selectionChanged();
  }

  private readonly _onRowSelect = (event: Event): void => {
    const { row, selected } = (event as CustomEvent<{ row: PaperRow; selected: boolean }>).detail;
    if (!this._isRow(row)) return;
    event.stopPropagation();
    const key = this._keyFor(row);
    // Un aviso de lo que la propia tabla puso.
    if (this._selection.has(key) === selected && this._marked.get(row) === selected) return;
    if (selected && !this.multi) this._selection.clear();
    if (selected) this._selection.set(key, this._valueFor(row));
    else this._selection.delete(key);
    this._selectionChanged();
  };

  /* ------------------------------------------------------------ filas */

  private readonly _onRowExpand = (event: Event): void => {
    const { row, expanded } = (event as CustomEvent<{ row: PaperRow; expanded: boolean }>).detail;
    if (!this._isRow(row)) return;
    event.stopPropagation();
    const ours = this._ack.get(row);
    this._ack.delete(row);
    const key = this._keyFor(row);
    if (expanded) {
      this._ensureDetail(row);
      if (!this.multiExpand) {
        for (const other of this.rows) if (other !== row && other.expanded) other.expanded = false;
        this._expanded.clear();
      }
      this._expanded.add(key);
    } else this._expanded.delete(key);
    this._rebind(row);
    if (ours !== expanded) {
      this.dispatchEvent(new CustomEvent('row-toggle', { detail: { row, item: this._valueFor(row), expanded }, bubbles: true }));
    }
  };

  private readonly _onRowCells = (event: Event): void => {
    const row = event.target;
    if (this._isRow(row) && !this._isDataRow(row)) this._schedule();
  };

  private readonly _onColumnChange = (event: Event): void => {
    if ((event.target as Element).parentElement === this) this._schedule();
  };

  /** La fila de la tabla donde nace el evento (no la de una tabla anidada). */
  private _rowFromEvent(event: Event): PaperRow | null {
    return (event.composedPath().find((node) => this._isRow(node)) as PaperRow | undefined) ?? null;
  }

  private _activate(row: PaperRow): void {
    const place = this._rowPlace.get(row);
    const proceed = this.dispatchEvent(
      new CustomEvent('row-activate', {
        detail: { row, item: this._valueFor(row), index: place?.index ?? this.rows.indexOf(row) },
        bubbles: true,
        cancelable: true,
      }),
    );
    if (!proceed || row.disabled) return;
    if (row.expandable) this.toggleRow(row);
    else if (this.multi) {
      if (this.selectBy !== 'checkbox') this._toggleSelect(row);
    } else if (this.selectable) this._selectOnly(row);
  }

  private readonly _onClick = (event: MouseEvent): void => {
    if (event.defaultPrevented) return;
    const row = this._rowFromEvent(event);
    if (!row || row.disabled) return;
    const path = event.composedPath();
    const inside = path.slice(0, path.indexOf(row));
    // La celda de la casilla es de la casilla: pulsar a su lado no abre la fila.
    if (inside.some((node) => node instanceof Element && node.matches('.select') && node.getRootNode() === row.renderRoot)) {
      if (!inside.some((node) => node instanceof Element && isControl(node))) this._toggleSelect(row);
      return;
    }
    // Un control de la celda, el detalle o una ventana de dentro son suyos.
    if (inside.some((node) => node instanceof Element && (isControl(node) || row.inDetail(node)))) return;
    if (fromNestedPopup(event, row)) return;
    const selection = getSelection();
    if (selection && !selection.isCollapsed && selection.anchorNode && row.contains(selection.anchorNode)) return;
    this._activate(row);
  };

  private readonly _onKeyDown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const row = this._rowFromEvent(event);
    if (!row || event.composedPath()[0] !== row) return;
    // Con `virtual`, se recorren todos los datos y la fila se crea al llegar.
    const virtual = this.virtual && this._isDataRow(row);
    const rows = virtual ? [] : this.visibleRows;
    const total = virtual ? this._all.length : rows.length;
    const index = virtual ? (this._rowPlace.get(row)?.index ?? 0) : rows.indexOf(row);
    const pick = (at: number): PaperRow | undefined => (at < 0 || at >= total ? undefined : virtual ? (this.scrollToIndex(at) ?? undefined) : rows[at]);
    let next: PaperRow | undefined;
    switch (event.key) {
      case 'ArrowDown':
        next = pick(index + 1);
        break;
      case 'ArrowUp':
        next = pick(index - 1);
        break;
      case 'Home':
        next = pick(0);
        break;
      case 'End':
        next = pick(total - 1);
        break;
      case 'PageDown':
        next = pick(Math.min(total - 1, index + 10));
        break;
      case 'PageUp':
        next = pick(Math.max(0, index - 10));
        break;
      case 'ArrowRight':
      case 'ArrowLeft': {
        const open = event.key === 'ArrowRight';
        if (!row.expandable || row.expanded === open) return;
        this.toggleRow(row, open);
        event.preventDefault();
        return;
      }
      case ' ':
        if (row.disabled) return;
        if (this.multi) this._toggleSelect(row);
        else if (this.selectable) this._selectOnly(row);
        else if (row.expandable) this.toggleRow(row);
        else return;
        event.preventDefault();
        return;
      case 'Enter':
        event.preventDefault();
        this._activate(row);
        return;
      default:
        return;
    }
    event.preventDefault();
    if (!next) return;
    this._focusRow = next;
    this._tabStops();
    next.focus({ preventScroll: virtual });
  };

  private readonly _onFocusIn = (event: FocusEvent): void => {
    const row = this._rowFromEvent(event);
    if (!row) return;
    const [target] = event.composedPath() as [HTMLElement];
    const cell = row.cells.findIndex((one) => event.composedPath().includes(one));
    const control = cell < 0 ? 0 : getTabbableNodes(row.cells[cell]!).indexOf(target);
    this._focusPlace = { row, index: this.visibleRows.indexOf(row), cell, control };
    if (row === this._focusRow) return;
    this._focusRow = row;
    if (this._interactive()) this._tabStops();
  };

  /** El foco se va a otro sitio; si se ha ido con su fila, no. */
  private readonly _onFocusOut = (): void => {
    queueMicrotask(() => {
      const row = this._focusPlace?.row;
      if (row && this._isRow(row) && !row.contains(this._active)) this._focusPlace = null;
    });
  };
}

if (!customElements.get('paper-table')) customElements.define('paper-table', PaperTable);

declare global {
  interface HTMLElementTagNameMap {
    'paper-table': PaperTable;
  }
}
