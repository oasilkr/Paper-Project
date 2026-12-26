/**
 * Lo común de `paper-date-picker` y `paper-date-picker-range`: el campo, el
 * botón que despliega el calendario, el formulario y la validación.
 *
 * No está en los originales de Polymer. El funcionamiento sigue al selector de
 * fecha de Angular Material (MIT); el aspecto es el de Paper.
 */
import { LitElement, html, nothing, type PropertyDeclarations, type PropertyValues, type TemplateResult } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { helperSlot } from '../iron-behaviors/helper-slot.js';
import { IronFormFieldMixin, type IronFormField } from '../iron-behaviors/iron-form-field.js';
import { submitOnEnter } from '../iron-behaviors/implicit-submit.js';
import { IronControlState } from '../iron-behaviors/iron-control-state.js';
import { resolveLocale } from '../iron-behaviors/locale.js';
import type { HorizontalAlign, VerticalAlign } from '../iron-fit-behavior/iron-fit-behavior.js';
import '../iron-dropdown/iron-dropdown.js';
import type { IronDropdown } from '../iron-dropdown/iron-dropdown.js';
import '../iron-icons/iron-icons.js';
import type { IronOverlayBehavior } from '../iron-overlay-behavior/iron-overlay-behavior.js';
import { IronValidatableMixin, type IronValidatable } from '../iron-validatable-behavior/iron-validatable-behavior.js';
import '../paper-button/paper-button.js';
import '../paper-dialog/paper-dialog.js';
import '../paper-icon-button/paper-icon-button.js';
import '../paper-input/paper-input.js';
import type { PaperInput } from '../paper-input/paper-input.js';
import { paperFieldRipple, pressFieldRipple } from '../paper-behaviors/paper-field-ripple.js';
import type { PaperRipple } from '../paper-ripple/paper-ripple.js';
import { paperMenuCloseAnimation, paperMenuOpenAnimation } from '../paper-menu-button/paper-menu-button-animations.js';
import {
  DATE_FORMATS,
  dateLabels,
  dateProblem,
  formatDate,
  fromIso,
  type DateLabels,
  type DateLimits,
  type DateStyle,
} from './date-utils.js';
import './paper-calendar.js';
import type { CalendarPickDetail, CalendarView, PaperCalendar } from './paper-calendar.js';

/** Inicio y final; en una fecha sola, el final va vacío. */
export type DatePair = readonly [string, string];

export type DatePickerProblem = 'badInput' | 'valueMissing' | 'rangeUnderflow' | 'rangeOverflow' | 'unavailable' | 'incomplete' | 'reversed';

/* Lo que pasa entre las piezas del panel se queda en el panel. */
const PRIVATE_EVENTS = [
  'change',
  'input',
  'opened-changed',
  'iron-select',
  'iron-deselect',
  'iron-activate',
  'iron-items-changed',
  'iron-overlay-opened',
  'iron-overlay-closed',
  'iron-overlay-canceled',
  'paper-dropdown-open',
  'paper-dropdown-close',
] as const;

export abstract class PaperDatePickerBase extends IronFormFieldMixin(IronValidatableMixin(LitElement)) implements IronFormField, IronValidatable {
  static readonly keepsOwnChoices: boolean = true;

