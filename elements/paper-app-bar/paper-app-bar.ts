/**
 * `paper-app-bar`: la barra de acciones de la página, acoplada o flotante.
 *
 * Propio de Paper. El funcionamiento se adapta de las barras de herramientas
 * (toolbars) de Material Design 3: una barra acoplada que ocupa todo el ancho
 * o una flotante sobre el contenido, con huecos para botones, textos y un botón
 * de acción, esquema normal o vibrante, y las acciones que no caben pasan a un
 * menú. El aspecto es el de Paper.
 */
import { LitElement, css, html, type PropertyDeclarations, type PropertyValues } from 'lit';
import '../iron-icon/iron-icon.js';
import '../paper-icon-button/paper-icon-button.js';
import '../paper-item/paper-item.js';
import '../paper-listbox/paper-listbox.js';
import '../paper-menu-button/paper-menu-button.js';
import { forcedEdge } from '../paper-styles/forced-colors.js';
import { paperFontCommonBase } from '../paper-styles/typography.js';
import './paper-app-bar-icons.js';

/**
 * ```html
 * <paper-app-bar fixed position="bottom">
 *   <paper-icon-button slot="leading" icon="arrow-back" aria-label="Volver"></paper-icon-button>
 *   <paper-icon-button slot="actions" icon="icons:share" overflow-label="Compartir"></paper-icon-button>
 *   <paper-icon-button slot="actions" icon="icons:delete" overflow-label="Borrar"></paper-icon-button>
 *   <paper-fab slot="fab" mini icon="icons:add" aria-label="Nuevo"></paper-fab>
 * </paper-app-bar>
 * ```
 *
 * - `variant`: `docked` (por defecto, a todo el ancho y con las esquinas
 *   rectas) o `floating` (una barra centrada que flota sobre el contenido,
 *   con sombra; `no-elevation` la quita sobre un fondo que ya se distingue).
 * - `position`: `top` (por defecto) o `bottom`. Con `fixed` se pega al borde de
 *   la ventana, y con `variant="floating"` queda a un margen del borde.
 * - `vibrant`: el esquema de alto contraste, para llamar la atención sobre los
 *   controles o marcar un modo temporal (editar, seleccionar). Sin él, el
 *   esquema normal, discreto.
 * - Huecos: `leading` (volver o menú), el sin nombre (un titular, un campo, lo
 *   que se quiera; ocupa el espacio libre en la acoplada), `actions` (los
 *   botones de acción, de más a menos importante) y `fab` (un botón de
 *   acción, uno solo; la acoplada lo deja a un lado y la flotante al final).
 * - Una acción con `overflow-label="Texto"` pasa a un menú de «Más acciones»
 *   (`more-label`) cuando no cabe, empezando por las de más a la derecha;
 *   elegirla pulsa la acción original. Las que no llevan `overflow-label` no
 *   se esconden nunca. Con cuatro o menos acciones y espacio, no hay menú.
 * - `role="toolbar"`; en la flotante y en la acoplada de abajo, el nombre es su
 *   `aria-label`. Cada elemento tiene un área de pulsación de 48px como mínimo.
 *
 * Eventos: `overflow-changed` (cambian las acciones que no caben; en
 * `detail.hidden`, cuáles son).
 *
 * Variables: `--paper-app-bar-background-color` (el fondo; si no, el de la
 * página en el tema), `--paper-app-bar-color` (los textos y los iconos; si no,
 * el del texto en el tema), `--paper-app-bar-vibrant-background-color` (el fondo
 * con `vibrant`; si no, el color principal), `--paper-app-bar-vibrant-color`
 * (los textos y los iconos con `vibrant`; si no, el claro del tema),
 * `--paper-app-bar-height` (lo que mide la acoplada a lo alto, 64px),
 * `--paper-app-bar-z-index` (la altura sobre la página con `fixed`, 5).
 *
 * Partes: `bar` (la barra, con su fondo), `overflow` (el menú de las acciones
 * que no caben).
 *
 * @slot - El titular, un campo o lo que se quiera.
 * @slot leading - Lo de delante: volver, cerrar o el menú.
 * @slot actions - Los botones de acción, de más a menos importante.
 * @slot fab - Un botón de acción flotante, uno solo.
 */
