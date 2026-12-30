/**
 * `paper-timepicker` sobre Lit: un campo de hora con una lista de horas.
 *
 * Propio de Paper: Polymer no tiene selector de hora. El funcionamiento se
 * adapta de `mat-timepicker` de Angular Material (MIT, Google LLC): se
 * escribe la hora o se elige de una lista cada `interval`, entre `min` y
 * `max`. El aspecto es el de `paper-date-picker`, con piezas de Paper:
 * `paper-input`, `iron-dropdown`, `paper-listbox` y `paper-item`.
 */
import { LitElement, css, html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { forcedEdge } from '../paper-styles/forced-colors.js';
import { helperSlot, helperSlotStyles } from '../iron-behaviors/helper-slot.js';
import { IronFormFieldMixin, type IronFormField } from '../iron-behaviors/iron-form-field.js';
import { submitOnEnter } from '../iron-behaviors/implicit-submit.js';
import { IronControlState } from '../iron-behaviors/iron-control-state.js';
import { resolveLocale } from '../iron-behaviors/locale.js';
import '../iron-dropdown/iron-dropdown.js';
import type { IronDropdown } from '../iron-dropdown/iron-dropdown.js';
import '../iron-icons/iron-icons.js';
import { IronValidatableMixin, type IronValidatable } from '../iron-validatable-behavior/iron-validatable-behavior.js';
import { paperFieldRipple, paperFieldRippleStyles, pressFieldRipple } from '../paper-behaviors/paper-field-ripple.js';
import '../paper-icon-button/paper-icon-button.js';
import '../paper-input/paper-input.js';
import type { PaperInput } from '../paper-input/paper-input.js';
import '../paper-item/paper-item.js';
import '../paper-listbox/paper-listbox.js';
import type { PaperListbox } from '../paper-listbox/paper-listbox.js';
import type { PaperRipple } from '../paper-ripple/paper-ripple.js';
import { paperMenuCloseAnimation, paperMenuOpenAnimation } from '../paper-menu-button/paper-menu-button-animations.js';
import { formatTime, fromClock, parseInterval, parseTime, timeOptions, toClock } from './time-utils.js';

/** Una columna con más valores que estos no se acaba al desplazarla. */
const LOOP_MIN = 7;

export type TimepickerProblem = 'badInput' | 'valueMissing' | 'rangeUnderflow' | 'rangeOverflow';

export interface TimepickerLabels {
  open: string;
  choose: string;
  hours: string;
  minutes: string;
  period: string;
  badInput: string;
  valueMissing: string;
  rangeUnderflow: string;
  rangeOverflow: string;
}

const LABELS: Record<string, TimepickerLabels> = {
  es: {
    open: 'Elegir hora',
    choose: 'Horas',
    hours: 'Hora',
    minutes: 'Minutos',
    period: 'a. m. o p. m.',
    badInput: 'Hora no válida',
    valueMissing: 'Escribe una hora',
    rangeUnderflow: 'No antes de las {time}',
    rangeOverflow: 'No después de las {time}',
  },
  en: {
    open: 'Choose time',
    choose: 'Times',
    hours: 'Hour',
    minutes: 'Minutes',
    period: 'AM or PM',
    badInput: 'Invalid time',
    valueMissing: 'Enter a time',
    rangeUnderflow: 'Not before {time}',
    rangeOverflow: 'Not after {time}',
  },
};

interface Column {
  part: 'h' | 'm' | 'p';
  label: string;
  values: number[];
  texts: string[];
  chosen: number | null;
  /** Lo que queda fuera de `min` y `max`. */
  out: boolean[];
}

/** Avisos de las piezas de dentro que no deben salir del selector. */
const PRIVATE_EVENTS = ['opened-changed', 'iron-overlay-opened', 'iron-overlay-closed', 'iron-overlay-canceled', 'iron-select', 'iron-deselect', 'iron-activate', 'iron-items-changed', 'selected-changed'];

/**
 * Un campo de hora. Se escribe (`14:30`, `2:30 pm`, `1430`, `9`) o se elige de
 * una lista, que se abre con el botón, con un clic en el campo o con las
 * flechas.
 *
 *     <paper-timepicker label="Hora" value="14:30"></paper-timepicker>
 *
 * Con `columns`, en vez de una lista de horas hay una columna de horas y otra de
 * minutos, y con 12 horas otra de a. m. y p. m. Elegir la hora pasa a los
 * minutos; elegir en la última columna cierra. Lo que queda fuera de `min` y
 * `max` sale deshabilitado.
 *
 * Pulsar lo que abre la lista hace sobre todo el campo la onda de
 * `paper-dropdown-menu`, como en `paper-date-picker`.
 *
 * En un `<form>` envía `value` con `name` y participa en la validación.
 *
 * Teclado en el campo: las flechas abajo y arriba abren la lista con el foco en
 * la hora elegida o en la siguiente a la escrita. En la lista, flechas, Intro
 * elige, Escape cierra y devuelve el foco al campo. En columnas, las flechas
 * izquierda y derecha pasan de una a otra.
 *
 * Eventos: `input` y `change` (quien lo usa cambió `value`: al elegir o al salir
 * del campo), `value-changed` (cambió `value`, también por código;
 * `detail.value`, no burbujea) y `opened-changed` (se abrió o se cerró la lista;
 * `detail.value`, no burbujea).
 *
 * Variables: las de `paper-input`; `--paper-timepicker-max-height` (la altura
 * máxima de la lista), `--paper-timepicker-background` (el fondo de la lista),
 * `--paper-timepicker-icon-color` (el color del reloj),
 * `--paper-timepicker-selected-background` (en columnas, el fondo de lo elegido)
 * y `--paper-timepicker-selected-color` (en columnas, la letra de lo elegido).
 * Partes: `field` (el `paper-input` entero).
 *
 * @slot prefix - Antes del campo.
 * @slot suffix - Después del campo, antes del botón.
 */
export class PaperTimepicker extends IronFormFieldMixin(IronValidatableMixin(LitElement)) implements IronFormField, IronValidatable {
  static readonly keepsOwnChoices: boolean = true;

  static override properties: PropertyDeclarations = {
    value: { type: String, noAccessor: true },
    label: { type: String },
    placeholder: { type: String },
    interval: { type: String },
    options: { type: String },
    columns: { type: Boolean, reflect: true },
    infinite: { type: Boolean, reflect: true },
    minuteStep: { type: String, attribute: 'minute-step' },
    min: { type: String },
    max: { type: String },
    locale: { type: String },
    hourCycle: { type: String, attribute: 'hour-cycle' },
    required: { type: Boolean, reflect: true },
    readonly: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    name: { type: String, reflect: true },
    errorMessage: { type: String, attribute: 'error-message' },
    autoValidate: { type: Boolean, attribute: 'auto-validate' },
    noLabelFloat: { type: Boolean, attribute: 'no-label-float' },
    alwaysFloatLabel: { type: Boolean, attribute: 'always-float-label' },
    noOpenOnClick: { type: Boolean, attribute: 'no-open-on-click' },
    keepOpen: { type: Boolean, attribute: 'keep-open' },
    noAnimations: { type: Boolean, attribute: 'no-animations' },
    noink: { type: Boolean },
    labels: { attribute: false },
    _opened: { state: true },
    _used: { state: true },
  };

  static override styles = [
    helperSlotStyles,
    paperFieldRippleStyles,
    css`
      :host {
        display: block;
        outline: none;
      }

      :host([hidden]),
      [hidden] {
        display: none !important;
      }

      .toggle {
        margin-inline: 4px -8px;
        color: var(--paper-timepicker-icon-color, var(--secondary-text-color, light-dark(#737373, #bcbcbc)));
      }

      .toggle[aria-expanded='true'] {
        color: var(--primary-color, light-dark(#3f51b5, #9fa8da));
      }

      .toggle[disabled] {
        color: var(--disabled-text-color, light-dark(#9b9b9b, #8a8a8a));
      }

      .popup {
        max-height: var(--paper-timepicker-max-height, 256px);
        overflow-y: auto;
        overscroll-behavior: contain;
        border-radius: 2px;
        background: var(--paper-timepicker-background, var(--primary-background-color, light-dark(#fff, #303030)));
        box-shadow: var(
          --shadow-elevation-4dp,
          0 4px 5px 0 rgba(0, 0, 0, 0.14),
          0 1px 10px 0 rgba(0, 0, 0, 0.12),
          0 2px 4px -1px rgba(0, 0, 0, 0.4)
        );
      }

      paper-item {
        min-height: 40px;
        font-variant-numeric: tabular-nums;
      }

      /* En columnas: cada una se desplaza sola, y lo elegido va relleno. */
      .popup.has-columns {
        max-height: none;
        overflow: hidden;
      }

      .columns {
        display: flex;
        gap: 4px;
        padding: 4px;
      }

      .column {
        max-height: var(--paper-timepicker-max-height, 256px);
        min-width: 52px;
        overflow-y: auto;
        overscroll-behavior: contain;
        scrollbar-width: none;
        padding: 0;
      }

      .column paper-item {
        min-height: 36px;
        justify-content: center;
        padding: 0 8px;
        border-radius: 2px;
      }

      .column paper-item.iron-selected,
      .column paper-item[data-chosen] {
        background: var(--paper-timepicker-selected-background, var(--primary-color, light-dark(#3f51b5, #9fa8da)));
        color: var(--paper-timepicker-selected-color, light-dark(#fff, #212121));
        font-weight: 500;
      }

      @media (forced-colors: active) {
        .popup {
          ${forcedEdge}
        }
      }
    `,
  ];

  /** La etiqueta del campo. */
  declare label: string | undefined;
  /** La ayuda que se ve con el campo vacío. */
  declare placeholder: string;
  /** Cada cuánto hay una hora en la lista: `30` minutos, `15m`, `1h`, `1.5h` o `1h30m`. */
  declare interval: string;
  /** Las horas de la lista, a mano (`"08:00, 12:30, 18:00"`), en vez de cada `interval`. */
  declare options: string | undefined;
  /** Una columna de horas y otra de minutos, en vez de una lista. */
  declare columns: boolean;
  /** Con `columns`, las columnas empiezan en lo elegido y siguen en círculo. */
  declare infinite: boolean;
  /** Con `columns`, cada cuántos minutos hay una opción. */
  declare minuteStep: string;
  /** La primera hora que vale, como `HH:MM`. */
  declare min: string | undefined;
  /** La última hora que vale, como `HH:MM`. */
  declare max: string | undefined;
  /** El idioma en que se escribe la hora y el de sus textos. Sin él, el de la página. */
  declare locale: string | undefined;
  /** Con a. m. y p. m. (`12`) o sin ellos (`24`). Sin él, como se use en el idioma. */
  declare hourCycle: '12' | '24' | undefined;
  /** No vale vacío. */
  declare required: boolean;
  /** Se lee y se copia, pero no se cambia. */
  declare readonly: boolean;
  /** No se puede usar, ni se envía. */
  declare disabled: boolean;
  /** El nombre con que se envía `value` en un formulario. */
  declare name: string | undefined;
  /** El mensaje de error. Sin él, uno que dice qué falla, en el idioma de la página. */
  declare errorMessage: string | undefined;
  /** Se valida al elegir y al salir del campo. */
  declare autoValidate: boolean;
  /** La etiqueta no sube al escribir: desaparece. */
  declare noLabelFloat: boolean;
  /** La etiqueta va siempre arriba. */
  declare alwaysFloatLabel: boolean;
  /** Un clic en el campo no abre la lista: solo el botón y las flechas. */
  declare noOpenOnClick: boolean;
  /** Elegir no cierra la lista: la cierran Escape, el tabulador, un clic fuera o el botón. */
  declare keepOpen: boolean;
  /** La lista se abre y se cierra sin animación. */
  declare noAnimations: boolean;
  /** Sin la onda al pulsar el campo. */
  declare noink: boolean;
  /** Sus textos: `open`, `choose`, `hours`, `minutes`, `period` y los errores `badInput`, `valueMissing`, `rangeUnderflow` y `rangeOverflow`. */
  declare labels: Partial<TimepickerLabels> | undefined;
  declare private _opened: boolean;
  declare private _used: boolean;

  private _time: number | null = null;
  /** Lo escrito que no se entiende, o `null`. */
  private _bad: string | null = null;
  private _committed = '';
  private _default: string | null = null;
  /** La lista se abrió con el teclado: el foco va a ella. */
  private _byKeyboard = false;
  /** Donde empiezan las columnas: lo elegido al abrir, o la hora de ahora. */
  private _anchor = 0;
  private readonly _controlState = new IronControlState(this);
  private readonly _openAnimation = paperMenuOpenAnimation();
  private readonly _closeAnimation = paperMenuCloseAnimation();

  constructor() {
    super();
    this.placeholder = '';
    this.interval = '30';
    this.columns = false;
    this.infinite = false;
    this.minuteStep = '1';
    this.required = false;
    this.readonly = false;
    this.disabled = false;
    this.autoValidate = false;
    this.noLabelFloat = false;
    this.alwaysFloatLabel = false;
    this.noOpenOnClick = false;
    this.keepOpen = false;
    this.noAnimations = false;
    this.noink = false;
    this._opened = false;
    this._used = false;
  }

  /* ------------------------------------------------------------- valor */

  /** La hora, como `HH:MM` de 24 horas; vacío si no hay. */
  get value(): string {
    return this._time === null ? '' : toClock(this._time);
  }

  set value(value: string | null | undefined) {
    this._setTime(fromClock(value));
    this._committed = this.value;
  }

  /** La lista está abierta. */
  get opened(): boolean {
    return this._opened;
  }

  set opened(value: boolean) {
    if (value) this.open();
    else this.close();
  }

  override get _announcesInvalid(): boolean {
    return false;
  }

  /** Por qué no vale: `badInput`, `valueMissing`, `rangeUnderflow`, `rangeOverflow` o `null`. */
  get problem(): TimepickerProblem | null {
    if (this._bad !== null) return 'badInput';
    if (this._time === null) return this.required ? 'valueMissing' : null;
    const min = fromClock(this.min);
    const max = fromClock(this.max);
    if (min !== null && this._time < min) return 'rangeUnderflow';
    if (max !== null && this._time > max) return 'rangeOverflow';
    return null;
  }

  override _getValidity(_value: unknown): boolean {
    return this.problem === null && this._passesValidator(this.value);
  }

  /** Las horas de la lista, como `HH:MM`. */
  get times(): string[] {
    return this._times.map(toClock);
  }

  /* ------------------------------------------------------------ órdenes */

  /** Abre la lista. */
  open(): void {
    if (this._opened || this._blocked) return;
    this._used = true;
    this._anchor = this._time ?? this._now;
    this._setOpened(true);
    void this._show();
  }

  /** Cierra la lista. */
  close(): void {
    if (!this._opened) return;
    this._dropdown?.close();
    this._setOpened(false);
  }

  /** Abre la lista o la cierra. */
  toggle(): void {
    if (this._opened) this.close();
    else this.open();
  }

  override focus(options?: FocusOptions): void {
    this._field?.focus(options);
  }

  override _saveDefault(): void {
    this._default = this.value;
  }

  formResetCallback(): void {
    this.value = this._default;
    this.invalid = false;
  }

  /* ------------------------------------------------------ ciclo de vida */

  override connectedCallback(): void {
    if (!this.hasAttribute('role')) this.setAttribute('role', 'group');
    super.connectedCallback();
    this._default ??= this.getAttribute('value') ?? this.value;
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this._opened) this._setOpened(false);
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (this._opened && this._blocked) this.close();
    if (changed.has('_opened') && !this._opened) this._byKeyboard = false;
  }

  protected override updated(changed: PropertyValues): void {
    if (changed.has('disabled') || changed.has('_formDisabled')) this._controlState.applyDisabled(this._isDisabled);
    this._syncForm();
  }

  /* --------------------------------------------------------------- datos */

  private get _blocked(): boolean {
    return this._isDisabled || this.readonly;
  }

  private get _locale(): string {
    return resolveLocale(this.locale, this);
  }

  private get _texts(): TimepickerLabels {
    return { ...(LABELS[this._locale.split('-')[0]!] ?? LABELS['es']!), ...this.labels };
  }

  private get _times(): number[] {
    const listed = this.options
      ?.split(',')
      .map((one) => fromClock(one))
      .filter((one): one is number => one !== null);
    return timeOptions(parseInterval(this.interval) ?? 30, fromClock(this.min), fromClock(this.max), listed);
  }

  /** La hora de ahora o, si queda fuera de `min` y `max`, el límite más cercano. */
  private get _now(): number {
    const now = new Date();
    const time = now.getHours() * 60 + now.getMinutes();
    return Math.max(fromClock(this.min) ?? 0, Math.min(time, fromClock(this.max) ?? time));
  }

  /** Entre `min` y `max`. */
  private _fits(time: number): boolean {
    return time >= (fromClock(this.min) ?? 0) && time <= (fromClock(this.max) ?? time);
  }

  private _write(minutes: number | null): string {
    return minutes === null ? '' : formatTime(minutes, this._locale, this.hourCycle);
  }

  private get _shown(): string {
    return this._bad ?? this._write(this._time);
  }

  private get _errorText(): string {
    const problem = this.problem;
    const own = this._customMessage || this.errorMessage;
    if (own || !problem) return own ?? '';
    const limit = problem === 'rangeUnderflow' ? this.min : problem === 'rangeOverflow' ? this.max : undefined;
    return this._texts[problem].replace('{time}', this._write(fromClock(limit)));
  }

  private _setTime(time: number | null): void {
    if (time === this._time && this._bad === null) return;
    const old = this.value;
    this._time = time;
    this._bad = null;
    this.requestUpdate('value', old);
    this._syncForm();
    if (this.value !== old) this._notify('value-changed', this.value);
  }

  /** Avisa con `input` y `change` de un cambio hecho a mano, y valida si toca. */
  private _userDone(): void {
    if (this.value !== this._committed) {
      this._committed = this.value;
      for (const type of ['input', 'change']) this.dispatchEvent(new Event(type, { bubbles: true, composed: true }));
    }
    if (this.autoValidate) this.validate();
    this.requestUpdate();
  }

  override _syncForm(): void {
    this._internals.setFormValue(this.value);
    const problem = this.problem;
    if (!problem && this._passesValidator(this.value)) {
      this._setValidity(null);
      return;
    }
    const flags: ValidityStateFlags = problem ? { [problem]: true } : { customError: true };
    this._setValidity(flags, this._errorText || this._texts.badInput, this._field?.nativeInput);
  }

  /** La opción que se marca al abrir: la elegida o la primera que no queda antes. */
  private get _startIndex(): number {
    const times = this._times;
    const exact = this._time === null ? -1 : times.indexOf(this._time);
    if (exact >= 0) return exact;
    const reference = this._time ?? this._now;
    const next = times.findIndex((time) => time >= reference);
    return next >= 0 ? next : 0;
  }

  /* ------------------------------------------------------------- dibujo */

  override render() {
    const texts = this._texts;
    const times = this._used ? this._times : [];
    const chosen = this._time === null ? -1 : times.indexOf(this._time);
    return html`
      <div class="trigger" @pointerdown=${this._ink}>
        ${paperFieldRipple(this.noink || this._blocked)}
        <paper-input
          class="field"
          part="field"
          aria-label=${this._pageName || nothing}
          .label=${this.label}
          .placeholder=${this.placeholder}
          .noLabelFloat=${this.noLabelFloat}
          .alwaysFloatLabel=${this.alwaysFloatLabel}
          .disabled=${this._isDisabled}
          .readonly=${this.readonly}
          .required=${this.required}
          .invalid=${this.invalid}
          .errorMessage=${this.invalid ? this._errorText : this.errorMessage}
          .value=${this._shown}
          @change=${this._onFieldChange}
          @input=${this._stop}
          @keydown=${this._onFieldKey}
          @click=${this._onFieldClick}
        >
          <slot name="prefix" slot="prefix"></slot>
          <slot name="suffix" slot="suffix"></slot>
          <paper-icon-button
            class="toggle"
            slot="suffix"
            icon="icons:schedule"
            .alt=${texts.open}
            .disabled=${this._blocked}
            aria-haspopup="listbox"
            aria-expanded=${this._opened ? 'true' : 'false'}
            noink
            @click=${this._onToggle}
          ></paper-icon-button>
        </paper-input>
      </div>
      <iron-dropdown
        class="surface"
        restore-focus-on-close
        .dynamicAlign=${true}
        .noAnimations=${this.noAnimations}
        .openAnimationConfig=${this._openAnimation}
        .closeAnimationConfig=${this._closeAnimation}
        @opened-changed=${this._onDropdownOpened}
        @iron-overlay-opened=${this._onOverlayOpened}
        @iron-overlay-canceled=${this._onCanceled}
      >
        <div class="popup ${this.columns ? 'has-columns' : ''}" slot="dropdown-content">
          ${this.columns ? this._renderColumns() : html`<paper-listbox
            class="list"
            aria-label=${this._pageName || this.label || texts.choose}
            .selected=${chosen >= 0 ? chosen : undefined}
            @iron-activate=${this._onActivate}
            @keydown=${this._onListKey}
          >
            ${times.map((time) => html`<paper-item data-time=${toClock(time)}>${this._write(time)}</paper-item>`)}
          </paper-listbox>`}
        </div>
      </iron-dropdown>
      ${helperSlot}
    `;
  }

  /** Los minutos de la columna, cada `minute-step`. */
  private get _minutes(): number[] {
    const step = Math.min(59, Math.max(1, Math.round(parseInterval(this.minuteStep) ?? 1)));
    return [...Array(Math.ceil(60 / step)).keys()].map((one) => one * step);
  }

  /** Las columnas: horas, minutos y, en 12 horas, a. m. y p. m. */
  private get _columnData(): Column[] {
    const texts = this._texts;
    const twelve = this._twelve;
    // Solo en círculo empiezan en lo elegido; si no, van en su orden.
    const rotate = (values: number[], start: number) => {
      if (!this.infinite) return values;
      const at = Math.max(0, values.findIndex((one) => one >= start));
      return [...values.slice(at), ...values.slice(0, at)];
    };
    const time = this._time;
    const anchorHour = Math.floor(this._anchor / 60);
    const hours = rotate([...Array(twelve ? 12 : 24).keys()], twelve ? anchorHour % 12 : anchorHour);
    const lattice = this._minutes;
    const minutes = rotate(lattice, this._anchor % 60);
    // Lo que se elige se junta con lo que ya hay; sin hora, con la de ahora.
    const base = Math.floor((time ?? this._anchor) / 60);
    const half = base >= 12 ? 12 : 0;
    const opens = (hour: number) => lattice.some((minute) => this._fits(hour * 60 + minute));
    const two = (value: number) => String(value).padStart(2, '0');
    const columns: Column[] = [
      {
        part: 'h',
        label: texts.hours,
        values: hours,
        texts: hours.map((hour) => (twelve ? String(hour || 12) : two(hour))),
        chosen: time === null ? null : twelve ? Math.floor(time / 60) % 12 : Math.floor(time / 60),
        out: hours.map((hour) => !opens(twelve ? hour + half : hour)),
      },
      {
        part: 'm',
        label: texts.minutes,
        values: minutes,
        texts: minutes.map(two),
        chosen: time === null ? null : time % 60,
        out: minutes.map((minute) => !this._fits(base * 60 + minute)),
      },
    ];
    if (twelve) {
      const morning = [...Array(12).keys()];
      columns.push({
        part: 'p',
        label: texts.period,
        values: [0, 1],
        texts: this._periods,
        chosen: time === null ? null : Number(time >= 720),
        out: [0, 12].map((from) => !morning.some((hour) => opens(from + hour))),
      });
    }
    return columns;
  }

  /** Con `hour-cycle="12"` o un idioma de 12 horas. */
  private get _twelve(): boolean {
    if (this.hourCycle) return this.hourCycle === '12';
    return new Intl.DateTimeFormat(this._locale, { hour: 'numeric' }).resolvedOptions().hour12 === true;
  }

  /** Los nombres de a. m. y p. m. en el idioma. */
  private get _periods(): string[] {
    const format = new Intl.DateTimeFormat(this._locale, { hour: 'numeric', hourCycle: 'h12' });
    return [1, 13].map((hour) => format.formatToParts(new Date(2000, 0, 1, hour)).find((part) => part.type === 'dayPeriod')?.value ?? (hour < 12 ? 'AM' : 'PM'));
  }

  private _renderColumns() {
    return html`<div class="columns" @keydown=${this._onColumnsKey}>
      ${this._columnData.map(({ part, label, values, texts, chosen, out }) => {
        const index = chosen === null ? -1 : values.indexOf(chosen);
        // Una columna más alta que la vista no se acaba: tres copias, y se mira siempre la del medio.
        const loop = this.infinite && values.length > LOOP_MIN;
        const copies = loop ? [0, 1, 2] : [1];
        return html`<paper-listbox
          class="column"
          data-part=${part}
          ?data-loop=${loop}
          aria-label=${label}
          .selected=${index >= 0 ? index + (loop ? values.length : 0) : undefined}
          @iron-activate=${this._onActivate}
          @keydown=${this._onListKey}
          @focusin=${this._onColumnFocus}
          @scroll=${this._onColumnScroll}
        >
          ${copies.map((copy) =>
            values.map(
              (value, i) =>
                html`<paper-item data-value=${value} data-copy=${copy} ?data-chosen=${value === chosen} ?disabled=${out[i]} aria-hidden=${copy === 1 ? nothing : 'true'}
                  >${texts[i]}</paper-item
                >`,
            ),
          )}
        </paper-listbox>`;
      })}
    </div>`;
  }

  /* -------------------------------------------------------------- manejo */

  private get _columns(): PaperListbox[] {
    return [...(this.renderRoot?.querySelectorAll<PaperListbox>('paper-listbox.column') ?? [])];
  }

  /** Donde entra el foco en una columna: lo elegido, o lo primero que se puede elegir. */
  private _entry(column: PaperListbox | undefined): HTMLElement | undefined {
    const first = column?.items.find((item) => (item as HTMLElement).dataset['copy'] === '1' && !item.hasAttribute('disabled'));
    const chosen = column?.selectedItem;
    return (chosen && !chosen.hasAttribute('disabled') ? chosen : first) as HTMLElement | undefined;
  }

  private _focusColumn(index: number): void {
    this._entry(this._columns[index])?.focus();
  }

  /** Lo que mide una copia de los valores de una columna circular. */
  private _copyHeight(column: PaperListbox): number {
    const items = column.items as HTMLElement[];
    const next = items.find((item) => item.dataset['copy'] === '1');
    return next ? next.offsetTop - items[0]!.offsetTop : 0;
  }

  /** Pone arriba de la vista el primer valor de la copia del medio. */
  private _centerColumn(column: PaperListbox): void {
    if (column.hasAttribute('data-loop')) {
      column.scrollTop = this._copyHeight(column);
      return;
    }
    // Sin círculo: lo elegido, arriba de la vista.
    const item = column.selectedItem as HTMLElement | null;
    column.scrollTop = 0;
    if (item) column.scrollTop = item.getBoundingClientRect().top - column.getBoundingClientRect().top;
  }

  /* Cerca de un borde, salta una copia entera: lo que se ve no cambia. */
  private _onColumnScroll(event: Event): void {
    const column = event.currentTarget as PaperListbox;
    if (!column.hasAttribute('data-loop')) return;
    const height = this._copyHeight(column);
    if (!height) return;
    if (column.scrollTop < height * 0.5) column.scrollTop += height;
    else if (column.scrollTop > height * 1.5) column.scrollTop -= height;
  }

  /* El foco que llega a otra copia pasa a la del medio, en el mismo sitio de la vista. */
  private _onColumnFocus(event: FocusEvent): void {
    this._settleColumn(event.currentTarget as PaperListbox, event.target as HTMLElement);
  }

  private _settleColumn(column: PaperListbox, item: HTMLElement | null): void {
    if (!item || !column.items.includes(item)) return;
    const copy = Number(item.dataset['copy'] ?? 1);
    if (!column.hasAttribute('data-loop') || copy === 1) return;
    const items = column.items as HTMLElement[];
    const size = items.length / 3;
    const twin = items[items.indexOf(item) + (1 - copy) * size];
    if (!twin) return;
    column.scrollTop += (1 - copy) * this._copyHeight(column);
    twin.focus({ preventScroll: true });
  }

  private _onColumnsKey(event: KeyboardEvent): void {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const columns = this._columns;
    const at = columns.findIndex((column) => event.composedPath().includes(column));
    if (at < 0) return;
    event.preventDefault();
    const rtl = getComputedStyle(this).direction === 'rtl';
    const forward = (event.key === 'ArrowRight') !== rtl;
    this._focusColumn((at + (forward ? 1 : -1) + columns.length) % columns.length);
  }

  private get _field(): PaperInput | null {
    return this.renderRoot?.querySelector<PaperInput>('paper-input.field') ?? null;
  }

  private get _dropdown(): IronDropdown | null {
    return this.renderRoot?.querySelector<IronDropdown>('iron-dropdown') ?? null;
  }

  private get _list(): PaperListbox | null {
    return this.renderRoot?.querySelector<PaperListbox>('paper-listbox') ?? null;
  }

  private async _show(): Promise<void> {
    await this.updateComplete;
    const dropdown = this._dropdown;
    const list = this._list;
    if (!this._opened || !dropdown || !list) return;
    await list.updateComplete;
    for (const type of PRIVATE_EVENTS) dropdown.addEventListener(type, this._contain);
    const field = this._field!;
    const item = this.columns ? undefined : (list.items[this._startIndex] as HTMLElement | undefined);
    const popup = dropdown.querySelector<HTMLElement>('.popup')!;
    popup.style.minWidth = this.columns ? '' : `${field.getBoundingClientRect().width}px`;
    if (this.columns) {
      await Promise.all(this._columns.map((column) => column.updateComplete));
      // Cada columna empieza en lo elegido: arriba del todo.
      for (const column of this._columns) this._centerColumn(column);
    }
    dropdown.positionTarget = field;
    dropdown.noOverlap = true;
    dropdown._stacks = true;
    dropdown.verticalAlign = 'top';
    dropdown.horizontalAlign = 'left';
    dropdown.noAutoFocus = !this._byKeyboard;
    dropdown.focusTarget = (this.columns ? this._entry(this._columns[0]) : item) ?? list;
    dropdown.open();
    // La opción marcada, en el centro de la lista.
    requestAnimationFrame(() => {
      if (this.columns && this._opened) for (const column of this._columns) this._centerColumn(column);
      if (!item || !this._opened) return;
      popup.scrollTop = item.offsetTop - (popup.clientHeight - item.offsetHeight) / 2;
    });
  }

  private _setOpened(value: boolean): void {
    this._opened = value;
    this._notify('opened-changed', value);
  }

  private readonly _contain = (event: Event): void => {
    event.stopPropagation();
  };

  private _stop(event: Event): void {
    event.stopPropagation();
  }

  /* Ya abierta y con el foco puesto: cada columna, con lo elegido arriba. */
  private _onOverlayOpened(event: Event): void {
    if (event.target !== event.currentTarget || !this.columns) return;
    for (const column of this._columns) this._centerColumn(column);
  }

  private _onDropdownOpened(event: CustomEvent<{ value: boolean }>): void {
    if (event.target === event.currentTarget && !event.detail.value && this._opened) this._setOpened(false);
  }

  /** Pulsar lo que la abre no la cierra por clic fuera: ya lo hace él. Escape sí, aunque el foco esté ahí. */
  private _onCanceled(event: CustomEvent<Event | undefined>): void {
    const cause = event.detail;
    const field = this._field;
    if (field && cause?.type !== 'keydown' && cause?.composedPath().includes(field)) event.preventDefault();
  }

  private get _ripple(): PaperRipple | null {
    return this.renderRoot.querySelector<PaperRipple>('.trigger paper-ripple');
  }

  /*
   * La onda, al pulsar lo que abre la lista: su botón y, si está cerrada, el
   * texto. Pulsar solo para escribir no la hace.
   */
  private _ink(event: PointerEvent): void {
    const ripple = this._ripple;
    if (event.button !== 0 || this.noink || this._blocked || !ripple) return;
    if (event.composedPath().includes(this.renderRoot.querySelector('.toggle')!) || this._opensByText(event)) pressFieldRipple(ripple, event);
  }

  /* Con el teclado no baja el puntero: la onda nace en el centro. */
  private _simulateInk(): void {
    if (!this.noink && !this._blocked) this._ripple?.simulatedRipple();
  }

  private _onToggle(event: Event): void {
    event.stopPropagation();
    this._byKeyboard = (event as MouseEvent).detail === 0;
    if (this._byKeyboard) this._simulateInk();
    this.toggle();
  }

  /** Si pulsar ahí, en el texto, abre la lista. */
  private _opensByText(event: Event): boolean {
    return !this.noOpenOnClick && !this._opened && event.composedPath().some((node) => node instanceof Element && node.localName === 'input');
  }

  private _onFieldClick(event: Event): void {
    if (!this._opensByText(event)) return;
    this._byKeyboard = false;
    this.open();
  }

  private _onFieldKey(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey) return;
    if ((event.composedPath()[0] as Element).localName !== 'input') return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      // La lista empieza en lo que se acaba de escribir.
      this._commitTyped();
      this._byKeyboard = true;
      if (this._opened) this._focusList();
      else {
        this._simulateInk();
        this.open();
      }
    } else if (event.key === 'Escape' && this._opened) {
      event.preventDefault();
      this.close();
    } else if (event.key === 'Enter') {
      this._commitTyped();
      submitOnEnter(this, event);
    }
  }

  private _focusList(): void {
    const list = this._list;
    const item = (list?.selectedItem ?? list?.items[this._startIndex]) as HTMLElement | undefined;
    item?.focus();
  }

  private _onListKey(event: KeyboardEvent): void {
    if (event.key === 'Tab') this.close();
    const column = event.currentTarget as PaperListbox;
    // Tras moverse con el teclado, el foco vuelve a la copia del medio.
    if (column.hasAttribute('data-loop') && /^(Arrow(Up|Down)|Home|End|Page(Up|Down))$/.test(event.key)) {
      queueMicrotask(() => this._settleColumn(column, this.shadowRoot!.activeElement as HTMLElement | null));
    }
  }

  private _onActivate(event: CustomEvent<{ item: HTMLElement }>): void {
    const part = (event.currentTarget as HTMLElement).dataset['part'];
    if (event.detail.item.hasAttribute('disabled')) {
      event.preventDefault();
      return;
    }
    if (part) {
      this._pickPart(part as 'h' | 'm' | 'p', Number(event.detail.item.dataset['value']), event.currentTarget as PaperListbox);
      return;
    }
    const time = fromClock(event.detail.item.dataset['time']);
    this._setTime(time);
    const field = this._field;
    if (field) field.value = this._shown;
    this._userDone();
    if (this.keepOpen) return;
    this.close();
    field?.focus();
  }

  /** `time` o, si queda fuera de los límites, la más cercana en esa hora; con a. m. y p. m., en esa mitad del día. */
  private _nearest(time: number, part: 'h' | 'm' | 'p'): number {
    if (this._fits(time)) return time;
    const [from, length] = part === 'p' ? [time < 720 ? 0 : 12, 12] : [Math.floor(time / 60), 1];
    const valid = Array.from({ length }, (_, i) => this._minutes.map((minute) => (from + i) * 60 + minute))
      .flat()
      .filter((one) => this._fits(one));
    return valid.reduce((best, one) => (Math.abs(one - time) < Math.abs(best - time) ? one : best), valid[0] ?? time);
  }

  /** Cambia una parte de la hora; pasa a la columna siguiente o, en la última, cierra. */
  private _pickPart(part: 'h' | 'm' | 'p', value: number, column: PaperListbox): void {
    const base = this._time ?? Math.floor(this._anchor / 60) * 60;
    let hours = Math.floor(base / 60);
    let minutes = base % 60;
    if (part === 'm') minutes = value;
    else if (part === 'p') hours = (hours % 12) + value * 12;
    else hours = this._twelve ? value + (hours >= 12 ? 12 : 0) : value;
    this._setTime(this._nearest(hours * 60 + minutes, part));
    const field = this._field;
    if (field) field.value = this._shown;
    this._userDone();
    const columns = this._columns;
    const at = columns.indexOf(column);
    if (at < columns.length - 1) {
      void this.updateComplete.then(() => this._focusColumn(at + 1));
      return;
    }
    if (this.keepOpen) return;
    this.close();
    field?.focus();
  }

  private _commitTyped(): void {
    const field = this._field;
    if (!field) return;
    const text = String(field.value ?? '');
    if (text === this._shown) return;
    const time = text.trim() ? parseTime(text) : null;
    if (time !== null || !text.trim()) this._setTime(time);
    else {
      this._setTime(null);
      this._bad = text;
      this._syncForm();
    }
    field.value = this._shown;
    this._userDone();
  }

  private _onFieldChange(event: Event): void {
    event.stopPropagation();
    this._commitTyped();
  }

  private _notify(type: string, value: unknown): void {
    this.dispatchEvent(new CustomEvent(type, { detail: { value } }));
  }
}

if (!customElements.get('paper-timepicker')) customElements.define('paper-timepicker', PaperTimepicker);

declare global {
  interface HTMLElementTagNameMap {
    'paper-timepicker': PaperTimepicker;
  }
}