  static override properties: PropertyDeclarations = {
    label: { type: String },
    placeholder: { type: String },
    min: { type: String },
    max: { type: String },
    disabledWeekdays: { type: String, attribute: 'disabled-weekdays' },
    disabledDates: { type: String, attribute: 'disabled-dates' },
    marked: { type: String },
    dateFilter: { attribute: false },
    dayParts: { attribute: false },
    locale: { type: String },
    format: { type: String },
    firstDayOfWeek: { type: Number, attribute: 'first-day-of-week' },
    labels: { attribute: false },
    startAt: { type: String, attribute: 'start-at' },
    startView: { type: String, attribute: 'start-view' },
    showAdjacent: { type: Boolean, attribute: 'show-adjacent' },
    noToday: { type: Boolean, attribute: 'no-today' },
    noClear: { type: Boolean, attribute: 'no-clear' },
    required: { type: Boolean, reflect: true },
    readonly: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    name: { type: String, reflect: true },
    errorMessage: { type: String, attribute: 'error-message' },
    autoValidate: { type: Boolean, attribute: 'auto-validate' },
    noLabelFloat: { type: Boolean, attribute: 'no-label-float' },
    alwaysFloatLabel: { type: Boolean, attribute: 'always-float-label' },
    noTyping: { type: Boolean, attribute: 'no-typing' },
    noCalendar: { type: Boolean, attribute: 'no-calendar' },
    modal: { type: Boolean, reflect: true },
    confirm: { type: Boolean },
    keepOpen: { type: Boolean, attribute: 'keep-open' },
    icon: { type: String },
    togglePosition: { type: String, attribute: 'toggle-position' },
    horizontalAlign: { type: String, attribute: 'horizontal-align' },
    verticalAlign: { type: String, attribute: 'vertical-align' },
    noAnimations: { type: Boolean, attribute: 'no-animations' },
    animation: { type: String },
    noink: { type: Boolean },
    opened: { type: Boolean, noAccessor: true },
    _used: { state: true },
    _draft: { state: true, hasChanged: (now: DatePair, old?: DatePair) => now[0] !== old?.[0] || now[1] !== old[1] },
    _bad: { state: true },
  };

  /** La etiqueta del campo. */
  declare label: string | undefined;
  /** La ayuda que se ve con el campo vacío. */
  declare placeholder: string;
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
  /** El idioma en que se escribe la fecha y el de sus textos. Sin él, el de la página. */
  declare locale: string | undefined;
  /** Cómo se escribe la fecha: `numeric` (14/5/2026), `medium`, `long` o `full`. */
  declare format: DateStyle | undefined;
  /** Con qué día empieza la semana; `0` es domingo. Sin él, como en el idioma. */
  declare firstDayOfWeek: number | undefined;
  /** Sus textos, para cambiar alguno: los botones, los nombres que se leen y los errores. */
  declare labels: Partial<DateLabels> | undefined;
  /** La fecha en la que se abre el calendario. Sin ella, la elegida, o hoy. */
  declare startAt: string | undefined;
  /** Por dónde empieza: los días (`month`), los meses (`year`) o los años (`multi-year`). */
  declare startView: CalendarView | undefined;
  /** Enseña en gris los días de los meses vecinos. El intervalo los lleva siempre. */
  declare showAdjacent: boolean;
  /** Sin el botón «Hoy». */
  declare noToday: boolean;
  /** Sin el botón «Borrar». */
  declare noClear: boolean;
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
  /** No se escribe: solo se elige en el calendario, que se abre también al pulsar el campo. */
  declare noTyping: boolean;
  /** No se abre el calendario: solo se escribe. */
  declare noCalendar: boolean;
  /** El calendario se abre en un diálogo, en el centro. */
  declare modal: boolean;
  /** Lo elegido no vale hasta pulsar «Aceptar». */
  declare confirm: boolean;
  /** Elegir no cierra el calendario. */
  declare keepOpen: boolean;
  /** El icono del botón, en vez del calendario. */
  declare icon: string | undefined;
  /** Dónde va el botón: `after`, al final del campo, o `before`, delante. */
  declare togglePosition: 'before' | 'after' | undefined;
  /** Con qué lado del campo se alinea el calendario. */
  declare horizontalAlign: HorizontalAlign;
  /** Dónde se abre: `top`, debajo del campo, o `bottom`, encima. Si no cabe, al revés. */
  declare verticalAlign: VerticalAlign;
  /** El calendario se abre y se cierra sin animación. */
  declare noAnimations: boolean;
  /** Otro efecto al abrir y cerrar, en vez del de los menús: `fade`, `scale`, `slide-down`… */
  declare animation: string | undefined;
  /** Sin la onda al pulsar el campo. */
  declare noink: boolean;
  /** El panel no se dibuja hasta que hace falta. */
  declare _used: boolean;
  /** Lo marcado en el calendario; con `confirm`, aún sin aceptar. */
  declare _draft: DatePair;
  /** Texto escrito que no se entiende. */
  declare _bad: string | null;

