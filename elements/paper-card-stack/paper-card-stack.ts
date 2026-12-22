/**
 * `paper-card-stack` sobre Lit: tarjetas apiladas, una encima de otra.
 *
 * No está en los originales de Polymer. Lo pidió quien usa la colección para el
 * detalle de las filas de `paper-table`; el aspecto es el de Paper.
 */
import { css, html, unsafeCSS, type PropertyDeclarations, type PropertyValues } from 'lit';
import { ASIDE_SELECTOR } from '../iron-behaviors/composition.js';
import { GESTURE_GAP, WheelPager } from '../iron-behaviors/wheel-pager.js';
import { IronSelectableElement, type IronSelectableValue } from '../iron-selector/iron-selectable.js';

const asides = unsafeCSS(ASIDE_SELECTOR);

/** Las páginas: los hijos sin `slot` que no sean rótulos, ventanas ni piezas sin dibujo. */
const PAGES = `:not([slot], ${ASIDE_SELECTOR})`;

const DURATION = 280;
const EASING = 'cubic-bezier(0.4, 0, 0.2, 1)';
/** Lo que sube (o baja) la tarjeta que se va. */
const LIFT = 24;

/** Lo que había antes de cambiar de tarjeta, para animar desde ahí. */
interface Before {
  top: HTMLElement | null;
  peek: HTMLElement | null;
  topBox: DOMRect | null;
  peekBox: DOMRect | null;
}

/**
 * Un mazo de tarjetas: se ve la elegida y, debajo, el borde de la siguiente.
 * Al pasar a la siguiente, la de arriba se desliza hacia arriba y sube la de
 * abajo; al volver, baja la anterior y la de arriba vuelve al mazo. Puede
 * haber muchas; solo se ven dos.
 *
 *     <paper-card-stack wheel>
 *       <paper-card>Si se asigna hoy…</paper-card>
 *       <paper-card>Socios…</paper-card>
 *       <paper-card>Historial…</paper-card>
 *       <paper-page-indicator slot="indicator" vertical></paper-page-indicator>
 *     </paper-card-stack>
 *
 * - Las tarjetas son sus hijos (normalmente `paper-card`). La elegida
 *   (`selected`, por posición o con `attr-for-selected`) va encima; sin
 *   elegir, la primera. `selectNext()`, `selectPrevious()`, `select(valor)`.
 * - `slot="indicator"`: un `paper-page-indicator`, a la derecha y en medio de
 *   la tarjeta; sin `for`, ya sabe de qué mazo es. Unas `paper-tabs` con
 *   `for` también lo mueven, como a un `iron-pages`.
 * - `wheel`: la rueda del ratón sobre el mazo pasa de una en una por gesto;
 *   en la primera o la última deja seguir a la página.
 * - `wheel-delay`: la pausa, en milisegundos (450 por defecto), sin giros de
 *   rueda que separa un gesto de otro. Menos, responde antes a un giro nuevo
 *   (con inercia, puede pasar más de una); más, un gesto largo pasa una sola.
 * - `wheel-trap`: la rueda sobre el mazo es siempre suya: en la primera o la
 *   última tarjeta no pasa a la página ni a un menú o diálogo de detrás.
 * - `no-animation`: cambia sin animar (tampoco anima si el sistema pide
 *   menos movimiento).
 * - Todas miden lo que la más alta. La de debajo lleva el atributo `peek`;
 *   la que se va mientras se anima, `leaving`. Las que no están arriba
 *   llevan `inert`: no se llega a ellas con Tab ni las leen los lectores de
 *   pantalla.
 *
 * Variables: `--paper-card-stack-peek` (10px, lo que asoma la de debajo),
 * `--paper-card-stack-inset` (lo que entra por cada lado, entre 12px y
 * 32px), `--paper-card-stack-indicator-inset` (16px, del indicador al
 * borde). Eventos: los de la selección (`selected-changed`, `iron-select`…).
 * Partes: `deck` (el mazo) e `indicator` (el sitio del indicador).
 */
export class PaperCardStack extends IronSelectableElement {
  static readonly choosesForItself: boolean = true;

