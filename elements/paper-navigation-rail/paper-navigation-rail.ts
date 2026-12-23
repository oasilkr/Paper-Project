/**
 * `paper-navigation-rail`: la columna de destinos al borde de la ventana, para
 * pantallas medias y grandes.
 *
 * Propio de Paper. El funcionamiento se adapta del riel de navegación de
 * Material Design 3: replegado (icono con rótulo debajo) o expandido (icono con
 * rótulo al lado y destinos secundarios), con menú, botón de acción, y expandido
 * al lado del contenido o por encima de él (modal). El aspecto es el de Paper.
 */
import { css, html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { NavigationBase } from '../paper-navigation-item/navigation-base.js';
import { forcedEdge } from '../paper-styles/forced-colors.js';
import { paperFontCommonBase } from '../paper-styles/typography.js';

/**
 * ```html
 * <paper-navigation-rail for="paginas">
 *   <paper-icon-button slot="menu" icon="icons:menu" expanded-icon="icons:menu-open" aria-label="Menú"></paper-icon-button>
 *   <paper-fab slot="fab" mini icon="icons:add" aria-label="Nuevo"></paper-fab>
 *   <paper-navigation-item icon="icons:home">Inicio</paper-navigation-item>
 *   <paper-navigation-item icon="icons:settings" secondary>Ajustes</paper-navigation-item>
 * </paper-navigation-rail>
 * ```
 *
 * Va a lo largo del borde del inicio de la ventana (el izquierdo, o el derecho
 * en idiomas de derecha a izquierda) y es siempre vertical.
 *
 * - Lo común de la navegación: `selected`, `attr-for-selected`, `for`,
 *   `reselect-scroll` y `navigation-reselect`.
 * - `slot="menu"`: lo que lleve ese `slot` (un `paper-icon-button`) la
 *   repliega y la expande al pulsarlo. Con `expanded-icon="conjunto:nombre"`
 *   cambia de icono mientras está expandida. Siempre arriba, igual que
 *   `slot="fab"` (un botón de acción) y por encima de los destinos.
 * - `expanded`: expandida (los destinos en horizontal, 256px). El ancho cambia
 *   poco a poco, como el de un cajón (`0.2s ease`). Con `modal`, se abre por
 *   encima del contenido, con una capa que lo tapa y sin mover el contenido; se
 *   cierra con la capa, Escape o al elegir un destino, y Tab no sale de ella.
 * - Un destino con `secondary` solo se ve con la riel expandida.
 * - `align="center"`: los destinos al centro de la columna (por defecto, arriba).
 * - `slot="footer"`: lo que va abajo del todo.
 *
 * Evento `expanded-changed` (`detail.value`). Variables:
 * `--paper-navigation-rail-background-color`, `--paper-navigation-rail-width`
 * (72px), `--paper-navigation-rail-expanded-width` (256px),
 * `--paper-navigation-rail-z-index`, `--paper-navigation-rail-scrim-background`
 * (la capa, con `modal`). Partes: `panel`, `items`, `scrim`.
 */
export class PaperNavigationRail extends NavigationBase {
  static override styles = [
    paperFontCommonBase,
    css`
      :host {
        display: flex;
        flex: none;
        position: relative;
        box-sizing: border-box;
        /* El navegador toma el atributo align como alineación del texto. */
        text-align: inherit;
        /* El ancho lo pone el panel, que cambia poco a poco. */
        width: fit-content;
      }

      :host([hidden]) {
        display: none !important;
      }

      :host([modal]) {
        width: var(--paper-navigation-rail-width, 72px);
      }

      #panel {
        display: flex;
        flex: 1 1 auto;
        flex-direction: column;
        inset-block: 0;
        inset-inline-start: 0;
        box-sizing: border-box;
        width: var(--paper-navigation-rail-width, 72px);
        min-width: 0;
        padding: 8px 0;
        background: var(--paper-navigation-rail-background-color, var(--primary-background-color, #fff));
        border-inline-end: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
        overflow: hidden;
        transition: width 0.2s ease;
        /* Con modal, al cerrarse sigue por encima del contenido hasta que acaba de estrecharse. */
        transition:
          width 0.2s ease,
          box-shadow 0.2s ease,
          position 0s 0.2s allow-discrete,
          z-index 0s 0.2s allow-discrete;
      }

      :host([expanded]) #panel {
        width: var(--paper-navigation-rail-expanded-width, 256px);
      }

      :host([expanded][modal]) #panel {
        position: fixed;
        z-index: calc(var(--paper-navigation-rail-z-index, 10) + 1);
        box-shadow: 0 0 16px rgba(0, 0, 0, 0.3);
        transition-delay: 0s;
      }

      #scrim {
        position: fixed;
        inset: 0;
        z-index: var(--paper-navigation-rail-z-index, 10);
        background: var(--paper-navigation-rail-scrim-background, rgba(0, 0, 0, 0.4));
        opacity: 0;
        visibility: hidden;
        transition:
          opacity 0.2s ease,
          visibility 0s 0.2s;
      }

      :host([expanded]) #scrim {
        opacity: 1;
        visibility: visible;
        transition-delay: 0s;
      }

      #top {
        display: flex;
        flex: none;
        flex-direction: column;
        align-items: flex-start;
        gap: 12px;
        padding: 0 12px;
      }

      #top ::slotted([slot='menu']) {
        margin-inline-start: 0;
      }

      #items {
        display: flex;
        flex: 1 1 auto;
        flex-direction: column;
        gap: 4px;
        justify-content: flex-start;
        padding-top: 12px;
        overflow-y: auto;
      }

      /* Replegada, su ancho final: los iconos no se mueven mientras el panel se estrecha. */
      :host(:not([expanded])) #items {
        width: calc(var(--paper-navigation-rail-width, 72px) - 1px);
      }

      :host([align='center']) #items {
        justify-content: center;
      }

      #items ::slotted(paper-navigation-item) {
        flex: none;
      }

      :host(:not([expanded])) ::slotted([secondary]) {
        display: none;
      }

      #bottom {
        flex: none;
      }

      @media (prefers-reduced-motion: reduce) {
        #panel,
        #scrim {
          transition: none !important;
        }
      }

      @media (forced-colors: active) {
        :host([expanded][modal]) #panel {
          ${forcedEdge}
        }
      }
    `,
  ];

  static override properties: PropertyDeclarations = {
    expanded: { type: Boolean, reflect: true },
    modal: { type: Boolean, reflect: true },
    align: { type: String, reflect: true },
  };

  declare expanded: boolean;
  declare modal: boolean;
  declare align: 'top' | 'center';

  constructor() {
    super();
    this.expanded = false;
    this.modal = false;
    this.align = 'top';
    this.addEventListener('click', this._onItemClick);
    this.addEventListener('keydown', this._onRailKey);
  }

  protected override get vertical(): boolean {
    return true;
  }

  protected override get itemLayout(): 'vertical' | 'horizontal' {
    return this.expanded ? 'horizontal' : 'vertical';
  }

  /** Expande o repliega. */
  toggle(force?: boolean): void {
    this.expanded = force ?? !this.expanded;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (!changed.has('expanded' as never)) return;
    this.applyLayout();
    for (const button of this.querySelectorAll<HTMLElement>(':scope > [slot="menu"]')) {
      button.setAttribute('aria-expanded', String(this.expanded));
      const alternative = button.getAttribute('expanded-icon');
      if (!alternative) continue;
      if (!button.hasAttribute('data-collapsed-icon')) button.setAttribute('data-collapsed-icon', button.getAttribute('icon') ?? '');
      button.setAttribute('icon', this.expanded ? alternative : button.getAttribute('data-collapsed-icon')!);
    }
    if (changed.get('expanded' as never) !== undefined) {
      this.dispatchEvent(new CustomEvent('expanded-changed', { detail: { value: this.expanded } }));
      if (this.modal && this.expanded) this.focus();
    }
  }

  override render() {
    return html`${this.modal ? html`<div id="scrim" part="scrim" @click=${() => this.toggle(false)}></div>` : ''}
      <div id="panel" part="panel">
        <div id="top" @click=${this._onTopClick}><slot name="menu"></slot><slot name="fab"></slot></div>
        <div id="items" part="items"><slot></slot></div>
        <div id="bottom"><slot name="footer"></slot></div>
      </div>`;
  }

  private readonly _onTopClick = (event: Event): void => {
    const menu = event.composedPath().find((node) => node instanceof HTMLElement && node.parentElement === this && node.slot === 'menu');
    if (menu) this.toggle();
  };

  /** Con la riel modal, elegir un destino la cierra. */
  private readonly _onItemClick = (event: Event): void => {
    if (!this.modal || !this.expanded) return;
    if (event.composedPath().some((node) => this.items.includes(node as HTMLElement))) this.toggle(false);
  };

  private readonly _onRailKey = (event: KeyboardEvent): void => {
    if (!this.modal || !this.expanded) return;
    if (event.key === 'Escape') {
      event.stopPropagation();
      this.toggle(false);
      this.querySelector<HTMLElement>(':scope > [slot="menu"]')?.focus();
      return;
    }
    if (event.key !== 'Tab') return;
    const stops = [...this.querySelectorAll<HTMLElement>('[tabindex]:not([tabindex="-1"])')].filter((node) => node.offsetParent !== null || node === document.activeElement);
    if (!stops.length) return;
    const first = stops[0]!;
    const last = stops[stops.length - 1]!;
    const active = (this.getRootNode() as Document | ShadowRoot).activeElement;
    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };
}

if (!customElements.get('paper-navigation-rail')) customElements.define('paper-navigation-rail', PaperNavigationRail);

declare global {
  interface HTMLElementTagNameMap {
    'paper-navigation-rail': PaperNavigationRail;
  }
}