  protected _start = '';
  protected _end = '';
  /** Último valor del que se ha dado cuenta con `change`. */
  private _committed = '';
  private _default: string | null = null;
  private _opened = false;
  private _dirty = false;
  private readonly _controlState = new IronControlState(this);
  private readonly _contained = new WeakSet<Element>();
  /* El calendario se abre y se cierra como un menú. */
  private readonly _openAnimation = paperMenuOpenAnimation();
  private readonly _closeAnimation = paperMenuCloseAnimation();
  private readonly _dialogAnimation = { entry: paperMenuOpenAnimation(), exit: paperMenuCloseAnimation() };

  constructor() {
    super();
    this.placeholder = '';
    this.showAdjacent = false;
    this.noToday = false;
    this.noClear = false;
    this.required = false;
    this.readonly = false;
    this.disabled = false;
    this.autoValidate = false;
    this.noLabelFloat = false;
    this.alwaysFloatLabel = false;
    this.noTyping = false;
    this.noCalendar = false;
    this.modal = false;
    this.confirm = false;
    this.keepOpen = false;
    this.horizontalAlign = 'left';
    this.verticalAlign = 'top';
    this.noAnimations = false;
    this.noink = false;
    this._used = false;
    this._draft = ['', ''];
    this._bad = null;
  }

  /* ----------------------------------------------- lo que pone cada uno */

  /** La fecha elegida, `AAAA-MM-DD`; en un intervalo, las dos. */
  abstract get value(): string;
  abstract set value(value: string | null | undefined);

  /** `true` en el selector de un intervalo. */
  protected abstract get _isRange(): boolean;

  /** Las fechas escritas, o `null` si no se entienden. */
  protected abstract _read(text: string): DatePair | null;

  /* ------------------------------------------------------------- estado */

  /** El calendario está abierto. */
  get opened(): boolean {
    return this._opened;
  }

  set opened(value: boolean) {
    if (value) this.open();
    else this.close();
  }

  /** El calendario del panel, una vez dibujado. */
  get calendar(): PaperCalendar | null {
    return this.renderRoot?.querySelector('paper-calendar') ?? null;
  }

  override get _announcesInvalid(): boolean {
    return false;
  }

  /** Por qué no vale: `badInput`, `valueMissing`, `rangeUnderflow`, `rangeOverflow`, `unavailable`, `incomplete`, `reversed` o `null`. */
  get problem(): DatePickerProblem | null {
    if (this._hasBadInput) return 'badInput';
    const start = this._start;
    const end = this._end;
    if (this._isRange && Boolean(start) !== Boolean(end)) return 'incomplete';
    if (!start) return this.required ? 'valueMissing' : null;
    if (end && end < start) return 'reversed';
    const limits = this._limits;
    for (const iso of [start, end]) {
      const date = fromIso(iso);
      const found = date && dateProblem(date, limits);
      if (found) return found;
    }
    return null;
  }

  override _getValidity(_value: unknown): boolean {
    return this.problem === null && this._passesValidator(this.value);
  }

  /* ------------------------------------------------------------ órdenes */

  /** Abre el calendario. */
  open(): void {
    if (this._opened || this._blocked) return;
    this._used = true;
    this._setOpened(true);
    void this._show();
  }

  /** Cierra el calendario. */
  close(): void {
    if (!this._opened) return;
    if (this.modal && this._surface) this._clip(this._surface, true);
    this._surface?.close();
    this._setOpened(false);
  }

  /** Abre el calendario o lo cierra. */
  toggle(): void {
    if (this._opened) this.close();
    else this.open();
  }

