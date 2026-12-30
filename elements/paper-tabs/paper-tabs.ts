/**
 * `paper-tabs`: pestañas con una barra que señala la elegida.
 *
 * El original usa `iron-resizable-behavior`; aquí se observan los tamaños con
 * `ResizeObserver`.
 *
 * Comportamiento y estilos tomados de `@polymer/paper-tabs` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, html, type PropertyDeclarations, type PropertyValues, unsafeCSS } from 'lit';
import { ASIDE_SELECTOR } from '../iron-behaviors/composition.js';
import { IdWatch } from '../iron-behaviors/element-link.js';
import { reducedMotion } from '../iron-behaviors/reduced-motion.js';
import { IronMenubarElement } from '../iron-menu-behavior/iron-menubar-behavior.js';
import '../paper-icon-button/paper-icon-button.js';
import './paper-tabs-icons.js';
import './paper-tab.js';

const asides = unsafeCSS(ASIDE_SELECTOR);

const SCROLL_STEP = 10;
const HOLD_DELAY = 1;
/** Lo que la barra se queda corta mientras se estira, en %. */
const BAR_MARGIN = 5;
const DRAG_THRESHOLD = 5;

interface BarPosition {
  width: number;
  left: number;
}

/** Destino de `for` que sabe qué página va con cada valor: `neon-animated-pages`. */
type Target = HTMLElement & {
  selected?: unknown;
  panelFor?: (value: unknown) => HTMLElement | undefined;
};

let panelIds = 0;

/**
 * `<paper-tabs selected="0"><paper-tab>Uno</paper-tab>…</paper-tabs>`
 *
 * `for="id"` (añadido propio) copia la selección en el `selected` de ese
 * elemento, por ejemplo un `neon-animated-pages`, sin script, y la pestaña
 * sigue a las páginas si otro las cambia (un `paper-page-indicator` sobre las
 * mismas). Las pestañas mandan al empezar. Si es de páginas,
 * además enlaza cada pestaña con la suya para los lectores de pantalla:
 * `aria-controls` en la pestaña y `role="tabpanel"` y `aria-labelledby` en la
 * página, sin pisar los atributos que ya tengan.
 *
 * Teclado: flechas laterales mueven el foco; Enter, Espacio, arriba y abajo
 * eligen; Inicio y Fin van a los extremos.
 *
 * Variables: `--paper-tabs-selection-bar-color` (el color de la raya; en el
 * original, amarillo).
 *
 * Partes: `container` (la ventana por la que se ven las pestañas), `content` (la
 * tira con todas) y `selection-bar` (la raya de la elegida).
 *
 * @slot - Las pestañas, `paper-tab`.
 */
export class PaperTabs extends IronMenubarElement {
  static readonly choosesForItself: boolean = true;

  static override styles = css`
    :host {
      display: flex;
      align-items: center;
      height: 48px;
      overflow: hidden;
      font-size: 14px;
      font-weight: 500;
      -webkit-user-select: none;
      user-select: none;
      -webkit-tap-highlight-color: transparent;
    }

    :host(:dir(rtl)) {
      flex-direction: row-reverse;
    }

    :host([hidden]) {
      display: none !important;
    }

    #tabsContainer {
      position: relative;
      flex: 1 1 auto;
      min-width: 0;
      height: 100%;
      white-space: nowrap;
      overflow: hidden;
    }

    :host([scrollable]:not([disable-drag])) #tabsContainer {
      touch-action: pan-y;
    }

    #tabsContent {
      display: flex;
      height: 100%;
      flex-basis: auto;
    }

    :host([scrollable]) #tabsContent {
      display: block;
      position: absolute;
      white-space: nowrap;
    }

    :host([scrollable][fit-container]) #tabsContent {
      display: flex;
      min-width: 100%;
    }

    :host([scrollable][fit-container]) #tabsContent > ::slotted(*) {
      flex: 1 0 auto;
    }

    /* Un rótulo, una insignia o un diálogo puestos entre las pestañas conservan su tamaño. */
    #tabsContent > ::slotted(:not(${asides})) {
      height: 100%;
    }

    paper-icon-button {
      flex: none;
      width: 48px;
      height: 48px;
      padding: 12px;
      margin: 0 4px;
    }

    paper-icon-button.hidden {
      display: none;
    }

    paper-icon-button.not-visible {
      opacity: 0;
      cursor: default;
    }

    #selectionBar {
      position: absolute;
      height: 0;
      bottom: 0;
      left: 0;
      right: 0;
      border-bottom: 2px solid var(--paper-tabs-selection-bar-color, var(--paper-indigo-500, light-dark(#3f51b5, #9fa8da)));
      transform: scale(0);
      transform-origin: left center;
      transition: transform;
    }

    :host([align-bottom]) #selectionBar {
      top: 0;
      bottom: auto;
    }

    :host([no-bar]) #selectionBar {
      display: none;
    }

    #selectionBar.expand {
      transition-duration: 0.15s;
      transition-timing-function: cubic-bezier(0.4, 0, 1, 1);
    }

    #selectionBar.contract {
      transition-duration: 0.18s;
      transition-timing-function: cubic-bezier(0, 0, 0.2, 1);
    }
  `;

