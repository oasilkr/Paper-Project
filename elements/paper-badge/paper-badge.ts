/**
 * `paper-badge` sobre Lit.
 *
 * Comportamiento y estilos tomados de `@polymer/paper-badge` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html, type PropertyDeclarations, type PropertyValues } from 'lit';
import '../iron-icon/iron-icon.js';
import { paperFontCommonBase } from '../paper-styles/typography.js';
import { helperSlot, helperSlotStyles } from '../iron-behaviors/helper-slot.js';

/**
 * Insignia circular en la esquina superior derecha de otro elemento: el de
 * `for="id"` (en el mismo árbol) o, sin él, su padre (o el host, si cuelga de un
 * shadow root).
 *
 * Atributos: `for`, `label` (también es su nombre accesible), `icon` y `dot`
 * (un punto sin texto) y `show-zero`. Sin texto, o con 0 (salvo `show-zero`), y
 * sin `icon` ni `dot`, no se pinta (`blank` lo refleja). `icon` es `conjunto:nombre`, en lugar del texto; el
 * conjunto se importa aparte.
 *
 * Se recoloca sola cuando cambia el tamaño del elemento, de la insignia o de la
 * caja que la contiene, y al cambiar la ventana. Si algo solo cambia de sitio,
 * hay que llamar a `updatePosition()`. Un elemento en línea (`display: inline`)
 * no informa de sus cambios de tamaño.
 *
 * Variables: `--paper-badge-background` (`--accent-color`),
 * `--paper-badge-text-color`, `--paper-badge-opacity`, `--paper-badge-width` y
 * `--paper-badge-height` (20px), `--paper-badge-icon-width` y
 * `--paper-badge-icon-height` (12px), `--paper-badge-margin-left`,
 * `--paper-badge-margin-bottom`.
 *
 * Partes: `badge` y `label`.
 */
export class PaperBadge extends LitElement {
  static override styles = [
    helperSlotStyles,
    css`
      :host {
        display: block;
        position: absolute;
        outline: none;
      }

      :host([hidden]),
      :host([blank]),
      [hidden] {
        display: none !important;
      }

      iron-icon {
        --iron-icon-width: var(--paper-badge-icon-width, 12px);
        --iron-icon-height: var(--paper-badge-icon-height, 12px);
      }

      .badge {
        display: flex;
        align-items: center;
        justify-content: center;
        ${paperFontCommonBase}
        font-weight: normal;
        font-size: 11px;
        border-radius: 50%;
        margin-left: var(--paper-badge-margin-left, 0px);
        margin-bottom: var(--paper-badge-margin-bottom, 0px);
        width: var(--paper-badge-width, 20px);
        height: var(--paper-badge-height, 20px);
        background-color: var(--paper-badge-background, var(--accent-color, #ff4081));
        opacity: var(--paper-badge-opacity, 1);
        color: var(--paper-badge-text-color, white);
      }

      @media (forced-colors: active) {
        .badge {
          forced-color-adjust: none;
          background-color: CanvasText;
          color: Canvas;
        }
      }
    `,
  ];

  static override properties: PropertyDeclarations = {
    for: { type: String },
    label: { type: String },
    icon: { type: String },
    dot: { type: Boolean, reflect: true },
    showZero: { type: Boolean, attribute: 'show-zero' },
    blank: { type: Boolean, reflect: true },
  };

  declare for: string | null | undefined;
  declare label: string | null | undefined;
  declare icon: string | null | undefined;
  declare dot: boolean;
  /** Pinta también el 0 (por defecto, un 0 no se pinta). */
  declare showZero: boolean;
  /** Sin nada que mostrar (sin texto, o 0, y sin icono ni `dot`): no se pinta. */
  declare blank: boolean;

  constructor() {
    super();
    this.dot = false;
    this.showZero = false;
    this.blank = false;
  }

  private _target: Element | null = null;
  /** Caja respecto a la que se coloca, ya observada. */
  private _container: Element | null = null;
  private _frame = 0;
  private readonly _observer = new ResizeObserver(() => this.updatePosition());

  /** Elemento al que se ancla según `for` y el sitio de la insignia. */
  get target(): Element | null {
    if (this.for) {
      const root = this.getRootNode();
      return root instanceof Document || root instanceof ShadowRoot ? root.getElementById(this.for) : null;
    }
    const parent = this.parentNode;
    if (parent instanceof ShadowRoot) return parent.host;
    return parent instanceof Element ? parent : null;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) this.setAttribute('role', 'status');
    if (!this.hasAttribute('tabindex')) this.setAttribute('tabindex', '0');
    window.addEventListener('resize', this._onWindowResize);
    this._scheduleTarget();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener('resize', this._onWindowResize);
    cancelAnimationFrame(this._frame);
    this._observer.disconnect();
    this._target = null;
    this._container = null;
  }

  /** Coloca la insignia sobre la esquina superior derecha de su elemento. */
  updatePosition(): void {
    const target = this._target;
    const container = this.offsetParent;
    if (!target || !container) return;
    if (container !== this._container) {
      if (this._container && this._container !== target) this._observer.unobserve(this._container);
      this._container = container;
      if (container !== target) this._observer.observe(container);
    }
    // En 0,0 se ve de dónde parte el posicionamiento, sea cual sea la caja.
    this.style.left = '0px';
    this.style.top = '0px';
    const own = this.getBoundingClientRect();
    const box = target.getBoundingClientRect();
    const margin = getComputedStyle(this);
    const originX = own.left - parseFloat(margin.marginLeft);
    const originY = own.top - parseFloat(margin.marginTop);
    this.style.left = `${box.right - originX - own.width / 2}px`;
    this.style.top = `${box.top - originY - own.height / 2}px`;
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (changed.has('label') || changed.has('icon') || changed.has('dot') || changed.has('showZero')) {
      const text = String(this.label ?? '').trim();
      this.blank = !this.dot && !this.icon && (text === '' || (!this.showZero && Number.isFinite(Number(text)) && Number(text) === 0));
    }
  }

  protected override updated(changed: PropertyValues): void {
    if (changed.has('blank') && !this.blank) this._scheduleTarget();
    if (changed.has('for')) this._scheduleTarget();
    if (changed.has('label')) {
      if (this.label != null) this.setAttribute('aria-label', this.label);
      else if (changed.get('label') != null) this.removeAttribute('aria-label');
    }
  }

  override render() {
    return html`<div class="badge" part="badge">
      ${this.icon
        ? html`<iron-icon .icon=${this.icon}></iron-icon>`
        : html`<span id="badge-text" part="label">${this.label}</span>`}
    </div>${helperSlot}`;
  }

  private readonly _onWindowResize = (): void => this.updatePosition();

  /** En el siguiente fotograma, cuando el elemento ancla ya está dispuesto. */
  private _scheduleTarget(): void {
    cancelAnimationFrame(this._frame);
    this._frame = requestAnimationFrame(() => this._updateTarget());
  }

  private _updateTarget(): void {
    this._observer.disconnect();
    this._container = null;
    this._target = this.target;
    if (!this._target) return;
    this._observer.observe(this);
    this._observer.observe(this._target);
    this.updatePosition();
  }
}

if (!customElements.get('paper-badge')) customElements.define('paper-badge', PaperBadge);

declare global {
  interface HTMLElementTagNameMap {
    'paper-badge': PaperBadge;
  }
}