  static override styles = css`
    :host {
      display: block;
      position: relative;
      box-sizing: border-box;
      padding-bottom: var(--paper-card-stack-peek, 10px);
      --_peek: var(--paper-card-stack-peek, 10px);
      --_inset: var(--paper-card-stack-inset, clamp(12px, 3.5%, 32px));
    }

    :host([hidden]) {
      display: none !important;
    }

    #deck {
      display: grid;
      position: relative;
    }

    /* Todas en la misma celda: miden lo que la más alta. */
    ::slotted(:not([slot], ${asides})) {
      grid-area: 1 / 1;
      min-width: 0;
      box-sizing: border-box;
    }

    /* Solo se ven la de arriba y la de debajo (y la que se va, al animar). */
    ::slotted(:not([slot], .iron-selected, [peek], [leaving], ${asides})) {
      visibility: hidden;
    }

    ::slotted(.iron-selected) {
      z-index: 2;
    }

    ::slotted([peek]) {
      z-index: 1;
      margin-inline: var(--_inset);
      transform: translateY(var(--_peek));
      pointer-events: none;
    }

    ::slotted([leaving]) {
      z-index: 3;
      pointer-events: none;
    }

    ::slotted([leaving='under']) {
      z-index: 1;
    }

    ::slotted([peek][leaving]) {
      z-index: 0;
    }

    #indicator {
      position: absolute;
      top: 0;
      bottom: var(--_peek);
      inset-inline-end: var(--paper-card-stack-indicator-inset, 16px);
      z-index: 4;
      display: flex;
      align-items: center;
      pointer-events: none;
    }

    ::slotted([slot='indicator']) {
      pointer-events: auto;
    }
  `;

  static override properties: PropertyDeclarations = {
    wheel: { type: Boolean, reflect: true },
    wheelDelay: { type: Number, attribute: 'wheel-delay' },
    wheelTrap: { type: Boolean, attribute: 'wheel-trap' },
    noAnimation: { type: Boolean, attribute: 'no-animation' },
  };

  declare wheel: boolean;
  declare wheelDelay: number;
  declare wheelTrap: boolean;
  declare noAnimation: boolean;

  private _before: Before | null = null;
  private _pending = false;
  /** Lo que hay que limpiar si una animación se corta. */
  private _running: Array<{ animation: Animation; done: () => void }> = [];
  /** Las tarjetas a las que el mazo puso `inert`. */
  private readonly _inert = new WeakSet<HTMLElement>();
  private readonly _wheel = new WheelPager({
    can: (direction) => {
      const next = this._index() + direction;
      return next >= 0 && next < this.items.length;
    },
    go: (direction) => this.selectIndex(this._index() + direction),
    delay: () => this.wheelDelay,
    trap: () => this.wheelTrap,
  });

  constructor() {
    super();
    this.wheel = false;
    this.wheelDelay = GESTURE_GAP;
    this.wheelTrap = false;
    this.noAnimation = false;
    this.selectable = PAGES;
    // Pulsar una tarjeta no la elige.
    this.activateEvent = '';
  }

  /** La tarjeta de un valor de `selected`; la usa `paper-tabs`. */
  panelFor(value: IronSelectableValue | null | undefined): HTMLElement | undefined {
    return this._valueToItem(value);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._wheel.listen(this.wheel ? this : null);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._wheel.listen(null);
    this._finish();
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    if (changed.has('wheel')) this._wheel.listen(this.wheel && this.isConnected ? this : null);
  }

  override render() {
    return html`<div id="deck" part="deck"><slot @slotchange=${this._onSlot}></slot></div>
      <div id="indicator" part="indicator"><slot name="indicator"></slot></div>`;
  }

  protected override _applySelection(item: HTMLElement, selected: boolean): void {
    // Antes de mover clases, dónde estaba cada tarjeta (una vez por cambio).
    if (!this._before) {
      this._finish();
      const top = this._top();
      const peek = this._peekOf(top);
      this._before = {
        top,
        peek,
        topBox: top && this._animates() ? top.getBoundingClientRect() : null,
        peekBox: peek && this._animates() ? peek.getBoundingClientRect() : null,
      };
    }
    super._applySelection(item, selected);
    this._schedule();
  }

  protected override _itemsChanged(): void {
    if (this.selected === undefined || this.selected === null || !this.selectedItem) {
      if (this.items.length) this.selectIndex(0);
    }
    this._schedule();
  }

  private readonly _onSlot = (): void => this.forceSynchronousItemUpdate();

  private _index(): number {
    return this.selectedItem ? this.indexOf(this.selectedItem) : -1;
  }

  /** La de arriba: la elegida (sin `leaving`). */
  private _top(): HTMLElement | null {
    return this.items.find((item) => item.classList.contains(this.selectedClass || 'iron-selected')) ?? null;
  }

  /** La que va debajo de `top`: la siguiente, si la hay. */
  private _peekOf(top: HTMLElement | null): HTMLElement | null {
    if (!top) return null;
    return this.items[this.indexOf(top) + 1] ?? null;
  }

  /** Lo que asoma la de debajo, en píxeles. */
  private _peekSize(): string {
    return getComputedStyle(this).getPropertyValue('--_peek').trim() || '10px';
  }

