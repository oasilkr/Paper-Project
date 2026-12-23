/**
 * `paper-navigation-drawer`: la lista de destinos de un cajón lateral.
 *
 * Propio de Paper. El funcionamiento se adapta del cajón de navegación de
 * Material Design 3: una lista con titular, secciones con rótulo y separadores,
 * con un destino siempre activo y que se desplaza por su cuenta. Que el cajón
 * sea modal (con capa, que se cierra al elegir, con la capa o con Escape) o
 * estándar (a un lado del contenido, siempre visible o plegable) lo decide el
 * `app-drawer` que lo contiene, que ya lo hace.
 */
import { css, html, type PropertyDeclarations } from 'lit';
import { NavigationBase } from '../paper-navigation-item/navigation-base.js';
import { paperFontCommonBase } from '../paper-styles/typography.js';

/**
 * ```html
 * <app-drawer-layout>
 *   <app-drawer slot="drawer" close-on-activate>
 *     <paper-navigation-drawer for="paginas" selected="0">
 *       <span slot="headline">Correo</span>
 *       <paper-navigation-item icon="icons:inbox" badge="12">Recibidos</paper-navigation-item>
 *       <paper-navigation-item icon="icons:send">Enviados</paper-navigation-item>
 *       <paper-divider></paper-divider>
 *       <span section>Etiquetas</span>
 *       <paper-navigation-item icon="icons:label">Trabajo</paper-navigation-item>
 *     </paper-navigation-drawer>
 *   </app-drawer>
 * </app-drawer-layout>
 * ```
 *
 * - Lo común de la navegación: `selected`, `attr-for-selected`, `for`,
 *   `reselect-scroll` y `navigation-reselect`.
 * - `slot="headline"`: el titular de arriba. Un elemento con el atributo
 *   `section` es el rótulo de una sección; un `paper-divider`, un separador.
 * - Es una columna que se desplaza dentro si los destinos no caben, sin mover
 *   el contenido de la página.
 * - Dentro de un `app-drawer` con `close-on-activate`, elegir un destino lo
 *   cierra (si es modal); con `persistent` queda siempre abierto.
 *
 * Variables: `--paper-navigation-drawer-background-color`. Partes:
 * `headline`, `items`.
 */
export class PaperNavigationDrawer extends NavigationBase {
  static override styles = [
    paperFontCommonBase,
    css`
      :host {
        display: flex;
        flex-direction: column;
        box-sizing: border-box;
        height: 100%;
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: 8px 0;
        background: var(--paper-navigation-drawer-background-color, transparent);
      }

      :host([hidden]) {
        display: none !important;
      }

      #headline {
        flex: none;
        padding: 16px 16px 12px;
        font-size: 16px;
        font-weight: 500;
        line-height: 24px;
        color: var(--primary-text-color, #212121);
      }

      #headline[hidden] {
        display: none;
      }

      #items {
        display: flex;
        flex: 1 0 auto;
        flex-direction: column;
      }

      #items ::slotted(paper-navigation-item) {
        flex: none;
      }

      #items ::slotted([section]) {
        padding: 16px 16px 8px;
        font-size: 12px;
        font-weight: 500;
        line-height: 16px;
        color: var(--secondary-text-color, #737373);
      }

      #items ::slotted(paper-divider) {
        margin: 8px 0;
      }
    `,
  ];

  static override properties: PropertyDeclarations = {
    _headed: { state: true },
  };

  /** `true` si hay titular. */
  declare private _headed: boolean;

  constructor() {
    super();
    this._headed = false;
  }

  protected override get vertical(): boolean {
    return true;
  }

  protected override get itemLayout(): 'vertical' | 'horizontal' {
    return 'horizontal';
  }

  override render() {
    return html`<div id="headline" part="headline" ?hidden=${!this._headed}><slot name="headline" @slotchange=${this._onHeadline}></slot></div>
      <div id="items" part="items"><slot></slot></div>`;
  }

  private readonly _onHeadline = (event: Event): void => {
    this._headed = (event.target as HTMLSlotElement).assignedElements().length > 0;
  };
}

if (!customElements.get('paper-navigation-drawer')) customElements.define('paper-navigation-drawer', PaperNavigationDrawer);

declare global {
  interface HTMLElementTagNameMap {
    'paper-navigation-drawer': PaperNavigationDrawer;
  }
}
