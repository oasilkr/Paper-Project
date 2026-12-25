/**
 * `iron-scroll-threshold` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/iron-scroll-threshold` 3.x.
 * Valores originales: Copyright (c) 2016 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { IronScrollTargetMixin, type IronScrollTarget } from '../iron-scroll-target-behavior/iron-scroll-target-behavior.js';

/** Como en el original: como mucho, una comprobación cada 200 ms. */
const THROTTLE = 200;

/**
 * Avisa cuando lo que se desplaza llega cerca de su principio o de su final,
 * por ejemplo para cargar más filas.
 *
 *     <iron-scroll-threshold style="height: 300px" lower-threshold="100">
 *       <paper-listbox>…</paper-listbox>
 *     </iron-scroll-threshold>
 *
 * Sin `scroll-target`, se desplaza él mismo (`overflow: auto`): basta con darle
 * un alto. Con `scroll-target="document"` o el id de otro elemento, vigila ese.
 *
 * `upperTriggered` y `lowerTriggered` se escriben también como atributos,
 * `upper-triggered` y `lower-triggered` (añadido propio). Tras cargar lo nuevo,
 * `clearTriggers()` vuelve a vigilar.
 *
 * Eventos: `upper-threshold` (ha llegado cerca del principio),
 * `lower-threshold` (ha llegado cerca del final), `upper-triggered-changed`
 * (cambia `upperTriggered`; `detail.value`) y `lower-triggered-changed` (cambia
 * `lowerTriggered`; `detail.value`).
 *
 * @slot - El contenido.
 */
export class IronScrollThreshold extends IronScrollTargetMixin(LitElement) implements IronScrollTarget {
  static override styles = css`
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none !important;
    }

    :host([data-scroller]) {
      overflow: auto;
      overscroll-behavior: contain;
    }
  `;

  static override properties: PropertyDeclarations = {
    upperThreshold: { type: Number, attribute: 'upper-threshold' },
    lowerThreshold: { type: Number, attribute: 'lower-threshold' },
    horizontal: { type: Boolean },
  };

  /** A cuántos píxeles del principio avisa. Con 0, no avisa. */
  declare upperThreshold: number;
  /** A cuántos píxeles del final avisa. Con 0, no avisa. */
  declare lowerThreshold: number;
  /** Mira a los lados, no arriba y abajo. */
  declare horizontal: boolean;

  private _upper = false;
  private _lower = false;
  private _throttle = 0;

  constructor() {
    super();
    this.upperThreshold = 100;
    this.lowerThreshold = 100;
    this.horizontal = false;
  }

  /** Ya ha avisado del principio. No vuelve a avisar hasta `clearTriggers()`. */
  get upperTriggered(): boolean {
    return this._upper;
  }

  /** Ya ha avisado del final. No vuelve a avisar hasta `clearTriggers()`. */
  get lowerTriggered(): boolean {
    return this._lower;
  }

  override get _defaultScrollTarget(): HTMLElement | null {
    return this;
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    clearTimeout(this._throttle);
    this._throttle = 0;
  }

  override _scrollHandler(): void {
    if (this._throttle) return;
    this._throttle = window.setTimeout(() => {
      this._throttle = 0;
      this.checkScrollThresholds();
    }, THROTTLE);
  }

  /** Comprueba los dos límites. Lo hace solo al desplazarse. */
  checkScrollThresholds(): void {
    const target = this.scrollTarget;
    if (!target || (this._lower && this._upper)) return;
    const start = this.horizontal ? this._scrollLeft : this._scrollTop;
    const end = this.horizontal
      ? target.scrollWidth - this._scrollTargetWidth - this._scrollLeft
      : target.scrollHeight - this._scrollTargetHeight - this._scrollTop;
    if (this.upperThreshold && start <= this.upperThreshold && !this._upper) {
      this._setTriggered('upper', true);
      this.dispatchEvent(new CustomEvent('upper-threshold', { bubbles: true, composed: true }));
    }
    if (this.lowerThreshold && end <= this.lowerThreshold && !this._lower) {
      this._setTriggered('lower', true);
      this.dispatchEvent(new CustomEvent('lower-threshold', { bubbles: true, composed: true }));
    }
  }

  /** Lo mismo, con la errata que tenía en Polymer. */
  checkScrollThesholds(): void {
    this.checkScrollThresholds();
  }

  /** Vuelve a vigilar los dos límites, después de cargar más. */
  clearTriggers(): void {
    this._setTriggered('upper', false);
    this._setTriggered('lower', false);
  }

  protected override render() {
    return html`<slot></slot>`;
  }

  protected override updated(changed: PropertyValues<this>): void {
    if ((changed as Map<PropertyKey, unknown>).has('scrollTarget')) this.toggleAttribute('data-scroller', this.scrollTarget === this);
    if (changed.has('upperThreshold') && !this.upperThreshold) this._setTriggered('upper', false);
    if (changed.has('lowerThreshold') && !this.lowerThreshold) this._setTriggered('lower', false);
    if (changed.has('horizontal')) {
      // Como el original: al empezar y al cambiar de sentido, se mira de cero.
      queueMicrotask(() => {
        if (!this.isConnected) return;
        this.clearTriggers();
        this.checkScrollThresholds();
      });
    }
  }

  override firstUpdated(): void {
    this.toggleAttribute('data-scroller', this.scrollTarget === this);
  }

  private _setTriggered(side: 'upper' | 'lower', value: boolean): void {
    const key = side === 'upper' ? '_upper' : '_lower';
    if (this[key] === value) return;
    this[key] = value;
    this.toggleAttribute(`${side}-triggered`, value);
    this.dispatchEvent(new CustomEvent(`${side}-triggered-changed`, { detail: { value } }));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'iron-scroll-threshold': IronScrollThreshold;
  }
}

if (!customElements.get('iron-scroll-threshold')) customElements.define('iron-scroll-threshold', IronScrollThreshold);
