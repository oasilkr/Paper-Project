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
import { IdWatch } from '../iron-behaviors/element-link.js';
import { helperSlot, helperSlotStyles } from '../iron-behaviors/helper-slot.js';

/**
 * Insignia circular en la esquina superior derecha de otro elemento: el de
 * `for="id"` (en el mismo árbol) o, sin él, su padre (o el host, si cuelga de un
 * shadow root).
 *
 * Atributos: `for`, `label`, `icon`, `dot` y `show-zero`. Sin texto, o con 0 (salvo `show-zero`), y
 * sin `icon` ni `dot`, no se pinta (`blank` lo refleja). `icon` es `conjunto:nombre`, en lugar del texto; el
 * conjunto se importa aparte.
 *
 * Se recoloca sola cuando cambia el tamaño del elemento, de la insignia o de la
 * caja que la contiene, y al cambiar la ventana. Si algo solo cambia de sitio,
 * hay que llamar a `updatePosition()`. Un elemento en línea (`display: inline`)
 * no informa de sus cambios de tamaño.
 *
 * Variables: `--paper-badge-background` (el color del círculo),
 * `--paper-badge-text-color` (el color del texto y del icono),
 * `--paper-badge-opacity` (la opacidad del círculo), `--paper-badge-width` (el
 * ancho del círculo), `--paper-badge-height` (el alto del círculo),
 * `--paper-badge-icon-width` (el ancho del icono), `--paper-badge-icon-height` (el
 * alto del icono), `--paper-badge-margin-left` (separa el círculo hacia la
 * derecha), `--paper-badge-margin-bottom` (separa el círculo hacia arriba) y
 * `--accent-color` (el color de acento del tema: de él sale el del círculo).
 *
 * Partes: `badge` (el círculo) y `label` (el texto).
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
        background-color: var(--paper-badge-background, var(--accent-color, light-dark(#ff4081, #ff80ab)));
        opacity: var(--paper-badge-opacity, 1);
        color: var(--paper-badge-text-color, light-dark(white, #212121));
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

  /** El `id` del elemento en cuya esquina va; sin él, su padre. */
  declare for: string | null | undefined;
  /** Lo que se lee en ella: un número o unas pocas letras. Es también su nombre. */
  declare label: string | null | undefined;
  /** Un icono en lugar del texto, como `conjunto:nombre`. */
  declare icon: string | null | undefined;
  /** Se pinta aunque no haya texto ni icono: un punto de color. */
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
  /** El destino puede llegar después, o cambiarse por otro. */
  private readonly _targetWatch = new IdWatch(this, () => this._scheduleTarget());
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
    this._targetWatch.watch([this.for]);
    this._scheduleTarget();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._targetWatch.stop();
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
    // Dentro de algo ampliado (un diálogo que se abre creciendo), lo medido no son píxeles suyos.
    const scale = (seen: number, laid: number) => (laid && Math.abs(seen - laid) > 0.5 ? seen / laid : 1);
    this.style.left = `${(box.right - originX - own.width / 2) / scale(own.width, this.offsetWidth)}px`;
    this.style.top = `${(box.top - originY - own.height / 2) / scale(own.height, this.offsetHeight)}px`;
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (changed.has('label') || changed.has('icon') || changed.has('dot') || changed.has('showZero')) {
      const text = String(this.label ?? '').trim();
      this.blank = !this.dot && !this.icon && (text === '' || (!this.showZero && Number.isFinite(Number(text)) && Number(text) === 0));
    }
  }

  protected override updated(changed: PropertyValues): void {
    if (changed.has('blank') && !this.blank) this._scheduleTarget();
    if (changed.has('for')) {
      this._targetWatch.watch([this.for]);
      this._scheduleTarget();
    }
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
