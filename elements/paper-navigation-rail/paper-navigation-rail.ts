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
import { keepTabInside } from '../iron-overlay-behavior/iron-focusables-helper.js';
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
 * El `slot="menu"` lleva un `paper-icon-button`, que la expande y la repliega; con
 * `expanded-icon="conjunto:nombre"` cambia de icono mientras está expandida. Un
 * destino con `secondary` solo se ve expandida.
 *
 * Eventos: `expanded-changed` (se expande o se repliega; `detail.value`).
 *
 * Variables: `--paper-navigation-rail-background-color` (el fondo),
 * `--paper-navigation-rail-width` (el ancho replegada),
 * `--paper-navigation-rail-expanded-width` (el ancho expandida),
 * `--paper-navigation-rail-z-index` (la altura a la que se pone, con `modal`) y
 * `--paper-navigation-rail-scrim-background` (la capa, con `modal`).
 *
 * Partes: `panel` (la columna), `items` (la zona de los destinos) y `scrim` (la
 * capa que tapa el contenido, con `modal`).
 *
 * @slot - Los destinos, `paper-navigation-item`.
 * @slot menu - El botón que la expande, arriba del todo.
 * @slot fab - Un botón de acción, debajo del de menú.
 * @slot footer - Lo que va abajo del todo.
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
        background: var(--paper-navigation-rail-background-color, var(--primary-background-color, light-dark(#fff, #303030)));
        border-inline-end: 1px solid var(--divider-color, light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.16)));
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

  /** Expandida: más ancha, y los destinos con el rótulo al lado. */
  declare expanded: boolean;
  /**
   * Expandida, va por encima del contenido, con una capa que lo tapa. Se cierra con
   * la capa, con Escape o al elegir un destino, y Tab no sale de ella.
   */
  declare modal: boolean;
  /** Dónde van los destinos: `top`, arriba, o `center`, en medio. */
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

  /** La expande o la repliega; con `force`, dice cuál de las dos. */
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

  /** Con el riel modal, elegir un destino lo cierra. */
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
    keepTabInside(event, this);
  };
}

if (!customElements.get('paper-navigation-rail')) customElements.define('paper-navigation-rail', PaperNavigationRail);

declare global {
  interface HTMLElementTagNameMap {
    'paper-navigation-rail': PaperNavigationRail;
  }
}
