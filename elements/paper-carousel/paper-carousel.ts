/**
 * `paper-carousel`: una fila de elementos que se recorre deslizando.
 *
 * Propio de Paper. El funcionamiento se adapta del carrusel de Material Design
 * 3: varios diseños (de varios a la vez, héroe, héroe centrado, sin contener y
 * de pantalla completa), el elemento elegido es el que queda al principio, los
 * demás se encogen según su sitio, y se puede recorrer con el dedo, el ratón o
 * el teclado. El aspecto es el de Paper.
 */
import { css, html, unsafeCSS, type PropertyDeclarations, type PropertyValues } from 'lit';
import { ASIDE_SELECTOR } from '../iron-behaviors/composition.js';
import { resolveLocale } from '../iron-behaviors/locale.js';
import { GESTURE_GAP, WheelPager } from '../iron-behaviors/wheel-pager.js';
import { IronSelectableElement } from '../iron-selector/iron-selectable.js';
import { paperFontCommonBase } from '../paper-styles/typography.js';

const asides = unsafeCSS(ASIDE_SELECTOR);

export type PaperCarouselLayout = 'multi-browse' | 'hero' | 'hero-center' | 'uncontained' | 'full-screen';

const DYNAMIC: readonly PaperCarouselLayout[] = ['multi-browse', 'hero', 'hero-center'];

export interface PaperCarouselLabels {
  /** Qué es, para un lector de pantalla: el conjunto y cada pieza. */
  carousel: string;
  item: string;
  /** `{index}` y `{total}`. */
  position: string;
}

const LABELS: Record<string, PaperCarouselLabels> = {
  es: { carousel: 'carrusel', item: 'elemento', position: '{index} de {total}' },
  en: { carousel: 'carousel', item: 'slide', position: '{index} of {total}' },
};

/** La etiqueta que puso el carrusel a cada elemento, para no tocar las del autor. */
const ownLabels = new WeakMap<HTMLElement, string>();

/** Los que hace grupos el carrusel: un enlace, una imagen o lo que ya traiga su papel siguen siendo lo que son. */
const grouped = new WeakSet<HTMLElement>();
const speaksForItself = (item: HTMLElement) => !grouped.has(item) && (item.hasAttribute('role') || item.matches('a, button, img, picture, video'));

const lerp = (from: number, to: number, t: number) => from + (to - from) * t;

/**
 * ```html
 * <paper-carousel id="fotos" layout="multi-browse" item-width="186">
 *   <paper-card>…</paper-card>
 *   <paper-card>…</paper-card>
 * </paper-carousel>
 * <paper-page-indicator for="fotos"></paper-page-indicator>
 * ```
 *
 * Cada hijo sin `slot` es un elemento del carrusel, de la altura del carrusel.
 *
 * - `layout`:
 *   - `multi-browse` (por defecto): elementos grandes, uno mediano y uno
 *     pequeño, que cambian de tamaño al deslizar.
 *   - `hero`: uno muy grande y uno pequeño. `hero-center`: uno grande al centro
 *     con uno pequeño a cada lado.
 *   - `uncontained`: los elementos con su ancho natural, sin cambiar de tamaño.
 *     Con `snap` se paran siempre al principio de uno.
 *   - `full-screen`: uno por pantalla, en vertical.
 * - `item-width` (186) el ancho de los grandes, `small-width` (48) el de los
 *   pequeños y `gap` (8) la separación, en píxeles.
 * - Es una selección (`selected`, `selectedItem`, `selectIndex`, `selectNext`,
 *   `items`): el elegido es el primero que se ve entero. Elegir uno desliza
 *   hasta él, y pulsar uno que no es el primero lo elige. Por eso un
 *   `paper-page-indicator for="id"` lo sigue sin más.
 * - Rueda del ratón: sobre el carrusel pasa de un elemento a otro, de uno en
 *   uno por gesto; en el primero o el último deja seguir a la página. `no-wheel`
 *   la quita, `wheel-delay` (450 ms) cambia la pausa que separa un gesto de otro
 *   y `wheel-trap` la deja siempre del carrusel. En `full-screen` la rueda
 *   desplaza en vertical, como siempre.
 * - Teclado: flechas y Inicio/Fin con el carrusel enfocado.
 * - Cada elemento es un grupo que dice su sitio («2 de 6»). Un enlace, un botón,
 *   una imagen o lo que ya traiga `role` siguen siendo lo que son.
 * - Lo que lee un lector de pantalla sale en el idioma de `locale` (si no, el
 *   `lang` del marcado), en español o inglés; la propiedad `labels` lo cambia.
 *
 * Eventos: `selected-changed` (cambia el elegido, también al deslizar).
 *
 * Variables: `--paper-carousel-height` (lo que miden los elementos a lo alto,
 * 200px), `--paper-carousel-item-radius` (las esquinas de cada elemento, 12px),
 * `--paper-carousel-shadow-space` (lo que sobresale por arriba y por abajo la
 * zona que recorta, para que se vea entera la sombra de un elemento que mide el
 * 100%, 12px), `--paper-carousel-edge-space` (lo mismo, a los lados, 12px).
 *
 * Partes: `scroller` (la zona que se desliza).
 *
 * @slot - Los elementos del carrusel.
 */