  /** Lo deja sin fecha. */
  clear(): void {
    this._external('', '');
  }

  override focus(options?: FocusOptions): void {
    (this._field ?? this.calendar)?.focus(options);
  }

  override _saveDefault(): void {
    this._default = this.value;
  }

  formResetCallback(): void {
    this.value = this._default;
    this._bad = null;
    this.invalid = false;
    this._refill();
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
    super.willUpdate(changed);
    // En este mismo dibujo; `_load`, al terminar, lo lleva también al calendario.
    if (this._dirty) this._draft = [this._start, this._end];
    if ((changed.has('modal') && this.hasUpdated) || (this._opened && this._blocked)) this.close();
  }

  protected override updated(changed: PropertyValues): void {
    if (changed.has('disabled') || changed.has('_formDisabled')) this._controlState.applyDisabled(this._isDisabled);
    if (this._dirty) {
      this._dirty = false;
      this._load();
    }
    this._syncForm();
  }

  /* --------------------------------------------------------------- datos */

  /** No hay calendario que abrir. */
  protected get _blocked(): boolean {
    return this._isDisabled || this.readonly || this.noCalendar;
  }

  protected get _locale(): string {
    return resolveLocale(this.locale, this);
  }

  protected get _texts(): DateLabels {
    return dateLabels(this._locale, this.labels);
  }

  protected get _limits(): DateLimits {
    return {
      min: this.min,
      max: this.max,
      disabledWeekdays: this.disabledWeekdays,
      disabledDates: this.disabledDates,
      dateFilter: this.dateFilter,
    };
  }

  protected get _hasBadInput(): boolean {
    return this._bad !== null;
  }

  /** La fecha escrita en el idioma, o vacío. */
  protected _write(iso: string, options = DATE_FORMATS[this.format ?? 'numeric'] ?? DATE_FORMATS.numeric): string {
    const date = fromIso(iso);
    return date ? formatDate(date, this._locale, options) : '';
  }

  protected get _errorText(): string {
    const problem = this.problem;
    const own = this._customMessage || this.errorMessage;
    if (own || !problem) return own ?? '';
    const limit = problem === 'rangeUnderflow' ? this.min : problem === 'rangeOverflow' ? this.max : undefined;
    return this._texts[problem].replace('{date}', this._write(limit ?? ''));
  }

  /** Cambio desde fuera: no se avisa con `change`. */
  protected _external(start: string, end: string): void {
    this._setDates(start, end);
    this._committed = this.value;
  }

  protected _setDates(start: string, end: string): void {
    if (start === this._start && end === this._end && !this._hasBadInput) return;
    const old = this.value;
    this._start = start;
    this._end = end;
    this._bad = null;
    this._dirty = true;
    this.requestUpdate('value', old);
    this._syncForm();
    if (this.value !== old) this._notify('value-changed', this.value);
  }

  /**
   * Cierra un cambio hecho a mano: avisa con `input` y `change` cuando el valor
   * está entero y es otro, y valida si toca.
   */
  protected _userDone(): void {
    const whole = !this._isRange || Boolean(this._start) === Boolean(this._end);
    if (whole && this.value !== this._committed) {
      this._committed = this.value;
      for (const type of ['input', 'change']) this.dispatchEvent(new Event(type, { bubbles: true, composed: true }));
    }
    if (this.autoValidate) this.validate();
    if (this.invalid) this.requestUpdate();
  }

  override _syncForm(): void {
    this._internals.setFormValue(this.value);
    const problem = this.problem;
    if (!problem && this._passesValidator(this.value)) {
      this._setValidity(null);
      return;
    }
    const flags: ValidityStateFlags =
      problem === 'badInput' || problem === 'valueMissing' || problem === 'rangeUnderflow' || problem === 'rangeOverflow'
        ? { [problem]: true }
        : { customError: true };
    this._setValidity(flags, this._errorText || this._texts.badInput, this._field?.nativeInput);
  }

