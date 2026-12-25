/**
 * Lo común de `paper-spinner` y `paper-spinner-lite`.
 *
 * Comportamiento y estilos tomados de `@polymer/paper-spinner` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, html, type PropertyDeclarations, type TemplateResult } from 'lit';
import { paperSpinnerStyles } from './paper-spinner-styles.js';
import { paperSpinnerVariantStyles, renderVariant } from './paper-spinner-variants.js';
import { helperSlot, helperSlotStyles } from '../iron-behaviors/helper-slot.js';

const DEFAULT_ALT = 'loading';
/** El mayor retardo que admite `setTimeout`. */
const MAX_DELAY = 2147483647;

/**
 * Gira mientras `active` está puesto; al quitarlo se desvanece antes de parar.
 *
 * `variant` cambia la forma (añadido propio): `ring`, `dual`, `comet`, `dots`,
 * `bounce` o `bars`. Sin él, o con otro valor, es el arco original. Variables:
 * `--paper-spinner-duration` (cada vuelta de una variante),
 * `--paper-spinner-track-color` (el aro de `ring`) y
 * `--paper-spinner-track-opacity` (la opacidad de ese aro).
 *
 * Añadidos propios, que el original no tiene: con `seconds` se detiene solo al
 * pasar ese tiempo y avisa (si se detiene antes, no); la
 * cuenta se reinicia en cada activación o al cambiar `seconds`, y se detiene
 * mientras el elemento está fuera de la página. Con `for="id"`, pulsar ese
 * elemento lo activa; pulsarlo mientras gira no reinicia la cuenta. Así:
 *
 * `<paper-spinner for="cargar" seconds="3"></paper-spinner>`
 *
 * Es un `progressbar` sin valor. Su nombre es `alt` (por omisión `loading`, o el
 * `aria-label` que ya traiga); con `alt=""` se toma por decorativo. Inactivo
 * lleva `aria-hidden`.
 *
 * Evento: `paper-spinner-done` (pasó el tiempo de `seconds`).
 *
 * Parte: `container` (la caja que gira).
 *
 * Y para el arco original, estas. Variables: `--paper-spinner-color` (el color;
 * solo en `paper-spinner-lite`), `--paper-spinner-container-rotation-duration` (cada
 * vuelta), `--paper-spinner-expand-contract-duration` (lo que tarda el arco en
 * crecer y encoger), `--paper-spinner-full-cycle-duration` (lo que tarda en pasar
 * por los cuatro colores) y `--paper-spinner-cooldown-duration` (lo que tarda en
 * desvanecerse).
 */
export abstract class PaperSpinnerElement extends LitElement {
  static override styles = [paperSpinnerStyles, paperSpinnerVariantStyles, helperSlotStyles];

  static override properties: PropertyDeclarations = {
    active: { type: Boolean, noAccessor: true },
    alt: { type: String },
    seconds: { type: Number, noAccessor: true },
    for: { type: String },
    variant: { type: String },
  };

  /** Su nombre para el lector de pantalla. Vacío, es un adorno. */
  declare alt: string;
  /** El `id` de lo que lo pone en marcha al pulsarlo. */
  declare for: string | null | undefined;
  /** Otra forma: `ring`, `dual`, `comet`, `dots`, `bounce` o `bars`. */
  declare variant: string | null | undefined;
  /** Si las variantes alternan los cuatro colores. */
  protected readonly _multicolor: boolean = false;

  private _active = false;
  private _coolingDown = false;
  /** El `aria-label` puesto por el elemento; otro distinto es de la página. */
  private _label: string | null = null;
  private _seconds: number | undefined;
  /** Milisegundos que faltan; solo mientras hay cuenta atrás. */
  private _remaining: number | undefined;
  private _since = 0;
  private _timer: number | undefined;
  private _root: Node | undefined;

  constructor() {
    super();
    this.alt = DEFAULT_ALT;
  }

  /** Gira. Al quitarlo se desvanece antes de parar. */
  get active(): boolean {
    return this._active;
  }

