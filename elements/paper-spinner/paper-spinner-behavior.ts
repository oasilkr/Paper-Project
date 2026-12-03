/**
 * Lo común de `paper-spinner` y `paper-spinner-lite`.
 *
 * Comportamiento y estilos tomados de `@polymer/paper-spinner` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, html, type PropertyDeclarations, type TemplateResult } from 'lit';
import { paperSpinnerStyles } from './paper-spinner-styles.js';

const DEFAULT_ALT = 'loading';

/**
 * Gira mientras `active` está puesto; al quitarlo se desvanece antes de parar.
 *
 * Es un `progressbar` sin valor. Su nombre es `alt` (por omisión `loading`, o el
 * `aria-label` que ya traiga); con `alt=""` se toma por decorativo. Inactivo
 * lleva `aria-hidden`.
 */
export abstract class PaperSpinnerElement extends LitElement {
  static override styles = paperSpinnerStyles;

  static override properties: PropertyDeclarations = {
    active: { type: Boolean, noAccessor: true },
    alt: { type: String },
  };

  declare alt: string;

  private _active = false;
  private _coolingDown = false;
  /** El `aria-label` puesto por el elemento; otro distinto es de la página. */
  private _label: string | null = null;

  constructor() {
    super();
    this.alt = DEFAULT_ALT;
  }

  get active(): boolean {
    return this._active;
  }

  set active(value: boolean) {
    const next = Boolean(value);
    if (next === this._active) return;
    this._active = next;
    this._coolingDown = !next;
    this.toggleAttribute('active', next);
    this.requestUpdate('active', !next);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) this.setAttribute('role', 'progressbar');
  }

  protected override updated(): void {
    this._applyLabel();
    if (!this.active || this.alt === '') this.setAttribute('aria-hidden', 'true');
    else this.removeAttribute('aria-hidden');
  }

  override render() {
    const classes = [this.active || this._coolingDown ? 'active' : '', this._coolingDown ? 'cooldown' : ''];
    return html`<div id="spinnerContainer" part="container" class=${classes.join(' ').trim()} @animationend=${this._onAnimationEnd}>
      ${this._renderLayers()}
    </div>`;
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

  /** La única animación que termina es la de desvanecerse. */
  private _onAnimationEnd(event: AnimationEvent): void {
    if (event.animationName !== 'fade-out' || !this._coolingDown) return;
    this._coolingDown = false;
    this.requestUpdate();
  }
}