  private _animates(): boolean {
    return !this.noAnimation && this.hasUpdated && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  private _schedule(): void {
    if (this._pending) return;
    this._pending = true;
    queueMicrotask(() => {
      this._pending = false;
      this._restack();
    });
  }

  /** Pone `peek` en la de debajo y anima el cambio. */
  private _restack(): void {
    const before = this._before;
    this._before = null;
    const top = this._top();
    const peek = this._peekOf(top);
    for (const item of this.items) {
      if (item !== peek) item.removeAttribute('peek');
      // Solo la de arriba se usa: a las demás no se llega con Tab.
      this._setInert(item, item !== top);
    }
    if (peek) peek.setAttribute('peek', '');
    // La primera vez que se muestra no hay de dónde animar.
    if (!before?.top || !this._animates() || before.top === top || !this.isConnected) return;
    const from = before.top ? this.indexOf(before.top) : -1;
    const to = top ? this.indexOf(top) : -1;
    if (to >= from) this._forward(before, top, peek);
    else this._backward(before, top, peek);
  }

  /** Hacia delante: la de arriba sube y se va, la de debajo sube a su sitio. */
  private _forward(before: Before, top: HTMLElement | null, peek: HTMLElement | null): void {
    const old = before.top;
    if (old) this._leave(old, 'up', [{ transform: 'none', opacity: 1 }, { transform: `translateY(-${LIFT}px)`, opacity: 0 }]);
    if (top) {
      if (top === before.peek && before.peekBox) this._flip(top, before.peekBox);
      else this._play(top, [{ transform: `translateY(${this._peekSize()})`, opacity: 0 }, { opacity: 1 }]);
    }
    if (before.peek && before.peek !== top && before.peek !== peek) this._leave(before.peek, 'peek', [{ opacity: 1 }, { opacity: 0 }]);
    // La nueva de debajo sale de detrás de la de arriba.
    if (peek && peek !== before.peek) this._play(peek, [{ transform: 'translateY(0)', opacity: 0 }, { opacity: 1 }]);
  }

  /** Hacia atrás: la anterior baja desde arriba y la de arriba vuelve al mazo. */
  private _backward(before: Before, top: HTMLElement | null, peek: HTMLElement | null): void {
    const old = before.top;
    if (top) this._play(top, [{ transform: `translateY(-${LIFT}px)`, opacity: 0 }, { opacity: 1 }]);
    if (old) {
      if (old === peek && before.topBox) this._flip(old, before.topBox);
      else this._leave(old, 'under', [{ opacity: 1 }, { opacity: 0 }]);
    }
    if (before.peek && before.peek !== peek && before.peek !== top) this._leave(before.peek, 'peek', [{ opacity: 1 }, { opacity: 0 }]);
  }

  /** Anima una tarjeta que se va: sigue a la vista hasta terminar. */
  private _leave(card: HTMLElement, how: 'up' | 'under' | 'peek', keyframes: Keyframe[]): void {
    card.setAttribute('leaving', how === 'peek' ? '' : how);
    if (how === 'peek') card.setAttribute('peek', '');
    this._setInert(card, true);
    this._play(card, keyframes, () => {
      card.removeAttribute('leaving');
      if (how === 'peek' && card !== this._peekOf(this._top())) card.removeAttribute('peek');
      this._setInert(card, card !== this._top());
    });
  }

  /** De donde estaba a donde está ahora, sin saltos (FLIP). */
  private _flip(card: HTMLElement, from: DOMRect): void {
    const to = card.getBoundingClientRect();
    if (!to.width || !to.height) return;
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    const sx = from.width / to.width;
    const sy = from.height / to.height;
    // Lo medido ya lleva su transformación final (la de debajo baja un poco).
    const end = getComputedStyle(card).transform;
    const rest = end === 'none' ? '' : ` ${end}`;
    this._play(card, [{ transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})${rest}` }, { transform: end }]);
  }

  private _play(card: HTMLElement, keyframes: Keyframe[], done: () => void = () => {}): void {
    const animation = card.animate(keyframes, { duration: DURATION, easing: EASING });
    const entry = { animation, done };
    this._running.push(entry);
    animation.addEventListener('finish', () => {
      const index = this._running.indexOf(entry);
      if (index === -1) return;
      this._running.splice(index, 1);
      done();
    });
  }

  /** Termina en seco lo que se esté animando (llega otro cambio). */
  private _finish(): void {
    const running = this._running;
    this._running = [];
    for (const { animation, done } of running) {
      animation.cancel();
      done();
    }
  }

  private _setInert(card: HTMLElement, inert: boolean): void {
    if (inert) {
      if (card.inert) return;
      card.inert = true;
      this._inert.add(card);
    } else if (this._inert.has(card)) {
      card.inert = false;
      this._inert.delete(card);
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-card-stack': PaperCardStack;
  }
}

if (!customElements.get('paper-card-stack')) customElements.define('paper-card-stack', PaperCardStack);
