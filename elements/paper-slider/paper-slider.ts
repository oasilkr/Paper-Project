/**
 * `paper-slider` sobre Lit.
 *
 * Comportamiento y estilos tomados de `@polymer/paper-slider` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { helperSlot, helperSlotStyles } from '../iron-behaviors/helper-slot.js';
import { IronControlState } from '../iron-behaviors/iron-control-state.js';
import { IronRangeElement } from '../iron-range-behavior/iron-range-behavior.js';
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

interface Gesture {
  x: number;
  y: number;
  /** Valor antes de la pulsación, para saber si hubo cambio. */
  before: number;
  /** Con el dedo sobre la barra y `ignore-bar-touch`, solo vale un toque. */
  tapOnly: boolean;
  moved: boolean;
  /** Ancho de la barra y posición de partida, ya arrastrando. */
  track?: { width: number; from: number };
}

/**
 * Deslizador para elegir un valor entre `min` y `max`.
 *
 * Atributos: `value`, `min`, `max`, `step` (ver `IronRangeElement`),
 * `secondary-progress`, `snaps` (con marcas, hasta `max-markers`), `editable`
 * (campo numérico al lado), `ignore-bar-touch` (arrastrar el dedo por la barra
 * no mueve el control; un toque sí), `disabled`, `name`. De solo lectura:
 * `immediateValue`, `dragging`, `expand`, `transiting`, `markers`, `ratio`.
 *
 * El halo sale mientras se pulsa o se arrastra, con ratón o con el dedo, y con
 * el foco de teclado. Opcionales: `focus-halo` lo deja también con el foco
 * llegado al pulsar (tras soltar); `noink` lo quita del todo; `pin` muestra un
 * globo con el valor mientras se pulsa.
 *
 * Teclado: flechas, Re Pág y Av Pág suben o bajan un escalón; Inicio y Fin van
 * a los extremos. De derecha a izquierda, propio o heredado, el deslizador se
 * voltea y las flechas laterales con él.
 *
 * Eventos: `change` (el usuario cambió el valor: al soltar, con una tecla o en
 * el campo; como un `input` nativo de tipo `range`), `value-change`,
 * `immediate-value-change` (mientras se arrastra); `value-changed`,
 * `immediate-value-changed`, `dragging-changed` y `secondary-progress-changed`
 * (`detail.value`, no burbujean).
 *
 * En un `<form>` envía su valor con `name` y vuelve al inicial al restaurar.
 * Conviene darle un `aria-label`.
 *
 * Variables: `--paper-slider-height` (2px), `--paper-slider-vertical-room` y
 * `--paper-slider-pin-room` (relleno arriba y abajo, y arriba con `pin`; los
 * ponen los desplegables, que recortan), `--paper-slider-container-color`,
 * `--paper-slider-bar-color`, `--paper-slider-active-color`,
 * `--paper-slider-secondary-color`, `--paper-slider-knob-color`,
 * `--paper-slider-knob-start-color`, `--paper-slider-knob-start-border-color`,
 * `--paper-slider-disabled-knob-color`, `--paper-slider-disabled-active-color`,
 * `--paper-slider-disabled-secondary-color`, `--paper-slider-pin-color`,
 * `--paper-slider-pin-start-color`, `--paper-slider-font-color`,
 * `--paper-slider-markers-color`, `--paper-slider-halo-color`.
 *
 * Partes: `bar`, `knob`, `input` (el campo) e `input-field` (su `input`).
 */
export class PaperSlider extends IronRangeElement {
  static formAssociated = true;
  /** El arrastre que empieza aquí es suyo: no desliza la fila que lo contenga. */
  static readonly keepsOwnDrag: boolean = true;

