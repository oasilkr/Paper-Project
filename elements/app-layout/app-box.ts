/**
 * `app-box` sobre Lit: un bloque con fondo que reacciona al desplazamiento
 * con los mismos efectos que `app-header` (`effects`). El fondo va en
 * `slot="background"` o se pinta con `::part(background-front-layer)`.
 *
 * Comportamiento y valores tomados de `@polymer/app-layout` 3.x.
 * Valores originales: Copyright (c) 2016 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html } from 'lit';
import { IronResizableMixin, type IronResizable } from '../iron-resizable-behavior/iron-resizable-behavior.js';
import { AppScrollEffectsMixin } from './app-scroll-effects-behavior.js';

/**
 * Un bloque con un fondo que se mueve o se funde al desplazar la página.
 *
 * Partes: `background` (la caja del fondo), `background-front-layer` (la capa
 * que se pinta).
 *
 * @slot - El contenido, por delante.
 * @slot background - Lo que va de fondo, si no basta con pintarlo.
 */
export class AppBox extends AppScrollEffectsMixin(IronResizableMixin(LitElement)) implements IronResizable {
  static override styles = css`
    :host {
      position: relative;
      display: block;
    }
    #background {
      position: absolute;
      top: 0;
      right: 0;
      bottom: 0;
      left: 0;
      overflow: hidden;
      height: 100%;
    }
    #backgroundFrontLayer {
      min-height: 100%;
      pointer-events: none;
      background-size: cover;
    }
    #contentContainer {
      position: relative;
      width: 100%;
      height: 100%;
    }
    :host([disabled]),
    :host([disabled]) #backgroundFrontLayer {
      transition: none !important;
    }
  `;

  _progress = 0;
  _elementTop = 0;
  _elementHeight = 0;
  _cachedScrollTargetHeight = 0;
  _raf = 0;

  constructor() {
    super();
    this.addEventListener('iron-resize', () => this.resetLayout());
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.resetLayout();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    cancelAnimationFrame(this._raf);
  }

  protected override render() {
    return html`
      <div id="background" part="background">
        <div id="backgroundFrontLayer" part="background-front-layer"><slot name="background"></slot></div>
      </div>
      <div id="contentContainer"><slot></slot></div>
    `;
  }

  /** Vuelve a medir y a aplicar los efectos en el próximo fotograma. */
  resetLayout(): void {
    cancelAnimationFrame(this._raf);
    this._raf = requestAnimationFrame(() => {
      this._raf = 0;
      if (this.offsetWidth === 0 && this.offsetHeight === 0) return;
      const scrollTop = this._clampedScrollTop;
      const saved = this.disabled;
      this.disabled = true;
      this._elementTop = this._getElementTop();
      this._elementHeight = this.offsetHeight;
      this._cachedScrollTargetHeight = this._scrollTargetHeight;
      this._setUpEffect();
      this._updateScrollState(scrollTop);
      this.disabled = saved;
    });
  }

  _getElementTop(): number {
    let node: HTMLElement | null = this;
    let top = 0;
    while (node && node !== this.scrollTarget) {
      top += node.offsetTop;
      node = node.offsetParent as HTMLElement | null;
    }
    return top;
  }

  override _updateScrollState(scrollTop: number): void {
    if (!this.isOnScreen()) return;
    const viewportTop = this._elementTop - scrollTop;
    this._progress = 1 - (viewportTop + this._elementHeight) / this._cachedScrollTargetHeight;
    this._runEffects(this._progress, scrollTop);
  }

  override isOnScreen(): boolean {
    return (
      this._elementTop < this._scrollTop + this._cachedScrollTargetHeight &&
      this._elementTop + this._elementHeight > this._scrollTop
    );
  }

  override _getDOMRef(id: string): HTMLElement | null | undefined {
    if (id === 'background' || id === 'backgroundFrontLayer') return this.renderRoot.querySelector<HTMLElement>(`#${id}`);
    return undefined;
  }

  /** `{ progress }`: de 0 (entra por abajo) a 1 (sale por arriba). */
  getScrollState(): { progress: number } {
    return { progress: this._progress };
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'app-box': AppBox;
  }
}

if (!customElements.get('app-box')) customElements.define('app-box', AppBox);
