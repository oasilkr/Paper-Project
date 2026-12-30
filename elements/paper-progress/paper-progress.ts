/**
 * `paper-progress` sobre Lit.
 *
 * Comportamiento y estilos tomados de `@polymer/paper-progress` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { IronRangeElement } from '../iron-range-behavior/iron-range-behavior.js';

/**
 * Barra de progreso.
 *
 * Atributos: `value`, `min`, `max`, `step`,
 * `secondary-progress` (por ejemplo, lo ya descargado), `indeterminate`,
 * `disabled`. De solo lectura: `ratio` y `secondaryRatio`, de 0 a 100. Con la
 * clase `transiting` se anima cada cambio. Conviene darle un `aria-label`.
 *
 * Añadidos propios, que el original no tiene: `show-percentage` muestra a la
 * derecha el porcentaje de `ratio` (en el idioma de `lang`; no llega a 100 hasta
 * completarse y no aparece con `indeterminate`), y el contenido del elemento se
 * escribe debajo de la barra: un tiempo restante, un recuento, lo que calcule la
 * página. Ese texto se anuncia con `aria-valuetext`, salvo que la página ponga
 * el suyo. Con `value-start`, la barra principal pinta solo el tramo de
 * `value-start` a `value` (no desde `min`; `startRatio` da dónde empieza): así
 * dibuja `paper-slider-range` el suyo.
 *
 * `circular` la dibuja como un anillo en vez de una barra (48px): mismos
 * `value`, `min`, `max`, `secondary-progress`, `indeterminate`, `disabled` y
 * `show-percentage`, que aquí va en el centro con el contenido.
 *
 * Variables: `--paper-progress-height` (el alto de la barra),
 * `--paper-progress-container-color` (el color de lo que falta),
 * `--paper-progress-active-color` (el color de lo hecho),
 * `--paper-progress-secondary-color` (el color del progreso secundario),
 * `--paper-progress-disabled-active-color` (lo hecho, si está deshabilitada),
 * `--paper-progress-disabled-secondary-color` (el progreso secundario, si está
 * deshabilitada), `--paper-progress-transition-duration` (cuánto dura cada cambio,
 * con la clase `transiting`), `--paper-progress-transition-timing-function` (el
 * ritmo de ese cambio), `--paper-progress-transition-delay` (cuánto espera ese
 * cambio; solo en la barra), `--paper-progress-indeterminate-cycle-duration` (cada
 * vuelta de `indeterminate`), `--paper-progress-circular-size` (el tamaño del
 * anillo) y `--paper-progress-circular-width` (el grosor del anillo, en un dibujo
 * de 48: crece con el tamaño).
 *
 * Partes: `container` (la pista de la barra, o el anillo entero), `primary` (lo
 * hecho), `secondary` (el progreso secundario), `center` (el centro del anillo),
 * `percentage` (el porcentaje) y `text` (el contenido).
 *
 * @slot - Un texto, debajo de la barra o en el centro del anillo.
 */
