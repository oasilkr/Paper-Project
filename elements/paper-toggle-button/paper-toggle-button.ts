/**
 * `paper-toggle-button` sobre Lit.
 *
 * Comportamiento y estilos tomados de `@polymer/paper-toggle-button` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, html } from 'lit';
import { PaperCheckedElementBehavior } from '../paper-behaviors/paper-checked-element-behavior.js';
import type { PaperRipple, RipplePoint } from '../paper-ripple/paper-ripple.js';
import { forcedFocus } from '../paper-styles/forced-colors.js';
import { paperFontCommonBase } from '../paper-styles/typography.js';
import { isHelper } from '../iron-behaviors/composition.js';

/** Lo que hay que mover en horizontal para que cuente como arrastre. */
const TRACK_DISTANCE = 5;

interface Track {
  id: number;
  from: number;
  /** Cómo estaba al empezar a arrastrar. */
  checked: boolean;
  /** Recorrido del botón; 0 mientras no haya arrastre. */
  width: number;
}

/**
 * Interruptor de encendido y apagado. Se cambia con un clic, con Espacio o
 * Enter, o arrastrando el botón. El contenido es su etiqueta.
 *
 * Atributos: `checked`, `value` (`on`), `name`, `required`, `invalid`,
 * `disabled`, `noink`. Participa en formularios: se envía solo si está
 * encendido.
 *
 * Eventos: `change` (lo cambió el usuario; al arrastrar, cada vez que cruza la
 * mitad), `iron-change` (cambió, por cualquier vía) y `checked-changed` (cambió
 * `checked`; no burbujea).
 *
 * Variables: `--paper-toggle-button-unchecked-bar-color` (la pista, apagado),
 * `--paper-toggle-button-checked-bar-color` (la pista, encendido),
 * `--paper-toggle-button-invalid-bar-color` (la pista cuando no vale),
 * `--paper-toggle-button-unchecked-button-color` (el botón, apagado),
 * `--paper-toggle-button-checked-button-color` (el botón, encendido),
 * `--paper-toggle-button-invalid-button-color` (el botón cuando no vale),
 * `--paper-toggle-button-unchecked-ink-color` (la onda, apagado),
 * `--paper-toggle-button-checked-ink-color` (la onda, encendido),
 * `--paper-toggle-button-invalid-ink-color` (la onda cuando no vale),
 * `--paper-toggle-button-label-color` (la etiqueta) y
 * `--paper-toggle-button-label-spacing` (la separación de la etiqueta).
 *
 * Partes: `bar` (la pista), `button` (el botón que se mueve), `ink` (la onda) y
 * `label` (la etiqueta).
 *
 * El estado se elige desde fuera: `paper-toggle-button[checked]::part(bar)`.
 *
 * @slot - La etiqueta.
 *
 * Difiere del original en que va en línea, como la casilla y el botón de
 * opción, y solo ocupa lo que miden el interruptor y su etiqueta (allí ocupaba
 * la fila entera y toda ella lo cambiaba), muestra el cursor de mano, sin
 * contenido no reserva la separación de la etiqueta y esta respeta la escritura
 * de derecha a izquierda.
 */
export class PaperToggleButton extends PaperCheckedElementBehavior {
  /** El arrastre que empieza aquí es suyo: no desliza la fila que lo contenga. */
  static readonly keepsOwnDrag: boolean = true;

