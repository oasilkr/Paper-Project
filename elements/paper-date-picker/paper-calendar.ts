/**
 * `paper-calendar` sobre Lit: un calendario suelto.
 *
 * No está en los originales de Polymer. El funcionamiento (vistas de días,
 * meses y años, intervalos, límites y teclado) sigue al selector de fecha de
 * Angular Material (MIT); «Borrar» y «Hoy», al calendario del navegador. El
 * aspecto es el de Paper.
 */
import { LitElement, html, nothing, type PropertyDeclarations, type PropertyValues, type TemplateResult } from 'lit';
import { helperSlot, helperSlotStyles } from '../iron-behaviors/helper-slot.js';
import { holdPointer } from '../iron-behaviors/composition.js';
import { IronFormFieldMixin, type IronFormField } from '../iron-behaviors/iron-form-field.js';
import { IronControlState } from '../iron-behaviors/iron-control-state.js';
import { chunks, splitList } from '../iron-behaviors/lists.js';
import { resolveLocale } from '../iron-behaviors/locale.js';
import '../iron-icon/iron-icon.js';
import '../iron-icons/iron-icons.js';
import '../paper-button/paper-button.js';
import '../paper-icon-button/paper-icon-button.js';
import '../paper-ripple/paper-ripple.js';
import {
  DATE_FORMATS,
  addDays,
  addMonths,
  addYears,
  cleanIso,
  dateLabels,
  dateProblem,
  daysInMonth,
  firstDayOfWeek,
  formatDate,
  fromIso,
  inRange,
  makeDate,
  monthName,
  splitRange,
  toIso,
  todayDate,
  type DateLabels,
  type DateLimits,
} from './date-utils.js';
import { paperCalendarStyles } from './paper-calendar-styles.js';

export type CalendarView = 'month' | 'year' | 'multi-year';

/** Cómo se eligió. */
export type CalendarPickSource = 'cell' | 'today' | 'clear';

export interface CalendarPickDetail {
  source: CalendarPickSource;
  /** En un intervalo, `false` mientras falta el final. */
  complete: boolean;
}

const VIEWS: readonly CalendarView[] = ['month', 'year', 'multi-year'];
const YEARS_PER_PAGE = 24;
const COLUMNS = 4;
/** Lo que hay que arrastrar el tirador para plegar o desplegar. */
const HANDLE_TRAVEL = 20;

const modulo = (value: number, size: number) => ((value % size) + size) % size;

interface Drag {
  pointerId: number;
  /** Día donde empezó. */
  origin: string;
  /** El extremo que no se mueve. */
  anchor: string;
  /** Día bajo el puntero, cuando ya ha salido del primero. */
  to: string;
}

interface Choice {
  key: number;
  text: string;
  label: string;
  date: Date;
  selected: boolean;
  current: boolean;
  disabled: boolean;
}

/**
 * Un calendario suelto. Enseña los días de un mes; el botón del mes y el año
 * lleva a los años y, de ellos, a los meses.
 *
 *     <paper-calendar value="2026-05-14"></paper-calendar>
 *
 * Con `range` se elige un intervalo, con dos pulsaciones o arrastrando;
 * arrastrar un extremo lo mueve.
 *
 * `min` y `max`, además de quitar días, no dejan pasar de largo. Con el atributo
 * `elevation` lleva la sombra de `paper-material`.
 *
 * Teclado en los días: flechas (día, semana), Inicio y Fin (del mes), Re Pág y
 * Av Pág (mes; con Alt, año), Intro o Espacio eligen. En meses y años, lo
 * equivalente.
 *
 * Eventos: `change` (quien lo usa eligió; en un intervalo, al completarlo o
 * borrarlo), `value-changed` (cambió `value`, también por código;
 * `detail.value`, no burbujea), `view-changed` (se pasó a los días, los meses o
 * los años; `detail.value`, no burbujea), `compact-changed` (se plegó o se
 * desplegó el mes; `detail.value`, no burbujea) y `paper-calendar-pick` (con
 * cada pulsación que elige; `detail.source` es `cell`, `today` o `clear`, y
 * `detail.complete`, `false` mientras falta el final; no burbujea).
 *
 * Variables: `--paper-calendar-width` (el ancho, 304px),
 * `--paper-calendar-background` (el fondo), `--paper-calendar-selected-color` (el
 * color de lo elegido; sin ella, el principal del tema) y
 * `--paper-calendar-selected-text-color` (la letra de lo elegido, blanca).
 * Partes: `header` (el mes y las flechas), `period` (el botón del mes y el año),
 * `grid` (los días), `day` (cada día), `footer` (los botones de abajo) y
 * `handle` (el tirador que pliega el mes).
 *
 * @slot actions - Botones propios, bajo «Borrar» y «Hoy».
 */
