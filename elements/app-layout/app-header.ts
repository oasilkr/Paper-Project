/**
 * `app-header` sobre Lit: cabecera que se queda (`fixed`), se esconde y
 * vuelve al subir (`reveals`) o se encoge hasta su pieza fija (`condenses`;
 * la pieza es el hijo con `sticky` o, si no hay, el primero). Efectos de
 * desplazamiento con `effects` (importar `app-scroll-effects.js`).
 *
 * El fondo de los efectos se pinta con `::part(background-front-layer)` y
 * `::part(background-rear-layer)` (en el original, las mezclas
 * `--app-header-background-front-layer` y `--app-header-background-rear-layer`).
 * La sombra de abajo se cambia con `--app-header-shadow` (un `box-shadow`).
 *
 * Comportamiento y valores tomados de `@polymer/app-layout` 3.x.
 * Valores originales: Copyright (c) 2016 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { isHelper } from '../iron-behaviors/composition.js';
import { AppLayoutMixin } from './app-layout-behavior.js';
import { AppScrollEffectsMixin } from './app-scroll-effects-behavior.js';

/**
 * Una cabecera que se queda, se esconde o se encoge al bajar.
 *
 * Partes: `background` (la caja del fondo; solo con un efecto de fondo),
 * `background-front-layer` (el fondo con la cabecera entera),
 * `background-rear-layer` (el fondo con la cabecera encogida).
 *
 * Variables: `--app-header-shadow` (la sombra de abajo, un `box-shadow`).
 *
 * @slot - Una o varias `app-toolbar`. La primera, o la que lleve `sticky`, es la que se queda.
 */
export class AppHeader extends AppScrollEffectsMixin(AppLayoutMixin(LitElement)) {
  static override properties: PropertyDeclarations = {
    condenses: { type: Boolean },
    fixed: { type: Boolean },
    reveals: { type: Boolean },
    shadow: { type: Boolean, reflect: true },
  };

  static override styles = css`
    :host {
      position: relative;
      display: block;
      transition-timing-function: linear;
      transition-property: transform;
    }
    :host::before {
      position: absolute;
      right: 0px;
      bottom: -5px;
      left: 0px;
      width: 100%;
      height: 5px;
      content: '';
      transition: opacity 0.4s;
      pointer-events: none;
      opacity: 0;
      box-shadow: var(--app-header-shadow, inset 0px 5px 6px -3px rgba(0, 0, 0, 0.4));
      will-change: opacity;
    }
    :host([shadow])::before {
      opacity: 1;
    }
    #background {
      position: absolute;
      top: 0;
      right: 0;
      bottom: 0;
      left: 0;
      overflow: hidden;
    }
    #backgroundFrontLayer,
    #backgroundRearLayer {
      position: absolute;
      top: 0;
      right: 0;
      bottom: 0;
      left: 0;
      height: 100%;
      pointer-events: none;
      background-size: cover;
    }
    #backgroundRearLayer {
      opacity: 0;
    }
    #contentContainer {
      position: relative;
      width: 100%;
      height: 100%;
    }
    :host([disabled]),
    :host([disabled])::after,
    :host([disabled]) #backgroundFrontLayer,
    :host([disabled]) #backgroundRearLayer,
    :host([silent-scroll]),
    :host([silent-scroll])::after,
    :host([silent-scroll]) #backgroundFrontLayer,
    :host([silent-scroll]) #backgroundRearLayer {
      transition: none !important;
    }
    :host([disabled]) ::slotted(app-toolbar:first-of-type),
    :host([disabled]) ::slotted([sticky]),
    :host([silent-scroll]) ::slotted(app-toolbar:first-of-type),
    :host([silent-scroll]) ::slotted([sticky]) {
      transition: none !important;
    }

    @media (prefers-reduced-motion: reduce) {
      :host {
        transition: none !important;
      }
    }
  `;

  /** Se encoge al bajar hasta dejar solo la pieza fija. */
  declare condenses: boolean;
  /** No se mueve con la página. */
  declare fixed: boolean;
  /** Vuelve a aparecer en cuanto se sube un poco. */
  declare reveals: boolean;
  /** Muestra la sombra de abajo (la pone el efecto `waterfall`). */
  declare shadow: boolean;

  _height = 0;
  _dHeight = 0;
  _stickyElTop = 0;
  _stickyElRef: HTMLElement | null = null;
  _top = 0;
  _progress = 0;
  _wasScrollingDown = false;
  _initScrollTop = 0;
  _initTimestamp = 0;
  _lastTimestamp = 0;
  _lastScrollTop = 0;
  _bgContainer: HTMLElement | undefined;
  _bgFront: HTMLElement | undefined;
  _bgRear: HTMLElement | undefined;