  /** Pone en el calendario las fechas del selector. */
  protected _load(): void {
    this._draft = [this._start, this._end];
    const calendar = this.calendar;
    if (!calendar) return;
    calendar.start = this._start;
    calendar.end = this._isRange ? this._end : '';
  }

  /** Vuelve a escribir los campos con lo que vale el selector. */
  protected _refill(): void {
    this._load();
    const field = this._field;
    if (field) field.value = this._shown;
  }

  /** Lo que se lee en el campo. */
  protected get _shown(): string {
    if (this._bad !== null) return this._bad;
    if (!this._isRange) return this._write(this._start);
    return this._start || this._end ? `${this._write(this._start)} – ${this._write(this._end)}` : '';
  }

  /* ------------------------------------------------------------- dibujo */

  override render() {
    return html`${this._renderField()}${this._renderSurface()}${helperSlot}`;
  }

  /** Lo que va dentro del desplegable o del diálogo. */
  protected _renderPanel(): TemplateResult {
    return this._renderCalendar();
  }

  protected _renderCalendar(compact = false, handle = false): TemplateResult {
    const range = this._isRange;
    const texts = this._texts;
    return html`<paper-calendar
      class="calendar"
      .range=${range}
      .min=${this.min}
      .max=${this.max}
      .disabledWeekdays=${this.disabledWeekdays}
      .disabledDates=${this.disabledDates}
      .marked=${this.marked}
      .dateFilter=${this.dateFilter}
      .dayParts=${this.dayParts}
      .locale=${this._locale}
      .firstDayOfWeek=${this.firstDayOfWeek}
      .labels=${this.labels}
      .startAt=${this.startAt}
      .startView=${this.startView}
      .showAdjacent=${range || this.showAdjacent}
      .solidRange=${range}
      .centered=${range}
      .collapsible=${handle}
      .compact=${compact}
      .noToday=${this.noToday}
      .noClear=${this.noClear}
      .disabled=${this._isDisabled}
      .readonly=${this.readonly}
      @paper-calendar-pick=${this._onPick}
      @compact-changed=${this._onCompact}
    >
      ${this.confirm
        ? html`<paper-button slot="actions" class="cancel" @click=${this._cancel}>${texts.cancel}</paper-button>
            <paper-button slot="actions" class="accept" @click=${this._accept}>${texts.accept}</paper-button>`
        : nothing}
    </paper-calendar>`;
  }

  protected _onCompact(_event: Event): void {}

  /*
   * La onda de `paper-dropdown-menu` sobre todo el campo, al pulsar lo que abre
   * el calendario: su botón y, con `no-typing`, también el texto. Pulsar para
   * escribir no la hace, y los botones que se añadan al campo tienen la suya.
   */
  private get _ripple(): PaperRipple | null {
    return this.renderRoot.querySelector<PaperRipple>('.trigger paper-ripple');
  }

  private _ink(event: PointerEvent): void {
    const ripple = this._ripple;
    if (event.button !== 0 || this.noink || this._blocked || !ripple) return;
    const path = event.composedPath();
    if (!path.includes(this.renderRoot.querySelector('.toggle')!)) {
      if (!this.noTyping || path.some((node) => node instanceof Element && node.matches('paper-icon-button, paper-button, button, a[href]'))) return;
    }
    pressFieldRipple(ripple, event);
  }

  /* Con el teclado el botón no baja el puntero: la onda nace en el centro. */
  private _onToggle(event: MouseEvent): void {
    if (event.detail === 0) this._simulateInk();
    this.toggle();
  }

  private _simulateInk(): void {
    if (!this.noink && !this._blocked) this._ripple?.simulatedRipple();
  }