export class PaperCalendar extends IronFormFieldMixin(LitElement) implements IronFormField {
  static readonly keepsOwnFocus: boolean = true;
  static readonly keepsOwnChoices: boolean = true;
  static readonly keepsOwnDrag: boolean = true;

  static override styles = [helperSlotStyles, paperCalendarStyles];

  static override properties: PropertyDeclarations = {
    value: { type: String, noAccessor: true },
    start: { type: String, noAccessor: true },
    end: { type: String, noAccessor: true },
    range: { type: Boolean, reflect: true },
    min: { type: String },
    max: { type: String },
    disabledWeekdays: { type: String, attribute: 'disabled-weekdays' },
    disabledDates: { type: String, attribute: 'disabled-dates' },
    marked: { type: String },
    dateFilter: { attribute: false },
    dayParts: { attribute: false },
    locale: { type: String },
    firstDayOfWeek: { type: Number, attribute: 'first-day-of-week' },
    labels: { attribute: false },
    startAt: { type: String, attribute: 'start-at' },
    startView: { type: String, attribute: 'start-view' },
    view: { type: String, reflect: true, noAccessor: true },
    noToday: { type: Boolean, attribute: 'no-today' },
    noClear: { type: Boolean, attribute: 'no-clear' },
    showAdjacent: { type: Boolean, attribute: 'show-adjacent' },
    solidRange: { type: Boolean, attribute: 'solid-range', reflect: true },
    centered: { type: Boolean, reflect: true },
    collapsible: { type: Boolean },
    compact: { type: Boolean, reflect: true, noAccessor: true },
    disabled: { type: Boolean, reflect: true },
    readonly: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    name: { type: String, reflect: true },
    _cursor: { state: true },
    _hover: { state: true },
    _drag: { state: true },
  };

  /** Se elige un intervalo: el inicio y el final. */
  declare range: boolean;
  /** La primera fecha que vale, `AAAA-MM-DD`. */
  declare min: string | undefined;
  /** La última fecha que vale, `AAAA-MM-DD`. */
  declare max: string | undefined;
  /** Los días de la semana que no se eligen: `0` es domingo (`"0 6"`). */
  declare disabledWeekdays: string | undefined;
  /** Las fechas que no se eligen, separadas por espacios o comas. */
  declare disabledDates: string | undefined;
  /** Las fechas que llevan un punto, separadas por espacios o comas. */
  declare marked: string | undefined;
  /** Dice, de cada día, si se puede elegir. Recibe la fecha, a medianoche UTC, y su `AAAA-MM-DD`. */
  declare dateFilter: ((date: Date, iso: string) => boolean) | undefined;
  /** Dice, de cada día, qué partes añadirle, para darle estilo con `::part()`. */
  declare dayParts: ((iso: string) => string) | undefined;
  /** El idioma de los nombres y de sus textos. Sin él, el de la página. */
  declare locale: string | undefined;
  /** Con qué día empieza la semana; `0` es domingo. Sin él, como en el idioma. */
  declare firstDayOfWeek: number | undefined;
  /** Sus textos, para cambiar alguno. */
  declare labels: Partial<DateLabels> | undefined;
  /** La fecha en la que se abre el calendario. Sin ella, la elegida, o hoy. */
  declare startAt: string | undefined;
  /** Por dónde empieza: los días (`month`), los meses (`year`) o los años (`multi-year`). */
  declare startView: CalendarView | undefined;
  /** Sin el botón «Hoy». */
  declare noToday: boolean;
  /** Sin el botón «Borrar». */
  declare noClear: boolean;
  /** Enseña en gris los días de los meses vecinos. */
  declare showAdjacent: boolean;
  /** El intervalo va en una franja continua del color de lo elegido. */
  declare solidRange: boolean;
  /** El mes y el año van en el centro, entre las flechas. */
  declare centered: boolean;
  /** Lleva abajo un tirador que deja solo la semana. */
  declare collapsible: boolean;
  /** No se puede usar, ni se envía. */
  declare disabled: boolean;
  /** Se mira, pero no se elige. */
  declare readonly: boolean;
  /** No vale vacío. */
  declare required: boolean;
  /** El nombre con que se envía `value` en un formulario. */
  declare name: string | undefined;
  /** Día en el que está el teclado; sin él, se deduce de lo elegido. */
  declare _cursor: Date | null;
  /** Día bajo el puntero mientras falta el final de un intervalo. */
  declare _hover: string;
  declare _drag: Drag | null;

  private readonly _controlState = new IronControlState(this);
  private _start = '';
  private _end = '';
  private _view: CalendarView | undefined;
  /** Último valor del que se ha dado cuenta con `change`. */
  private _committed = '';
  private _default: string | null = null;
  private _compact = false;
  private _stopDrag: (() => void) | null = null;
  /** Lo que tenía el foco antes de dibujar. */
  private _held: Element | null = null;
  /** El clic que sigue a un arrastre ya está atendido. */
  private _dragged = false;

