/**
 * `paper-slider` sobre Lit.
 *
 * Comportamiento y estilos tomados de `@polymer/paper-slider` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { followPointer } from '../iron-behaviors/composition.js';
import { helperSlot, helperSlotStyles } from '../iron-behaviors/helper-slot.js';
import type { IronFormField } from '../iron-behaviors/iron-form-field.js';
import { IronRangeElement } from '../iron-range-behavior/iron-range-behavior.js';
import '../paper-input/paper-input.js';
import type { PaperInput } from '../paper-input/paper-input.js';
import '../paper-progress/paper-progress.js';
import {
  DRAG_START,
  PaperSliderMixin,
  classNames,
  paperSliderStyles,
  sliderInputWidth,
  sliderMarkers,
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
 * El halo sale mientras se pulsa o se arrastra, con ratón o con el dedo, y con
 * el foco de teclado.
 *
 * Teclado: flechas, Re Pág y Av Pág suben o bajan un escalón (con `step="0"`,
 * una centésima del intervalo); Inicio y Fin van a los extremos. De derecha a
 * izquierda, propio o heredado, el deslizador se voltea y las flechas laterales
 * con él.
 *
 * Eventos: `change` (el usuario cambió el valor: al soltar, con una tecla o en
 * el campo, como un `input` nativo de tipo `range`), `value-change` (cambió
 * `value`, también por código), `immediate-value-change` (cambió
 * `immediateValue` mientras se arrastra), `value-changed` (cambió `value`; no
 * burbujea), `immediate-value-changed` (cambió `immediateValue`, arrastrando o
 * no; no burbujea), `dragging-changed` (empieza o acaba un arrastre; no
 * burbujea) y `secondary-progress-changed` (cambió `secondaryProgress`; no
 * burbujea).
 *
 * En un `<form>` envía su valor con `name` y vuelve al inicial al restaurar.
 * Conviene darle un `aria-label`. Con `editable` son dos paradas de Tab, la bola
 * y el campo, con ese mismo nombre.
 *
 * Variables: `--paper-slider-height` (el grosor de la barra),
 * `--paper-slider-vertical-room` (relleno arriba y abajo; lo ponen los
 * desplegables, que recortan), `--paper-slider-pin-room` (relleno arriba con
 * `pin`, para el globo; lo ponen los desplegables),
 * `--paper-slider-container-color` (el color de la barra sin recorrer),
 * `--paper-slider-bar-color` (el fondo de la zona de la barra),
 * `--paper-slider-active-color` (el color de lo recorrido),
 * `--paper-slider-secondary-color` (el color del avance secundario),
 * `--paper-slider-knob-color` (el color de la bola),
 * `--paper-slider-knob-start-color` (el relleno de la bola en el mínimo),
 * `--paper-slider-knob-start-border-color` (el borde de la bola en el mínimo),
 * `--paper-slider-disabled-knob-color` (el color de la bola deshabilitada),
 * `--paper-slider-disabled-active-color` (el color de lo recorrido,
 * deshabilitado), `--paper-slider-disabled-secondary-color` (el color del avance
 * secundario, deshabilitado), `--paper-slider-pin-color` (el color del globo),
 * `--paper-slider-pin-start-color` (el color del globo en el mínimo),
 * `--paper-slider-font-color` (el color del número del globo),
 * `--paper-slider-markers-color` (el color de las marcas) y
 * `--paper-slider-halo-color` (el color del halo).
 *
 * Partes: `bar` (la barra, un `paper-progress`), `knob` (la bola), `input` (el
 * campo, un `paper-input`) e `input-field` (el `input` nativo del campo).
 */
export class PaperSlider extends PaperSliderMixin(IronRangeElement) implements IronFormField {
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