  set active(value: boolean) {
    const next = Boolean(value);
    if (next === this._active) return;
    this._active = next;
    this._coolingDown = !next;
    this.toggleAttribute('active', next);
    this._restartCountdown();
    this.requestUpdate('active', !next);
  }

  /** Cuánto gira antes de detenerse solo. Sin un número mayor que 0, no se detiene. */
  get seconds(): number | undefined {
    return this._seconds;
  }

  set seconds(value: number | null | undefined) {
    const next = value === null || value === undefined ? undefined : Number(value);
    if (Object.is(next, this._seconds)) return;
    const old = this._seconds;
    this._seconds = next;
    this._restartCountdown();
    this.requestUpdate('seconds', old);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) this.setAttribute('role', 'progressbar');
    // Se escucha en la raíz: el disparador puede llegar después que el indicador.
    this._root = this.getRootNode();
    this._root.addEventListener('click', this._onRootClick);
    this._resumeCountdown();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._root?.removeEventListener('click', this._onRootClick);
    this._root = undefined;
    this._pauseCountdown();
  }

  protected override updated(): void {
    this._applyLabel();
    if (!this.active || this.alt === '') this.setAttribute('aria-hidden', 'true');
    else this.removeAttribute('aria-hidden');
  }

  override render() {
    const variant = this.variant ?? '';
    const shape = renderVariant(variant);
    const classes = [shape ? 'variant' : '', this.active || this._coolingDown ? 'active' : '', this._coolingDown ? 'cooldown' : ''];
    return html`<div id="spinnerContainer" part="container" class=${classes.filter(Boolean).join(' ')} @animationend=${this._onAnimationEnd}>
      ${shape ? html`<div class="shape ${variant} ${this._multicolor ? 'multi' : ''}">${shape}</div>` : this._renderLayers()}
    </div>${helperSlot}`;
  }

  protected abstract _renderLayers(): TemplateResult | TemplateResult[];

  protected _renderLayer(name = '') {
    return html`<div class="spinner-layer ${name}">
      <div class="circle-clipper left"><div class="circle"></div></div>
      <div class="circle-clipper right"><div class="circle"></div></div>
    </div>`;
  }

  private _applyLabel(): void {
    const current = this.getAttribute('aria-label');
    const ownedByPage = current !== null && current !== this._label;
    // `alt` por omisión no pisa el `aria-label` de la página; uno propio, sí.
    if (ownedByPage && this.alt === DEFAULT_ALT) return;
    this._label = this.alt || null;
    if (this._label !== null) this.setAttribute('aria-label', this._label);
    else this.removeAttribute('aria-label');
  }

  private _restartCountdown(): void {
    this._pauseCountdown();
    const delay = (this._seconds ?? Number.NaN) * 1000;
    this._remaining = this._active && delay > 0 && delay < Infinity ? Math.min(delay, MAX_DELAY) : undefined;
    this._resumeCountdown();
  }

  private _resumeCountdown(): void {
    if (this._remaining === undefined || this._timer !== undefined || !this.isConnected) return;
    this._since = performance.now();
    this._timer = window.setTimeout(this._onTimeUp, this._remaining);
  }

  private _pauseCountdown(): void {
    if (this._timer === undefined) return;
    window.clearTimeout(this._timer);
    this._timer = undefined;
    this._remaining = Math.max(0, this._remaining! - (performance.now() - this._since));
  }

  private readonly _onTimeUp = (): void => {
    this._timer = undefined;
    this._remaining = undefined;
    this.active = false;
    this.dispatchEvent(new CustomEvent('paper-spinner-done', { bubbles: true, composed: true }));
  };

  private readonly _onRootClick = (event: Event): void => {
    if (!this.for || event.defaultPrevented) return;
    const trigger = event
      .composedPath()
      .find((node): node is Element => node instanceof Element && node.id === this.for && node.getRootNode() === this._root);
    if (trigger && !trigger.matches('[disabled], [aria-disabled="true"]')) this.active = true;
  };

  /** La única animación que termina es la de desvanecerse. */
  private _onAnimationEnd(event: AnimationEvent): void {
    if (event.animationName !== 'fade-out' || !this._coolingDown) return;
    this._coolingDown = false;
    this.requestUpdate();
  }
}
