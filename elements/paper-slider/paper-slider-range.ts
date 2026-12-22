/**
 * `paper-slider-range`: deslizador doble, para elegir un tramo. No está en
 * Polymer; es de la familia de `paper-slider` y comparte su aspecto.
 */
import { LitElement, css, html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { helperSlot, helperSlotStyles } from '../iron-behaviors/helper-slot.js';
import { IronFormFieldMixin } from '../iron-behaviors/iron-form-field.js';
import { IronControlState } from '../iron-behaviors/iron-control-state.js';
import { reducedMotion } from '../iron-behaviors/reduced-motion.js';
import { clampValue } from '../iron-range-behavior/iron-range-behavior.js';
import '../paper-input/paper-input.js';
import type { PaperInput } from '../paper-input/paper-input.js';
import '../paper-progress/paper-progress.js';
import {
  DRAG_START,
  EXPAND_DELAY,
  SliderFocus,
  followPointer,
  paperSliderStyles,
  sliderInputWidth,
} from './paper-slider-shared.js';

/** Inicio y fin del tramo. */
export type PaperSliderPair = [number, number];

/** Cuál de los dos controles: 0, el del inicio; 1, el del fin. */
type Side = 0 | 1;

const SIDES: readonly Side[] = [0, 1];

interface Gesture {
  x: number;
  y: number;
  before: PaperSliderPair;
  tapOnly: boolean;
  moved: boolean;
  /** Control que se mueve; sin decidir si los dos estaban en el mismo punto. */
  side: Side | null;
  track?: { width: number; from: number; pair: PaperSliderPair };
}

/**
 * `<paper-slider-range value-start="20" value-end="60" aria-label="Precio">`
 *
 * Atributos: `min` (0), `max` (100), `step` (1; 0 no escalona), `value-start`
 * (`min`), `value-end` (`max`), `snaps` y `max-markers`, `editable` (un campo a
 * cada lado), `ignore-bar-touch`, `disabled`, `name`, `start-label` y
 * `end-label` (nombres de los controles y de los campos: «Desde», «Hasta»).
 * Como en `paper-slider`, el halo sale mientras se pulsa o se arrastra y con el
 * foco de teclado. Opcionales: `focus-halo` lo deja con cualquier foco, `noink`
 * lo quita del todo y `pin` muestra un globo con el valor mientras se pulsa.
 *
 * Los controles no se cruzan. Pulsar la barra mueve el más cercano. Cada
 * control es un `slider` que se tabula y se maneja con las flechas, Re Pág, Av
 * Pág, Inicio y Fin.
 *
 * Eventos: `change` (el usuario cambió el tramo), `value-change`,
 * `immediate-value-change` (mientras se arrastra); `value-start-changed`,
 * `value-end-changed` y `dragging-changed` (`detail.value`, no burbujean).
 *
 * En un `<form>`, con `name`, envía dos entradas: el inicio y el fin.
 *
 * La barra es un `paper-progress` con `value-start`, como la de `paper-slider`.
 * Usa las variables de `paper-slider`. Partes: `bar`, `active`, `knob`,
 * `start-knob`, `end-knob`, `input` e `input-field`.
 */
export class PaperSliderRange extends IronFormFieldMixin(LitElement) {
  static readonly keepsOwnDrag: boolean = true;

  static override shadowRootOptions: ShadowRootInit = { ...LitElement.shadowRootOptions, delegatesFocus: true };

  static override styles = [
    helperSlotStyles,
    paperSliderStyles,
    css`
      :host([editable]) {
        width: 300px;
      }

      #sliderBar {
        position: absolute;
        inset: 0;
        touch-action: none;
        background-color: var(--paper-slider-bar-color, transparent);
      }

      #sliderBar.touch-scrolls {
        touch-action: auto;
      }

      /*
       * Los colores del progreso se ponen aquí y no en el anfitrión, para que
       * quien lo envuelva (una barra) no los cambie por su cuenta.
       */
      #sliderBar > paper-progress {
        position: absolute;
        top: 15px;
        right: 0;
        left: 0;
        width: auto;
        --paper-progress-height: var(--calculated-paper-slider-height);
        --paper-progress-container-color: var(--paper-slider-container-color, var(--paper-grey-400, #bdbdbd));
        --paper-progress-active-color: var(--paper-slider-active-color, var(--paper-indigo-500, #3f51b5));
        --paper-progress-disabled-active-color: var(--paper-slider-disabled-active-color, var(--paper-grey-400, #bdbdbd));
        --paper-progress-transition-duration: 0.08s;
        --paper-progress-transition-timing-function: ease;
        --paper-progress-transition-delay: 0s;
      }

      .focused #sliderBar > paper-progress {
        --paper-progress-container-color: var(--paper-slider-container-color, var(--paper-grey-500, #9e9e9e));
      }
    `,
  ];

  static override properties: PropertyDeclarations = {
    min: { type: Number },
    max: { type: Number },
    step: { type: Number },
    valueStart: { type: Number, attribute: 'value-start', noAccessor: true },
    valueEnd: { type: Number, attribute: 'value-end', noAccessor: true },
    snaps: { type: Boolean },
    maxMarkers: { type: Number, attribute: 'max-markers' },
    pin: { type: Boolean, reflect: true },
    editable: { type: Boolean, reflect: true },
    ignoreBarTouch: { type: Boolean, attribute: 'ignore-bar-touch' },
    noink: { type: Boolean },
    focusHalo: { type: Boolean, attribute: 'focus-halo' },
    startLabel: { type: String, attribute: 'start-label' },
    endLabel: { type: String, attribute: 'end-label' },
    name: { type: String, reflect: true },
    disabled: { type: Boolean, noAccessor: true },
  };

  declare min: number;
  declare max: number;
  declare step: number;
  declare snaps: boolean;
  declare maxMarkers: number;
  declare pin: boolean;
  declare editable: boolean;
  declare ignoreBarTouch: boolean;
  declare noink: boolean;
  declare focusHalo: boolean;
  declare startLabel: string;
  declare endLabel: string;
  declare name: string | undefined;

  private readonly _control = new IronControlState(this);
  private readonly _focus = new SliderFocus(this);
  /** Lo pedido; sin definir, el extremo del intervalo. */
  private _asked: [number | undefined, number | undefined] = [undefined, undefined];
  private _default: [number | undefined, number | undefined] | undefined;
  private _notified: PaperSliderPair | undefined;
  private _disabled = false;
  private _ready = false;
  private _expanded: Side | null = null;
  private _dragging = false;
  private _transiting = false;
  private _gesture: Gesture | null = null;
  private _unfollow: (() => void) | undefined;
  private _expandTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    super();
    this.min = 0;
    this.max = 100;
    this.step = 1;
    this.snaps = false;
    this.maxMarkers = 0;
    this.pin = false;
    this.editable = false;
    this.ignoreBarTouch = false;
    this.noink = false;
    this.focusHalo = false;
    this.startLabel = 'Desde';
    this.endLabel = 'Hasta';
  }

  get valueStart(): number {
    return this._pair()[0];
  }

  set valueStart(value: number) {
    this._ask(0, value);
  }

  get valueEnd(): number {
    return this._pair()[1];
  }

  set valueEnd(value: number) {
    this._ask(1, value);
  }

  /** Inicio y fin mientras se arrastra; fuera de un arrastre, los elegidos. */
  get immediateValueStart(): number {
    return this._shown()[0];
  }

  get immediateValueEnd(): number {
    return this._shown()[1];
  }

  get dragging(): boolean {
    return this._dragging;
  }

  get disabled(): boolean {
    return this._disabled;
  }

  set disabled(value: boolean) {
    const next = Boolean(value);
    if (next === this._disabled) return;
    this._disabled = next;
    // Sin `reflect`: en un elemento de formulario el atributo avisa de vuelta.
    this.toggleAttribute('disabled', next);
    this._applyDisabled();
    this.requestUpdate('disabled', !next);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) this.setAttribute('role', 'group');
    // Pasa el foco a su primer control; con él, una fila de lista lo trata
    // como a cualquier otra acción (se llega con las flechas laterales).
    if (!this.hasAttribute('tabindex')) this.setAttribute('tabindex', '0');
    this._default ??= [...this._asked];
    this._ready = true;
    this._applyDisabled();
    this._sync();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._cancelGesture();
  }

  formResetCallback(): void {
    this._asked = [...(this._default ?? [undefined, undefined])];
    this._sync();
  }

  override formDisabledCallback(disabled: boolean): void {
    super.formDisabledCallback(disabled);
    this._applyDisabled();
  }

  override formStateRestoreCallback(state: unknown): void {
    if (!(state instanceof FormData) || !this.name) return;
    const [start, end] = state.getAll(this.name).map(Number);
    this._asked = [start, end];
    this._sync();
  }

  protected override willUpdate(): void {
    this._sync();
  }

  protected override updated(_changed: PropertyValues): void {
    const [start, end] = this._pair();
    // Los atributos muestran el tramo ya ajustado.
    for (const [name, value] of [['value-start', start], ['value-end', end]] as const) {
      if (this.getAttribute(name) !== String(value)) this.setAttribute(name, String(value));
    }
  }

  override render() {
    const disabled = this._isDisabled;
    const pair = this._shown();
    const focused = SIDES.map((side) =>
      this._focus.halo(side, { focusHalo: this.focusHalo, noink: this.noink, disabled }),
    );
    // Pulsando o arrastrando también, aunque el foco no ponga halo.
    const halos = SIDES.map((side) => focused[side]! || (!this.noink && !disabled && this._expanded === side));
    const names = (list: Array<string | false>) => list.filter(Boolean).join(' ');
    const classes = names([
      disabled && 'disabled',
      this.pin && 'pin',
      this.snaps && 'snaps',
      this._dragging && 'dragging',
      this._transiting && 'transiting',
      this.editable && 'editable',
      focused.includes(true) && 'focused',
    ]);
    const [from, to] = pair.map((value) => this._ratio(value) * 100) as PaperSliderPair;
    const steps = Math.min(Math.round((this.max - this.min) / this.step), this.maxMarkers);
    const markers = new Array(this.snaps && Number.isFinite(steps) && steps > 0 ? steps : 0).fill(undefined);

    return html`${this.editable ? this._renderInput(0, pair) : nothing}
      <div id="sliderContainer" class=${classes}>
        <div id="sliderBar" part="bar" class=${this.ignoreBarTouch ? 'touch-scrolls' : ''} @pointerdown=${this._onBarDown}>
          <paper-progress
            exportparts="primary: active"
            aria-hidden="true"
            class=${this._transiting ? 'transiting' : ''}
            ?disabled=${disabled}
            .min=${0}
            .max=${100}
            .step=${0}
            .valueStart=${from}
            .value=${to}
          ></paper-progress>
        </div>
        ${markers.length
          ? html`<div class="slider-markers">${markers.map(() => html`<div class="slider-marker"></div>`)}</div>`
          : nothing}
        ${SIDES.map(
          (side) => html`<div
            id="knob-${side}"
            class=${names([
              'slider-knob',
              this._expanded === side && 'expand',
              this._dragging && 'dragging',
              halos[side]! && 'halo',
            ])}
            role="slider"
            tabindex=${disabled ? '-1' : '0'}
            aria-label=${side ? this.endLabel : this.startLabel}
            aria-valuemin=${side ? pair[0] : this.min}
            aria-valuemax=${side ? this.max : pair[1]}
            aria-valuenow=${pair[side]}
            aria-disabled=${disabled ? 'true' : nothing}
            style="left: ${side ? to : from}%"
            @pointerdown=${(event: PointerEvent) => this._onKnobDown(side, event)}
            @keydown=${(event: KeyboardEvent) => this._onKeyDown(side, event)}
            @focus=${(event: Event) => this._focus.gained(side, event.currentTarget as Element)}
            @blur=${() => this._focus.lost()}
            @transitionend=${this._onTransitionEnd}
          >
            <div class="slider-knob-inner" part="knob ${side ? 'end-knob' : 'start-knob'}" value=${pair[side]}></div>
          </div>`,
        )}
      </div>
      ${this.editable ? this._renderInput(1, pair) : nothing} ${helperSlot}`;
  }

  private _renderInput(side: Side, pair: PaperSliderPair) {
    return html`<paper-input
      class="slider-input"
      style="width: ${sliderInputWidth(this.min, this.max, this.step)}"
      part="input"
      exportparts="input: input-field"
      type="number"
      no-label-float
      data-side=${side}
      label=${side ? this.endLabel : this.startLabel}
      step=${this.step}
      min=${this.min}
      max=${this.max}
      ?disabled=${this._isDisabled}
      .value=${String(pair[side])}
      @change=${(event: Event) => this._onInputChange(side, event)}
      @keydown=${(event: Event) => event.stopPropagation()}
    ></paper-input>`;
  }

  private get _isRtl(): boolean {
    return getComputedStyle(this).direction === 'rtl';
  }

  private get _course(): HTMLElement {
    return this.renderRoot.querySelector<HTMLElement>('#sliderContainer')!;
  }

  private _knob(side: Side): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>(`#knob-${side}`);
  }

  private _clamp(value: number): number {
    return clampValue(value, this.min, this.max, this.step);
  }

  private _ratio(value: number): number {
    return this.max > this.min ? (value - this.min) / (this.max - this.min) : 0;
  }

  /** El tramo ajustado y en orden, se haya pedido como se haya pedido. */
  private _pair(): PaperSliderPair {
    const [start, end] = SIDES.map((side) => {
      const value = this._clamp(this._asked[side] ?? (side ? this.max : this.min));
      return Number.isNaN(value) ? (side ? this.max : this.min) : value;
    }) as PaperSliderPair;
    return start <= end ? [start, end] : [end, start];
  }

  private _shown(): PaperSliderPair {
    return this._gesture?.track?.pair ?? this._pair();
  }

  private _ask(side: Side, value: number): void {
    const next = value === null || value === undefined ? undefined : Number(value);
    if (Object.is(next, this._asked[side])) return;
    this._asked[side] = next;
    if (this._ready) this._sync();
    this.requestUpdate();
  }

  override _syncForm(): void {
    let data: FormData | null = null;
    if (this.name) {
      data = new FormData();
      for (const value of this._pair()) data.append(this.name, String(value));
    }
    this._internals.setFormValue(data);
    this._setValidity(null);
  }

  /** Pone al día el formulario y avisa de los extremos que cambiaron. */
  private _sync(): void {
    if (!this._ready) return;
    const pair = this._pair();
    const before = this._notified;
    this._notified = pair;
    this._syncForm();
    let changed = false;
    for (const side of SIDES) {
      if (before && before[side] === pair[side]) continue;
      changed = true;
      this._emit(side ? 'value-end-changed' : 'value-start-changed', pair[side]);
    }
    if (changed) this._fire('value-change');
  }

  /** Deja el control `side` en `value`, sin cruzar al otro. */
  private _move(side: Side, value: number): void {
    const pair = this._pair();
    pair[side] = this._bounded(side, value, pair);
    this._asked = pair;
    this._sync();
    this.requestUpdate();
  }

  private _bounded(side: Side, value: number, pair: PaperSliderPair): number {
    const next = this._clamp(value);
    return side ? Math.max(next, pair[0]) : Math.min(next, pair[1]);
  }

  private _emit(type: string, value: unknown): void {
    this.dispatchEvent(new CustomEvent(type, { detail: { value } }));
  }

  private _fire(type: string): void {
    this.dispatchEvent(new Event(type, { bubbles: true, composed: true }));
  }

  private _commit(before: PaperSliderPair): void {
    const pair = this._pair();
    if (pair[0] !== before[0] || pair[1] !== before[1]) this._fire('change');
  }

  private _applyDisabled(): void {
    if (this._isDisabled) this._cancelGesture();
    if (this._ready) this._control.applyDisabled(this._isDisabled);
  }

  private _setExpanded(side: Side | null): void {
    clearTimeout(this._expandTimer);
    this._expanded = side;
    this.requestUpdate();
  }

  private _setDragging(value: boolean): void {
    if (value === this._dragging) return;
    this._dragging = value;
    this.requestUpdate();
    this._emit('dragging-changed', value);
  }

  private _setTransiting(value: boolean): void {
    // Con menos movimiento va de golpe: no habrá `transitionend` que lo quite.
    if (value === this._transiting || (value && reducedMotion())) return;
    this._transiting = value;
    this.requestUpdate();
  }

  private readonly _onTransitionEnd = (event: TransitionEvent): void => {
    if (event.target === event.currentTarget && event.propertyName === 'left') this._setTransiting(false);
  };

  /** Lleva al punto `x` el control más cercano y lo devuelve. */
  private _jumpTo(x: number): Side {
    const box = this._course.getBoundingClientRect();
    const [start, end] = this._pair();
    if (!box.width) return 0;
    let part = (x - box.left) / box.width;
    if (this._isRtl) part = 1 - part;
    const value = this._clamp(this.min + (this.max - this.min) * part);
    const side: Side = value <= start ? 0 : value >= end ? 1 : value - start <= end - value ? 0 : 1;
    if (value !== (side ? end : start)) {
      this._setTransiting(true);
      this._move(side, value);
    }
    this._knob(side)?.focus();
    return side;
  }

  private _onKnobDown(side: Side, event: PointerEvent): void {
    const [start, end] = this._pair();
    if (!this._startGesture(event, false, start === end ? null : side)) return;
    this._knob(side)?.focus();
    this._setExpanded(side);
  }

  private readonly _onBarDown = (event: PointerEvent): void => {
    const tapOnly = this.ignoreBarTouch && event.pointerType !== 'mouse';
    if (!this._startGesture(event, tapOnly, null) || tapOnly) return;
    const side = this._jumpTo(event.clientX);
    this._gesture!.side = side;
    this._expandTimer = setTimeout(() => this._setExpanded(side), EXPAND_DELAY);
  };

  private _startGesture(event: PointerEvent, tapOnly: boolean, side: Side | null): boolean {
    if (this._isDisabled || event.button !== 0 || this._gesture) return false;
    this._gesture = { x: event.clientX, y: event.clientY, before: this._pair(), tapOnly, moved: false, side };
    this._unfollow = followPointer(event, this._onPointerMove, this._onPointerEnd);
    if (!tapOnly) event.preventDefault();
    return true;
  }

  private readonly _onPointerMove = (event: PointerEvent): void => {
    const gesture = this._gesture;
    if (!gesture) return;
    const direction = this._isRtl ? -1 : 1;
    if (!gesture.track) {
      if (Math.abs(event.clientX - gesture.x) < DRAG_START && Math.abs(event.clientY - gesture.y) < DRAG_START) return;
      gesture.moved = true;
      if (gesture.tapOnly) return;
      // Con los dos en el mismo punto, decide hacia dónde se arrastra.
      if (gesture.side === null) {
        const dx = (event.clientX - gesture.x) * direction;
        if (!dx) return;
        gesture.side = dx < 0 ? 0 : 1;
        this._knob(gesture.side)?.focus();
      }
      const pair = this._pair();
      const width = this._course.offsetWidth;
      gesture.track = { width, from: this._ratio(pair[gesture.side]) * width, pair };
      this._setExpanded(gesture.side);
      this._setTransiting(false);
      this._setDragging(true);
    }
    const { width, from, pair } = gesture.track;
    const side = gesture.side!;
    if (!width) return;
    const x = Math.min(width, Math.max(0, from + (event.clientX - gesture.x) * direction));
    const next = this._bounded(side, this.min + ((this.max - this.min) * x) / width, pair);
    if (next === pair[side]) return;
    pair[side] = next;
    this.requestUpdate();
    this._fire('immediate-value-change');
  };

  private readonly _onPointerEnd = (event: PointerEvent): void => {
    const gesture = this._gesture;
    if (!gesture) return;
    this._releaseGesture();
    if (gesture.tapOnly) {
      if (gesture.moved || event.type !== 'pointerup') return;
      this._jumpTo(gesture.x);
    } else if (gesture.track) {
      this._asked = [...gesture.track.pair];
      this._setDragging(false);
      this._sync();
    }
    this._commit(gesture.before);
  };

  private _releaseGesture(): void {
    this._unfollow?.();
    this._gesture = null;
    this._setExpanded(null);
  }

  private _cancelGesture(): void {
    if (!this._gesture) return;
    this._releaseGesture();
    this._setDragging(false);
  }

  private _onKeyDown(side: Side, event: KeyboardEvent): void {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const pair = this._pair();
    const value = pair[side];
    const sideways = this._isRtl ? -this.step : this.step;
    const targets: Record<string, number> = {
      ArrowLeft: value - sideways,
      ArrowRight: value + sideways,
      ArrowDown: value - this.step,
      PageDown: value - this.step,
      ArrowUp: value + this.step,
      PageUp: value + this.step,
      Home: this.min,
      End: this.max,
    };
    const target = targets[event.key];
    if (target === undefined || this._isDisabled) return;
    event.preventDefault();
    // Dentro de una lista o de unas pestañas, estas teclas son del deslizador.
    event.stopPropagation();
    this._focus.usedKeys();
    this._move(side, target);
    this._commit(pair);
  }

  private _onInputChange(side: Side, event: Event): void {
    event.stopPropagation();
    const input = event.currentTarget as PaperInput;
    const before = this._pair();
    const typed = parseFloat(input.value);
    if (!Number.isNaN(typed)) this._move(side, typed);
    // Lo que no cabe, o vacío, vuelve a mostrar el valor.
    input.value = String(this._pair()[side]);
    this._commit(before);
  }
}

if (!customElements.get('paper-slider-range')) customElements.define('paper-slider-range', PaperSliderRange);

declare global {
  interface HTMLElementTagNameMap {
    'paper-slider-range': PaperSliderRange;
  }
}