  static override styles = css`
    :host {
      display: inline-flex;
      flex-direction: row;
      align-items: center;
      /* En línea con texto, casillas y botones va centrado como ellos. */
      vertical-align: middle;
      ${paperFontCommonBase}
      cursor: pointer;
      /* El arrastre horizontal es del interruptor; el vertical, de la página. */
      touch-action: pan-y;
      -webkit-user-select: none;
      user-select: none;
      -webkit-tap-highlight-color: transparent;
    }

    :host([hidden]) {
      display: none !important;
    }

    :host(:disabled) {
      cursor: auto;
      pointer-events: none;
    }

    :host(:focus) {
      outline: none;
    }

    .toggle-container {
      display: inline-block;
      position: relative;
      flex: none;
      width: 36px;
      height: 14px;
      /* El botón sobresale 3px; el píxel de los lados es para su sombra. */
      margin: 4px 1px;
    }

    .toggle-bar {
      position: absolute;
      height: 100%;
      width: 100%;
      border-radius: 8px;
      pointer-events: none;
      opacity: 0.4;
      transition: background-color linear 0.08s;
      background-color: var(--paper-toggle-button-unchecked-bar-color, light-dark(#000000, #fff));
    }

    .toggle-button {
      position: absolute;
      top: -3px;
      left: 0;
      height: 20px;
      width: 20px;
      border-radius: 50%;
      box-shadow: 0 1px 5px 0 rgba(0, 0, 0, 0.6);
      transition:
        transform linear 0.08s,
        background-color linear 0.08s;
      will-change: transform;
      background-color: var(--paper-toggle-button-unchecked-button-color, var(--paper-grey-50, light-dark(#fafafa, #bdbdbd)));
    }

    .toggle-button.dragging {
      transition: none;
    }

    :host([checked]:not(:disabled)) .toggle-bar {
      opacity: 0.5;
      background-color: var(--paper-toggle-button-checked-bar-color, var(--primary-color, light-dark(#3f51b5, #9fa8da)));
    }

    :host(:disabled) .toggle-bar {
      background-color: light-dark(#000, #fff);
      opacity: 0.12;
    }

    :host([checked]) .toggle-button {
      transform: translate(16px, 0);
    }

    :host([checked]:not(:disabled)) .toggle-button {
      background-color: var(--paper-toggle-button-checked-button-color, var(--primary-color, light-dark(#3f51b5, #9fa8da)));
    }

    :host(:disabled) .toggle-button {
      background-color: light-dark(#bdbdbd, #616161);
      opacity: 1;
    }

    .toggle-ink {
      position: absolute;
      top: -14px;
      left: -14px;
      right: auto;
      bottom: auto;
      width: 48px;
      height: 48px;
      opacity: 0.5;
      pointer-events: none;
      color: var(--paper-toggle-button-unchecked-ink-color, var(--primary-text-color, light-dark(#212121, #fff)));
    }

    :host([checked]) .toggle-ink {
      color: var(--paper-toggle-button-checked-ink-color, var(--primary-color, light-dark(#3f51b5, #9fa8da)));
    }

    .toggle-label {
      position: relative;
      display: inline-block;
      vertical-align: middle;
      padding-inline-start: var(--paper-toggle-button-label-spacing, 8px);
      pointer-events: none;
      color: var(--paper-toggle-button-label-color, var(--primary-text-color, light-dark(#212121, #fff)));
    }

    /* Sin contenido no se reserva su separación: queda alineado en una fila. */
    .toggle-label.empty {
      padding: 0;
    }

    :host([invalid]) .toggle-bar {
      background-color: var(--paper-toggle-button-invalid-bar-color, var(--error-color, light-dark(#dd2c00, #ff8a65)));
    }

    :host([invalid]) .toggle-button {
      background-color: var(--paper-toggle-button-invalid-button-color, var(--error-color, light-dark(#dd2c00, #ff8a65)));
    }

    :host([invalid]) .toggle-ink {
      color: var(--paper-toggle-button-invalid-ink-color, var(--error-color, light-dark(#dd2c00, #ff8a65)));
    }

    @media (prefers-reduced-motion: reduce) {
      .toggle-button {
        transition: background-color linear 0.08s;
      }
    }

    @media (forced-colors: active) {
      :host {
        --_off: CanvasText;
        --_on: Highlight;
      }

      :host(:disabled) {
        --_off: GrayText;
        --_on: GrayText;
      }

      :host .toggle-bar {
        box-sizing: border-box;
        border: 1px solid var(--_off);
        opacity: 1 !important;
        background-color: Canvas !important;
      }

      :host([checked]) .toggle-bar {
        border-color: var(--_on);
        background-color: var(--_on) !important;
      }

      :host .toggle-button {
        box-sizing: border-box;
        border: 2px solid var(--_off);
        background-color: var(--_off) !important;
      }

      :host([checked]) .toggle-button {
        border-color: var(--_on);
        background-color: Canvas !important;
      }
    }

    ${forcedFocus}

    /* Por fuera, sin pisar el dibujo. */
    @media (forced-colors: active) {
      :host(:focus-visible) {
        outline-offset: 2px;
      }
    }
  `;

  private _track: Track | undefined;
  private _dragged = false;