  constructor() {
    super();
    this.range = false;
    this.noToday = false;
    this.noClear = false;
    this.showAdjacent = false;
    this.solidRange = false;
    this.centered = false;
    this.collapsible = false;
    this.disabled = false;
    this.readonly = false;
    this.required = false;
    this._cursor = null;
    this._hover = '';
    this._drag = null;
    // Las teclas del calendario no mueven la lista o la fila que lo contenga.
    this.addEventListener('keydown', this._keepKeys);
    this.addEventListener('keyup', this._keepKeys);
  }

  /* ------------------------------------------------------------- estado */

  /** La fecha, `AAAA-MM-DD`; con `range`, `inicio/final` cuando están las dos. */
  get value(): string {
    if (!this.range) return this._start;
    return this._start && this._end ? `${this._start}/${this._end}` : '';
  }

  set value(value: string | null | undefined) {
    this._assign(...splitRange(value));
  }

  /** El inicio, `AAAA-MM-DD`. Sin `range`, la fecha. */
  get start(): string {
    return this._start;
  }

  set start(value: string | null | undefined) {
    this._assign(cleanIso(value), this._end);
  }

  /** El final, `AAAA-MM-DD`. */
  get end(): string {
    return this._end;
  }

  set end(value: string | null | undefined) {
    this._assign(this._start, cleanIso(value));
  }