  static override properties: PropertyDeclarations = {
    noink: { type: Boolean, reflect: true },
    noBar: { type: Boolean, attribute: 'no-bar', reflect: true },
    noSlide: { type: Boolean, attribute: 'no-slide' },
    scrollable: { type: Boolean, reflect: true },
    fitContainer: { type: Boolean, attribute: 'fit-container', reflect: true },
    disableDrag: { type: Boolean, attribute: 'disable-drag', reflect: true },
    hideScrollButtons: { type: Boolean, attribute: 'hide-scroll-buttons' },
    alignBottom: { type: Boolean, attribute: 'align-bottom', reflect: true },
    autoselect: { type: Boolean },
    autoselectDelay: { type: Number, attribute: 'autoselect-delay' },
    for: { type: String },
    _leftHidden: { state: true },
    _rightHidden: { state: true },
  };

  /** Sin onda al pulsar. */
  declare noink: boolean;
  /** Sin la raya que señala la elegida. */
  declare noBar: boolean;
  /** La raya cambia de pestaña de golpe, sin deslizarse. */
  declare noSlide: boolean;
  /** Cada pestaña mide lo suyo y, si no caben, se desplazan. */
  declare scrollable: boolean;
  /** Con `scrollable`, si caben todas, llenan el ancho. */
  declare fitContainer: boolean;
  /** Con `scrollable`, no se desplazan arrastrando. */
  declare disableDrag: boolean;
  /** Con `scrollable`, sin las flechas de los extremos. */
  declare hideScrollButtons: boolean;
  /** La raya va arriba: para unas pestañas puestas debajo de su contenido. */
  declare alignBottom: boolean;
  /** Mover el foco con las flechas también elige. */
  declare autoselect: boolean;
  /** Los milisegundos que espera `autoselect` antes de elegir. */
  declare autoselectDelay: number;
  /** El `id` de las páginas que siguen a las pestañas. */
  declare for: string | null | undefined;
  private declare _leftHidden: boolean;
  private declare _rightHidden: boolean;

  /** Dónde debe quedar la barra. */
  private _target: BarPosition = { width: 0, left: 0 };
  private _barLeft = 0;
  private _previousTab: HTMLElement | null = null;
  private _holdTimer: number | undefined;
  private _pending: { item: HTMLElement; timer: number } | undefined;
  private _drag: { pointer: number; x: number; moved: boolean } | undefined;
  private readonly _resizeObserver = new ResizeObserver(() => this._onSizingChanged());
  /** Destino de `for` cuyos cambios de páginas se escuchan. */
  private _watched: Target | null = null;
  /** Atributos de enlace puestos por este elemento. */
  private _links: [element: Element, name: string, value: string][] = [];

  constructor() {
    super();
    this.selectable = 'paper-tab';
    this.noink = false;
    this.noBar = false;
    this.noSlide = false;
    this.scrollable = false;
    this.fitContainer = false;
    this.disableDrag = false;
    this.hideScrollButtons = false;
    this.alignBottom = false;
    this.autoselect = false;
    this.autoselectDelay = 0;
    this._leftHidden = true;
    this._rightHidden = true;
    this.addEventListener('click', () => this._cancelActivation());
    this.addEventListener('keyup', this._onArrowKeyUp);
    this.addEventListener('focusout', this._onItemBlur);
    this.addEventListener('selected-changed', () => {
      this._syncTarget();
    });
  }

