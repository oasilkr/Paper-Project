/**
 * `paper-page-indicator` sobre Lit: un punto por página.
 *
 * No está en los originales de Polymer. Lo pidió quien usa la colección para el
 * detalle de las filas de `paper-table`; el aspecto es el de Paper.
 */
import { LitElement, css, html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { IdWatch } from '../iron-behaviors/element-link.js';
import { GESTURE_GAP, WheelPager } from '../iron-behaviors/wheel-pager.js';

/** Lo que puede ir en `for`: páginas, pestañas o cualquier selección por hijos. */
type Pages = HTMLElement & {
  items?: Element[];
  selectedItem?: Element | null;
  selected?: unknown;
  selectIndex?: (index: number) => void;
  indexOf?: (item: Element) => number;
};

type AriaReflection = HTMLElement & { ariaControlsElements: Element[] | null };

/**
 * Puntos que dicen en qué página se está y llevan a otra al pulsarlos.
 *
 *     <iron-pages id="detalle" selected="0">…</iron-pages>
 *     <paper-page-indicator for="detalle" vertical wheel></paper-page-indicator>
 *
 * - `for`: el `id` de unas páginas (`iron-pages`, `neon-animated-pages`) u otra
 *   selección por hijos (`paper-tabs`, `iron-selector`). Hay tantos puntos como
 *   páginas, se marca el de la elegida y pulsar uno la elige, sin script.
 * - Sin `for`, dentro de unas páginas que lo pongan en su sitio
 *   (`<paper-page-indicator slot="indicator">` en un `paper-card-stack`): las
 *   de quien lo contiene.
 * - Con `count`: `count` puntos y `selected` (la posición), que cambia al
 *   pulsar con `selected-changed` y `change`.
 * - `vertical`: en columna, como en el detalle de una fila.
 * - `wheel`: la rueda del ratón sobre las páginas pasa de una a otra (de una
 *   en una por gesto); en la primera o la última deja seguir a la página.
 * - `wheel-delay`: la pausa, en milisegundos (450 por defecto), sin giros de
 *   rueda que separa un gesto de otro; menos responde antes, más hace que un
 *   gesto largo pase una sola página.
 * - `wheel-trap`: con `wheel`, la rueda sobre las páginas es siempre suya,
 *   también en la primera y la última.
 * - Teclado: una sola parada de Tab; flechas, Inicio y Fin cambian de página.
 * - `label`: el nombre de cada punto para los lectores de pantalla, con `{n}`
 *   y `{count}` (`Página {n} de {count}`).
 *
 * Eventos: `change` (pasó de página desde los puntos) y `selected-changed` (lo
 * mismo, solo con `count`; `detail.value` es la posición).
 *
 * Variables: `--paper-page-indicator-color` (el color del punto elegido),
 * `--paper-page-indicator-inactive-color` (el de los demás; si falta, el mismo,
 * tenue), `--paper-page-indicator-size` (el tamaño de cada punto) y
 * `--paper-page-indicator-spacing` (la distancia de centro a centro).
 *
 * Partes: `dot` (cada punto) y `selected` (el de la página elegida).
 */
export class PaperPageIndicator extends LitElement {
  static override styles = css`
    :host {
      display: inline-flex;
      flex-direction: row;
      align-items: center;
      justify-content: center;
      vertical-align: middle;
      --_size: var(--paper-page-indicator-size, 6px);
      --_pitch: var(--paper-page-indicator-spacing, 12px);
      --_color: var(--paper-page-indicator-color, var(--primary-color, light-dark(#3f51b5, #9fa8da)));
    }

    :host([vertical]) {
      flex-direction: column;
    }

    :host([hidden]),
    :host([empty]) {
      display: none !important;
    }

    button {
      all: unset;
      box-sizing: border-box;
      display: grid;
      place-items: center;
      width: var(--_pitch);
      height: var(--_pitch);
      cursor: pointer;
      border-radius: 50%;
    }

    button::before {
      content: '';
      width: var(--_size);
      height: var(--_size);
      border-radius: 50%;
      background: var(--paper-page-indicator-inactive-color, color-mix(in srgb, var(--_color) 35%, transparent));
      transition: background-color 150ms, transform 150ms;
    }

    button[aria-selected='true']::before {
      background: var(--_color);
    }

    button:hover::before {
      transform: scale(1.25);
    }

    button:focus-visible {
      outline: 2px solid var(--_color);
      outline-offset: -1px;
    }

    @media (prefers-reduced-motion: reduce) {
      button::before {
        transition: none;
      }
    }

    @media (forced-colors: active) {
      button::before {
        box-sizing: border-box;
        border: 1px solid CanvasText;
        background: Canvas;
      }

      button[aria-selected='true']::before {
        border-color: Highlight;
        background: Highlight;
      }
    }
  `;

  static override properties: PropertyDeclarations = {
    for: { type: String },
    count: { type: Number },
    selected: { type: Number },
    vertical: { type: Boolean, reflect: true },
    wheel: { type: Boolean },
    wheelDelay: { type: Number, attribute: 'wheel-delay' },
    wheelTrap: { type: Boolean, attribute: 'wheel-trap' },
    label: { type: String },
  };

  declare for: string | null | undefined;
  declare count: number;
  declare selected: number;
  declare vertical: boolean;
  declare wheel: boolean;
  declare wheelDelay: number;
  declare wheelTrap: boolean;
  declare label: string;

  private _target: Pages | null = null;
  /** El último giro de rueda que pasó página: los siguientes del mismo gesto no cuentan. */
  private readonly _wheel = new WheelPager({
    can: (direction) => {
      const next = this.selectedIndex + direction;
      return next >= 0 && next < this.pageCount;
    },
    go: (direction) => this.go(this.selectedIndex + direction),
    delay: () => this.wheelDelay,
    trap: () => this.wheelTrap,
  });

  constructor() {
    super();
    this.addEventListener('keydown', this._onKey);
    this.count = 0;
    this.selected = 0;
    this.vertical = false;
    this.wheel = false;
    this.wheelDelay = GESTURE_GAP;
    this.wheelTrap = false;
    this.label = 'Página {n} de {count}';
  }

  /** Cuántos puntos hay: las páginas de `for` o `count`. */
  get pageCount(): number {
    return this._target ? (this._target.items?.length ?? 0) : Math.max(0, Math.floor(this.count || 0));
  }

  /** La posición de la página elegida, o -1. */
  get selectedIndex(): number {
    const target = this._target;
    if (!target) return this.pageCount ? Math.min(Math.max(0, Math.floor(this.selected || 0)), this.pageCount - 1) : -1;
    const item = target.selectedItem ?? null;
    if (!item) return -1;
    return target.indexOf ? target.indexOf(item) : (target.items ?? []).indexOf(item);
  }

  /** Va a la página `index` (de las de `for` o de las propias). */
  go(index: number): void {
    const count = this.pageCount;
    if (!count) return;
    const next = Math.min(Math.max(0, index), count - 1);
    if (next === this.selectedIndex) return;
    const target = this._target;
    if (target) {
      if (target.selectIndex) target.selectIndex(next);
      else target.selected = next;
    } else {
      this.selected = next;
      this.dispatchEvent(new CustomEvent('selected-changed', { detail: { value: next } }));
    }
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    this.requestUpdate();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) this.setAttribute('role', 'tablist');
    this._link();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._targetWatch.stop();
    this._watch(null);
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('for') && this.hasUpdated) this._link();
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('wheel') || changed.has('for')) this._watchWheel();
    if (changed.has('vertical')) this.setAttribute('aria-orientation', this.vertical ? 'vertical' : 'horizontal');
    this.toggleAttribute('empty', this.pageCount === 0);
    this._linkPanels();
  }

  override render() {
    const count = this.pageCount;
    const current = this.selectedIndex;
    const focusable = current >= 0 ? current : 0;
    const dots = Array.from({ length: count }, (_, i) => {
      const chosen = i === current;
      const name = this.label.replace('{n}', String(i + 1)).replace('{count}', String(count));
      return html`<button
        part=${chosen ? 'dot selected' : 'dot'}
        role="tab"
        aria-selected=${chosen ? 'true' : 'false'}
        aria-label=${name}
        tabindex=${i === focusable ? '0' : '-1'}
        @click=${() => this.go(i)}
      ></button>`;
    });
    return html`${dots}`;
  }

  /** El destino puede llegar después, o cambiarse por otro. */
  private readonly _targetWatch = new IdWatch(this, () => this._link());

  private _link(): void {
    if (!this.isConnected) return;
    const named = (this._targetWatch.watch([this.for])[0] as Pages | undefined) ?? null;
    const target = this.for
      ? named
      : this.hasAttribute('count')
        ? null
        : this._parentPages();
    this._watch(target);
    if (target && !target.matches(':defined')) {
      void customElements.whenDefined(target.localName).then(() => this.requestUpdate());
    }
    this.requestUpdate();
  }

  /**
   * Sin `for` ni `count`: las páginas que lo contienen, si son una selección
   * (`paper-card-stack`, con el indicador en `slot="indicator"`).
   */
  private _parentPages(): Pages | null {
    const parent = this.parentElement as Pages | null;
    if (!parent || !parent.localName.includes('-')) return null;
    if (!parent.matches(':defined')) {
      void customElements.whenDefined(parent.localName).then(() => this._link());
      return null;
    }
    return typeof parent.selectIndex === 'function' && Array.isArray(parent.items) ? parent : null;
  }

  private _watch(target: Pages | null): void {
    if (target === this._target) return;
    const old = this._target;
    for (const type of ['selected-changed', 'iron-items-changed', 'iron-select']) {
      old?.removeEventListener(type, this._refresh);
      target?.addEventListener(type, this._refresh);
    }
    this._target = target;
    this._watchWheel();
  }

  private _watchWheel(): void {
    this._wheel.listen(this.wheel ? this._target : null);
  }

  /** Cada punto controla su página, para los lectores de pantalla. */
  private _linkPanels(): void {
    const items = this._target?.items ?? [];
    const dots = this.renderRoot.querySelectorAll<AriaReflection>('button');
    dots.forEach((dot, i) => {
      if ('ariaControlsElements' in dot) dot.ariaControlsElements = items[i] ? [items[i]] : null;
    });
  }

  private readonly _refresh = (): void => this.requestUpdate();

  private readonly _onKey = (event: KeyboardEvent): void => {
    const rtl = getComputedStyle(this).direction === 'rtl';
    const [left, right] = rtl ? ['ArrowRight', 'ArrowLeft'] : ['ArrowLeft', 'ArrowRight'];
    const current = Math.max(0, this.selectedIndex);
    let next: number | null = null;
    if (event.key === 'ArrowUp' || event.key === left) next = current - 1;
    else if (event.key === 'ArrowDown' || event.key === right) next = current + 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = this.pageCount - 1;
    if (next === null) return;
    event.preventDefault();
    this.go(next);
    void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>('button[tabindex="0"]')?.focus());
  };

}

if (!customElements.get('paper-page-indicator')) customElements.define('paper-page-indicator', PaperPageIndicator);

declare global {
  interface HTMLElementTagNameMap {
    'paper-page-indicator': PaperPageIndicator;
  }
}
