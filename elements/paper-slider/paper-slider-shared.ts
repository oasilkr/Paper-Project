/**
 * Lo común de `paper-slider` y `paper-slider-range`: `PaperSliderMixin`, dibujo
 * del control, globo, halo de foco y marcas.
 *
 * Estilos tomados de `@polymer/paper-slider` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt). El halo fijo no está en el original,
 * que usa una onda.
 */
import { css, type LitElement, type PropertyDeclarations, type ReactiveControllerHost } from 'lit';
import { IronControlState } from '../iron-behaviors/iron-control-state.js';
import { IronFormFieldMixin, type IronFormField } from '../iron-behaviors/iron-form-field.js';
import { reducedMotion } from '../iron-behaviors/reduced-motion.js';

/** Lo que hay que moverse, en píxeles, para que una pulsación sea un arrastre. */
export const DRAG_START = 5;
/** Lo que tarda en crecer el control al pulsar la barra. */
const EXPAND_DELAY = 60;

/** Los nombres de clase que toca poner, en una cadena. */
export const classNames = (list: ReadonlyArray<string | false>): string => list.filter(Boolean).join(' ');

/**
 * Ancho del campo editable: 50px, o lo que pidan las cifras de los extremos y
 * los decimales del paso, más las flechas del campo numérico.
 */
export function sliderInputWidth(min: number, max: number, step: number): string {
  const decimals = String(step).split('.')[1]?.length ?? 0;
  const chars = Math.max(
    ...[min, max].map((value) => String(Math.trunc(value)).length + (decimals ? decimals + 1 : 0)),
  );
  return `${Math.max(50, chars * 10 + 22)}px`;
}

/** Una entrada por marca: con `snaps`, una por escalón y como mucho `maxMarkers`. */
export function sliderMarkers(slider: {
  min: number;
  max: number;
  step: number;
  snaps: boolean;
  maxMarkers: number;
}): undefined[] {
  const steps = Math.min(Math.round((slider.max - slider.min) / slider.step), slider.maxMarkers);
  return new Array(slider.snaps && Number.isFinite(steps) && steps > 0 ? steps : 0).fill(undefined);
}

/**
 * Qué control tiene el foco y si llegó por teclado. Dice cuándo el foco pone
 * halo: con el de teclado, siempre; con `focus-halo` y sin `noink`, con
 * cualquiera.
 * (Mientras se pulsa o se arrastra, el halo lo pone el propio deslizador.)
 */
export class SliderFocus {
  private _index: number | null = null;
  private _keyboard = false;
  private _pointer = false;

  constructor(private readonly _host: ReactiveControllerHost & HTMLElement) {
    // En captura: antes de que el deslizador se dé el foco al pulsarlo.
    _host.addEventListener('pointerdown', this._onPointerDown, true);
  }

  /** Una de las bolas recibe el foco. */
  gained(index: number, control: Element): void {
    this._index = index;
    this._keyboard = !this._pointer && control.matches(':focus-visible');
    this._host.requestUpdate();
  }

  /** Lo pierde. */
  lost(): void {
    this._index = null;
    this._host.requestUpdate();
  }

  /** Quien maneja las teclas necesita ver dónde está, aunque llegara pulsando. */
  usedKeys(): void {
    if (this._keyboard) return;
    this._keyboard = true;
    this._host.requestUpdate();
  }

  /** Si la bola `index` lleva halo. */
  halo(index: number, options: { focusHalo: boolean; noink: boolean; disabled: boolean }): boolean {
    if (this._index !== index || options.disabled) return false;
    return this._keyboard || (options.focusHalo && !options.noink);
  }