  constructor() {
    super();
    this.condenses = false;
    this.fixed = false;
    this.reveals = false;
    this.shadow = false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) this._configChanged();
  }

  protected override render() {
    return html`<div id="contentContainer"><slot id="slot" @slotchange=${() => this.resetLayout()}></slot></div>`;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('condenses') || changed.has('fixed')) this._configChanged();
  }

  get _maxHeaderTop(): number {
    return this.fixed ? this._dHeight : this._height + 5;
  }

  get _stickyEl(): HTMLElement | null {
    if (this._stickyElRef) return this._stickyElRef;
    const slot = this.renderRoot.querySelector<HTMLSlotElement>('#slot');
    // Un rótulo o una insignia no son la pieza fija.
    const nodes = (slot?.assignedElements({ flatten: true }) ?? []).filter((node) => !isHelper(node)) as HTMLElement[];
    this._stickyElRef = nodes.find((node) => node.hasAttribute('sticky')) ?? nodes[0] ?? null;
    return this._stickyElRef;
  }

  _configChanged(): void {
    this.resetLayout();
    this._notifyLayoutChanged();
  }

  override _updateLayoutStates(): void {
    if (this.offsetWidth === 0 && this.offsetHeight === 0) return;
    const scrollTop = this._clampedScrollTop;
    const firstSetup = this._height === 0 || scrollTop === 0;
    const currentDisabled = this.disabled;
    this._height = this.offsetHeight;
    this._stickyElRef = null;
    this.disabled = true;
    // Se quita la transformación para medir la pieza fija en su sitio.
    if (!firstSetup) this._updateScrollState(0, true);
    this._dHeight = this._mayMove() && this._stickyEl ? this._height - this._stickyEl.offsetHeight : 0;
    this._stickyElTop = this._stickyEl ? this._stickyEl.offsetTop : 0;
    this._setUpEffect();
    if (firstSetup) this._updateScrollState(scrollTop, true);
    else {
      this._updateScrollState(this._lastScrollTop, true);
      this._layoutIfDirty();
    }
    this.disabled = currentDisabled;
  }

  override _updateScrollState(scrollTop: number, forceUpdate?: boolean): void {
    if (this._height === 0) return;
    let progress = 0;
    let top = 0;
    const lastTop = this._top;
    const maxHeaderTop = this._maxHeaderTop;
    const dScrollTop = scrollTop - this._lastScrollTop;
    const absDScrollTop = Math.abs(dScrollTop);
    const isScrollingDown = scrollTop > this._lastScrollTop;
    const now = performance.now();

    if (this._mayMove()) top = this._clamp(this.reveals ? lastTop + dScrollTop : scrollTop, 0, maxHeaderTop);
    if (scrollTop >= this._dHeight) {
      top = this.condenses && !this.fixed ? Math.max(this._dHeight, top) : top;
      this.style.transitionDuration = '0ms';
    }
    if (this.reveals && !this.disabled && absDScrollTop < 100) {
      // Se reinicia el arranque si pasó tiempo o cambió el sentido.
      if (now - this._initTimestamp > 300 || this._wasScrollingDown !== isScrollingDown) {
        this._initScrollTop = scrollTop;
        this._initTimestamp = now;
      }
      if (scrollTop >= maxHeaderTop) {
        if (Math.abs(this._initScrollTop - scrollTop) > 30 || absDScrollTop > 10) {
          if (isScrollingDown && scrollTop >= maxHeaderTop) top = maxHeaderTop;
          else if (!isScrollingDown && scrollTop >= this._dHeight) top = this.condenses && !this.fixed ? this._dHeight : 0;
          const velocity = dScrollTop / (now - this._lastTimestamp);
          this.style.transitionDuration = `${this._clamp((top - lastTop) / velocity, 0, 300)}ms`;
        } else top = this._top;
      }
    }
    progress = this._dHeight === 0 ? (scrollTop > 0 ? 1 : 0) : top / this._dHeight;
    if (!forceUpdate) {
      this._lastScrollTop = scrollTop;
      this._top = top;
      this._wasScrollingDown = isScrollingDown;
      this._lastTimestamp = now;
    }
    if (forceUpdate || progress !== this._progress || lastTop !== top || scrollTop === 0) {
      this._progress = progress;
      this._runEffects(progress, top);
      this._transformHeader(top);
    }
  }

  _mayMove(): boolean {
    return this.condenses || !this.fixed;
  }

  /** Si al bajar se encogerá. */
  willCondense(): boolean {
    return this._dHeight > 0 && this.condenses;
  }

  override isOnScreen(): boolean {
    return this._height !== 0 && this._top < this._height;
  }

  override isContentBelow(): boolean {
    return this._top === 0 ? this._clampedScrollTop > 0 : this._clampedScrollTop - this._maxHeaderTop >= 0;
  }

  _transformHeader(y: number): void {
    this.translate3d(0, `${-y}px`, 0);
    const sticky = this._stickyEl;
    if (sticky) {
      this.translate3d(
        0,
        this.condenses && y >= this._stickyElTop ? `${Math.min(y, this._dHeight) - this._stickyElTop}px` : 0,
        0,
        sticky,
      );
    }
  }

  _clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
  }

  _ensureBgContainers(): void {
    if (this._bgContainer) return;
    const layer = (id: string) => Object.assign(document.createElement('div'), { id });
    this._bgContainer = layer('background');
    this._bgContainer.setAttribute('part', 'background');
    this._bgRear = layer('backgroundRearLayer');
    this._bgRear.setAttribute('part', 'background-rear-layer');
    this._bgFront = layer('backgroundFrontLayer');
    this._bgFront.setAttribute('part', 'background-front-layer');
    this._bgContainer.append(this._bgRear, this._bgFront);
    this.renderRoot.insertBefore(this._bgContainer, this.renderRoot.querySelector('#contentContainer'));
  }

  override _getDOMRef(id: string): HTMLElement | null | undefined {
    switch (id) {
      case 'backgroundFrontLayer':
        this._ensureBgContainers();
        return this._bgFront;
      case 'backgroundRearLayer':
        this._ensureBgContainers();
        return this._bgRear;
      case 'background':
        this._ensureBgContainers();
        return this._bgContainer;
      case 'mainTitle':
        return this.querySelector<HTMLElement>('[main-title]');
      case 'condensedTitle':
        return this.querySelector<HTMLElement>('[condensed-title]');
    }
    return null;
  }

  /** `{ progress, top }`: cuánto se ha encogido (de 0 a 1; pasa de 1 si además se va) y cuánto ha subido (px). */
  getScrollState(): { progress: number; top: number } {
    return { progress: this._progress, top: this._top };
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'app-header': AppHeader;
  }
}

if (!customElements.get('app-header')) customElements.define('app-header', AppHeader);
