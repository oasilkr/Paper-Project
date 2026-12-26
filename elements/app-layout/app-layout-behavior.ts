/**
 * `app-layout-behavior` sobre Lit: lo común a los elementos de `app-layout`
 * que se recolocan cuando cambia su tamaño o el de sus piezas.
 *
 * Comportamiento tomado de `@polymer/app-layout` 3.x.
 * Valores originales: Copyright (c) 2016 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import type { LitElement } from 'lit';
import { OpenLayers } from '../iron-behaviors/open-layers.js';
import { IronResizableMixin, type IronResizable } from '../iron-resizable-behavior/iron-resizable-behavior.js';

/** Lo que ofrece quien usa el comportamiento. */
export interface AppLayout extends IronResizable {
  /** Vuelve a medir y a colocar, en el próximo fotograma. */
  resetLayout(): void;
  /** Se redefine: la recolocación. */
  _updateLayoutStates(): void;
  /** Pide a los antecesores que se recoloquen. */
  _notifyLayoutChanged(): void;
}

/**
 * El contenido de `layout` va por detrás de su barra o su cajón. Mientras haya
 * algo abierto en él (un diálogo, un menú) lleva `layers-open`, y eso sale por
 * delante. No cuentan lo de dentro de la barra o del cajón, ni un cajón, que
 * fijo está siempre abierto. Añadido propio.
 */
export const watchContentLayers = (layout: HTMLElement): OpenLayers =>
  new OpenLayers(
    layout,
    (any) => layout.toggleAttribute('layers-open', any),
    (path) => (path[0] as Element).localName !== 'app-drawer' && !(path.find((one) => (one as Node).parentNode === layout) as Element | undefined)?.slot,
  );

type Constructor<T> = abstract new (...args: any[]) => T;

/**
 * Añade el comportamiento: se recoloca al conectarse, al cambiar de tamaño y
 * cuando se lo pide un descendiente (un `app-drawer`, un `app-header`).
 *
 * Evento interno: `app-reset-layout` (con él lo pide).
 */
export function AppLayoutMixin<T extends Constructor<LitElement>>(Base: T): T & Constructor<AppLayout> {
  const Parent = IronResizableMixin(Base) as unknown as typeof LitElement;
  class Layout extends Parent {
    _layoutFrame = 0;

    constructor(...args: any[]) {
      super(...(args as []));
      this.addEventListener('app-reset-layout', this._onAppResetLayout);
      this.addEventListener('iron-resize', () => this.resetLayout());
    }

    override connectedCallback(): void {
      super.connectedCallback();
      this.dispatchEvent(new CustomEvent('app-reset-layout', { bubbles: true, composed: true }));
    }

    override disconnectedCallback(): void {
      super.disconnectedCallback();
      cancelAnimationFrame(this._layoutFrame);
    }

    readonly _onAppResetLayout = (event: Event): void => {
      if (event.composedPath()[0] === this) return;
      this.resetLayout();
      event.stopPropagation();
    };

    /** Vuelve a medir y a colocar, en el próximo fotograma. */
    resetLayout(): void {
      cancelAnimationFrame(this._layoutFrame);
      this._layoutFrame = requestAnimationFrame(() => this.isConnected && this._updateLayoutStates());
    }

    _updateLayoutStates(): void {}

    _notifyLayoutChanged(): void {
      requestAnimationFrame(() => this.dispatchEvent(new CustomEvent('app-reset-layout', { bubbles: true, composed: true })));
    }
  }
  return Layout as unknown as T & Constructor<AppLayout>;
}