  private readonly _onPointerDown = (): void => {
    this._pointer = true;
    if (this._keyboard) {
      this._keyboard = false;
      this._host.requestUpdate();
    }
    const release = () => {
      this._pointer = false;
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
  };
}

/** Lo que `PaperSliderMixin` pone en los dos deslizadores. */
export interface PaperSliderShared {
  /** Pinta una marca por escalón, hasta `max-markers`. */
  snaps: boolean;
  /** Muestra un globo con el valor mientras se pulsa. */
  pin: boolean;
  /** Añade un campo numérico por valor. */
  editable: boolean;
  /** Cuántas marcas se pintan como mucho con `snaps`. */
  maxMarkers: number;
  /** Arrastrar el dedo por la barra desplaza la página y no mueve el control; un toque, sí. */
  ignoreBarTouch: boolean;
  /** Quita el halo al pulsar y al arrastrar; con el teclado sale igual. */
  noink: boolean;
  /** Deja el halo mientras tenga el foco, también si llegó al pulsar. */
  focusHalo: boolean;
  /** El nombre con el que se envía en un formulario. */
  name: string | undefined;
  /** Deshabilita el deslizador. */
  disabled: boolean;
  /** `true` mientras se arrastra. */
  readonly dragging: boolean;

  /* Los que siguen son para los deslizadores, no para usarlos desde fuera. */
  readonly _focus: SliderFocus;
  /** Falso hasta conectarse: antes pueden faltar atributos por leer. */
  readonly _ready: boolean;
  /** Qué control está agrandado por una pulsación, o `null`. */
  readonly _expanded: number | null;
  /** Si el control va hacia el punto pulsado en la barra. */
  readonly _transiting: boolean;
  readonly _isRtl: boolean;
  /** El recorrido del control. La barra no vale: en el mínimo se acorta. */
  readonly _course: HTMLElement;
  /** Abandona una pulsación a medias (al deshabilitar o quitar el elemento). La pone cada uno. */
  _cancelGesture(): void;
  _applyDisabled(): void;
  _setDragging(value: boolean): void;
  _setExpanded(index: number | null): void;
  /** Lo mismo, cuando el control ya va de camino al punto pulsado. */
  _expandSoon(index: number): void;
  _setTransiting(value: boolean): void;
  readonly _onTransitionEnd: (event: TransitionEvent) => void;
  /** El valor, sin ajustar, del punto del recorrido que está en `x`; `null` si no ocupa sitio. */
  _valueAt(x: number): number | null;
  /** Adónde lleva la tecla un control que está en `value`, y la da por atendida; `null` si no es suya. */
  _keyTarget(event: KeyboardEvent, value: number): number | null;
  /** Aviso con `detail.value`, que no burbujea. */
  _emit(type: string, value: unknown): void;
  /** Aviso como los nativos: burbujea y sale de los shadow roots. */
  _fire(type: string): void;
}

// Las mezclas de TypeScript exigen este constructor. Abstracto: también valen
// las bases abstractas.
type Constructor<T> = abstract new (...args: any[]) => T;

/** Lo que la mezcla espera de su base o de quien la usa. */
declare class SliderBase extends LitElement {
  min: number;
  max: number;
  step: number;
}

/**
 * Lo que los dos deslizadores hacen igual: sus atributos comunes, deshabilitar,
 * los estados de una pulsación y las teclas. Cada uno pone sus valores y sus
 * gestos, que con uno y con dos controles son distintos.
 */
export function PaperSliderMixin<T extends Constructor<LitElement>>(
  Base: T,
): T & Constructor<IronFormField & PaperSliderShared> {
  class SharedSlider extends IronFormFieldMixin(Base as unknown as typeof SliderBase) implements PaperSliderShared {
    /** El arrastre que empieza aquí es suyo: no desliza la fila que lo contenga. */
    static readonly keepsOwnDrag: boolean = true;

    static override properties: PropertyDeclarations = {
      snaps: { type: Boolean },
      pin: { type: Boolean, reflect: true },
      editable: { type: Boolean, reflect: true },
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

    private readonly _control = new IronControlState(this);
    readonly _focus = new SliderFocus(this);
    _ready = false;
    _expanded: number | null = null;
    _transiting = false;
    private _dragging = false;
    private _disabled = false;
    private _expandTimer: ReturnType<typeof setTimeout> | undefined;

    constructor() {
      super();
      this.snaps = false;
      this.pin = false;
      this.editable = false;
      this.maxMarkers = 0;
      this.ignoreBarTouch = false;
      this.noink = false;
      this.focusHalo = false;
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

    get dragging(): boolean {
      return this._dragging;
    }

    override connectedCallback(): void {
      super.connectedCallback();
      this._ready = true;
    }

    override disconnectedCallback(): void {
      super.disconnectedCallback();
      this._cancelGesture();
    }

    override formDisabledCallback(disabled: boolean): void {
      super.formDisabledCallback(disabled);
      this._applyDisabled();
    }

    get _isRtl(): boolean {
      return getComputedStyle(this).direction === 'rtl';
    }

    get _course(): HTMLElement {
      return this.renderRoot.querySelector<HTMLElement>('#sliderContainer')!;
    }

    _cancelGesture(): void {}

    _applyDisabled(): void {
      if (this._isDisabled) this._cancelGesture();
      // Antes de conectarse aún no tiene el `tabindex` que habrá que devolver.
      if (this._ready) this._control.applyDisabled(this._isDisabled);
    }

    _setDragging(value: boolean): void {
      if (value === this._dragging) return;
      this._dragging = value;
      this.requestUpdate();
      this._emit('dragging-changed', value);
    }

    _setExpanded(index: number | null): void {
      clearTimeout(this._expandTimer);
      if (index === this._expanded) return;
      this._expanded = index;
      this.requestUpdate();
    }

    _expandSoon(index: number): void {
      this._expandTimer = setTimeout(() => this._setExpanded(index), EXPAND_DELAY);
    }

    _setTransiting(value: boolean): void {
      // Con menos movimiento va de golpe: no habrá `transitionend` que lo quite.
      if (value === this._transiting || (value && reducedMotion())) return;
      this._transiting = value;
      this.requestUpdate();
    }

    readonly _onTransitionEnd = (event: TransitionEvent): void => {
      if (event.target === event.currentTarget && event.propertyName === 'left') this._setTransiting(false);
    };

    _valueAt(x: number): number | null {
      const box = this._course.getBoundingClientRect();
      if (!box.width) return null;
      const part = (x - box.left) / box.width;
      return this.min + (this.max - this.min) * (this._isRtl ? 1 - part : part);
    }

    _keyTarget(event: KeyboardEvent, value: number): number | null {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return null;
      // Sin escalones, una centésima del intervalo, como un `input` nativo.
      const step = this.step || (this.max - this.min) / 100;
      const sideways = this._isRtl ? -step : step;
      const targets: Record<string, number> = {
        ArrowLeft: value - sideways,
        ArrowRight: value + sideways,
        ArrowDown: value - step,
        PageDown: value - step,
        ArrowUp: value + step,
        PageUp: value + step,
        Home: this.min,
        End: this.max,
      };
      const target = targets[event.key];
      if (target === undefined || this._isDisabled) return null;
      event.preventDefault();
      // Dentro de una lista o de unas pestañas, estas teclas son del deslizador.
      event.stopPropagation();
      this._focus.usedKeys();
      return target;
    }

    _emit(type: string, value: unknown): void {
      this.dispatchEvent(new CustomEvent(type, { detail: { value } }));
    }

    _fire(type: string): void {
      this.dispatchEvent(new Event(type, { bubbles: true, composed: true }));
    }
  }

  return SharedSlider as unknown as T & Constructor<IronFormField & PaperSliderShared>;
}

export const paperSliderStyles = css`
  :host {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 200px;
    cursor: default;
    user-select: none;
    -webkit-user-select: none;
    -webkit-tap-highlight-color: transparent;
    --calculated-paper-slider-height: var(--paper-slider-height, 2px);
    padding-block: var(--paper-slider-vertical-room, 0px);
  }

  /*
   * Donde lo que sobresale se recorta (un desplegable, una zona desplazable),
   * quien contiene reserva aquí el sitio del globo (añadido propio).
   */
  :host([pin]) {
    padding-top: var(--paper-slider-pin-room, var(--paper-slider-vertical-room, 0px));
  }

  :host([hidden]) {
    display: none !important;
  }

  :host(:focus) {
    outline: none;
  }

  #sliderContainer {
    position: relative;
    width: 100%;
    height: calc(30px + var(--calculated-paper-slider-height));
    margin-left: calc(15px + var(--calculated-paper-slider-height) / 2);
    margin-right: calc(15px + var(--calculated-paper-slider-height) / 2);
  }

  :host(:dir(rtl)) #sliderContainer {
    transform: scaleX(-1);
  }

  #sliderContainer.editable {
    margin-top: 12px;
    margin-bottom: 12px;
  }

  #sliderContainer.disabled {
    pointer-events: none;
  }

  #sliderBar {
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
  paper-progress {
    --paper-progress-height: var(--calculated-paper-slider-height);
    --paper-progress-container-color: var(--paper-slider-container-color, var(--paper-grey-400, light-dark(#bdbdbd, #757575)));
    --paper-progress-active-color: var(--paper-slider-active-color, var(--paper-indigo-500, light-dark(#3f51b5, #9fa8da)));
    --paper-progress-disabled-active-color: var(--paper-slider-disabled-active-color, var(--paper-grey-400, light-dark(#bdbdbd, #757575)));
  }

  .focused paper-progress {
    --paper-progress-container-color: var(--paper-slider-container-color, var(--paper-grey-500, #9e9e9e));
  }

  .slider-markers {
    position: absolute;
    top: 15px;
    right: -1px;
    left: 0;
    display: flex;
    box-sizing: border-box;
    height: var(--calculated-paper-slider-height);
    pointer-events: none;
  }

  .slider-marker {
    flex: 1 1 0.000000001px;
  }

  .slider-markers::after,
  .slider-marker::after {
    content: '';
    display: block;
    width: 2px;
    height: var(--calculated-paper-slider-height);
    margin-left: -1px;
    border-radius: 50%;
    background-color: var(--paper-slider-markers-color, #000);
  }

  .slider-knob {
    position: absolute;
    top: 0;
    left: 0;
    /* Contexto propio, para que el halo quede detrás de la bola. */
    z-index: 0;
    width: calc(30px + var(--calculated-paper-slider-height));
    height: calc(30px + var(--calculated-paper-slider-height));
    margin-left: calc(-15px - var(--calculated-paper-slider-height) / 2);
    outline: none;
    touch-action: none;
  }

  .transiting > .slider-knob {
    transition: left 0.08s ease;
  }

  .slider-knob.dragging {
    transition: none;
  }

  .snaps > .slider-knob.dragging {
    transition: left 0.08s ease;
  }

  /* Halo de foco. */
  .slider-knob::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: 50%;
    background-color: var(
      --paper-slider-halo-color,
      color-mix(in srgb, var(--paper-slider-knob-color, var(--paper-indigo-500, light-dark(#3f51b5, #9fa8da))) 25%, transparent)
    );
    transform: scale(0);
    transition: transform 0.18s ease;
  }

  .slider-knob.ring::before {
    background-color: var(
      --paper-slider-halo-color,
      color-mix(in srgb, var(--paper-grey-600, light-dark(#757575, #bdbdbd)) 25%, transparent)
    );
  }

  .slider-knob.halo::before {
    transform: scale(1);
  }

  .slider-knob-inner {
    box-sizing: border-box;
    width: calc(100% - 20px);
    height: calc(100% - 20px);
    margin: 10px;
    border: 2px solid var(--paper-slider-knob-color, var(--paper-indigo-500, light-dark(#3f51b5, #9fa8da)));
    border-radius: 50%;
    background-color: var(--paper-slider-knob-color, var(--paper-indigo-500, light-dark(#3f51b5, #9fa8da)));
    transition-property: transform, background-color, border;
    transition-duration: 0.18s;
    transition-timing-function: ease;
  }

  :not(.pin) > .slider-knob.expand > .slider-knob-inner {
    transform: scale(1.5);
  }

  .slider-knob.ring > .slider-knob-inner {
    border: 2px solid var(--paper-slider-knob-start-border-color, var(--paper-grey-400, light-dark(#bdbdbd, #757575)));
    background-color: var(--paper-slider-knob-start-color, transparent);
  }

  .slider-knob.ring.halo > .slider-knob-inner {
    border-color: var(--paper-slider-knob-start-border-color, var(--paper-grey-600, light-dark(#757575, #bdbdbd)));
  }

  /* Globo con el valor. */
  .slider-knob-inner::before {
    background-color: var(--paper-slider-pin-color, var(--paper-indigo-500, light-dark(#3f51b5, #9fa8da)));
  }

  .pin > .slider-knob > .slider-knob-inner::before {
    content: '';
    position: absolute;
    top: 0;
    left: 50%;
    width: 26px;
    height: 26px;
    margin-left: -13px;
    border-radius: 50% 50% 50% 0;
    transform: rotate(-45deg) scale(0) translate(0);
  }

  .slider-knob-inner::before,
  .slider-knob-inner::after {
    transition:
      transform 0.18s ease,
      background-color 0.18s ease;
  }

  .pin > .slider-knob.ring > .slider-knob-inner::before {
    background-color: var(--paper-slider-pin-start-color, var(--paper-grey-400, light-dark(#bdbdbd, #757575)));
  }

  .pin > .slider-knob.expand > .slider-knob-inner::before {
    transform: rotate(-45deg) scale(1) translate(17px, -17px);
  }

  .pin > .slider-knob > .slider-knob-inner::after {
    content: attr(value);
    position: absolute;
    top: 0;
    left: 50%;
    width: 32px;
    height: 26px;
    margin-left: -16px;
    text-align: center;
    /* Todo fijo: la altura de línea de una fila bajaba el número en el globo. */
    font-size: 10px;
    font-style: normal;
    line-height: 12px;
    letter-spacing: normal;
    white-space: nowrap;
    color: var(--paper-slider-font-color, light-dark(#fff, #212121));
    transform: scale(0) translate(0);
  }

  .pin > .slider-knob.expand > .slider-knob-inner::after {
    transform: scale(1) translate(0, -17px);
  }

  /* Volteado el deslizador, el número se vuelve a voltear para leerse. */
  :host(:dir(rtl)) .pin > .slider-knob > .slider-knob-inner::after {
    scale: -1 1;
  }

  .disabled > .slider-knob > .slider-knob-inner {
    border: 2px solid var(--paper-slider-disabled-knob-color, var(--paper-grey-400, light-dark(#bdbdbd, #757575)));
    background-color: var(--paper-slider-disabled-knob-color, var(--paper-grey-400, light-dark(#bdbdbd, #757575)));
    transform: scale3d(0.75, 0.75, 1);
  }

  .disabled > .slider-knob.ring > .slider-knob-inner {
    border: 2px solid var(--paper-slider-knob-start-border-color, var(--paper-grey-400, light-dark(#bdbdbd, #757575)));
    background-color: var(--paper-slider-knob-start-color, transparent);
  }

  .slider-input {
    /* No encoge: encogido corta los números de tres cifras. */
    flex: none;
    width: 50px;
    overflow: hidden;
  }

  .slider-input::part(input) {
    text-align: center;
  }

  @media (prefers-reduced-motion: reduce) {
    .slider-knob,
    .slider-knob::before,
    .ring > .bar-container {
      transition: none !important;
    }

    .slider-knob-inner,
    .slider-knob-inner::before,
    .slider-knob-inner::after {
      transition-property: background-color, border-color;
    }
  }

  @media (forced-colors: active) {
    .slider-knob > .slider-knob-inner {
      border-color: Highlight;
      background-color: Highlight;
    }

    .slider-knob.ring > .slider-knob-inner,
    .slider-knob.ring.halo > .slider-knob-inner {
      border-color: CanvasText;
      background-color: Canvas;
    }

    .disabled > .slider-knob > .slider-knob-inner {
      border-color: GrayText;
      background-color: GrayText;
    }

    .disabled > .slider-knob.ring > .slider-knob-inner {
      border-color: GrayText;
      background-color: Canvas;
    }

    .slider-markers::after,
    .slider-marker::after {
      background-color: CanvasText;
    }

    .slider-knob::before {
      background: none !important;
    }

    .slider-knob.halo::before {
      outline: 2px solid Highlight;
    }

    /* El globo y su número. */
    .pin > .slider-knob > .slider-knob-inner {
      forced-color-adjust: none;
    }

    .pin > .slider-knob > .slider-knob-inner::before,
    .pin > .slider-knob.ring > .slider-knob-inner::before {
      background-color: Highlight;
    }

    .pin > .slider-knob > .slider-knob-inner::after {
      color: HighlightText;
    }
  }
`;
