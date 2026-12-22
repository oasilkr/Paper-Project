/**
 * `paper-date-picker-range` sobre Lit: un intervalo de fechas.
 *
 * No está en los originales de Polymer. El funcionamiento sigue al selector de
 * intervalos de Angular Material (MIT); «Borrar» y «Hoy», al calendario del
 * navegador. La disposición del panel parte de la referencia que dio quien lo
 * pidió; el aspecto es el de Paper.
 */
import { css, html, nothing, type PropertyDeclarations, type PropertyValues, type TemplateResult } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { forcedEdge } from '../paper-styles/forced-colors.js';
import { helperSlot } from '../iron-behaviors/helper-slot.js';
import '../paper-item/paper-item.js';
import '../paper-listbox/paper-listbox.js';
import type { PaperListbox } from '../paper-listbox/paper-listbox.js';
import '../paper-menu-button/paper-menu-button.js';
import type { PaperInput } from '../paper-input/paper-input.js';
import {
  addDays,
  cleanIso,
  dateProblem,
  daysInMonth,
  fromIso,
  makeDate,
  parseDate,
  splitRange,
  toIso,
  todayDate,
} from './date-utils.js';
import { PaperDatePickerBase, type DatePair } from './paper-date-picker-base.js';
import { paperDatePickerStyles } from './paper-date-picker-styles.js';

/** Un intervalo ya preparado del menú «•••». */
export interface DatePreset {
  label: string;
  start: string;
  end: string;
}

type Side = 0 | 1;

/* Raya, guion con espacios, «a» o «to» entre las dos fechas. */
const SEPARATOR = /\s*[–—]\s*|\s+(?:-|a|al|to)\s+/i;

/**
 * Un campo «inicio – final» que despliega el panel; con `inline`, el panel fijo
 * en la página. El panel tiene arriba las dos fechas, que se pueden escribir, y
 * el menú «•••» de intervalos preparados; debajo, el calendario con el
 * intervalo en una franja continua. Se elige con dos pulsaciones o
 * arrastrando, y arrastrar un extremo lo mueve. El tirador de abajo deja solo
 * la semana (`compact`; `no-handle` lo quita).
 *
 * `value` es `inicio/final` (`AAAA-MM-DD/AAAA-MM-DD`) cuando están los dos;
 * también `start` y `end`. `presets` (propiedad o JSON en el atributo) cambia
 * los intervalos del menú; `no-presets` lo quita.
 *
 * El resto, como `paper-date-picker`: `modal`, `confirm`, `keep-open`, `min`,
 * `max`, `disabled-weekdays`, `disabled-dates`, `marked`, `locale`, `format`,
 * `required`, formulario y validación (`problem` añade `incomplete` y
 * `reversed`).
 *
 * Eventos: `input` y `change` cuando quien lo usa completa o borra el
 * intervalo; `value-changed`, `opened-changed`, `compact-changed` e
 * `invalid-changed` (`detail.value`, no burbujean).
 *
 * Variables: `--paper-date-picker-range-width` (320px, el panel) y las de
 * `paper-date-picker`. Partes: `field`, `card`, `summary`.
 *
 * @slot prefix - Contenido antes del campo.
 * @slot suffix - Contenido después del campo, antes del botón.
 */
export class PaperDatePickerRange extends PaperDatePickerBase {
  static override styles = [
    ...paperDatePickerStyles,
    css`
      :host([inline]) {
        display: inline-block;
        max-width: 100%;
        vertical-align: top;
      }

      .card {
        box-sizing: border-box;
        width: var(--paper-date-picker-range-width, 320px);
        max-width: 100%;
        text-align: start;
      }

      /* En el panel que se abre, la tarjeta no se estrecha mientras crece. */
      .popup .card {
        max-width: calc(100vw - 32px);
      }

      :host([inline]) .card {
        border-radius: 2px;
        background: var(--paper-date-picker-background, var(--primary-background-color, #fff));
        color: var(--primary-text-color, #212121);
        box-shadow: var(
          --shadow-elevation-2dp,
          0 2px 2px 0 rgba(0, 0, 0, 0.14),
          0 1px 5px 0 rgba(0, 0, 0, 0.12),
          0 3px 1px -2px rgba(0, 0, 0, 0.2)
        );
      }

      .summary {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 4px 8px 4px 16px;
        border-bottom: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      }

      .summary paper-input {
        flex: 1 1 0;
        min-width: 0;
      }

      .dash {
        color: var(--secondary-text-color, #737373);
      }

      .more {
        padding: 0;
        margin-inline-start: auto;
      }

      .card .calendar {
        width: 100%;
        max-width: 100%;
        padding: 12px 8px 4px;
      }

      @media (forced-colors: active) {
        .popup .card,
        :host([inline]) .card {
          ${forcedEdge}
        }
      }
    `,
  ];