  static override styles = [
    helperSlotStyles,
    paperSliderStyles,
    css`
      /* El campo no encoge (50px): se ensancha para que la barra mida lo mismo. */
      :host([editable]) {
        width: 216px;
      }

      .bar-container {
        position: absolute;
        inset: 0;
        overflow: hidden;
      }

      .ring > .bar-container {
        left: calc(5px + var(--calculated-paper-slider-height) / 2);
        transition: left 0.18s ease;
      }

      .ring.expand.dragging > .bar-container {
        transition: none;
      }

      .ring.expand:not(.pin) > .bar-container {
        left: calc(8px + var(--calculated-paper-slider-height) / 2);
      }

      /*
       * Los colores del progreso se ponen aquí y no en el anfitrión, para que
       * quien lo envuelva (una barra) no los cambie por su cuenta.
       */
      #sliderBar {
        width: 100%;
        padding: 15px 0;
        touch-action: none;
        background-color: var(--paper-slider-bar-color, transparent);
        --paper-progress-height: var(--calculated-paper-slider-height);
        --paper-progress-container-color: var(--paper-slider-container-color, var(--paper-grey-400, #bdbdbd));
        --paper-progress-active-color: var(--paper-slider-active-color, var(--paper-indigo-500, #3f51b5));
        --paper-progress-secondary-color: var(--paper-slider-secondary-color, var(--paper-indigo-200, #9fa8da));
        --paper-progress-disabled-active-color: var(--paper-slider-disabled-active-color, var(--paper-grey-400, #bdbdbd));
        --paper-progress-disabled-secondary-color: var(
          --paper-slider-disabled-secondary-color,
          var(--paper-grey-400, #bdbdbd)
        );
      }

      .focused #sliderBar {
        --paper-progress-container-color: var(--paper-slider-container-color, var(--paper-grey-500, #9e9e9e));
      }

      #sliderBar.touch-scrolls {
        touch-action: auto;
      }
    `,
  ];

  static override properties: PropertyDeclarations = {
    snaps: { type: Boolean },
    pin: { type: Boolean, reflect: true },
    editable: { type: Boolean, reflect: true },
    secondaryProgress: { type: Number, attribute: 'secondary-progress', noAccessor: true },
    maxMarkers: { type: Number, attribute: 'max-markers' },
    ignoreBarTouch: { type: Boolean, attribute: 'ignore-bar-touch' },
    noink: { type: Boolean },
    focusHalo: { type: Boolean, attribute: 'focus-halo' },
    name: { type: String, reflect: true },
    disabled: { type: Boolean, noAccessor: true },
  };

  declare snaps: boolean;
  declare pin: boolean;
  declare editable: boolean;
  declare maxMarkers: number;
  declare ignoreBarTouch: boolean;
  declare noink: boolean;
  declare focusHalo: boolean;
  declare name: string | undefined;

  private readonly _internals: ElementInternals;
  private readonly _control = new IronControlState(this);
  private _disabled = false;
  private _formDisabled = false;
  private _secondary = 0;
  private _immediate = 0;
  private _expand = false;
  private _dragging = false;
  private _transiting = false;
  private _gesture: Gesture | null = null;
  private _unfollow: (() => void) | undefined;
  private _expandTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly _focus = new SliderFocus(this);
  private _defaultValue: number | undefined;

