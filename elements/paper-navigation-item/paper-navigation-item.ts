/**
 * `paper-navigation-item`: un destino de `paper-navigation-bar`,
 * `paper-navigation-rail` o `paper-navigation-drawer`.
 *
 * Propio de Paper (Polymer no tiene navegación por destinos). El
 * funcionamiento se adapta de la navegación de Material Design 3: un icono, un
 * rótulo, un indicador de cuál está activo y una insignia opcional. El aspecto
 * es el de Paper.
 */
import { css, html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { ItemLinkMixin, itemLinkStyles, type ItemLink } from '../iron-behaviors/item-link.js';
import '../iron-icon/iron-icon.js';
import '../paper-badge/paper-badge.js';
import { PaperRippleBehavior } from '../paper-behaviors/paper-ripple-behavior.js';
import { forcedFocus } from '../paper-styles/forced-colors.js';
import { paperFontCommonBase } from '../paper-styles/typography.js';

/**
 * ```html
 * <paper-navigation-item icon="icons:home" active-icon="icons:home-filled" badge="3">Inicio</paper-navigation-item>
 * ```
 *
 * - `href`: la dirección del destino. Es un enlace de verdad, que se puede abrir en
 *   otra pestaña.
 *
 * Variables: `--paper-navigation-item-color` (el color del icono y del texto),
 * `--paper-navigation-item-selected-color` (el color del activo),
 * `--paper-navigation-item-selected-background` (el fondo del activo),
 * `--paper-navigation-item-focus-background` (el velo del que tiene el foco),
 * `--paper-navigation-item-ink` (la onda) y `--primary-color` (el color del activo
 * y de la onda, si no se dice otro).
 *
 * Partes: `icon` (el icono, con su insignia) y `label` (el texto).
 *
 * @slot - El texto, de una o dos palabras.
 * @slot icon - Otra cosa en el sitio del icono.
 */
export class PaperNavigationItem extends ItemLinkMixin(PaperRippleBehavior) implements ItemLink {
  static override styles = [
    paperFontCommonBase,
    itemLinkStyles,
    css`
      :host {
        display: flex;
        flex: 1 1 0;
        align-items: center;
        justify-content: center;
        position: relative;
        box-sizing: border-box;
        min-width: 0;
        overflow: hidden;
        outline: none;
        cursor: pointer;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
        color: var(--paper-navigation-item-color, var(--secondary-text-color, light-dark(#737373, #bcbcbc)));
        font-size: 12px;
        font-weight: 500;
        line-height: 16px;
      }

      :host([hidden]) {
        display: none !important;
      }

      :host([layout='vertical']) {
        flex-direction: column;
        gap: 2px;
        padding: 8px 12px;
      }

      :host([layout='horizontal']) {
        flex-direction: row;
        justify-content: flex-start;
        gap: 12px;
        padding: 0 16px;
        min-height: 48px;
        font-size: 14px;
        line-height: 20px;
      }

      :host([selected]) {
        color: var(--paper-navigation-item-selected-color, var(--primary-color, light-dark(#3f51b5, #9fa8da)));
        background: var(--paper-navigation-item-selected-background, transparent);
      }

      /* Encima del fondo del activo, que no lo pierde. */
      :host(:focus)::before {
        position: absolute;
        inset: 0;
        background: var(--paper-navigation-item-focus-background, light-dark(rgba(0, 0, 0, 0.06), rgba(255, 255, 255, 0.1)));
        content: '';
        pointer-events: none;
      }

      :host([disabled]) {
        cursor: auto;
        pointer-events: none;
        opacity: 0.38;
      }

      #icon {
        position: relative;
        display: inline-flex;
        flex: none;
        width: 24px;
        height: 24px;
        align-items: center;
        justify-content: center;
      }

      paper-badge {
        margin-inline-start: 4px;
        top: -6px;
        --paper-badge-width: 16px;
        --paper-badge-height: 16px;
      }

      /*
       * En una fila (cajón, riel abierto) la insignia va al final de la fila,
       * como un número que acompaña al rótulo, no encima del icono.
       */
      paper-badge.trailing {
        position: static;
        flex: none;
        margin-inline: 0;
        --paper-badge-width: 20px;
        --paper-badge-height: 20px;
      }

      :host([layout='horizontal']) #label {
        flex: 1;
        min-width: 0;
      }

      paper-badge.dot {
        top: -2px;
        margin-inline-start: -2px;
        --paper-badge-width: 8px;
        --paper-badge-height: 8px;
      }

      #label {
        white-space: nowrap;
        overflow: visible;
      }

      paper-ripple {
        color: var(--paper-navigation-item-ink, var(--primary-color, light-dark(#3f51b5, #9fa8da)));
      }

      @media (forced-colors: active) {
        :host([selected]) {
          forced-color-adjust: none;
          background: Highlight;
          color: HighlightText;
        }

        :host([selected]:focus-visible) {
          outline: 2px solid HighlightText;
          outline-offset: -4px;
          box-shadow: none;
        }
      }

      ${forcedFocus}
    `,
  ];

  static override properties: PropertyDeclarations = {
    icon: { type: String },
    activeIcon: { type: String, attribute: 'active-icon' },
    badge: { type: String },
    layout: { type: String, reflect: true },
    selected: { type: Boolean, reflect: true },
    value: { type: String },
  };

  /** Su icono, como `icons:home`. */
  declare icon: string | null | undefined;
  /** El icono mientras es el activo. Sin él, el de siempre. */
  declare activeIcon: string | null | undefined;
  /** Una insignia con ese texto o número; con `dot`, un punto. */
  declare badge: string | null | undefined;
  /**
   * El rótulo debajo del icono, `vertical`, o a su lado, `horizontal`. Lo pone quien
   * lo contiene.
   */
  declare layout: 'vertical' | 'horizontal';
  /** Es el activo. Lo pone quien lo contiene. */
  declare selected: boolean;
  /** Su valor, para `attr-for-selected="value"`. */
  declare value: string | undefined;

  constructor() {
    super();
    this.layout = 'vertical';
    this.selected = false;
  }

  protected override get _defaultRole(): string {
    return 'link';
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    if (changed.has('selected')) {
      if (this.selected) this.setAttribute('aria-current', 'page');
      else this.removeAttribute('aria-current');
    }
  }

  override render() {
    const showing = (this.selected && this.activeIcon) || this.icon;
    const badge = this.badge;
    const hasBadge = badge !== null && badge !== undefined;
    const dot = badge === 'dot';
    const trailing = hasBadge && !dot && this.layout === 'horizontal';
    const disc = hasBadge
      ? html`<paper-badge class=${dot ? 'dot' : trailing ? 'trailing' : ''} ?dot=${dot} label=${dot ? '' : badge}></paper-badge>`
      : '';
    return html`<span id="icon" part="icon"
        ><slot name="icon">${showing ? html`<iron-icon icon=${showing}></iron-icon>` : ''}</slot
        >${trailing ? '' : disc}</span
      ><span id="label" part="label"><slot></slot></span>${trailing ? disc : ''}${this._renderLink()}`;
  }
}

if (!customElements.get('paper-navigation-item')) customElements.define('paper-navigation-item', PaperNavigationItem);

declare global {
  interface HTMLElementTagNameMap {
    'paper-navigation-item': PaperNavigationItem;
  }
}