export class PaperCarousel extends IronSelectableElement {
  /** Deslizar dentro del carrusel es suyo. */
  static readonly keepsOwnDrag: boolean = true;
  /** Pasar de un elemento a otro no es elegir en el menú que lo contenga. */
  static readonly choosesForItself: boolean = true;

  static override styles = [
    paperFontCommonBase,
    css`
      :host {
        display: block;
        position: relative;
        box-sizing: border-box;
        height: var(--paper-carousel-height, 200px);
        outline: none;
      }

      :host([hidden]) {
        display: none !important;
      }

      :host([layout='full-screen']) {
        height: 100%;
      }

      :host(:focus-visible) {
        outline: 2px solid var(--primary-color, light-dark(#3f51b5, #9fa8da));
        outline-offset: 2px;
      }

      /*
       * La zona que recorta sobresale del carrusel por arriba y abajo
       * (--paper-carousel-shadow-space) y a los lados (--paper-carousel-edge-space):
       * los elementos miden justo el alto del carrusel y su sombra se ve entera.
       */
      #scroller {
        box-sizing: border-box;
        --_space: var(--paper-carousel-edge-space, 12px);
        --_shadow: var(--paper-carousel-shadow-space, 12px);
        position: absolute;
        inset-block: calc(-1 * var(--_shadow));
        inset-inline: calc(-1 * var(--_space));
        padding: var(--_shadow) var(--_space);
        scroll-padding-inline: var(--_space);
        overflow-x: auto;
        overflow-y: hidden;
        overscroll-behavior-x: contain;
        scroll-snap-type: x mandatory;
        scrollbar-width: none;
        outline: none;
      }

      #scroller::-webkit-scrollbar {
        display: none;
      }

      #sizer {
        position: relative;
        height: 100%;
      }

      #stage {
        position: sticky;
        inset-inline-start: 0;
        height: 100%;
      }

      .snap {
        position: absolute;
        top: 0;
        width: 1px;
        height: 1px;
        scroll-snap-align: start;
      }

      #stage ::slotted(:not([slot], ${asides})) {
        position: absolute;
        inset-inline-start: 0;
        top: 0;
        height: 100%;
        margin: 0;
        box-sizing: border-box;
        overflow: hidden;
        border-radius: var(--paper-carousel-item-radius, 12px);
        will-change: transform, width;
      }

      /* Sin contener */
      :host([layout='uncontained']) #scroller {
        display: flex;
        gap: var(--_paper-carousel-gap, 8px);
        scroll-padding-inline: var(--_space);
        scroll-snap-type: none;
      }

      :host([layout='uncontained'][snap]) #scroller {
        scroll-snap-type: x mandatory;
      }

      :host([layout='uncontained']) ::slotted(:not([slot], ${asides})) {
        flex: none;
        height: 100%;
        box-sizing: border-box;
        scroll-snap-align: start;
        border-radius: var(--paper-carousel-item-radius, 12px);
        overflow: hidden;
      }

      /* Pantalla completa */
      :host([layout='full-screen']) #scroller {
        --_space: 0px;
        --_shadow: 0px;
        display: flex;
        flex-direction: column;
        overflow-x: hidden;
        overflow-y: auto;
        overscroll-behavior-y: contain;
        scroll-snap-type: y mandatory;
      }

      :host([layout='full-screen']) ::slotted(:not([slot], ${asides})) {
        flex: none;
        width: 100%;
        height: 100%;
        box-sizing: border-box;
        scroll-snap-align: start;
        overflow: hidden;
      }

      @media (prefers-reduced-motion: reduce) {
        #scroller {
          scroll-behavior: auto;
        }
      }
    `,
  ];