  private _renderField() {
    const before = this.togglePosition === 'before';
    const toggle = html`<paper-icon-button
      class="toggle"
      slot=${before ? 'prefix' : 'suffix'}
      .icon=${this.icon ?? 'today'}
      .alt=${this._texts.openCalendar}
      .disabled=${this._blocked}
      aria-haspopup="dialog"
      aria-expanded=${this._opened ? 'true' : 'false'}
      noink
      @click=${this._onToggle}
    ></paper-icon-button>`;
    return html`<div class="trigger" @pointerdown=${this._ink}>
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
        .readonly=${this.readonly || this.noTyping}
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
        ${before ? toggle : nothing}
        <slot name="suffix" slot="suffix"></slot>
        ${before ? nothing : toggle}
      </paper-input>
    </div>`;
  }

  private _renderSurface() {
    const content = this._used ? this._renderPanel() : nothing;
    const name = this._pageName || this.label || this._texts.chooseDate;
    if (this.modal) {
      return html`<paper-dialog
        class="surface"
        with-backdrop
        restore-focus-on-close
        aria-label=${name}
        .animation=${this.noAnimations ? 'none' : this.animation}
        .animationConfig=${this._dialogAnimation}
        ${ref(this._contain)}
      >
        <div class="popup" @keydown=${this._keepKeys} @keyup=${this._keepKeys}>${content}</div>
      </paper-dialog>`;
    }
    return html`<iron-dropdown
      class="surface"
      restore-focus-on-close
      .dynamicAlign=${true}
      .horizontalAlign=${this.horizontalAlign}
      .noAnimations=${this.noAnimations}
      .animation=${this.animation}
      .openAnimationConfig=${this._openAnimation}
      .closeAnimationConfig=${this._closeAnimation}
      ${ref(this._contain)}
    >
      <div class="popup" slot="dropdown-content" role="dialog" aria-label=${name} tabindex="-1" @keydown=${this._keepKeys} @keyup=${this._keepKeys}>
        ${content}
      </div>
    </iron-dropdown>`;
  }

  /* -------------------------------------------------------------- manejo */

  private get _surface(): IronOverlayBehavior | null {
    return this.renderRoot?.querySelector<IronOverlayBehavior>('.surface') ?? null;
  }

  protected get _field(): PaperInput | null {
    return this.renderRoot?.querySelector<PaperInput>('paper-input.field') ?? null;
  }

  private async _show(): Promise<void> {
    await this.updateComplete;
    const surface = this._surface;
    if (!this._opened || !surface) return;
    this._load();
    const calendar = this.calendar!;
    calendar.reset();
    await calendar.updateComplete;
    if (!this._opened) return;
    if (this.modal) this._clip(surface, true);
    else {
      const dropdown = surface as IronDropdown;
      dropdown.focusTarget = calendar;
      this._place(dropdown);
    }
    surface.open();
  }

  /** Un diálogo que crece o mengua recorta lo suyo; quieto, puede desplazarse. */
  private _clip(dialog: HTMLElement, clipped: boolean): void {
    dialog.style.overflow = clipped && !this.noAnimations ? 'hidden' : '';
  }

  /**
   * Debajo o encima del campo; si el panel no cabe entero en ninguno de los dos
   * sitios, lo tapa para verse entero.
   */
  private _place(dropdown: IronDropdown): void {
    const field = this._field!;
    const popup = dropdown.querySelector<HTMLElement>('.popup')!;
    // Se mide sin pintar: hasta abrirse está oculto.
    const { display, visibility } = dropdown.style;
    dropdown.style.visibility = 'hidden';
    dropdown.style.display = '';
    const height = popup.scrollHeight;
    dropdown.style.display = display;
    dropdown.style.visibility = visibility;
    const box = field.getBoundingClientRect();
    const beside = Math.max(window.innerHeight - box.bottom, box.top) >= height;
    dropdown.positionTarget = field;
    dropdown.noOverlap = beside;
    dropdown._stacks = true;
    dropdown.verticalAlign = beside ? this.verticalAlign : 'middle';
  }

  private _setOpened(value: boolean): void {
    this._opened = value;
    this.requestUpdate('opened', !value);
    this._notify('opened-changed', value);
  }