  constructor() {
    super();
    this._internals = this.attachInternals();
    this.snaps = false;
    this.pin = false;
    this.editable = false;
    this.maxMarkers = 0;
    this.ignoreBarTouch = false;
    this.noink = false;
    this.focusHalo = false;
    this.addEventListener('value-changed', (event) => {
      if (event.composedPath()[0] === this) this._fire('value-change');
    });
    this.addEventListener('keydown', this._onKeyDown);
    // Solo el foco propio: el del campo numérico no pone halo.
    this.addEventListener('focus', (event) => {
      if (event.composedPath()[0] === this) this._focus.gained(0, this);
    });
    this.addEventListener('blur', () => this._focus.lost());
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

  /** Valor mientras se arrastra; fuera de un arrastre, igual que `value`. */
  get immediateValue(): number {
    return this._immediate;
  }

  get secondaryProgress(): number {
    return this._secondary;
  }

  set secondaryProgress(value: number) {
    this._setSecondary(this._rangeReady ? value : Number(value), this._rangeReady);
  }

  /** `true` mientras se arrastra. */
  get dragging(): boolean {
    return this._dragging;
  }

  /** `true` mientras el control está agrandado por una pulsación. */
  get expand(): boolean {
    return this._expand;
  }

  /** `true` mientras el control va hacia el punto pulsado en la barra. */
  get transiting(): boolean {
    return this._transiting;
  }

  /** Una entrada por marca visible. */
  get markers(): undefined[] {
    const steps = Math.min(Math.round((this.max - this.min) / this.step), this.maxMarkers);
    return new Array(this.snaps && Number.isFinite(steps) && steps > 0 ? steps : 0).fill(undefined);
  }

  get form(): HTMLFormElement | null {
    return this._internals.form;
  }

  /** Sube un escalón, sin pasar de `max`. */
  increment(): void {
    this.value = this._clampValue(this.value + this.step);
  }

  /** Baja un escalón, sin pasar de `min`. */
  decrement(): void {
    this.value = this._clampValue(this.value - this.step);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) this.setAttribute('role', 'slider');
    if (!this.hasAttribute('tabindex')) this.setAttribute('tabindex', '0');
    this._defaultValue ??= this.value;
    this._applyDisabled();
    this._syncForm();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._cancelGesture();
  }

  formResetCallback(): void {
    this.value = this._defaultValue ?? this.min;
  }

  formDisabledCallback(disabled: boolean): void {
    this._formDisabled = disabled;
    this._applyDisabled();
    this.requestUpdate();
  }

  formStateRestoreCallback(state: unknown): void {
    if (typeof state === 'string') this.value = Number(state);
  }

  protected override _rangeChanged(): void {
    this._setSecondary(this._secondary, true);
    this._setImmediate(this.value);
    this._syncForm();
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.setAttribute('aria-valuemin', String(this.min));
    this.setAttribute('aria-valuemax', String(this.max));
    this.setAttribute('aria-valuenow', String(this.value));
  }

  override render() {
    const disabled = this._isDisabled;
    const immediate = this._immediate;
    const ring = immediate <= this.min;
    const focused = this._focus.halo(0, { focusHalo: this.focusHalo, noink: this.noink, disabled });
    // Pulsando o arrastrando también, aunque el foco no ponga halo.
    const halo = focused || (!this.noink && !disabled && (this._expand || this._dragging));
    const names = (list: Array<string | false>) => list.filter(Boolean).join(' ');
    const classes = names([
      disabled && 'disabled',
      this.pin && 'pin',
      this.snaps && 'snaps',
      ring && 'ring',
      this._expand && 'expand',
      this._dragging && 'dragging',
      this._transiting && 'transiting',
      this.editable && 'editable',
      focused && 'focused',
    ]);
    const knob = names([
      'slider-knob',
      ring && 'ring',
      this._expand && 'expand',
      this._dragging && 'dragging',
      halo && 'halo',
    ]);
    const markers = this.markers;

    // `min`, `max` y `step` van antes que `value`: lo ajustan al asignarse.
    return html`<div id="sliderContainer" class=${classes}>
        <div class="bar-container">
          <paper-progress
            id="sliderBar"
            part="bar"
            class=${this.ignoreBarTouch ? 'touch-scrolls' : ''}
            aria-hidden="true"
            ?disabled=${disabled}
            .min=${this.min}
            .max=${this.max}
            .step=${this.step}
            .value=${immediate}
            .secondaryProgress=${this._secondary}
            @pointerdown=${this._onBarDown}
          ></paper-progress>
        </div>
        ${markers.length
          ? html`<div class="slider-markers">${markers.map(() => html`<div class="slider-marker"></div>`)}</div>`
          : nothing}
        <div
          id="sliderKnob"
          class=${knob}
          style="left: ${this._calcRatio(immediate) * 100}%"
          @pointerdown=${this._onKnobDown}
          @transitionend=${this._onTransitionEnd}
        >
          <div class="slider-knob-inner" part="knob" value=${immediate}></div>
        </div>
      </div>
      ${this.editable
        ? html`<paper-input
            id="input"
            class="slider-input"
            style="width: ${sliderInputWidth(this.min, this.max, this.step)}"
            part="input"
            exportparts="input: input-field"
            type="number"
            no-label-float
            label=${this.getAttribute('aria-label') ?? nothing}
            step=${this.step}
            min=${this.min}
            max=${this.max}
            ?disabled=${disabled}
            .value=${String(immediate)}
            @change=${this._onInputChange}
            @keydown=${this._onInputKeyDown}
          ></paper-input>`
        : nothing}
      ${helperSlot}`;
  }