  protected override get _defaultRole(): string {
    return 'tablist';
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasUpdated) return;
    this._observeSizes();
    this._targetWatch.watch([this.for]);
    this._linkPanels();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._resizeObserver.disconnect();
    this._stopScrolling();
    this._endDrag();
    this._cancelActivation();
    this._targetWatch.stop();
    this._unlinkPanels();
    this._watch(null);
  }

  protected override firstUpdated(): void {
    this._observeSizes();
    this._syncTarget();
    this._linkPanels();
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    const has = (name: string) => changed.has(name as keyof PaperTabs);
    if (has('noink') && (this.noink || changed.get('noink' as keyof PaperTabs) === true)) {
      for (const tab of this.querySelectorAll('paper-tab')) tab.toggleAttribute('noink', this.noink);
    }
    if (has('for')) {
      this._targetWatch.watch([this.for]);
      this._syncTarget();
      this._linkPanels();
    }
    if (has('scrollable') || has('fitContainer') || has('hideScrollButtons')) {
      this._updateScrollButtons();
      this._onSizingChanged();
    }
  }

  override render() {
    return html`${this._renderScrollButton('left', -1, this._leftHidden)}
      <div id="tabsContainer" part="container" @pointerdown=${this._onDragStart} @scroll=${this._updateScrollButtons}>
        <div id="tabsContent" part="content">
          <div id="selectionBar" part="selection-bar" @transitionend=${this._onBarTransitionEnd}></div>
          ${super.render()}
        </div>
      </div>
      ${this._renderScrollButton('right', 1, this._rightHidden)}`;
  }

  protected override _applySelection(item: HTMLElement, selected: boolean): void {
    super._applySelection(item, selected);
    if (selected) {
      const old = this._previousTab;
      this._previousTab = item;
      this._moveBar(item, old);
      return;
    }
    // Al cambiar de pestaña se desmarca antes de marcar: se espera a ver si queda alguna.
    queueMicrotask(() => {
      if (this.selectedItem) return;
      this._previousTab = null;
      this._moveBar(null, null);
    });
  }

  protected override _itemsChanged(added: HTMLElement[], removed: HTMLElement[]): void {
    super._itemsChanged(added, removed);
    if (this.noink) {
      for (const tab of added) tab.setAttribute('noink', '');
    }
    for (const tab of removed) this._resizeObserver.unobserve(tab);
    if (!this.hasUpdated) return;
    this._linkPanels();
    for (const tab of added) this._resizeObserver.observe(tab);
    queueMicrotask(() => this._onSizingChanged());
  }

  private _renderScrollButton(side: 'left' | 'right', direction: 1 | -1, atEnd: boolean) {
    const state = !this.scrollable || this.hideScrollButtons ? 'hidden' : atEnd ? 'not-visible' : '';
    // Con teclado se recorren las pestañas: los botones son solo para el puntero.
    return html`<paper-icon-button
      id=${side}
      class=${state}
      icon="paper-tabs:chevron-${side}"
      tabindex="-1"
      aria-hidden="true"
      @pointerdown=${(event: PointerEvent) => this._startScrolling(event, direction)}
    ></paper-icon-button>`;
  }

  private _part(id: string): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>(`#${id}`) ?? null;
  }

  private _observeSizes(): void {
    this._resizeObserver.observe(this);
    this._resizeObserver.observe(this._part('tabsContent')!);
    for (const tab of this.items) this._resizeObserver.observe(tab);
  }

  private _measure(tab: HTMLElement): BarPosition | null {
    const content = this._part('tabsContent')?.getBoundingClientRect();
    if (!content?.width) return null;
    const rect = tab.getBoundingClientRect();
    return { width: (100 * rect.width) / content.width, left: (100 * (rect.left - content.left)) / content.width };
  }

  private _placeBar({ width, left }: BarPosition): void {
    this._barLeft = left;
    const bar = this._part('selectionBar');
    if (bar) bar.style.transform = `translateX(${left}%) scaleX(${width / 100})`;
  }

  private _moveBar(tab: HTMLElement | null, old: HTMLElement | null): void {
    const bar = this._part('selectionBar');
    if (!bar) return;
    if (!tab) {
      bar.classList.remove('expand', 'contract');
      this._target = { width: 0, left: 0 };
      this._placeBar(this._target);
      return;
    }
    const position = this._measure(tab);
    if (!position) return;
    this._target = position;
    if (this.noSlide || reducedMotion() || this.noBar || !old || old === tab || !old.isConnected) {
      bar.classList.remove('expand', 'contract');
      this._placeBar(position);
    } else {
      // Primero se estira hasta cubrir las dos; al acabar, se encoge sobre la nueva.
      const content = this._part('tabsContent')!.getBoundingClientRect().width;
      const from = old.getBoundingClientRect();
      const to = tab.getBoundingClientRect();
      const forward = (this.indexOf(old) < this.indexOf(tab)) !== this._isRtl;
      bar.classList.remove('contract');
      bar.classList.add('expand');
      this._placeBar(
        forward
          ? { width: (100 * (to.right - from.left)) / content - BAR_MARGIN, left: this._barLeft }
          : { width: (100 * (from.right - to.left)) / content - BAR_MARGIN, left: position.left + BAR_MARGIN },
      );
    }
    if (this.scrollable) this._scrollIntoView(tab);
  }

  private _onBarTransitionEnd(event: TransitionEvent): void {
    if (event.target !== event.currentTarget || event.propertyName !== 'transform') return;
    const { classList } = event.currentTarget as HTMLElement;
    if (classList.contains('expand')) {
      classList.replace('expand', 'contract');
      this._placeBar(this._target);
    } else classList.remove('contract');
  }

  private _onSizingChanged(): void {
    this._updateScrollButtons();
    const tab = this.selectedItem;
    const position = tab ? this._measure(tab) : null;
    if (!position) return;
    const { width, left } = this._target;
    if (Math.abs(position.width - width) < 0.01 && Math.abs(position.left - left) < 0.01) return;
    this._target = position;
    const bar = this._part('selectionBar')!;
    // Mientras se estira, basta con cambiar el destino: lo usa al encogerse.
    if (bar.classList.contains('expand')) return;
    bar.classList.remove('contract');
    this._placeBar(position);
  }

  private _updateScrollButtons(): void {
    const container = this._part('tabsContainer');
    if (!container || !this.scrollable) return;
    const room = Math.max(0, container.scrollWidth - container.offsetWidth);
    // En RTL el desplazamiento va de -room a 0.
    const start = this._isRtl ? -room : 0;
    this._leftHidden = container.scrollLeft <= start + 1;
    this._rightHidden = container.scrollLeft >= start + room - 1;
  }

  private _scrollBy(distance: number): void {
    const container = this._part('tabsContainer');
    if (!container) return;
    container.scrollLeft += distance;
    this._updateScrollButtons();
  }

  private _scrollIntoView(tab: HTMLElement): void {
    const container = this._part('tabsContainer')!.getBoundingClientRect();
    const rect = tab.getBoundingClientRect();
    if (rect.left < container.left) this._scrollBy(rect.left - container.left);
    else if (rect.right > container.right) this._scrollBy(rect.right - container.right);
  }

  private _startScrolling(event: PointerEvent, direction: 1 | -1): void {
    if (event.button !== 0) return;
    this._stopScrolling();
    this._scrollBy(direction * SCROLL_STEP);
    this._holdTimer = window.setInterval(() => this._scrollBy(direction * SCROLL_STEP), HOLD_DELAY);
    window.addEventListener('pointerup', this._stopScrolling);
    window.addEventListener('pointercancel', this._stopScrolling);
  }

  private readonly _stopScrolling = (): void => {
    window.clearInterval(this._holdTimer);
    this._holdTimer = undefined;
    window.removeEventListener('pointerup', this._stopScrolling);
    window.removeEventListener('pointercancel', this._stopScrolling);
  };

  private _onDragStart(event: PointerEvent): void {
    if (!this.scrollable || this.disableDrag || event.button !== 0) return;
    this._drag = { pointer: event.pointerId, x: event.clientX, moved: false };
    window.addEventListener('pointermove', this._onDragMove);
    window.addEventListener('pointerup', this._onDragEnd);
    window.addEventListener('pointercancel', this._onDragEnd);
  }

  private readonly _onDragMove = (event: PointerEvent): void => {
    const drag = this._drag;
    if (!drag || event.pointerId !== drag.pointer) return;
    const distance = event.clientX - drag.x;
    if (!drag.moved && Math.abs(distance) < DRAG_THRESHOLD) return;
    drag.moved = true;
    drag.x = event.clientX;
    this._scrollBy(-distance);
  };

  private readonly _onDragEnd = (event: PointerEvent): void => {
    if (!this._drag || event.pointerId !== this._drag.pointer) return;
    const { moved } = this._drag;
    this._endDrag();
    if (!moved || event.type !== 'pointerup') return;
    // El clic que sigue a un arrastre no elige.
    const swallow = (click: Event) => {
      if (!click.composedPath().includes(this)) return;
      click.stopPropagation();
      click.preventDefault();
    };
    window.addEventListener('click', swallow, true);
    setTimeout(() => window.removeEventListener('click', swallow, true));
  };

  private _endDrag(): void {
    this._drag = undefined;
    window.removeEventListener('pointermove', this._onDragMove);
    window.removeEventListener('pointerup', this._onDragEnd);
    window.removeEventListener('pointercancel', this._onDragEnd);
  }

  private readonly _onArrowKeyUp = (event: KeyboardEvent): void => {
    if (!this.autoselect || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const item = this.focusedItem;
    if (!item) return;
    this._cancelActivation();
    const timer = window.setTimeout(() => {
      this._pending = undefined;
      if (this.activateEvent === 'click') item.click();
      else if (this.activateEvent) item.dispatchEvent(new CustomEvent(this.activateEvent, { bubbles: true, cancelable: true }));
    }, this.autoselectDelay);
    this._pending = { item, timer };
  };

  private readonly _onItemBlur = (event: Event): void => {
    if (this._pending && event.composedPath().includes(this._pending.item)) this._cancelActivation();
  };

  private _cancelActivation(): void {
    window.clearTimeout(this._pending?.timer);
    this._pending = undefined;
  }

  /** El destino puede llegar después, o cambiarse por otro. */
  private readonly _targetWatch = new IdWatch(this, () => {
    this._syncTarget();
    this._linkPanels();
  });

  private _findTarget(): Target | null {
    if (!this.for || !this.isConnected) return null;
    return ((this.getRootNode() as Document | ShadowRoot).getElementById?.(this.for) as Target | null) ?? null;
  }

  private _syncTarget(): void {
    if (this.selected === undefined) return;
    const target = this._findTarget();
    if (target) target.selected = this.selected;
  }

  /** Rehace de una vez los enlaces entre pestañas y páginas. */
  private _linkPanels(): void {
    const target = this._findTarget();
    this._watch(target);
    this._unlinkPanels();
    if (!target?.panelFor) return;
    for (const tab of this.items) {
      const panel = target.panelFor(this._valueForItem(tab));
      if (!panel) continue;
      tab.id ||= `paper-tab-${++panelIds}`;
      panel.id ||= `paper-tab-panel-${++panelIds}`;
      this._link(tab, 'aria-controls', panel.id);
      this._link(panel, 'role', 'tabpanel');
      if (!panel.hasAttribute('aria-label')) this._link(panel, 'aria-labelledby', tab.id);
    }
  }

  private _link(element: Element, name: string, value: string): void {
    if (element.hasAttribute(name)) return;
    element.setAttribute(name, value);
    this._links.push([element, name, value]);
  }

  private _unlinkPanels(): void {
    for (const [element, name, value] of this._links) {
      if (element.getAttribute(name) === value) element.removeAttribute(name);
    }
    this._links = [];
  }

  private _watch(target: Target | null): void {
    if (target === this._watched) return;
    this._watched?.removeEventListener('iron-items-changed', this._onPanelsChanged);
    this._watched?.removeEventListener('selected-changed', this._onTargetSelected);
    this._watched = target;
    target?.addEventListener('iron-items-changed', this._onPanelsChanged);
    target?.addEventListener('selected-changed', this._onTargetSelected);
    if (!target || target.matches(':defined')) return;
    // Registrado después que las pestañas.
    void customElements.whenDefined(target.localName).then(() => {
      this._syncTarget();
      this._linkPanels();
    });
  }

  private readonly _onPanelsChanged = (event: Event): void => {
    if (event.target === this._watched) this._linkPanels();
  };

  /** Otro cambió las páginas (unos puntos, un script): la pestaña va con ellas. */
  private readonly _onTargetSelected = (event: Event): void => {
    const target = this._watched;
    if (event.target !== target || !target) return;
    const value = target.selected;
    if (value === undefined || value === null || String(value) === String(this.selected)) return;
    this.selected = value as typeof this.selected;
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-tabs': PaperTabs;
  }
}

if (!customElements.get('paper-tabs')) customElements.define('paper-tabs', PaperTabs);