  static override properties: PropertyDeclarations = {
    value: { type: String, noAccessor: true },
    start: { type: String, noAccessor: true },
    end: { type: String, noAccessor: true },
    inline: { type: Boolean, reflect: true },
    compact: { type: Boolean, reflect: true },
    noHandle: { type: Boolean, attribute: 'no-handle' },
    presets: { type: Array },
    noPresets: { type: Boolean, attribute: 'no-presets' },
    _wrong: { state: true },
  };

  declare inline: boolean;
  declare compact: boolean;
  declare noHandle: boolean;
  declare presets: DatePreset[] | undefined;
  declare noPresets: boolean;
  /** Texto que no se entiende en cada campo del panel. */
  declare _wrong: readonly [boolean, boolean];

  constructor() {
    super();
    this.inline = false;
    this.compact = false;
    this.noHandle = false;
    this.noPresets = false;
    this._wrong = [false, false];
  }

  override get value(): string {
    return this._start && this._end ? `${this._start}/${this._end}` : '';
  }

  override set value(value: string | null | undefined) {
    this._external(...splitRange(value));
  }

  get start(): string {
    return this._start;
  }

  set start(value: string | null | undefined) {
    this._external(cleanIso(value), this._end);
  }

  get end(): string {
    return this._end;
  }

  set end(value: string | null | undefined) {
    this._external(this._start, cleanIso(value));
  }

  /** El panel fijo no se abre ni se cierra. */
  override open(): void {
    if (!this.inline) super.open();
  }

  override clear(): void {
    this._wrong = [false, false];
    super.clear();
  }

  protected override get _isRange(): boolean {
    return true;
  }

  protected override get _hasBadInput(): boolean {
    return super._hasBadInput || Boolean(this._wrong?.some(Boolean));
  }

  protected override _read(text: string): DatePair | null {
    const parts = text.split(SEPARATOR);
    if (parts.length > 2) return null;
    const dates = parts.map((part) => (part.trim() ? parseDate(part, this._locale) : undefined));
    if (dates.some((date) => date === null)) return null;
    const [start, end] = dates.map((date) => (date ? toIso(date) : ''));
    return [start ?? '', end ?? ''];
  }

  /** Unas fechas nuevas dejan atrás lo mal escrito en los campos del panel. */
  protected override _setDates(start: string, end: string): void {
    super._setDates(start, end);
    if (this._wrong.some(Boolean)) {
      this._wrong = [false, false];
      this._syncForm();
    }
  }

  protected override _load(): void {
    super._load();
    this._sides.forEach((field, side) => {
      if (!this._wrong[side]) field.value = this._side(this._draft[side as Side]);
    });
  }

  protected override _refill(): void {
    this._wrong = [false, false];
    super._refill();
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (this.inline) this._used = true;
  }

  protected override firstUpdated(): void {
    if (this.inline) this._load();
  }

  override render() {
    if (!this.inline) return super.render();
    return html`<div class="inline" ${ref(this._contain)}>${this._renderPanel()}</div>${helperSlot}`;
  }

  protected override _renderPanel(): TemplateResult {
    return html`<div class="card" part="card">
      <div class="summary" part="summary">
        ${this._renderSide(0)}<span class="dash" aria-hidden="true">—</span>${this._renderSide(1)}
        ${this.noPresets || !this._presets.length ? nothing : this._renderMenu()}
      </div>
      ${this._renderCalendar(this.compact, !this.noHandle)}
    </div>`;
  }

  protected override _onCompact(event: Event): void {
    const value = (event as CustomEvent<{ value: boolean }>).detail.value;
    if (value === this.compact) return;
    this.compact = value;
    this._notify('compact-changed', value);
    void this.updateComplete.then(() => (this.renderRoot.querySelector('iron-dropdown') as { requestRefit?(): void } | null)?.requestRefit?.());
  }