export class PaperProgress extends IronRangeElement {
  static override styles = css`
    :host {
      display: block;
      width: 200px;
      position: relative;
      overflow: hidden;
    }

    :host([hidden]),
    [hidden] {
      display: none !important;
    }

    #row {
      display: flex;
      align-items: center;
    }

    #progressContainer {
      position: relative;
      flex: 1;
      min-width: 0;
      /* La animación indeterminada se sale de la barra. */
      overflow: hidden;
    }

    #percentage {
      flex: none;
      min-width: 5ch;
      margin-left: 8px;
      text-align: right;
      white-space: nowrap;
      line-height: normal;
      font-variant-numeric: tabular-nums;
    }

    /* La segunda regla es la franja de la animación indeterminada. */
    #progressContainer,
    .indeterminate::after {
      height: var(--paper-progress-height, 4px);
      background: var(--paper-progress-container-color, var(--google-grey-300, light-dark(#e0e0e0, #616161)));
    }

    #primaryProgress,
    #secondaryProgress,
    .indeterminate::after {
      position: absolute;
      inset: 0;
    }

    #primaryProgress,
    #secondaryProgress {
      transform-origin: left center;
      transform: scaleX(0);
      will-change: transform;
    }

    #primaryProgress {
      background: var(--paper-progress-active-color, var(--paper-indigo-500, light-dark(#3f51b5, #9fa8da)));
    }

    #secondaryProgress {
      background: var(--paper-progress-secondary-color, var(--paper-indigo-100, light-dark(#c5cae9, #3f4a80)));
    }

    :host(.transiting) #primaryProgress,
    :host(.transiting) #secondaryProgress {
      transition-property: transform;
      transition-duration: var(--paper-progress-transition-duration, 0.08s);
      transition-timing-function: var(--paper-progress-transition-timing-function, ease);
      transition-delay: var(--paper-progress-transition-delay, 0s);
    }

    :host([disabled]) #primaryProgress {
      background: var(--paper-progress-disabled-active-color, var(--google-grey-500, light-dark(#9e9e9e, #757575)));
    }

    :host([disabled]) #secondaryProgress {
      background: var(--paper-progress-disabled-secondary-color, var(--google-grey-300, light-dark(#e0e0e0, #616161)));
    }

    :host(:not([disabled])) #primaryProgress.indeterminate {
      transform-origin: right center;
      animation: indeterminate-bar var(--paper-progress-indeterminate-cycle-duration, 2s) linear infinite;
    }

    :host(:not([disabled])) #primaryProgress.indeterminate::after {
      content: '';
      transform-origin: center center;
      animation: indeterminate-splitter var(--paper-progress-indeterminate-cycle-duration, 2s) linear infinite;
    }

    /* Anillo */
    :host([circular]) {
      display: inline-block;
      width: var(--paper-progress-circular-size, 48px);
      height: var(--paper-progress-circular-size, 48px);
      overflow: visible;
      vertical-align: middle;
    }

    .ring {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      transform: rotate(-90deg);
    }

    .ring circle {
      fill: none;
      stroke-width: var(--paper-progress-circular-width, 4px);
    }

    .ring .track {
      stroke: var(--paper-progress-container-color, var(--google-grey-300, light-dark(#e0e0e0, #616161)));
    }

    .ring .secondary {
      stroke: var(--paper-progress-secondary-color, var(--paper-indigo-100, light-dark(#c5cae9, #3f4a80)));
    }

    .ring .primary {
      stroke: var(--paper-progress-active-color, var(--paper-indigo-500, light-dark(#3f51b5, #9fa8da)));
      stroke-linecap: round;
    }

    :host([disabled]) .ring .primary {
      stroke: var(--paper-progress-disabled-active-color, var(--google-grey-500, light-dark(#9e9e9e, #757575)));
    }

    :host([disabled]) .ring .secondary {
      stroke: var(--paper-progress-disabled-secondary-color, var(--google-grey-300, light-dark(#e0e0e0, #616161)));
    }

    :host(.transiting) .ring .primary,
    :host(.transiting) .ring .secondary {
      transition: stroke-dasharray var(--paper-progress-transition-duration, 0.08s) var(--paper-progress-transition-timing-function, ease) var(--paper-progress-transition-delay, 0s);
    }

    :host(:not([disabled])) .ring.indeterminate {
      transform-origin: center;
      animation: indeterminate-ring-turn var(--paper-progress-indeterminate-cycle-duration, 2s) linear infinite;
    }

    :host(:not([disabled])) .ring.indeterminate .primary {
      animation: indeterminate-ring-arc var(--paper-progress-indeterminate-cycle-duration, 2s) ease-in-out infinite;
    }

    :host([circular]) #center {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      font-size: 12px;
      line-height: 1.2;
      text-align: center;
    }

    :host([circular]) #percentage {
      min-width: 0;
      margin: 0;
    }

    @keyframes indeterminate-ring-turn {
      from {
        transform: rotate(-90deg);
      }
      to {
        transform: rotate(270deg);
      }
    }

    @keyframes indeterminate-ring-arc {
      0% {
        stroke-dasharray: 2 98;
        stroke-dashoffset: 0;
      }
      50% {
        stroke-dasharray: 70 30;
        stroke-dashoffset: -15;
      }
      100% {
        stroke-dasharray: 2 98;
        stroke-dashoffset: -98;
      }
    }

    @keyframes indeterminate-bar {
      0% {
        transform: scaleX(1) translateX(-100%);
      }
      50% {
        transform: scaleX(1) translateX(0%);
      }
      75% {
        transform: scaleX(1) translateX(0%);
        animation-timing-function: cubic-bezier(0.28, 0.62, 0.37, 0.91);
      }
      100% {
        transform: scaleX(0) translateX(0%);
      }
    }

    @keyframes indeterminate-splitter {
      0% {
        transform: scaleX(0.75) translateX(-125%);
      }
      30% {
        transform: scaleX(0.75) translateX(-125%);
        animation-timing-function: cubic-bezier(0.42, 0, 0.6, 0.8);
      }
      90% {
        transform: scaleX(0.75) translateX(125%);
      }
      100% {
        transform: scaleX(0.75) translateX(125%);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      :host(.transiting) #primaryProgress,
      :host(.transiting) #secondaryProgress,
      :host(.transiting) .ring .primary,
      :host(.transiting) .ring .secondary {
        transition: none;
      }

      /* La barra no recorre el ancho: late en su sitio. El anillo ya gira en el suyo. */
      :host(:not([disabled])) #primaryProgress.indeterminate {
        transform: none !important;
        animation: indeterminate-pulse var(--paper-progress-indeterminate-cycle-duration, 2s) ease-in-out infinite;
      }

      :host(:not([disabled])) #primaryProgress.indeterminate::after {
        content: none;
      }
    }

    @keyframes indeterminate-pulse {
      50% {
        opacity: 0.3;
      }
    }

    @media (forced-colors: active) {
      /* El recorrido, una raya fina; lo hecho, todo el grueso. */
      #progressContainer,
      .indeterminate::after {
        /* Si no, también quita los degradados. */
        forced-color-adjust: none;
        background: var(--_forced-track, linear-gradient(CanvasText, CanvasText) center / 100% 1px no-repeat Canvas);
      }

      #primaryProgress {
        background: var(--_forced-done, Highlight);
      }

      #secondaryProgress,
      :host([disabled]) #primaryProgress {
        background: var(--_forced-done, GrayText);
      }

      :host([disabled]) #secondaryProgress {
        background: transparent;
      }

      .ring .track {
        stroke: CanvasText;
        stroke-width: 1px;
      }

      .ring .primary {
        stroke: Highlight;
      }

      .ring .secondary,
      :host([disabled]) .ring .primary {
        stroke: GrayText;
      }

      :host([disabled]) .ring .secondary {
        stroke: transparent;
      }
    }
  `;

