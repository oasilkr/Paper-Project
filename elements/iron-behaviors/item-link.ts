/**
 * `ItemLinkMixin`: con `href`, lo que se pulsa (una fila, un destino) es un
 * enlace de verdad: se abre en otra pestaña, se copia su dirección y se ve al
 * pasar por encima. No está en los originales de Polymer: allí se envolvía la
 * fila en un `<a>`, que dentro de una lista es otra parada con Tab.
 *
 * El `<a>` va dentro, encima de su contenido y debajo de sus acciones. El foco,
 * el teclado y lo que anuncia un lector de pantalla siguen siendo del elemento.
 */
import { css, html, nothing, type PropertyDeclarations } from 'lit';
import type { IronButtonStateElement } from './iron-button-state.js';

export interface ItemLink {
  /** La dirección; sin ella no es un enlace. */
  href: string | null | undefined;
  /** Dónde se abre, como en `<a>`. */
  target: string | null | undefined;
  /** El `<a>`, para el elemento que lo lleva: detrás de su contenido. */
  _renderLink(): unknown;
}

/** Lo que extiende el enlace por toda la fila. */
export const itemLinkStyles = css`
  #link {
    position: absolute;
    inset: 0;
    outline: none;
  }
`;

// Las mezclas de TypeScript exigen este constructor.
type Constructor<T> = abstract new (...args: any[]) => T;

export function ItemLinkMixin<T extends Constructor<IronButtonStateElement>>(Base: T): T & Constructor<ItemLink> {
  abstract class WithLink extends Base implements ItemLink {
    static properties: PropertyDeclarations = {
      href: { type: String },
      target: { type: String },
    };

    declare href: string | null | undefined;
    declare target: string | null | undefined;

    constructor(...args: any[]) {
      super(...args);
      this.addEventListener('click', this._onLinkClick);
    }

    private get _link(): HTMLAnchorElement | null {
      return this.renderRoot?.querySelector<HTMLAnchorElement>('#link') ?? null;
    }

    /** También por aquí pasa el teclado. */
    override click(): void {
      const link = this._link;
      if (link) link.click();
      else super.click();
    }

    _renderLink(): unknown {
      if (!this.href || this._isDisabled) return nothing;
      return html`<a
        id="link"
        href=${this.href}
        target=${this.target || nothing}
        tabindex="-1"
        aria-hidden="true"
        @focusin=${this._focusItem}
      ></a>`;
    }

    /** Pulsar el `<a>` le da el foco a él: es del elemento. */
    private readonly _focusItem = (): void => this.focus({ preventScroll: true });

    private readonly _onLinkClick = (event: Event): void => {
      const link = this._link;
      if (!link || this._isForeign(event)) return;
      if (event.composedPath().includes(link)) {
        // Se abre en otra pestaña o ventana: en esta página no se ha elegido nada.
        const { ctrlKey, metaKey, shiftKey, altKey } = event as MouseEvent;
        if (ctrlKey || metaKey || shiftKey || altKey) event.stopPropagation();
        return;
      }
      // Un lector de pantalla pulsa el elemento, no el `<a>`: ese clic no lo seguiría.
      event.preventDefault();
      event.stopImmediatePropagation();
      link.click();
    };
  }

  return WithLink as unknown as T & Constructor<ItemLink>;
}