  static override properties: PropertyDeclarations = {
    locale: { type: String },
    labels: { attribute: false },
    layout: { type: String, reflect: true },
    itemWidth: { type: Number, attribute: 'item-width' },
    smallWidth: { type: Number, attribute: 'small-width' },
    gap: { type: Number },
    snap: { type: Boolean, reflect: true },
    noWheel: { type: Boolean, attribute: 'no-wheel' },
    wheelDelay: { type: Number, attribute: 'wheel-delay' },
    wheelTrap: { type: Boolean, attribute: 'wheel-trap' },
    _view: { state: true },
    _count: { state: true },
  };

  declare locale: string | undefined;
  declare labels: Partial<PaperCarouselLabels> | undefined;
  /** Cómo se reparten el sitio los elementos. */
  declare layout: PaperCarouselLayout;
  declare itemWidth: number;
  declare smallWidth: number;
  declare gap: number;
  declare snap: boolean;
  declare noWheel: boolean;
  declare wheelDelay: number;
  declare wheelTrap: boolean;
  declare private _view: number;
  declare private _count: number;

  /** La rueda del ratón pasa de un elemento a otro, de uno en uno por gesto. */
  private readonly _wheel = new WheelPager({
    can: (direction) => {
      const next = this._current() + direction;
      return next >= 0 && next < this.items.length;
    },
    go: (direction) => this.selectIndex(this._current() + direction),
    delay: () => this.wheelDelay,
    trap: () => this.wheelTrap,
  });
  private _frame = 0;
  private _observer: ResizeObserver | null = null;
  private _fromScroll: number | null = null;
  /** Hacia dónde va un desplazamiento pedido por código: hasta llegar, el que se ve no cambia la elección. */
  private _heading: number | null = null;
  private _headingTimer = 0;

  constructor() {
    super();
    this.selectable = `:not([slot], ${ASIDE_SELECTOR})`;
    this.layout = 'multi-browse';
    this.itemWidth = 186;
    this.smallWidth = 48;
    this.gap = 8;
    this.snap = false;
    this.noWheel = false;
    this.wheelDelay = GESTURE_GAP;
    this.wheelTrap = false;
    this._view = 0;
    this._count = 0;
    this.addEventListener('keydown', this._onKey);
    this.addEventListener('click', this._onClick);
    this.addEventListener('selected-changed', this._onSelected);
  }

  private _current(): number {
    return this.selectedItem ? this.items.indexOf(this.selectedItem as HTMLElement) : 0;
  }

  /** Con la rueda, salvo en pantalla completa, que ya se desliza sola en vertical. */
  private _listenWheel(): void {
    this._wheel.listen(this.isConnected && !this.noWheel && !this.vertical ? this : null);
  }

  private get dynamic(): boolean {
    return DYNAMIC.includes(this.layout);
  }

  private get vertical(): boolean {
    return this.layout === 'full-screen';
  }

  private get rtl(): boolean {
    return getComputedStyle(this).direction === 'rtl';
  }

  /** Lo que se desliza para pasar de un elemento al siguiente, en píxeles. */
  private get step(): number {
    return Math.max(1, this.itemWidth + this.gap);
  }

