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
import { IronControlState } from '../iron-behaviors/iron-control-state.js';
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
import '../paper-ripple/paper-ripple.js';
import type { PaperRipple, RipplePoint } from '../paper-ripple/paper-ripple.js';
import { paperMenuCloseAnimation, paperMenuOpenAnimation } from '../paper-menu-button/paper-menu-button-animations.js';
import {
  DATE_FORMATS,
  dateLabels,
  dateProblem,
  formatDate,
  fromIso,
  resolveLocale,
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

export abstract class PaperDatePickerBase extends IronValidatableMixin(LitElement) implements IronValidatable {
  static formAssociated = true;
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
    _formDisabled: { state: true },
    _draft: { state: true },
    _bad: { state: true },
  };

  declare label: string | undefined;
  declare placeholder: string;
  declare min: string | undefined;
  declare max: string | undefined;
  declare disabledWeekdays: string | undefined;
  declare disabledDates: string | undefined;
  declare marked: string | undefined;
  declare dateFilter: ((date: Date, iso: string) => boolean) | undefined;
  declare dayParts: ((iso: string) => string) | undefined;
  declare locale: string | undefined;
  /** Cómo se escribe la fecha: `numeric`, `medium`, `long` o `full`. */
  declare format: DateStyle | undefined;
  declare firstDayOfWeek: number | undefined;
  declare labels: Partial<DateLabels> | undefined;
  declare startAt: string | undefined;
  declare startView: CalendarView | undefined;
  declare showAdjacent: boolean;
  declare noToday: boolean;
  declare noClear: boolean;
  declare required: boolean;
  declare readonly: boolean;
  declare disabled: boolean;
  declare name: string | undefined;
  declare errorMessage: string | undefined;
  declare autoValidate: boolean;
  declare noLabelFloat: boolean;
  declare alwaysFloatLabel: boolean;
  declare noTyping: boolean;
  declare noCalendar: boolean;
  declare modal: boolean;
  declare confirm: boolean;
  declare keepOpen: boolean;
  declare icon: string | undefined;
  declare togglePosition: 'before' | 'after' | undefined;
  declare horizontalAlign: HorizontalAlign;
  declare verticalAlign: VerticalAlign;
  declare noAnimations: boolean;
  /** Otro efecto en lugar del de los menús: `fade`, `scale`, `slide-down`… */
  declare animation: string | undefined;
  /** Sin la onda al pulsar el campo. */
  declare noink: boolean;
  /** El panel no se dibuja hasta que hace falta. */
  declare _used: boolean;
  declare _formDisabled: boolean;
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
  private readonly _internals: ElementInternals;
  private readonly _controlState = new IronControlState(this);
  private readonly _contained = new WeakSet<Element>();
  /* El calendario se abre y se cierra como un menú. */
  private readonly _openAnimation = paperMenuOpenAnimation();
  private readonly _closeAnimation = paperMenuCloseAnimation();
  private readonly _dialogAnimation = { entry: paperMenuOpenAnimation(), exit: paperMenuCloseAnimation() };

  constructor() {
    super();
    this._internals = this.attachInternals();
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
    this._formDisabled = false;
    this._draft = ['', ''];
    this._bad = null;
    // Lo emite el navegador cuando un formulario encuentra el campo no válido.
    this.addEventListener('invalid', () => (this.invalid = true));
  }

  /* ----------------------------------------------- lo que pone cada uno */

  abstract get value(): string;
  abstract set value(value: string | null | undefined);

  /** `true` en el selector de un intervalo. */
  protected abstract get _isRange(): boolean;

  /** Las fechas escritas, o `null` si no se entienden. */
  protected abstract _read(text: string): DatePair | null;

  /* ------------------------------------------------------------- estado */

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

  get form(): HTMLFormElement | null {
    return this._internals.form;
  }

  get validity(): ValidityState {
    return this._internals.validity;
  }

  get validationMessage(): string {
    return this._internals.validationMessage;
  }

  override get _announcesInvalid(): boolean {
    return false;
  }

  /** Por qué no vale lo que hay, o `null`. */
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

  checkValidity(): boolean {
    this._syncForm();
    return this._internals.checkValidity();
  }

  reportValidity(): boolean {
    this._syncForm();
    return this._internals.reportValidity();
  }

  /* ------------------------------------------------------------ órdenes */

  /** Despliega el calendario. */
  open(): void {
    if (this._opened || this._blocked) return;
    this._used = true;
    this._setOpened(true);
    void this._show();
  }

  close(): void {
    if (!this._opened) return;
    if (this.modal && this._surface) this._clip(this._surface, true);
    this._surface?.close();
    this._setOpened(false);
  }

  toggle(): void {
    if (this._opened) this.close();
    else this.open();
  }

  /** Deja el selector sin fecha. */
  clear(): void {
    this._external('', '');
  }

  override focus(options?: FocusOptions): void {
    (this._field ?? this.calendar)?.focus(options);
  }

  formResetCallback(): void {
    this.value = this._default;
    this._bad = null;
    this.invalid = false;
    this._refill();
  }

  formDisabledCallback(disabled: boolean): void {
    this._formDisabled = disabled;
    // También llega mientras se refleja `disabled`: se redibuja después.
    queueMicrotask(() => this.requestUpdate());
  }

  formStateRestoreCallback(state: unknown): void {
    if (typeof state === 'string') this.value = state;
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

  protected get _isDisabled(): boolean {
    return this.disabled || this._formDisabled;
  }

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
    if (this.errorMessage || !problem) return this.errorMessage ?? '';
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
    if (this.autoValidate || this.invalid) {
      this.validate();
      this.requestUpdate();
    }
  }

  protected _syncForm(): void {
    this._internals.setFormValue(this.value);
    const problem = this.problem;
    if (!problem && this._passesValidator(this.value)) {
      this._internals.setValidity({});
      return;
    }
    const flags: ValidityStateFlags =
      problem === 'badInput' || problem === 'valueMissing' || problem === 'rangeUnderflow' || problem === 'rangeOverflow'
        ? { [problem]: true }
        : { customError: true };
    const anchor = this._field ?? this.calendar ?? undefined;
    this._internals.setValidity(flags, this._errorText || this._texts.badInput, anchor);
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
    ripple.uiDownAction(event as RipplePoint);
    const release = () => {
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      ripple.uiUpAction();
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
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
      <paper-ripple .target=${null} .noink=${this.noink || this._blocked} aria-hidden="true"></paper-ripple>
      <paper-input
        class="field"
        part="field"
        .label=${this.label}
        .placeholder=${this.placeholder}
        .noLabelFloat=${this.noLabelFloat}
        .alwaysFloatLabel=${this.alwaysFloatLabel}
        .disabled=${this._isDisabled}
        .readonly=${this.readonly || this.noTyping}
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
    const name = this.label || this._texts.chooseDate;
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
    const field = event.currentTarget as PaperInput;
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
      this.open();
      return;
    }
    if (event.key !== 'Enter' || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if ((event.composedPath()[0] as Element).localName !== 'input') return;
    // Envío implícito, cuando el campo ya ha leído lo escrito.
    setTimeout(() => {
      const form = this.form;
      if (!form || event.defaultPrevented) return;
      const button = [...form.elements].find(
        (element): element is HTMLButtonElement | HTMLInputElement =>
          (element instanceof HTMLButtonElement && element.type === 'submit') ||
          (element instanceof HTMLInputElement && (element.type === 'submit' || element.type === 'image')),
      );
      if (button) button.click();
      else form.requestSubmit();
    });
  }

  private _onFieldClick(event: Event): void {
    if (!this.noTyping) return;
    if (event.composedPath().some((node) => node instanceof Element && node.localName === 'input')) this.open();
  }

  protected _notify(type: string, value: unknown): void {
    this.dispatchEvent(new CustomEvent(type, { detail: { value } }));
  }
}
