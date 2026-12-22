/**
 * Lo común de `paper-slider` y `paper-slider-range`: dibujo del control, globo,
 * halo de foco, marcas y seguimiento del puntero.
 *
 * Estilos tomados de `@polymer/paper-slider` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt). El halo fijo no está en el original,
 * que usa una onda.
 */
import { css, type ReactiveControllerHost } from 'lit';

/** Lo que hay que moverse, en píxeles, para que una pulsación sea un arrastre. */
export const DRAG_START = 5;
/** Lo que tarda en crecer el control al pulsar la barra. */
export const EXPAND_DELAY = 60;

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

/** Sigue el puntero de `down` hasta que se suelta o se cancela; devuelve cómo dejarlo. */
export function followPointer(
  down: PointerEvent,
  move: (event: PointerEvent) => void,
  end: (event: PointerEvent) => void,
): () => void {
  const onMove = (event: PointerEvent) => {
    if (event.pointerId === down.pointerId) move(event);
  };
  const onEnd = (event: PointerEvent) => {
    if (event.pointerId !== down.pointerId) return;
    stop();
    end(event);
  };
  const stop = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onEnd);
    window.removeEventListener('pointercancel', onEnd);
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onEnd);
  window.addEventListener('pointercancel', onEnd);
  return stop;
}

/**
 * Qué control tiene el foco y si llegó por teclado. Dice cuándo el foco pone
 * halo: con el de teclado; con `focus-halo`, con cualquiera; con `noink`, nunca.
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

  gained(index: number, control: Element): void {
    this._index = index;
    this._keyboard = !this._pointer && control.matches(':focus-visible');
    this._host.requestUpdate();
  }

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

  halo(index: number, options: { focusHalo: boolean; noink: boolean; disabled: boolean }): boolean {
    if (this._index !== index || options.noink || options.disabled) return false;
    return this._keyboard || options.focusHalo;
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
      color-mix(in srgb, var(--paper-slider-knob-color, var(--paper-indigo-500, #3f51b5)) 25%, transparent)
    );
    transform: scale(0);
    transition: transform 0.18s ease;
  }

  .slider-knob.ring::before {
    background-color: var(
      --paper-slider-halo-color,
      color-mix(in srgb, var(--paper-grey-600, #757575) 25%, transparent)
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
    border: 2px solid var(--paper-slider-knob-color, var(--paper-indigo-500, #3f51b5));
    border-radius: 50%;
    background-color: var(--paper-slider-knob-color, var(--paper-indigo-500, #3f51b5));
    transition-property: transform, background-color, border;
    transition-duration: 0.18s;
    transition-timing-function: ease;
  }

  :not(.pin) > .slider-knob.expand > .slider-knob-inner {
    transform: scale(1.5);
  }

  .slider-knob.ring > .slider-knob-inner {
    border: 2px solid var(--paper-slider-knob-start-border-color, var(--paper-grey-400, #bdbdbd));
    background-color: var(--paper-slider-knob-start-color, transparent);
  }

  .slider-knob.ring.halo > .slider-knob-inner {
    border-color: var(--paper-slider-knob-start-border-color, var(--paper-grey-600, #757575));
  }

  /* Globo con el valor. */
  .slider-knob-inner::before {
    background-color: var(--paper-slider-pin-color, var(--paper-indigo-500, #3f51b5));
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
    background-color: var(--paper-slider-pin-start-color, var(--paper-grey-400, #bdbdbd));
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
    color: var(--paper-slider-font-color, #fff);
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
    border: 2px solid var(--paper-slider-disabled-knob-color, var(--paper-grey-400, #bdbdbd));
    background-color: var(--paper-slider-disabled-knob-color, var(--paper-grey-400, #bdbdbd));
    transform: scale3d(0.75, 0.75, 1);
  }

  .disabled > .slider-knob.ring > .slider-knob-inner {
    border: 2px solid var(--paper-slider-knob-start-border-color, var(--paper-grey-400, #bdbdbd));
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