  static override properties: PropertyDeclarations = {
    secondaryProgress: { type: Number, attribute: 'secondary-progress', noAccessor: true },
    valueStart: { type: Number, attribute: 'value-start' },
    indeterminate: { type: Boolean, reflect: true },
    circular: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    showPercentage: { type: Boolean, attribute: 'show-percentage', reflect: true },
  };

  /** Inicio del tramo de la barra principal; sin él, empieza en `min`. */
  declare valueStart: number | null | undefined;
  /** No se sabe cuánto falta: la barra va y viene. */
  declare indeterminate: boolean;
  /** Se dibuja como un anillo, no como una barra. */
  declare circular: boolean;
  /** En gris y sin animación. */
  declare disabled: boolean;
  /** Enseña el porcentaje: a la derecha de la barra, o en el centro del anillo. */
  declare showPercentage: boolean;

  private _secondaryProgress = 0;
  private _secondaryRatio = 0;
  /** El `aria-valuetext` puesto por el elemento; otro distinto es de la página. */
  private _valueText: string | null = null;
  private readonly _textObserver = new MutationObserver(() => this.requestUpdate());

  constructor() {
    super();
    this.indeterminate = false;
    this.circular = false;
    this.disabled = false;
    this.showPercentage = false;
  }

  /** Un segundo valor, detrás del primero: por ejemplo, lo ya descargado. */
  get secondaryProgress(): number {
    return this._secondaryProgress;
  }

  set secondaryProgress(value: number) {
    const old = this._secondaryProgress;
    if (Object.is(value, old)) return;
    this._secondaryProgress = value;
    if (this._rangeReady) this._rangeChanged();
    this.requestUpdate('secondaryProgress', old);
  }

  /** Posición de `secondaryProgress`, de 0 a 100. */
  get secondaryRatio(): number {
    return this._secondaryRatio;
  }