      #sliderBar {
        width: 100%;
        padding: 15px 0;
        --paper-progress-secondary-color: var(--paper-slider-secondary-color, var(--paper-indigo-200, light-dark(#9fa8da, #5c6bc0)));
        --paper-progress-disabled-secondary-color: var(
          --paper-slider-disabled-secondary-color,
          var(--paper-grey-400, light-dark(#bdbdbd, #757575))
        );
      }
    `,
  ];

  static override properties: PropertyDeclarations = {
    secondaryProgress: { type: Number, attribute: 'secondary-progress', noAccessor: true },
  };

  private _secondary = 0;
  private _immediate = 0;
  private _gesture: Gesture | null = null;
  private _unfollow: (() => void) | undefined;
  private _defaultValue: number | undefined;
  /** El `role` lo pone él: el autor no trajo otro. */
  private _ownRole = false;

  constructor() {
    super();
    this.addEventListener('value-changed', (event) => {
      if (event.composedPath()[0] === this) this._fire('value-change');
    });
    this.addEventListener('keydown', this._onKeyDown);
    this.addEventListener('focus', this._onFocus);
    this.addEventListener('blur', this._onBlur);
    // Con `editable` el elemento no toma el foco: al pulsar su `<label>` se lo da a la bola.
    this.addEventListener('click', (event) => {
      if (this.editable && event.composedPath()[0] === this) this.focus();
    });
  }

  /** Valor mientras se arrastra; fuera de un arrastre, igual que `value`. */
  get immediateValue(): number {
    return this._immediate;
  }

  /** Un segundo avance en la barra, como lo ya descargado de un vídeo. */
  get secondaryProgress(): number {
    return this._secondary;
  }

  set secondaryProgress(value: number) {
    this._setSecondary(this._rangeReady ? value : Number(value), this._rangeReady);
  }

  /** `true` mientras el control está agrandado por una pulsación. */
  get expand(): boolean {
    return this._expanded !== null;
  }

  /** `true` mientras el control va hacia el punto pulsado en la barra. */
  get transiting(): boolean {
    return this._transiting;
  }

  /** Una entrada por marca visible. */
  get markers(): undefined[] {
    return sliderMarkers(this);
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
    this._ownRole ||= !this.hasAttribute('role');
    this._syncRole();
    this._defaultValue ??= this.value;
    this._applyDisabled();
    this._syncForm();
  }

  override _saveDefault(): void {
    this._defaultValue = this.value;
  }

  formResetCallback(): void {
    this.value = this._defaultValue ?? this.min;
  }

  override formStateRestoreCallback(state: unknown): void {
    if (typeof state === 'string') this.value = Number(state);
  }

  protected override _rangeChanged(): void {
    this._setSecondary(this._secondary, true);
    this._setImmediate(this.value);
    this._syncForm();
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this._syncRole();
  }

  /** Lo que recibe el foco y las teclas: la bola con `editable`; si no, el elemento. */
  private get _handle(): HTMLElement {
    return (this.editable && this.renderRoot?.querySelector<HTMLElement>('#sliderKnob')) || this;
  }

  override focus(options?: FocusOptions): void {
    const handle = this._handle;
    if (handle === this) super.focus(options);
    else if (!this._isDisabled) handle.focus(options);
  }

  /**
   * Un `slider` no puede llevar dentro otro control: hay lectores de pantalla
   * que no lo enseñan. Con `editable` es un grupo, y el `slider`, la bola.
   */
  private _syncRole(): void {
    const { editable } = this;
    if (this._ownRole) this.setAttribute('role', editable ? 'group' : 'slider');
    if (editable && this.getAttribute('tabindex') === '0') this.removeAttribute('tabindex');
    if (!editable && !this.hasAttribute('tabindex')) this.setAttribute('tabindex', '0');
    for (const name of ['min', 'max', 'now'] as const) {
      if (editable) this.removeAttribute(`aria-value${name}`);
      else this.setAttribute(`aria-value${name}`, String(name === 'now' ? this.value : this[name]));
    }
  }

  override render() {
    const disabled = this._isDisabled;
    const immediate = this._immediate;
    const ring = immediate <= this.min;
    const focused = this._focus.halo(0, { focusHalo: this.focusHalo, noink: this.noink, disabled });
    // Pulsando o arrastrando también, aunque el foco no ponga halo.
    const halo = focused || (!this.noink && !disabled && (this.expand || this.dragging));
    const classes = classNames([
      disabled && 'disabled',
      this.pin && 'pin',
      this.snaps && 'snaps',
      ring && 'ring',
      this.expand && 'expand',
      this.dragging && 'dragging',
      this._transiting && 'transiting',
      this.editable && 'editable',
      focused && 'focused',
    ]);
    const knob = classNames([
      'slider-knob',
      ring && 'ring',
      this.expand && 'expand',
      this.dragging && 'dragging',
      halo && 'halo',
    ]);
    const markers = this.markers;
    /** Lo que con `editable` dice la bola, y si no, el elemento. */
    const own = <T>(value: T) => (this.editable ? value : nothing);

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
          role=${own('slider')}
          tabindex=${own(disabled ? '-1' : '0')}
          aria-label=${own(this._pageName || nothing)}
          aria-valuemin=${own(this.min)}
          aria-valuemax=${own(this.max)}
          aria-valuenow=${own(this.value)}
          aria-disabled=${own(disabled ? 'true' : nothing)}
          style="left: ${this._calcRatio(immediate) * 100}%"
          @focus=${this._onFocus}
          @blur=${this._onBlur}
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
            aria-label=${this._pageName || nothing}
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

  override _syncForm(): void {
    this._internals.setFormValue(String(this.value));
    this._setValidity(null);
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
    if (this.dragging) this._fire('immediate-value-change');
  }

  /** Avisa con `change` si el usuario dejó otro valor que `before`. */
  private _commit(before: number): void {
    if (this.value !== before) this._fire('change');
  }

  /** Lleva el control al punto del recorrido que está en `x`. */
  private _jumpTo(x: number): void {
    const value = this._valueAt(x);
    if (value === null) return;
    const previous = this.ratio;
    this._setTransiting(true);
    this.value = this._clampValue(value);
    // Si no se mueve no habrá `transitionend` que lo quite.
    if (this.ratio === previous) this._setTransiting(false);
  }

  private readonly _onKnobDown = (event: PointerEvent): void => {
    if (this._startGesture(event, false)) this._setExpanded(0);
  };

  private readonly _onBarDown = (event: PointerEvent): void => {
    const tapOnly = this.ignoreBarTouch && event.pointerType !== 'mouse';
    if (!this._startGesture(event, tapOnly) || tapOnly) return;
    this._jumpTo(event.clientX);
    this._expandSoon(0);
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
    this._setExpanded(null);
  }

  override _cancelGesture(): void {
    if (!this._gesture) return;
    this._releaseGesture();
    this._setDragging(false);
    this._setImmediate(this.value);
  }

  /** Solo el foco del control: el del campo numérico no pone halo. */
  private readonly _onFocus = (event: Event): void => {
    const handle = this._handle;
    if (event.composedPath()[0] === handle) this._focus.gained(0, handle);
  };

  private readonly _onBlur = (): void => this._focus.lost();

  private readonly _onKeyDown = (event: KeyboardEvent): void => {
    // Lo que se escribe en el campo no es para el control.
    if (event.composedPath()[0] !== this._handle) return;
    const before = this.value;
    const target = this._keyTarget(event, before);
    if (target === null) return;
    this.value = this._clampValue(target);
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
