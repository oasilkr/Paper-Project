/**
 * `paper-navigation-bar`: la barra de destinos de abajo, para pantallas
 * pequeñas.
 *
 * Propio de Paper. El funcionamiento se adapta de la barra de navegación de
 * Material Design 3 (tres a cinco destinos con icono y rótulo, uno siempre
 * activo, insignias, volver arriba al pulsar el activo, ocultarse al
 * desplazar); el aspecto es el de Paper.
 */
import { css, html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { IdWatch } from '../iron-behaviors/element-link.js';
import { NavigationBase } from '../paper-navigation-item/navigation-base.js';
import { paperFontCommonBase } from '../paper-styles/typography.js';

/**
 * ```html
 * <paper-navigation-bar for="paginas" selected="0">
 *   <paper-navigation-item icon="icons:home">Inicio</paper-navigation-item>
 *   <paper-navigation-item icon="icons:search" badge="2">Buscar</paper-navigation-item>
 *   <paper-navigation-item icon="icons:settings">Ajustes</paper-navigation-item>
 * </paper-navigation-bar>
 * ```
 *
 * Los destinos (`paper-navigation-item`) se reparten el ancho a partes iguales
 * y no se desplazan. Hacen falta de tres a cinco: con más, o con menos de tres,
 * hay `paper-tabs`, un riel o un cajón (se avisa en la consola).
 *
 * Variables: `--paper-navigation-bar-background-color` (el fondo),
 * `--paper-navigation-bar-height` (el alto) y `--paper-navigation-bar-z-index` (la
 * altura a la que se pone, con `fixed`).
 *
 * Partes: `container` (la fila de los destinos).
 *
 * @slot - Los destinos, `paper-navigation-item`.
 */
export class PaperNavigationBar extends NavigationBase {
  static override styles = [
    paperFontCommonBase,
    css`
      :host {
        display: block;
        box-sizing: border-box;
        width: 100%;
        background: var(--paper-navigation-bar-background-color, var(--primary-background-color, light-dark(#fff, #303030)));
        border-top: 1px solid var(--divider-color, light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.16)));
        transition: transform 0.2s ease;
      }

      :host([hidden]) {
        display: none !important;
      }

      :host([fixed]) {
        position: fixed;
        inset-inline: 0;
        bottom: 0;
        z-index: var(--paper-navigation-bar-z-index, 5);
      }

      :host([scroll-hidden]) {
        transform: translateY(100%);
      }

      #container {
        display: flex;
        align-items: stretch;
        justify-content: center;
        min-height: var(--paper-navigation-bar-height, 56px);
      }

      @media (prefers-reduced-motion: reduce) {
        :host {
          transition: none;
        }
      }
    `,
  ];

  static override properties: PropertyDeclarations = {
    horizontal: { type: Boolean, reflect: true },
    fixed: { type: Boolean, reflect: true },
    hideOnScroll: { type: Boolean, attribute: 'hide-on-scroll' },
    scrollTarget: { type: String, attribute: 'scroll-target' },
  };

  /** El rótulo va al lado del icono, para ventanas medias. */
  declare horizontal: boolean;
  /** Pegada al borde de abajo de la ventana, a todo el ancho. */
  declare fixed: boolean;
  /**
   * Se esconde al desplazar hacia abajo y vuelve al hacerlo hacia arriba. Con el foco
   * dentro no se esconde.
   */
  declare hideOnScroll: boolean;
  /** El `id` de lo que se desplaza, para `hide-on-scroll`. Sin él, la ventana. */
  declare scrollTarget: string | null | undefined;

  private _scroller: Window | HTMLElement | null = null;
  private _lastY = 0;

  constructor() {
    super();
    this.horizontal = false;
    this.fixed = false;
    this.hideOnScroll = false;
  }

  protected override get itemLayout(): 'vertical' | 'horizontal' {
    return this.horizontal ? 'horizontal' : 'vertical';
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) this._watchScroll();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._unwatchScroll();
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('horizontal' as never)) this.applyLayout();
    if (changed.has('hideOnScroll' as never) || changed.has('scrollTarget' as never) || !this._scroller) this._watchScroll();
  }

  protected override _itemsChanged(added: HTMLElement[], removed: HTMLElement[]): void {
    super._itemsChanged(added, removed);
    const count = this.items.length;
    if (count && (count < 3 || count > 5)) {
      console.warn(`paper-navigation-bar: lleva ${count} destinos y debe llevar de 3 a 5; con otra cantidad, usa paper-tabs, un riel o un cajón.`);
    }
  }

  override render() {
    return html`<div id="container" part="container"><slot></slot></div>`;
  }

  /** El destino puede llegar después, o cambiarse por otro. */
  private readonly _scrollWatch = new IdWatch(this, () => this._watchScroll());

  private _watchScroll(): void {
    this._unwatchScroll();
    if (!this.hideOnScroll) {
      this.removeAttribute('scroll-hidden');
      return;
    }
    this._scroller = this._scrollWatch.watch([this.scrollTarget])[0] ?? window;
    this._lastY = this._position();
    this._scroller.addEventListener('scroll', this._onScroll, { passive: true });
  }

  private _unwatchScroll(): void {
    this._scrollWatch.stop();
    this._scroller?.removeEventListener('scroll', this._onScroll);
    this._scroller = null;
  }

  private _position(): number {
    const scroller = this._scroller;
    return scroller instanceof Window ? scroller.scrollY : (scroller?.scrollTop ?? 0);
  }

  private readonly _onScroll = (): void => {
    const y = this._position();
    const delta = y - this._lastY;
    if (Math.abs(delta) < 4) return;
    this._lastY = y;
    const hide = delta > 0 && y > this.offsetHeight && !this.matches(':focus-within');
    this.toggleAttribute('scroll-hidden', hide);
  };
}

if (!customElements.get('paper-navigation-bar')) customElements.define('paper-navigation-bar', PaperNavigationBar);

declare global {
  interface HTMLElementTagNameMap {
    'paper-navigation-bar': PaperNavigationBar;
  }
}