  private get _isDisabled(): boolean {
    return this._disabled || this._formDisabled;
  }

  private get _isRtl(): boolean {
    return getComputedStyle(this).direction === 'rtl';
  }

  private _applyDisabled(): void {
    if (this._isDisabled) this._cancelGesture();
    // Antes de conectarse aún no tiene el `tabindex` que habrá que devolver.
    if (this._rangeReady) this._control.applyDisabled(this._isDisabled);
  }

  private _syncForm(): void {
    this._internals.setFormValue(String(this.value));
  }

  private _setSecondary(value: number, clamp: boolean): void {
    let next = value;
    if (clamp) {
      next = this._clampValue(value);
      if (Number.isNaN(next)) next = this._clampValue(this.min);
    }
    const old = this._secondary;
    if (Object.is(next, old)) return;
    this._secondary = next;
    this.requestUpdate('secondaryProgress', old);
    this._emit('secondary-progress-changed', next);
  }

  private _setImmediate(value: number): void {
    if (Object.is(value, this._immediate)) return;
    this._immediate = value;
    this.requestUpdate();
    this._emit('immediate-value-changed', value);
    if (this._dragging) this._fire('immediate-value-change');
  }

  private _setDragging(value: boolean): void {
    if (value === this._dragging) return;
    this._dragging = value;
    this.requestUpdate();
    this._emit('dragging-changed', value);
  }

  private _setExpand(value: boolean): void {
    clearTimeout(this._expandTimer);
    if (value === this._expand) return;
    this._expand = value;
    this.requestUpdate();
  }

  private _setTransiting(value: boolean): void {
    if (value === this._transiting) return;
    this._transiting = value;
    this.requestUpdate();
  }

  private _emit(type: string, value: unknown): void {
    this.dispatchEvent(new CustomEvent(type, { detail: { value } }));
  }

  private _fire(type: string): void {
    this.dispatchEvent(new Event(type, { bubbles: true, composed: true }));
  }

  /** Avisa con `change` si el usuario dejó otro valor que `before`. */
  private _commit(before: number): void {
    if (this.value !== before) this._fire('change');
  }

  /** El recorrido del control. La barra no vale: en el mínimo se acorta. */
  private get _course(): HTMLElement {
    return this.renderRoot.querySelector<HTMLElement>('#sliderContainer')!;
  }

  /** Lleva el control al punto del recorrido que está en `x`. */
  private _jumpTo(x: number): void {
    const box = this._course.getBoundingClientRect();
    if (!box.width) return;
    let part = (x - box.left) / box.width;
    if (this._isRtl) part = 1 - part;
    const previous = this.ratio;
    this._setTransiting(true);
    this.value = this._clampValue(this.min + (this.max - this.min) * part);
    // Si no se mueve no habrá `transitionend` que lo quite.
    if (this.ratio === previous) this._setTransiting(false);
  }

  private readonly _onKnobDown = (event: PointerEvent): void => {
    if (!this._startGesture(event, false)) return;
    this._setExpand(true);
  };

  private readonly _onBarDown = (event: PointerEvent): void => {
    const tapOnly = this.ignoreBarTouch && event.pointerType !== 'mouse';
    if (!this._startGesture(event, tapOnly) || tapOnly) return;
    this._jumpTo(event.clientX);
    this._expandTimer = setTimeout(() => this._setExpand(true), EXPAND_DELAY);
  };