export class PaperAppBar extends LitElement {
  static override styles = [
    paperFontCommonBase,
    css`
      :host {
        --_bg: var(--paper-app-bar-background-color, var(--primary-background-color, light-dark(#fff, #303030)));
        --_fg: var(--paper-app-bar-color, var(--primary-text-color, light-dark(#212121, #fff)));
        display: block;
        box-sizing: border-box;
        width: 100%;
        color: var(--_fg);
      }

      :host([vibrant]) {
        --_bg: var(--paper-app-bar-vibrant-background-color, var(--primary-color, #3f51b5));
        --_fg: var(--paper-app-bar-vibrant-color, var(--dark-theme-text-color, #fff));
      }

      :host([hidden]) {
        display: none !important;
      }

      #bar {
        display: flex;
        align-items: center;
        gap: 8px;
        box-sizing: border-box;
        min-height: var(--paper-app-bar-height, 64px);
        padding: 0 16px;
        background: var(--_bg);
        border-bottom: 1px solid var(--divider-color, light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.16)));
      }

      :host([position='bottom']) #bar {
        border-bottom: none;
        border-top: 1px solid var(--divider-color, light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.16)));
      }

      :host([vibrant]) #bar {
        border-color: transparent;
      }

      :host([fixed]) {
        position: fixed;
        inset-inline: 0;
        top: 0;
        z-index: var(--paper-app-bar-z-index, 5);
      }

      :host([fixed][position='bottom']) {
        top: auto;
        bottom: 0;
      }

      slot[name='leading']::slotted(*) {
        flex: none;
      }

      #main {
        display: flex;
        flex: 1 1 auto;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }

      #main ::slotted(*) {
        min-width: 0;
      }

      #actions {
        display: flex;
        flex: none;
        align-items: center;
        gap: 4px;
      }

      #actions ::slotted([data-overflowed]) {
        display: none !important;
      }

      #more[hidden] {
        display: none !important;
      }

      #fab {
        flex: none;
        display: flex;
        align-items: center;
      }

      #fab[hidden] {
        display: none;
      }

      /* Flotante */
      :host([variant='floating']) {
        width: auto;
        display: inline-block;
        max-width: calc(100% - 32px);
      }

      :host([variant='floating']) #bar {
        min-height: 64px;
        padding: 0 12px;
        gap: 4px;
        border: none;
        border-radius: 2px;
        box-shadow: var(
          --shadow-elevation-4dp,
          0 4px 5px 0 rgba(0, 0, 0, 0.14),
          0 1px 10px 0 rgba(0, 0, 0, 0.12),
          0 2px 4px -1px rgba(0, 0, 0, 0.4)
        );
      }

      :host([variant='floating'][no-elevation]) #bar {
        box-shadow: none;
      }

      :host([variant='floating'][fixed]) {
        inset-inline: 0;
        margin-inline: auto;
        top: 16px;
        width: fit-content;
      }

      :host([variant='floating'][fixed][position='bottom']) {
        top: auto;
        bottom: 16px;
      }

      :host([variant='floating']) #main {
        flex: none;
      }

      @media (forced-colors: active) {
        :host([variant='floating']) #bar {
          ${forcedEdge}
        }
      }
    `,
  ];

  static override properties: PropertyDeclarations = {
    variant: { type: String, reflect: true },
    position: { type: String, reflect: true },
    fixed: { type: Boolean, reflect: true },
    vibrant: { type: Boolean, reflect: true },
    noElevation: { type: Boolean, reflect: true, attribute: 'no-elevation' },
    moreLabel: { type: String, attribute: 'more-label' },
    _hidden: { state: true },
    _hasFab: { state: true },
  };

  declare variant: 'docked' | 'floating';
  declare position: 'top' | 'bottom';
  declare fixed: boolean;
  declare vibrant: boolean;
  /** Con `variant="floating"`, sin sombra. */
  declare noElevation: boolean;
  declare moreLabel: string;
  declare private _hidden: HTMLElement[];
  declare private _hasFab: boolean;

  private _observer: ResizeObserver | null = null;
  private _frame = 0;
  /** Otro titular, u otra acción deshabilitada: se vuelve a repartir el sitio y el menú se pone al día. */
  private readonly _changes = new MutationObserver(() => {
    if (this._hidden.length) this.requestUpdate();
    this._schedule();
  });

  constructor() {
    super();
    this.variant = 'docked';
    this.position = 'top';
    this.fixed = false;
    this.vibrant = false;
    this.noElevation = false;
    this.moreLabel = 'Más acciones';
    this._hidden = [];
    this._hasFab = false;
  }