  /** La fecha elegida como `Date` local; en un intervalo, el inicio. */
  get valueAsDate(): Date | null {
    const date = fromIso(this._start);
    return date ? new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) : null;
  }

  /** Lo que se ve: los días (`month`), los meses (`year`) o los años (`multi-year`). */
  get view(): CalendarView {
    const wanted = this._view ?? this.startView;
    return wanted && VIEWS.includes(wanted) ? wanted : 'month';
  }

  set view(value: CalendarView | null | undefined) {
    const old = this.view;
    this._view = value ?? undefined;
    this.requestUpdate('view', old);
    if (this.view !== old) this._notify('view-changed', this.view);
  }

  /** Enseña solo una semana. */
  get compact(): boolean {
    return this._compact;
  }

  set compact(value: boolean) {
    const next = Boolean(value);
    if (next === this._compact) return;
    this._compact = next;
    this.requestUpdate('compact', !next);
    this._notify('compact-changed', next);
  }

  /** El día en el que está el teclado, `AAAA-MM-DD`. Dice qué mes se ve. */
  get activeDate(): string {
    return toIso(this._active);
  }

  set activeDate(value: string) {
    const date = fromIso(value);
    if (date) this._cursor = date;
  }

  /** Vuelve a la vista y al mes del principio. */
  reset(): void {
    this.view = undefined;
    this._cursor = null;
    this._hover = '';
  }

  /** Como el botón «Hoy»: va a hoy y, si se puede, lo elige. */
  selectToday(): void {
    const today = todayDate();
    this.view = 'month';
    this._cursor = this._clamp(today);
    this._pick(today, 'today');
  }

  /** Como el botón «Borrar». */
  clear(): void {
    if (this._locked) return;
    this._hover = '';
    this._choose('', '', { source: 'clear', complete: true });
  }

  override focus(options?: FocusOptions): void {
    const target = this._activeButton;
    if (target) target.focus(options);
    else void this.updateComplete.then(() => this._activeButton?.focus(options));
  }

  override _saveDefault(): void {
    this._default = this.value;
  }

  formResetCallback(): void {
    this.value = this._default;
    this.reset();
  }

  /* ------------------------------------------------------ ciclo de vida */

  override connectedCallback(): void {
    if (!this.hasAttribute('role')) this.setAttribute('role', 'group');
    super.connectedCallback();
    this._default ??= this.getAttribute('value') ?? this.value;
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._stopDrag?.();
  }

  protected override willUpdate(): void {
    this._held = this.shadowRoot?.activeElement ?? null;
  }

  protected override updated(changed: PropertyValues): void {
    // El botón que llega al límite se deshabilita: el foco no se pierde con él.
    if (this._held?.matches('.previous, .next') && !this._canStep(this._held.matches('.next') ? 1 : -1)) {
      const other = this._held.matches('.next') ? '.previous' : '.next';
      const target = this.renderRoot.querySelector<HTMLElement & { disabled: boolean }>(other)!;
      (target.disabled ? this._activeButton : target)?.focus();
    }
    if (changed.has('disabled') || changed.has('_formDisabled')) this._controlState.applyDisabled(this._isDisabled);
    if (!this.hasAttribute('aria-label') && !this.hasAttribute('aria-labelledby')) {
      this._internals.ariaLabel = this._texts.calendar;
    }
    this._syncForm();
  }

  /* ------------------------------------------------------------- dibujo */

  override render() {
    const locale = this._locale;
    const texts = this._texts;
    const view = this.view;
    const [previous, next] =
      view === 'month'
        ? this.compact
          ? [texts.previousWeek, texts.nextWeek]
          : [texts.previousMonth, texts.nextMonth]
        : view === 'year'
          ? [texts.previousYear, texts.nextYear]
          : [texts.previousYears, texts.nextYears];
    const period = this._period(locale);
    return html`
      <div
        class="content"
        ?inert=${this._isDisabled}
        @pointerdown=${this._ink}
        @keydown=${this._ink}
        @ripple-end=${this._onRippleEnd}
      >
        <div class="header" part="header">
          ${this.centered ? this._renderStep(-1, previous) : nothing}
          <paper-button
            class="period"
            part="period"
            aria-label="${period}. ${view === 'month' ? texts.chooseMonthYear : texts.backToDays}"
            @click=${this._togglePeriod}
            >${period}<iron-icon icon=${view === 'month' ? 'arrow-drop-down' : 'arrow-drop-up'}></iron-icon
          ></paper-button>
          <span class="announce" aria-live="polite">${period}</span>
          ${this.centered ? nothing : this._renderStep(-1, previous)}
          ${this._renderStep(1, next)}
        </div>
        <div
          class="grid ${view} ${this.compact && view === 'month' ? 'compact' : ''}"
          part="grid"
          role="grid"
          aria-label=${period}
          aria-readonly=${this.readonly ? 'true' : nothing}
          aria-multiselectable=${this.range ? 'true' : nothing}
          @keydown=${this._onKey}
          @pointerover=${this._onOver}
          @pointerleave=${() => (this._hover = '')}
          @pointerdown=${this._onDown}
          @focusin=${this._onOver}
        >
          ${view === 'month' ? this._renderDays(locale) : this._renderChoices(view, locale)}
        </div>
        ${this.noClear && this.noToday ? nothing : this._renderFooter(texts)}
        <div class="actions"><slot name="actions"></slot></div>
        ${this.collapsible ? this._renderHandle(texts) : nothing}
      </div>
      ${helperSlot}
    `;
  }

  private _renderStep(direction: -1 | 1, label: string) {
    const back = direction < 0;
    return html`<paper-icon-button
      class=${back ? 'previous' : 'next'}
      icon=${back ? 'chevron-left' : 'chevron-right'}
      alt=${label}
      title=${label}
      .disabled=${!this._canStep(direction)}
      @click=${() => this._step(direction)}
    ></paper-icon-button>`;
  }

  private _renderHandle(texts: DateLabels) {
    return html`<div
      class="handle"
      part="handle"
      role="button"
      tabindex="0"
      aria-expanded=${!this.compact}
      aria-label=${this.compact ? texts.showMonth : texts.showWeek}
      @pointerdown=${this._onHandleDown}
      @keydown=${this._onHandleKey}
      @click=${this._onHandleClick}
    >
      <span></span>
    </div>`;
  }

  private _renderFooter(texts: DateLabels) {
    return html`<div class="footer" part="footer">
      ${this.noClear
        ? nothing
        : html`<paper-button class="clear" .disabled=${this._locked} @click=${this.clear}>${texts.clear}</paper-button>`}
      ${this.noToday
        ? nothing
        : html`<paper-button
            class="today"
            .disabled=${this._locked || dateProblem(todayDate(), this._limits) !== null}
            @click=${this.selectToday}
            >${texts.today}</paper-button
          >`}
    </div>`;
  }

  private _renderDays(locale: string) {
    const active = this._active;
    const year = active.getUTCFullYear();
    const month = active.getUTCMonth();
    const first = this._firstDay(locale);
    const lead = modulo(makeDate(year, month, 1).getUTCDay() - first, 7);
    const length = daysInMonth(year, month);
    // Con los meses vecinos a la vista van siempre seis semanas: sin hueco abajo.
    const total = this.showAdjacent ? 42 : Math.ceil((lead + length) / 7) * 7;
    const cells: Array<Date | null> = Array.from({ length: total }, (_, index) => {
      const day = index - lead + 1;
      const date = makeDate(year, month, day);
      return this.showAdjacent || (day >= 1 && day <= length) ? (inRange(date) ? date : null) : null;
    });
    if (!this.showAdjacent) cells.length = lead + length;
    let weeks = chunks(cells, 7);
    if (this.compact) weeks = [weeks[Math.floor((lead + active.getUTCDate() - 1) / 7)]!];
    const name = monthName(active, locale, 'short');
    // El nombre del mes ocupa el hueco del principio; si no cabe, su propia fila.
    const labelled = !this.showAdjacent && !this.compact;
    const apart = labelled && lead < 3;
    const today = todayDate();
    const marksToday = this.centered && weeks.some((week) => week.some((day) => day && toIso(day) === toIso(today)));
    return html`
      <div class="week weekdays" role="row">
        ${Array.from({ length: 7 }, (_, index) => {
          const weekday = (first + index) % 7;
          const day = makeDate(2001, 0, 7 + weekday);
          return html`<span
            class=${marksToday && today.getUTCDay() === weekday ? 'current' : ''}
            role="columnheader"
            aria-label=${formatDate(day, locale, { weekday: 'long' })}
            >${formatDate(day, locale, { weekday: 'narrow' })}</span
          >`;
        })}
      </div>
      <div class="rows" role="rowgroup">
        ${apart ? html`<div class="week" role="presentation"><span class="month-name" aria-hidden="true">${name}</span></div>` : nothing}
        ${weeks.map((week, row) => {
          const empty = week.findIndex((day) => day !== null);
          return html`<div class="week" role="row">
            ${row === 0 && empty > 0
              ? html`<span class="month-name" role="presentation" aria-hidden="true" style="grid-column: span ${empty}"
                  >${labelled && !apart ? name : ''}</span
                >`
              : nothing}
            ${week.map((day, column) => (day ? this._renderDay(day, column, active, locale) : nothing))}
          </div>`;
        })}
      </div>
    `;
  }

  /** El intervalo que se dibuja: el elegido, o el que se está marcando. */
  private get _span(): { start: string; end: string; preview: boolean } {
    const drag = this._drag;
    if (drag?.to) {
      const [start, end] = [drag.anchor, drag.to].sort() as [string, string];
      return { start, end, preview: false };
    }
    if (this.range && this._start && !this._end && this._hover > this._start) {
      return { start: this._start, end: this._hover, preview: true };
    }
    return { start: this._start, end: this.range ? this._end : '', preview: false };
  }

  private _renderDay(date: Date, column: number, active: Date, locale: string): TemplateResult {
    const iso = toIso(date);
    const { start, end, preview } = this._span;
    const selected = preview ? iso === start : iso === start || iso === end;
    const spans = Boolean(start && end && start < end);
    const covered = spans && iso >= start && iso <= end;
    const band = !covered ? '' : iso === start ? 'range-start' : iso === end ? 'range-end' : 'in-range';
    // La franja continua se redondea en sus extremos y en los de cada semana.
    const caps = band
      ? `${iso === start || column === 0 ? 'cap-start' : ''} ${iso === end || column === 6 ? 'cap-end' : ''}`
      : '';
    const today = iso === toIso(todayDate());
    const outside = date.getUTCMonth() !== active.getUTCMonth() && !this.compact;
    const marked = splitList(this.marked).includes(iso);
    const unavailable = dateProblem(date, this._limits) !== null;
    const own = this.dayParts?.(iso) ?? '';
    const label = formatDate(date, locale, DATE_FORMATS.full);
    return html`<div
      class="cell ${band} ${caps} ${band && preview ? 'preview' : ''}"
      role="gridcell"
      aria-selected=${selected || band ? 'true' : 'false'}
    >
      <button
        type="button"
        class="day ${selected ? 'selected' : ''} ${today ? 'current' : ''} ${marked ? 'marked' : ''} ${outside ? 'outside' : ''}"
        part="day ${own}"
        data-date=${iso}
        tabindex=${iso === toIso(active) ? 0 : -1}
        aria-label=${marked ? `${label}, ${this._texts.marked}` : label}
        aria-current=${today ? 'date' : nothing}
        aria-disabled=${unavailable ? 'true' : nothing}
        @click=${() => this._onDay(date)}
      >
        <span>${date.getUTCDate()}</span>
      </button>
    </div>`;
  }

  private _renderChoices(view: 'year' | 'multi-year', locale: string) {
    return chunks(view === 'year' ? this._months(locale) : this._years(), COLUMNS).map(
      (row) => html`<div class="choices" role="row">
        ${row.map(
          (choice) => html`<div role="gridcell" aria-selected=${choice.selected ? 'true' : 'false'}>
            <button
              type="button"
              class="choice ${choice.selected ? 'selected' : ''} ${choice.current ? 'current' : ''}"
              data-key=${choice.key}
              tabindex=${choice.key === this._activeKey ? 0 : -1}
              aria-label=${choice.label}
              aria-disabled=${choice.disabled ? 'true' : nothing}
              @click=${() => this._open(choice)}
            >
              <span>${choice.text}</span>
            </button>
          </div>`,
        )}
      </div>`,
    );
  }

  private _months(locale: string): Choice[] {
    const active = this._active;
    const year = active.getUTCFullYear();
    const chosen = fromIso(this._start);
    const today = todayDate();
    return Array.from({ length: 12 }, (_, month) => {
      const date = addMonths(active, month - active.getUTCMonth());
      return {
        key: month,
        text: monthName(date, locale, 'short'),
        label: formatDate(date, locale, { month: 'long', year: 'numeric' }),
        date,
        selected: chosen?.getUTCFullYear() === year && chosen.getUTCMonth() === month,
        current: today.getUTCFullYear() === year && today.getUTCMonth() === month,
        disabled: !this._anyDay(makeDate(year, month, 1), makeDate(year, month + 1, 0)),
      };
    });
  }

  private _years(): Choice[] {
    const active = this._active;
    const first = this._firstYear(active.getUTCFullYear());
    const chosen = fromIso(this._start)?.getUTCFullYear();
    const today = todayDate().getUTCFullYear();
    return Array.from({ length: YEARS_PER_PAGE }, (_, index) => {
      const year = first + index;
      const valid = year >= 1 && year <= 9999;
      return {
        key: year,
        text: valid ? String(year) : '',
        label: String(year),
        date: addYears(active, year - active.getUTCFullYear()),
        selected: chosen === year,
        current: today === year,
        disabled: !valid || !this._anyDay(makeDate(year, 0, 1), makeDate(year, 11, 31)),
      };
    });
  }

  /* ------------------------------------------------------------ cálculos */

  private get _locked(): boolean {
    return this._isDisabled || this.readonly;
  }

  private get _locale(): string {
    return resolveLocale(this.locale, this);
  }

  private get _texts(): DateLabels {
    return dateLabels(this._locale, this.labels);
  }

  private get _limits(): DateLimits {
    return {
      min: this.min,
      max: this.max,
      disabledWeekdays: this.disabledWeekdays,
      disabledDates: this.disabledDates,
      dateFilter: this.dateFilter,
    };
  }

  private _firstDay(locale: string): number {
    const own = this.firstDayOfWeek;
    return own !== undefined && Number.isInteger(own) ? modulo(own, 7) : firstDayOfWeek(locale);
  }

  private get _active(): Date {
    return this._cursor ?? this._clamp(fromIso(this.startAt) ?? fromIso(this._start) ?? todayDate());
  }

  private get _activeKey(): number {
    return this.view === 'year' ? this._active.getUTCMonth() : this._active.getUTCFullYear();
  }

  private _clamp(date: Date): Date {
    const min = fromIso(this.min);
    const max = fromIso(this.max);
    if (min && date < min) return min;
    return max && date > max ? max : date;
  }

  /** `true` si entre las dos fechas hay algún día que se pueda elegir. */
  private _anyDay(from: Date, to: Date): boolean {
    const min = fromIso(this.min);
    const max = fromIso(this.max);
    const first = min && min > from ? min : from;
    const last = max && max < to ? max : to;
    const limits = this._limits;
    for (let date = first; date <= last; date = addDays(date, 1)) {
      if (dateProblem(date, limits) === null) return true;
    }
    return false;
  }

  /** Primer año de la página; con límites, las páginas se cuentan desde ellos. */
  private _firstYear(year: number): number {
    const max = fromIso(this.max)?.getUTCFullYear();
    const min = fromIso(this.min)?.getUTCFullYear();
    const origin = max !== undefined ? max - YEARS_PER_PAGE + 1 : (min ?? 0);
    return year - modulo(year - origin, YEARS_PER_PAGE);
  }

  /** Primer y último día de lo que se ve. */
  private get _shown(): [Date, Date] {
    const active = this._active;
    const year = active.getUTCFullYear();
    if (this.view === 'month' && this.compact) {
      const first = addDays(active, -modulo(active.getUTCDay() - this._firstDay(this._locale), 7));
      return [first, addDays(first, 6)];
    }
    if (this.view === 'month') {
      return [makeDate(year, active.getUTCMonth(), 1), makeDate(year, active.getUTCMonth() + 1, 0)];
    }
    if (this.view === 'year') return [makeDate(year, 0, 1), makeDate(year, 11, 31)];
    const first = this._firstYear(year);
    return [makeDate(first, 0, 1), makeDate(first + YEARS_PER_PAGE - 1, 11, 31)];
  }

  private _period(locale: string): string {
    const active = this._active;
    if (this.view === 'month') {
      // El año va siempre; centrado hay sitio para el mes entero.
      return `${monthName(active, locale, this.centered ? 'long' : 'short')} ${formatDate(active, locale, { year: 'numeric' })}`;
    }
    if (this.view === 'year') return String(active.getUTCFullYear());
    const first = this._firstYear(active.getUTCFullYear());
    return `${Math.max(first, 1)} – ${Math.min(first + YEARS_PER_PAGE - 1, 9999)}`;
  }

  private _canStep(direction: -1 | 1): boolean {
    const [first, last] = this._shown;
    const limit = fromIso(direction < 0 ? this.min : this.max);
    if (limit) return direction < 0 ? limit < first : limit > last;
    return direction < 0 ? first.getUTCFullYear() > 1 || first.getUTCMonth() > 0 : last.getUTCFullYear() < 9999 || last.getUTCMonth() < 11;
  }

  private _shifted(date: Date, amount: number): Date {
    if (this.view === 'month') return this.compact ? addDays(date, amount * 7) : addMonths(date, amount);
    return addYears(date, amount * (this.view === 'year' ? 1 : YEARS_PER_PAGE));
  }

  private _step(direction: -1 | 1): void {
    if (!this._canStep(direction)) return;
    this._hover = '';
    const next = this._shifted(this._active, direction);
    if (inRange(next)) this._cursor = this._clamp(next);
  }

  private _togglePeriod(): void {
    this.view = this.view === 'month' ? 'multi-year' : 'month';
  }

  /* ------------------------------------------------------------ elección */

  private _assign(start: string, end: string): void {
    if (start === this._start && end === this._end) return;
    const old = this.value;
    const moved = start !== this._start;
    this._start = start;
    this._end = end;
    this._committed = this.value;
    if (moved) this._cursor = null;
    this._hover = '';
    this.requestUpdate('value', old);
    this._syncForm();
    if (this.value !== old) this._notify('value-changed', this.value);
  }

  private _pick(date: Date, source: CalendarPickSource): void {
    if (this._locked || dateProblem(date, this._limits) !== null) return;
    const iso = toIso(date);
    this._cursor = date;
    this._hover = '';
    if (!this.range) this._choose(iso, '', { source, complete: true });
    // Empieza otro intervalo si ya había uno entero o se pulsa antes del inicio.
    else if (!this._start || this._end || iso < this._start) this._choose(iso, '', { source, complete: false });
    else this._choose(this._start, iso, { source, complete: true });
  }

  private _choose(start: string, end: string, detail: CalendarPickDetail): void {
    const old = this.value;
    this._start = start;
    this._end = end;
    this.requestUpdate('value', old);
    this._syncForm();
    if (this.value !== old) this._notify('value-changed', this.value);
    this.dispatchEvent(new CustomEvent<CalendarPickDetail>('paper-calendar-pick', { detail }));
    if (detail.complete && this.value !== this._committed) {
      this._committed = this.value;
      this.dispatchEvent(new CustomEvent('change', { bubbles: true, composed: true }));
    }
  }

  private _onDay(date: Date): void {
    if (this._dragged) this._dragged = false;
    else this._pick(date, 'cell');
  }

  private _open(choice: Choice): void {
    if (choice.disabled) return;
    const focused = this._gridHasFocus;
    this._cursor = this._clamp(choice.date);
    this.view = this.view === 'multi-year' ? 'year' : 'month';
    if (focused) void this._focusActive();
  }

  /* -------------------------------------------------------------- manejo */

  private readonly _keepKeys = (event: Event): void => {
    const { key } = event as KeyboardEvent;
    if (key !== 'Tab' && key !== 'Escape') event.stopPropagation();
  };

  /**
   * La onda de un día o de un mes. Se pone al pulsarlo: con una en cada botón,
   * el calendario tardaba en crearse casi la mitad más. Con `capture` llega
   * antes que el aviso a su botón, y ella misma lo atiende.
   */
  private readonly _ink = {
    capture: true,
    handleEvent: (event: Event): void => {
      if (event.type === 'keydown' && !['Enter', ' '].includes((event as KeyboardEvent).key)) return;
      const button = (event.target as Element).closest<HTMLElement>('.day, .choice');
      if (!button) return;
      const day = button.matches('.day');
      const last = button.querySelector('paper-ripple');
      if (button.hasAttribute('aria-disabled') || (day && this.readonly)) last?.remove();
      else if (!last) {
        const ripple = document.createElement('paper-ripple');
        ripple.center = day;
        if (day) ripple.className = 'circle';
        button.append(ripple);
      }
    },
  };

  /** Las de los botones de la cabecera y del pie son suyas: aquí llegan con ellos como origen. */
  private readonly _onRippleEnd = (event: Event): void => {
    const ripple = event.target as Element;
    if (ripple.localName === 'paper-ripple') ripple.remove();
  };

  private readonly _onKey = (event: KeyboardEvent): void => {
    if (event.ctrlKey || event.metaKey) return;
    const view = this.view;
    const active = this._active;
    const side = getComputedStyle(this).direction === 'rtl' ? -1 : 1;
    const move = (amount: number): Date =>
      view === 'month' ? addDays(active, amount) : view === 'year' ? addMonths(active, amount) : addYears(active, amount);
    const row = view === 'month' ? 7 : COLUMNS;
    const page = (direction: number): Date => {
      if (view === 'month') return event.altKey ? addYears(active, direction) : addMonths(active, direction);
      const years = view === 'year' ? 1 : YEARS_PER_PAGE;
      return addYears(active, direction * years * (event.altKey ? 10 : 1));
    };
    const edge = (last: boolean): Date => {
      const [from, to] = this._shown;
      if (view === 'month') return last ? to : from;
      if (view === 'year') return addMonths(active, (last ? 11 : 0) - active.getUTCMonth());
      return addYears(active, (last ? to : from).getUTCFullYear() - active.getUTCFullYear());
    };
    let next: Date;
    if (event.key === 'ArrowLeft') next = move(-side);
    else if (event.key === 'ArrowRight') next = move(side);
    else if (event.key === 'ArrowUp') next = move(-row);
    else if (event.key === 'ArrowDown') next = move(row);
    else if (event.key === 'Home') next = edge(false);
    else if (event.key === 'End') next = edge(true);
    else if (event.key === 'PageUp') next = page(-1);
    else if (event.key === 'PageDown') next = page(1);
    else return;
    event.preventDefault();
    if (!inRange(next)) return;
    this._cursor = this._clamp(next);
    void this._focusActive();
  };

  private readonly _onOver = (event: Event): void => {
    if (!this.range || !this._start || this._end || this._locked) return;
    const day = (event.target as Element).closest<HTMLElement>('.day');
    const date = fromIso(day?.dataset['date']);
    this._hover = date && dateProblem(date, this._limits) === null ? toIso(date) : '';
  };

  /** El día que hay en un punto de la pantalla, si se puede elegir. */
  private _dayAt(x: number, y: number): string {
    const day = this.shadowRoot!.elementFromPoint(x, y)?.closest<HTMLElement>('.day');
    const date = fromIso(day?.dataset['date']);
    return date && dateProblem(date, this._limits) === null ? toIso(date) : '';
  }

  private readonly _onDown = (event: PointerEvent): void => {
    this._dragged = false;
    if (!this.range || this._locked || this.view !== 'month' || event.button !== 0) return;
    const day = (event.target as Element).closest<HTMLElement>('.day:not([aria-disabled])');
    const origin = day?.dataset['date'];
    if (!origin) return;
    const whole = this._start && this._end && this._start !== this._end;
    // Arrastrar un extremo mueve ese extremo y deja el otro.
    const anchor = whole && origin === this._start ? this._end : whole && origin === this._end ? this._start : origin;
    this._drag = { pointerId: event.pointerId, origin, anchor, to: '' };
    const move = (moved: PointerEvent) => {
      const drag = this._drag;
      if (!drag || moved.pointerId !== drag.pointerId) return;
      const to = this._dayAt(moved.clientX, moved.clientY);
      if (!to || to === drag.to || (!drag.to && to === drag.origin)) return;
      this._hover = '';
      this._drag = { ...drag, to };
    };
    const up = (released: PointerEvent) => {
      const drag = this._drag;
      if (!drag || released.pointerId !== drag.pointerId) return;
      this._stopDrag?.();
      if (!drag.to || released.type === 'pointercancel') return;
      this._dragged = true;
      // Si no llega ningún clic, la señal no se queda puesta.
      setTimeout(() => (this._dragged = false));
      const [start, end] = [drag.anchor, drag.to].sort() as [string, string];
      this._cursor = fromIso(drag.to);
      this._choose(start, end, { source: 'cell', complete: true });
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    this._stopDrag = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      this._stopDrag = null;
      this._drag = null;
    };
  };

  private readonly _onHandleDown = (event: PointerEvent): void => {
    if (event.button !== 0) return;
    this._dragged = false;
    const handle = event.currentTarget as HTMLElement;
    const from = event.clientY;
    holdPointer(handle, event.pointerId);
    const move = (moved: PointerEvent) => {
      const travel = moved.clientY - from;
      if (Math.abs(travel) < HANDLE_TRAVEL) return;
      this._dragged = true;
      this.compact = travel < 0;
    };
    const up = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
      handle.removeEventListener('pointercancel', up);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', up);
  };

  private readonly _onHandleClick = (): void => {
    if (this._dragged) this._dragged = false;
    else this.compact = !this.compact;
  };

  private readonly _onHandleKey = (event: KeyboardEvent): void => {
    if (event.key === 'ArrowUp') this.compact = true;
    else if (event.key === 'ArrowDown') this.compact = false;
    else if (event.key === 'Enter' || event.key === ' ') this.compact = !this.compact;
    else return;
    event.preventDefault();
  };

  private get _activeButton(): HTMLButtonElement | null {
    return this.renderRoot?.querySelector<HTMLButtonElement>('.grid button[tabindex="0"]') ?? null;
  }

  private get _gridHasFocus(): boolean {
    return Boolean(this.shadowRoot?.activeElement?.closest('.grid'));
  }

  private async _focusActive(): Promise<void> {
    await this.updateComplete;
    this._activeButton?.focus();
  }

  override _syncForm(): void {
    this._internals.setFormValue(this.value || null);
    if (this.required && !this.value) {
      const texts = this._texts;
      this._setValidity({ valueMissing: true }, this._start ? texts.incomplete : texts.valueMissing, this._activeButton);
    } else this._setValidity(null);
  }

  private _notify(type: string, value: unknown): void {
    this.dispatchEvent(new CustomEvent(type, { detail: { value } }));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-calendar': PaperCalendar;
  }
}

if (!customElements.get('paper-calendar')) customElements.define('paper-calendar', PaperCalendar);
