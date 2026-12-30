/**
 * `paper-segment`: una opción de `paper-segmented-button`.
 *
 * Propio de Paper (Polymer no tiene botones segmentados). El funcionamiento se
 * adapta de los botones segmentados de Material Design 3: un texto y un icono
 * opcional, y una marca cuando está elegido. El aspecto es el de Paper.
 */
import { css, html, type PropertyDeclarations, type PropertyValues } from 'lit';
import '../iron-icon/iron-icon.js';
import { PaperRippleBehavior } from '../paper-behaviors/paper-ripple-behavior.js';
import { forcedFocus } from '../paper-styles/forced-colors.js';
import { paperFontCommonBase } from '../paper-styles/typography.js';
import './paper-segment-icons.js';

/**
 * ```html
 * <paper-segment icon="icons:today" value="dia">Día</paper-segment>
 * ```
 *
 * Variables: `--paper-segment-color` (el color del texto),
 * `--paper-segment-selected-color` (el color del texto elegido, de la marca y de
 * la onda), `--paper-segment-selected-background` (el fondo elegido; si falta, un
 * tinte de ese color), `--paper-segment-border-color` (la línea que lo separa del
 * siguiente), `--paper-segmented-button-height` (el alto) y `--primary-color` (el
 * contorno del foco).
 *
 * Partes: `icon` (el icono o la marca) y `label` (el texto).
 *
 * @slot - El texto.
 */
export class PaperSegment extends PaperRippleBehavior {
  static override styles = [
    paperFontCommonBase,
    css`
      :host {
        display: inline-flex;
        position: relative;
        flex: 1 0 auto;
        align-items: center;
        justify-content: center;
        gap: 8px;
        box-sizing: border-box;
        min-width: 48px;
        height: var(--paper-segmented-button-height, 40px);
        padding: 0 16px;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        white-space: nowrap;
        color: var(--paper-segment-color, var(--primary-text-color, light-dark(#212121, #fff)));
        cursor: pointer;
        user-select: none;
        outline: none;
        -webkit-tap-highlight-color: transparent;
      }

      :host([hidden]) {
        display: none !important;
      }

      :host(:not(:last-of-type)) {
        border-inline-end: 1px solid var(--paper-segment-border-color, light-dark(rgba(0, 0, 0, 0.38), rgba(255, 255, 255, 0.5)));
      }

      :host([selected]) {
        color: var(--paper-segment-selected-color, var(--primary-color, light-dark(#3f51b5, #9fa8da)));
        background: var(
          --paper-segment-selected-background,
          light-dark(color-mix(in srgb, currentColor 14%, transparent), color-mix(in srgb, currentColor 10%, transparent))
        );
      }

      :host(:focus-visible) {
        box-shadow: inset 0 0 0 2px var(--primary-color, light-dark(#3f51b5, #9fa8da));
      }

      :host([disabled]) {
        cursor: auto;
        pointer-events: none;
        opacity: 0.38;
      }

      iron-icon {
        flex: none;
        --iron-icon-width: 18px;
        --iron-icon-height: 18px;
      }

      paper-ripple {
        color: var(--paper-segment-selected-color, var(--primary-color, light-dark(#3f51b5, #9fa8da)));
      }

      @media (forced-colors: active) {
        :host(:not(:last-of-type)) {
          border-color: CanvasText;
        }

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
    selected: { type: Boolean, reflect: true },
    value: { type: String, reflect: true },
  };

  /** Un icono al inicio, como `icons:today`. Elegido, lo sustituye la marca. */
  declare icon: string | null | undefined;
  /** Está elegido. Lo pone `paper-segmented-button`. */
  declare selected: boolean;
  /** Su valor, el que queda en el `selected` del grupo. */
  declare value: string | null | undefined;

  constructor() {
    super();
    this.selected = false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.syncRole();
  }

  /** `radio` si el grupo elige una; `checkbox` si elige varias. */
  syncRole(): void {
    if (this.hasAttribute('data-own-role')) return;
    const group = this.closest('paper-segmented-button') as (HTMLElement & { multi?: boolean }) | null;
    this.setAttribute('role', group?.multi ? 'checkbox' : 'radio');
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    if (changed.has('selected')) {
      this.setAttribute('aria-checked', String(this.selected));
      this.removeAttribute('aria-selected');
    }
  }

  override render() {
    return html`${this.selected
        ? html`<iron-icon part="icon" icon="paper-segment:check"></iron-icon>`
        : this.icon
          ? html`<iron-icon part="icon" icon=${this.icon}></iron-icon>`
          : ''}<span id="label" part="label" ?hidden=${!this._hasLabel}><slot @slotchange=${() => this.requestUpdate()}></slot></span>`;
  }

  /** Sin texto, el rótulo no ocupa sitio y el icono queda centrado. */
  private get _hasLabel(): boolean {
    return this.childElementCount > 0 || Boolean(this.textContent?.trim());
  }
}

if (!customElements.get('paper-segment')) customElements.define('paper-segment', PaperSegment);

declare global {
  interface HTMLElementTagNameMap {
    'paper-segment': PaperSegment;
  }
}