  /** Las fechas de los campos, con dos cifras en día y mes. */
  private _side(iso: string): string {
    return this.format ? this._write(iso) : this._write(iso, { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  private get _sides(): PaperInput[] {
    return [...(this.renderRoot?.querySelectorAll<PaperInput>('.summary paper-input') ?? [])];
  }

  private _renderSide(side: Side) {
    const name = side ? this._texts.end : this._texts.start;
    return html`<paper-input
      class=${side ? 'end' : 'start'}
      no-label-float
      .label=${name}
      .disabled=${this._isDisabled}
      .readonly=${this.readonly || this.noTyping}
      .invalid=${this._wrong[side] || (this.inline && this.invalid)}
      .value=${this._side(this._draft[side])}
      @change=${(event: Event) => this._onSide(side, event)}
    ></paper-input>`;
  }

  private _onSide(side: Side, event: Event): void {
    event.stopPropagation();
    const field = event.currentTarget as PaperInput;
    const text = String(field.value ?? '').trim();
    const date = text ? parseDate(text, this._locale) : undefined;
    const wrong: [boolean, boolean] = [this._wrong[0], this._wrong[1]];
    wrong[side] = date === null;
    this._wrong = wrong;
    if (date === null) {
      this._userDone();
      return;
    }
    const draft: [string, string] = [this._draft[0], this._draft[1]];
    draft[side] = date ? toIso(date) : '';
    field.value = this._side(draft[side]);
    this._mark(draft, draft[side]);
  }

  /** Lleva un intervalo al panel y, sin `confirm`, al selector. */
  private _mark(draft: DatePair, show: string): void {
    this._draft = draft;
    const calendar = this.calendar!;
    calendar.start = draft[0];
    calendar.end = draft[1];
    if (show) calendar.activeDate = show;
    if (this.confirm) return;
    const wrong = this._wrong;
    this._setDates(...(draft as [string, string]));
    // Lo que sigue mal escrito en el otro campo no se pierde.
    this._wrong = wrong;
    this._userDone();
  }

  private get _presets(): DatePreset[] {
    if (this.presets) return this.presets;
    const texts = this._texts;
    const today = todayDate();
    const year = today.getUTCFullYear();
    const month = today.getUTCMonth();
    const make = (label: string, start: Date, end: Date): DatePreset => ({ label, start: toIso(start), end: toIso(end) });
    return [
      make(texts.lastSevenDays, addDays(today, -6), today),
      make(texts.lastThirtyDays, addDays(today, -29), today),
      make(texts.thisMonth, makeDate(year, month, 1), makeDate(year, month, daysInMonth(year, month))),
      make(texts.pastMonth, makeDate(year, month - 1, 1), makeDate(year, month, 0)),
    ];
  }

  private _renderMenu() {
    const limits = this._limits;
    const unavailable = (iso: string) => {
      const date = fromIso(iso);
      return !date || dateProblem(date, limits) !== null;
    };
    return html`<paper-menu-button class="more" close-on-activate horizontal-align="right" .disabled=${this._isDisabled || this.readonly}>
      <paper-icon-button slot="dropdown-trigger" icon="more-horiz" .alt=${this._texts.moreOptions} .disabled=${this._isDisabled || this.readonly}></paper-icon-button>
      <paper-listbox slot="dropdown-content" @iron-activate=${this._onPreset}>
        ${this._presets.map(
          (preset) => html`<paper-item ?disabled=${unavailable(preset.start) || unavailable(preset.end)}>${preset.label}</paper-item>`,
        )}
      </paper-listbox>
    </paper-menu-button>`;
  }

  private _onPreset(event: Event): void {
    const list = event.currentTarget as PaperListbox;
    const index = Number((event as CustomEvent<{ selected: number | string }>).detail.selected);
    const preset = this._presets[index];
    // No queda marcado: es una orden, no una opción.
    setTimeout(() => (list.selected = undefined));
    if (!preset || this.readonly) return;
    const calendar = this.calendar!;
    calendar.view = 'month';
    this._wrong = [false, false];
    this._mark([cleanIso(preset.start), cleanIso(preset.end)], cleanIso(preset.end));
    if (!this.confirm && !this.keepOpen) this.close();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-date-picker-range': PaperDatePickerRange;
  }
}

if (!customElements.get('paper-date-picker-range')) customElements.define('paper-date-picker-range', PaperDatePickerRange);