  private get scroller(): HTMLElement | null {
    return this.shadowRoot?.querySelector<HTMLElement>('#scroller') ?? null;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('tabindex')) this.setAttribute('tabindex', '0');
    this.setAttribute('role', 'region');
    this._describe();
    this._observer = new ResizeObserver(() => this._measure());
    this._observer.observe(this);
    this._listenWheel();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._observer?.disconnect();
    this._observer = null;
    this._wheel.listen(null);
    cancelAnimationFrame(this._frame);
    this._stopHeading();
  }

  protected override firstUpdated(): void {
    this._measure();
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.style.setProperty('--_paper-carousel-gap', `${this.gap}px`);
    if (changed.has('locale' as never) || changed.has('labels' as never)) this._describe();
    if (changed.has('noWheel' as never) || changed.has('layout' as never)) this._listenWheel();
    if (changed.has('layout' as never)) {
      if (changed.get('layout' as never) !== undefined) this._clearItemStyles();
      this.updateComplete.then(() => this._place());
    }
    if (['itemWidth', 'smallWidth', 'gap', '_view', '_count'].some((name) => changed.has(name as never))) this._place();
  }

  protected override _itemsChanged(added: HTMLElement[], removed: HTMLElement[]): void {
    super._itemsChanged(added, removed);
    this._count = this.items.length;
    for (const item of this.items) {
      if (speaksForItself(item)) continue;
      grouped.add(item);
      item.setAttribute('role', 'group');
    }
    this._describe();
    if (this.items.length && (this.selected === undefined || this.selected === null || !this.selectedItem)) this.selectIndex(0);
    this._schedule();
  }

  /** Dice qué es y qué lugar ocupa cada elemento, en el idioma de ahora. */
  private _describe(): void {
    const locale = resolveLocale(this.locale, this);
    const texts = { ...(LABELS[locale.split('-')[0]!] ?? LABELS['es']!), ...this.labels };
    const total = this.items.length;
    this.setAttribute('aria-roledescription', texts.carousel);
    this.items.forEach((item, index) => {
      if (!grouped.has(item)) return;
      item.setAttribute('aria-roledescription', texts.item);
      const label = item.getAttribute('aria-label');
      if (label !== null && label !== ownLabels.get(item)) return;
      const position = texts.position.replace('{index}', String(index + 1)).replace('{total}', String(total));
      ownLabels.set(item, position);
      item.setAttribute('aria-label', position);
    });
  }

  override render() {
    const dynamic = this.dynamic;
    // Sin `tabindex`, Chrome y Firefox harían de lo que se desliza otra parada, sin nombre. El foco es del carrusel.
    return html`<div id="scroller" part="scroller" tabindex="-1" @focus=${() => this.focus({ preventScroll: true })} @scroll=${this._onScroll} @pointerdown=${this._stopHeading} @wheel=${this._onWheel} @touchstart=${this._stopHeading}>
      ${dynamic
        ? html`<div id="sizer" style="width:${Math.max(0, (this._count - 1) * this.step + this._view)}px">
            <div id="stage" style="width:${this._view}px"><slot @slotchange=${this._onSlot}></slot></div>
            ${Array.from({ length: this._count }, (_, index) => html`<span class="snap" style="inset-inline-start:${index * this.step}px"></span>`)}
          </div>`
        : html`<slot @slotchange=${this._onSlot}></slot>`}
    </div>`;
  }

  private readonly _onSlot = (): void => this.forceSynchronousItemUpdate();

  private _measure(): void {
    // El ancho útil: sin el margen que se deja a cada lado para la sombra.
    const view = Math.max(0, (this.scroller?.clientWidth ?? 0) - 2 * this._space());
    if (view && view !== this._view) this._view = view;
    this._schedule();
  }

  private _schedule(): void {
    cancelAnimationFrame(this._frame);
    this._frame = requestAnimationFrame(() => this._place());
  }

  private _clearItemStyles(): void {
    for (const item of this.items) {
      item.style.removeProperty('width');
      item.style.removeProperty('transform');
      item.style.removeProperty('visibility');
    }
  }

  /** Los anchos de los sitios, del primero al último, y a cuántos del elegido empiezan. */
  private _slots(): { widths: number[]; first: number } {
    const view = this._view;
    const small = this.smallWidth;
    const gap = this.gap;
    const large = Math.min(this.itemWidth, Math.max(small, view));
    if (this.layout === 'hero') return { widths: [Math.max(small, view - small - gap), small], first: 0 };
    if (this.layout === 'hero-center') return { widths: [small, Math.max(small, view - 2 * small - 2 * gap), small], first: -1 };
    const larges = Math.max(1, Math.floor((view - small - 80 - 3 * gap) / (large + gap)));
    const medium = Math.min(large, Math.max(small, view - larges * large - small - (larges + 1) * gap));
    return { widths: [...Array(larges).fill(large), medium, small], first: 0 };
  }

  /** El margen que deja libre para la sombra, en píxeles. */
  private _space(): number {
    const value = parseFloat(getComputedStyle(this).getPropertyValue('--paper-carousel-edge-space'));
    return Number.isFinite(value) ? Math.max(0, value) : 12;
  }

  /** Coloca cada elemento según lo que se ha deslizado. */
  private _place(): void {
    if (!this.dynamic || !this._view) return;
    const scroller = this.scroller;
    if (!scroller) return;
    const { widths, first } = this._slots();
    const count = this.items.length;
    const position = Math.min(Math.max(Math.abs(scroller.scrollLeft) / this.step, 0), Math.max(0, count - 1));
    const base = Math.min(Math.floor(position), Math.max(0, count - 2));
    const t = count > 1 ? position - base : 0;
    const sign = this.rtl ? -1 : 1;
    let x = 0;
    this.items.forEach((item, index) => {
      const widthIn = (state: number) => widths[index - state - first] ?? 0;
      const width = lerp(widthIn(base), widthIn(base + 1), t);
      const visible = width >= 1;
      item.style.width = `${Math.max(0, width)}px`;
      item.style.transform = `translateX(${sign * x}px)`;
      item.style.visibility = visible ? '' : 'hidden';
      if (visible) x += width + this.gap;
    });
  }

  private _indexFromScroll(): number {
    const scroller = this.scroller;
    if (!scroller || !this.items.length) return 0;
    let index: number;
    if (this.dynamic) {
      index = Math.round(Math.abs(scroller.scrollLeft) / this.step);
    } else if (this.vertical) {
      index = Math.round(scroller.scrollTop / Math.max(1, scroller.clientHeight));
    } else {
      const start = scroller.getBoundingClientRect()[this.rtl ? 'right' : 'left'];
      index = this.items.findIndex((item) => {
        const box = item.getBoundingClientRect();
        return (this.rtl ? start - box.right : box.left - start) >= -2;
      });
      if (index < 0) index = this.items.length - 1;
    }
    return Math.min(Math.max(index, 0), this.items.length - 1);
  }

  private readonly _onScroll = (): void => {
    if (this.dynamic) this._schedule();
    const index = this._indexFromScroll();
    if (this._heading !== null) {
      if (index !== this._heading) return;
      this._stopHeading();
    }
    if (this.items.indexOf(this.selectedItem as HTMLElement) === index) return;
    this._fromScroll = index;
    this.selectIndex(index);
  };

  /** Al elegir otro (con el teclado, un clic o desde fuera), desliza hasta él. */
  private readonly _onSelected = (): void => {
    const index = this.selectedItem ? this.items.indexOf(this.selectedItem as HTMLElement) : -1;
    if (index < 0) return;
    if (this._fromScroll === index) {
      this._fromScroll = null;
      return;
    }
    this._scrollTo(index);
  };

  private _stopHeading(): void {
    this._heading = null;
    clearTimeout(this._headingTimer);
  }

  /** Si la rueda pasa de elemento, no desplaza: lo que queda del giro no cambia adónde se va. */
  private readonly _onWheel = (): void => {
    if (this.noWheel || this.vertical) this._stopHeading();
  };

  private _scrollTo(index: number): void {
    const scroller = this.scroller;
    const item = this.items[index];
    if (!scroller || !item) return;
    this._heading = index;
    clearTimeout(this._headingTimer);
    this._headingTimer = window.setTimeout(() => this._stopHeading(), 1200);
    const behavior: ScrollBehavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    if (this.dynamic) {
      scroller.scrollTo({ left: (this.rtl ? -1 : 1) * index * this.step, behavior });
    } else if (this.vertical) {
      scroller.scrollTo({ top: index * scroller.clientHeight, behavior });
    } else {
      const delta = item.getBoundingClientRect()[this.rtl ? 'right' : 'left'] - scroller.getBoundingClientRect()[this.rtl ? 'right' : 'left'];
      scroller.scrollBy({ left: delta, behavior });
    }
  }

  private readonly _onClick = (event: Event): void => {
    const item = this.items.find((candidate) => event.composedPath().includes(candidate));
    if (item && item !== this.selectedItem) this.selectIndex(this.items.indexOf(item));
  };

  private readonly _onKey = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.target !== this) return;
    const forward = this.vertical ? 'ArrowDown' : this.rtl ? 'ArrowLeft' : 'ArrowRight';
    const backward = this.vertical ? 'ArrowUp' : this.rtl ? 'ArrowRight' : 'ArrowLeft';
    const count = this.items.length;
    const current = this.selectedItem ? this.items.indexOf(this.selectedItem as HTMLElement) : 0;
    let next = current;
    if (event.key === forward) next = Math.min(count - 1, current + 1);
    else if (event.key === backward) next = Math.max(0, current - 1);
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = count - 1;
    else return;
    event.preventDefault();
    if (next !== current) this.selectIndex(next);
  };
}

if (!customElements.get('paper-carousel')) customElements.define('paper-carousel', PaperCarousel);

declare global {
  interface HTMLElementTagNameMap {
    'paper-carousel': PaperCarousel;
  }
}