  /** Posición de `value-start`, de 0 a `ratio`; `null` si la barra empieza en `min`. */
  get startRatio(): number | null {
    const start = this.valueStart;
    if (typeof start !== 'number' || Number.isNaN(start)) return null;
    return Math.min(this._calcRatio(start) * 100, this.ratio);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) this.setAttribute('role', 'progressbar');
    this._textObserver.observe(this, { childList: true, characterData: true, subtree: true });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._textObserver.disconnect();
  }

  protected override _rangeChanged(): void {
    const value = this._clampValue(this._secondaryProgress);
    this._secondaryProgress = Number.isNaN(value) ? this._clampValue(this.min) : value;
    this._secondaryRatio = this._calcRatio(this._secondaryProgress) * 100;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (this.indeterminate) this.removeAttribute('aria-valuenow');
    else this.setAttribute('aria-valuenow', String(this.value));
    this.setAttribute('aria-valuemin', String(this.min));
    this.setAttribute('aria-valuemax', String(this.max));
    this.setAttribute('aria-disabled', String(this.disabled));
    this._applyValueText();
  }

  private _renderRing() {
    const dash = (ratio: number) => `${Math.max(0, Math.min(100, ratio))} 100`;
    return html`<svg class="ring ${this.indeterminate ? 'indeterminate' : ''}" part="container" viewBox="0 0 48 48" aria-hidden="true">
        <circle class="track" cx="24" cy="24" r="22" pathLength="100"></circle>
        <circle
          class="secondary"
          part="secondary"
          cx="24"
          cy="24"
          r="22"
          pathLength="100"
          ?hidden=${this.secondaryRatio === 0 || this.indeterminate}
          stroke-dasharray=${dash(this.secondaryRatio)}
        ></circle>
        <circle
          class="primary"
          part="primary"
          cx="24"
          cy="24"
          r="22"
          pathLength="100"
          ?hidden=${!this.indeterminate && this.ratio <= 0}
          stroke-dasharray=${this.indeterminate ? '2 98' : dash(this.ratio)}
        ></circle>
      </svg>
      <div id="center" part="center">
        ${this.showPercentage && !this.indeterminate
          ? html`<span id="percentage" part="percentage">${this._percentage}</span>`
          : nothing}
        <div id="text" part="text"><slot></slot></div>
      </div>`;
  }

  override render() {
    if (this.circular) return this._renderRing();
    const start = this.indeterminate ? null : this.startRatio;
    const primary =
      start === null
        ? `scaleX(${this.ratio / 100})`
        : `translateX(${start}%) scaleX(${(this.ratio - start) / 100})`;
    return html`<div id="row">
        <div id="progressContainer" part="container">
          <div
            id="secondaryProgress"
            part="secondary"
            ?hidden=${this.secondaryRatio === 0}
            style="transform: scaleX(${this.secondaryRatio / 100})"
          ></div>
          <div
            id="primaryProgress"
            part="primary"
            class=${this.indeterminate ? 'indeterminate' : ''}
            style="transform: ${primary}"
          ></div>
        </div>
        ${this.showPercentage && !this.indeterminate
          ? html`<span id="percentage" part="percentage">${this._percentage}</span>`
          : nothing}
      </div>
      <div id="text" part="text"><slot></slot></div>`;
  }

  private get _percentage(): string {
    // Sin redondear a 100 mientras falte algo.
    const whole = this.ratio < 100 ? Math.min(99, Math.round(this.ratio)) : 100;
    const format = (locale?: string) => new Intl.NumberFormat(locale, { style: 'percent' }).format(whole / 100);
    try {
      return format(this.closest('[lang]')?.getAttribute('lang') || undefined);
    } catch {
      return format();
    }
  }

  /** El contenido de una barra de progreso no se lee: se pasa a `aria-valuetext`. */
  private _applyValueText(): void {
    const current = this.getAttribute('aria-valuetext');
    if (current !== null && current !== this._valueText) return;
    const text = (this.textContent ?? '').replace(/\s+/g, ' ').trim();
    this._valueText = !text ? null : this.indeterminate ? text : `${this._percentage}, ${text}`;
    if (this._valueText !== null) this.setAttribute('aria-valuetext', this._valueText);
    else if (current !== null) this.removeAttribute('aria-valuetext');
  }
}

if (!customElements.get('paper-progress')) customElements.define('paper-progress', PaperProgress);

declare global {
  interface HTMLElementTagNameMap {
    'paper-progress': PaperProgress;
  }
}