  /** Las acciones, de más a menos importantes. */
  private get actions(): HTMLElement[] {
    return [...this.querySelectorAll<HTMLElement>(':scope > [slot="actions"]')];
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) this.setAttribute('role', 'toolbar');
    this._observer = new ResizeObserver(() => this._schedule());
    this._observer.observe(this);
    this._changes.observe(this, { childList: true, characterData: true, subtree: true, attributeFilter: ['disabled', 'hidden', 'overflow-label'] });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._observer?.disconnect();
    this._observer = null;
    this._changes.disconnect();
    cancelAnimationFrame(this._frame);
  }

  protected override firstUpdated(): void {
    this._schedule();
  }

  protected override updated(changed: PropertyValues): void {
    if (changed.has('variant' as never) || changed.has('position' as never)) this._schedule();
  }

  override render() {
    const hidden = this._hidden;
    return html`<div id="bar" part="bar">
      <slot name="leading"></slot>
      <div id="main"><slot></slot></div>
      <div id="actions">
        <slot name="actions" @slotchange=${this._schedule}></slot>
        <paper-menu-button id="more" part="overflow" ?hidden=${!hidden.length} horizontal-align="right" vertical-align="${this.position === 'bottom' ? 'bottom' : 'top'}" animation="fade">
          <paper-icon-button slot="dropdown-trigger" icon="paper-app-bar:more-vert" aria-label=${this.moreLabel}></paper-icon-button>
          <paper-listbox slot="dropdown-content" aria-label=${this.moreLabel}>
            ${hidden.map(
              (action) => html`<paper-item ?disabled=${action.hasAttribute('disabled')} @click=${() => this._run(action)}>${action.getAttribute('overflow-label')}</paper-item>`,
            )}
          </paper-listbox>
        </paper-menu-button>
      </div>
      <div id="fab" ?hidden=${!this._hasFab}><slot name="fab" @slotchange=${this._onFab}></slot></div>
    </div>`;
  }

  private readonly _onFab = (event: Event): void => {
    this._hasFab = (event.target as HTMLSlotElement).assignedElements().length > 0;
    this._schedule();
  };

  private readonly _schedule = (): void => {
    cancelAnimationFrame(this._frame);
    this._frame = requestAnimationFrame(() => this._fit());
  };

  private _run(action: HTMLElement): void {
    action.click();
  }

  /** Esconde, de derecha a izquierda, las acciones que no caben y que tienen texto de menú. */
  private _fit(): void {
    const bar = this.shadowRoot?.querySelector<HTMLElement>('#bar');
    if (!bar) return;
    const actions = this.actions;
    for (const action of actions) action.removeAttribute('data-overflowed');
    const more = this.shadowRoot!.querySelector<HTMLElement>('#more')!;
    more.hidden = true;
    // El titular encoge antes que nadie: mientras se reparte, guarda su ancho, hasta media barra.
    const main = this.shadowRoot!.querySelector<HTMLElement>('#main')!;
    main.style.cssText = 'flex: none; width: max-content';
    const natural = main.offsetWidth;
    main.style.cssText = `min-width: ${Math.min(natural, bar.clientWidth / 2)}px`;
    // Lo último de la barra tiene que caber antes de su margen, que `scrollWidth` no cuenta.
    const last = this.shadowRoot!.querySelector<HTMLElement>(this._hasFab ? '#fab' : '#actions')!;
    const { direction, paddingInlineEnd } = getComputedStyle(bar);
    const overflows = () => {
      const [box, end] = [bar.getBoundingClientRect(), last.getBoundingClientRect()];
      return (direction === 'rtl' ? end.left - box.left : box.right - end.right) < parseFloat(paddingInlineEnd) - 1;
    };
    const hidden: HTMLElement[] = [];
    if (overflows()) {
      more.hidden = false;
      for (let index = actions.length - 1; index >= 0 && overflows(); index--) {
        const action = actions[index]!;
        if (!action.hasAttribute('overflow-label')) continue;
        action.setAttribute('data-overflowed', '');
        hidden.unshift(action);
      }
      more.hidden = hidden.length === 0;
    }
    main.style.cssText = '';
    const same = hidden.length === this._hidden.length && hidden.every((action, i) => action === this._hidden[i]);
    if (same) return;
    this._hidden = hidden;
    this.dispatchEvent(new CustomEvent('overflow-changed', { detail: { hidden } }));
  }
}

if (!customElements.get('paper-app-bar')) customElements.define('paper-app-bar', PaperAppBar);

declare global {
  interface HTMLElementTagNameMap {
    'paper-app-bar': PaperAppBar;
  }
}