  constructor() {
    super();
    this.addEventListener('pointerdown', this._onTrackDown);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._endTrack();
  }

  protected override get _rippleContainer(): ParentNode | null {
    return this._button;
  }

  /** La onda no se queda centrada: nace donde se pulsa y se va al centro. */
  protected override _createRipple(): PaperRipple {
    const ripple = super._createRipple();
    ripple.removeAttribute('center');
    ripple.setAttribute('recenters', '');
    ripple.setAttribute('part', 'ink');
    ripple.classList.add('toggle-ink');
    return ripple;
  }

  /** Pulsando la etiqueta, la onda nace en el centro del botón. */
  protected override _pressStart(event?: PointerEvent): void {
    const button = this._button;
    const point: RipplePoint | undefined = button && event?.composedPath().includes(button) ? event : undefined;
    this.ensureRipple();
    if (this.hasRipple()) this.getRipple().uiDownAction(point);
  }

  /** El clic con el que termina un arrastre no vuelve a cambiarlo. */
  protected override _canToggle(): boolean {
    return !this._dragged;
  }

  override render() {
    return html`<div class="toggle-container">
        <div id="toggleBar" class="toggle-bar" part="bar"></div>
        <div id="toggleButton" class="toggle-button" part="button"></div>
      </div>
      <div id="toggleLabel" class="toggle-label" part="label"><slot @slotchange=${this._onLabel}></slot></div>`;
  }

  protected override firstUpdated(): void {
    this._onLabel();
  }

  private _onLabel(): void {
    const all = this.shadowRoot!.querySelector('slot')!.assignedNodes();
    let label = all.filter((node) => !(node instanceof Element && isHelper(node)));
    // Un rótulo o una insignia no son la etiqueta, ni el espacio que los rodea.
    if (label.length < all.length) label = label.filter((node) => node.textContent!.trim());
    this.shadowRoot!.getElementById('toggleLabel')!.classList.toggle('empty', label.length === 0);
  }

  private get _button(): HTMLElement | null {
    return this.shadowRoot?.getElementById('toggleButton') ?? null;
  }

  private readonly _onTrackDown = (event: PointerEvent): void => {
    if (this._isDisabled || event.button !== 0) return;
    this._endTrack();
    this._track = { id: event.pointerId, from: event.clientX, checked: this.checked, width: 0 };
    window.addEventListener('pointermove', this._onTrackMove);
    window.addEventListener('pointerup', this._onTrackUp);
    window.addEventListener('pointercancel', this._onTrackUp);
  };

  private readonly _onTrackMove = (event: PointerEvent): void => {
    const track = this._track;
    const button = this._button;
    if (!track || !button || event.pointerId !== track.id) return;
    if (this._isDisabled) {
      this._endTrack();
      return;
    }
    const dx = event.clientX - track.from;
    if (!track.width) {
      if (Math.abs(dx) < TRACK_DISTANCE) return;
      track.width = this.shadowRoot!.getElementById('toggleBar')!.offsetWidth / 2;
      track.checked = this.checked;
      button.classList.add('dragging');
    }
    const x = Math.min(track.width, Math.max(0, track.checked ? track.width + dx : dx));
    button.style.transform = `translate3d(${x}px, 0, 0)`;
    this._userActivate(x > track.width / 2);
  };

  private readonly _onTrackUp = (event: PointerEvent): void => {
    if (event.pointerId !== this._track?.id) return;
    if (this._track.width) {
      this._dragged = true;
      // El clic llega justo después, en la misma tarea.
      setTimeout(() => (this._dragged = false));
    }
    this._endTrack();
  };

  private _endTrack(): void {
    window.removeEventListener('pointermove', this._onTrackMove);
    window.removeEventListener('pointerup', this._onTrackUp);
    window.removeEventListener('pointercancel', this._onTrackUp);
    if (!this._track) return;
    this._track = undefined;
    const button = this._button;
    button?.classList.remove('dragging');
    button?.style.removeProperty('transform');
  }

  /** Cambio hecho por el usuario sin clic. */
  private _userActivate(active: boolean): void {
    if (active === this.active) return;
    this.active = active;
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  }
}

if (!customElements.get('paper-toggle-button')) customElements.define('paper-toggle-button', PaperToggleButton);

declare global {
  interface HTMLElementTagNameMap {
    'paper-toggle-button': PaperToggleButton;
  }
}