  private _startGesture(event: PointerEvent, tapOnly: boolean): boolean {
    if (this._isDisabled || event.button !== 0 || this._gesture) return false;
    this._gesture = { x: event.clientX, y: event.clientY, before: this.value, tapOnly, moved: false };
    this._unfollow = followPointer(event, this._onPointerMove, this._onPointerEnd);
    // Con `tapOnly` el dedo puede estar desplazando la página: no se toca nada.
    if (!tapOnly) {
      // Sin seleccionar texto; el foco se toma aquí porque esto lo impide.
      event.preventDefault();
      this.focus();
    }
    return true;
  }

  private readonly _onPointerMove = (event: PointerEvent): void => {
    const gesture = this._gesture;
    if (!gesture) return;
    if (!gesture.track) {
      if (Math.abs(event.clientX - gesture.x) < DRAG_START && Math.abs(event.clientY - gesture.y) < DRAG_START) return;
      gesture.moved = true;
      if (gesture.tapOnly) return;
      const width = this._course.offsetWidth;
      gesture.track = { width, from: (this.ratio * width) / 100 };
      this._setTransiting(false);
      this._setDragging(true);
    }
    const { width, from } = gesture.track;
    if (!width) return;
    const dx = (event.clientX - gesture.x) * (this._isRtl ? -1 : 1);
    const x = Math.min(width, Math.max(0, from + dx));
    this._setImmediate(this._clampValue(this.min + ((this.max - this.min) * x) / width));
  };

  private readonly _onPointerEnd = (event: PointerEvent): void => {
    const gesture = this._gesture;
    if (!gesture) return;
    this._releaseGesture();
    if (gesture.tapOnly) {
      if (gesture.moved || event.type !== 'pointerup') return;
      this.focus();
      this._jumpTo(gesture.x);
    } else if (gesture.track) {
      const chosen = this._immediate;
      this._setDragging(false);
      this.value = chosen;
    }
    this._commit(gesture.before);
  };

  private _releaseGesture(): void {
    this._unfollow?.();
    this._gesture = null;
    this._setExpand(false);
  }

  /** Abandona una pulsación a medias (al deshabilitar o quitar el elemento). */
  private _cancelGesture(): void {
    if (!this._gesture) return;
    this._releaseGesture();
    this._setDragging(false);
    this._setImmediate(this.value);
  }

  private readonly _onTransitionEnd = (event: TransitionEvent): void => {
    if (event.target === event.currentTarget && event.propertyName === 'left') this._setTransiting(false);
  };

  private readonly _onKeyDown = (event: KeyboardEvent): void => {
    if (event.composedPath()[0] !== this || event.defaultPrevented) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const side = this._isRtl ? -1 : 1;
    const moves: Record<string, () => void> = {
      ArrowLeft: () => (side > 0 ? this.decrement() : this.increment()),
      ArrowRight: () => (side > 0 ? this.increment() : this.decrement()),
      ArrowDown: () => this.decrement(),
      PageDown: () => this.decrement(),
      ArrowUp: () => this.increment(),
      PageUp: () => this.increment(),
      Home: () => (this.value = this.min),
      End: () => (this.value = this.max),
    };
    const move = moves[event.key];
    if (!move || this._isDisabled) return;
    event.preventDefault();
    // Dentro de una lista o de unas pestañas, estas teclas son del deslizador.
    event.stopPropagation();
    this._focus.usedKeys();
    const before = this.value;
    move();
    this._commit(before);
  };

  private readonly _onInputChange = (event: Event): void => {
    event.stopPropagation();
    const input = event.currentTarget as PaperInput;
    const before = this.value;
    const typed = parseFloat(input.value);
    if (!Number.isNaN(typed)) this.value = this._clampValue(typed);
    // Lo escrito fuera del intervalo, o vacío, vuelve a mostrar el valor.
    input.value = String(this.value);
    this._commit(before);
  };

  private readonly _onInputKeyDown = (event: Event): void => event.stopPropagation();
}

if (!customElements.get('paper-slider')) customElements.define('paper-slider', PaperSlider);

declare global {
  interface HTMLElementTagNameMap {
    'paper-slider': PaperSlider;
  }
}