  /** Detiene en el panel los avisos de sus piezas y atiende los suyos. */
  protected readonly _contain = (surface: Element | undefined): void => {
    if (!surface || this._contained.has(surface)) return;
    this._contained.add(surface);
    for (const type of PRIVATE_EVENTS) surface.addEventListener(type, this._onPrivate);
  };

  private readonly _onPrivate = (event: Event): void => {
    event.stopPropagation();
    const surface = event.currentTarget as Element;
    if (event.target !== surface || !surface.classList.contains('surface')) return;
    if (event.type === 'opened-changed') {
      if (!(event as CustomEvent<{ value: boolean }>).detail.value && this._opened) {
        if (this.modal) this._clip(surface as HTMLElement, true);
        this._setOpened(false);
        // Lo marcado sin aceptar se descarta.
        this._refill();
      }
    } else if (event.type === 'iron-overlay-opened') {
      if (!this.modal) return;
      this._clip(surface as HTMLElement, false);
      this.calendar?.focus();
    } else if (event.type === 'iron-overlay-closed') {
      if (this.modal) this._clip(surface as HTMLElement, false);
    } else if (event.type === 'iron-overlay-canceled') {
      // Pulsar lo que lo abre no cancela: ya lo alterna él.
      const path = (event as CustomEvent<Event | undefined>).detail?.composedPath() ?? [];
      const openers = [this.renderRoot.querySelector('.toggle'), this.noTyping ? this._field : null];
      if (openers.some((one) => one && path.includes(one))) event.preventDefault();
    }
  };

  /* Las teclas del panel no mueven la lista o la fila que contenga al selector. */
  private _keepKeys(event: KeyboardEvent): void {
    if (event.key !== 'Tab' && event.key !== 'Escape') event.stopPropagation();
  }

  private _stop(event: Event): void {
    event.stopPropagation();
  }

  private _onPick(event: CustomEvent<CalendarPickDetail>): void {
    const calendar = event.currentTarget as PaperCalendar;
    this._draft = [calendar.start, calendar.end];
    if (this.confirm) return;
    this._setDates(calendar.start, calendar.end);
    this._userDone();
    if (event.detail.complete && !this.keepOpen) this.close();
  }

  private _accept(): void {
    this._setDates(...(this._draft as [string, string]));
    this._userDone();
    this.close();
  }

  private _cancel(): void {
    this._refill();
    this.calendar?.reset();
    this.close();
  }

  private _onFieldChange(event: Event): void {
    event.stopPropagation();
    this._commitTyped();
  }

  /** Lee lo escrito en el campo. */
  private _commitTyped(): void {
    const field = this._field!;
    const text = String(field.value ?? '');
    const read = text.trim() ? this._read(text) : (['', ''] as const);
    if (read) this._setDates(...(read as [string, string]));
    else {
      this._setDates('', '');
      this._bad = text;
    }
    field.value = this._shown;
    this._userDone();
  }

  private _onFieldKey(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.isComposing) return;
    const opens = (event.altKey && event.key === 'ArrowDown') || (this.noTyping && ['Enter', ' ', 'ArrowDown'].includes(event.key));
    if (opens && (event.composedPath()[0] as Element).localName === 'input') {
      event.preventDefault();
      if (!this._opened) this._simulateInk();
      // El calendario se abre en lo que se acaba de escribir.
      if (!this.noTyping && this._field!.value !== this._shown) this._commitTyped();
      this.open();
      return;
    }
    if ((event.composedPath()[0] as Element).localName === 'input') submitOnEnter(this, event);
  }

  private _onFieldClick(event: Event): void {
    if (!this.noTyping) return;
    if (event.composedPath().some((node) => node instanceof Element && node.localName === 'input')) this.open();
  }

  protected _notify(type: string, value: unknown): void {
    this.dispatchEvent(new CustomEvent(type, { detail: { value } }));
  }
}
