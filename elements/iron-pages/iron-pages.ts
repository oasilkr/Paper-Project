/**
 * `iron-pages` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/iron-pages` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, type PropertyDeclarations, unsafeCSS } from 'lit';
import { ASIDE_SELECTOR } from '../iron-behaviors/composition.js';
import { IronResizableMixin, type IronResizable } from '../iron-resizable-behavior/iron-resizable-behavior.js';
import { IronSelectableElement, type IronSelectableValue } from '../iron-selector/iron-selectable.js';

const asides = unsafeCSS(ASIDE_SELECTOR);

/**
 * Muestra solo el hijo elegido con `selected`; los demás no se dibujan.
 *
 * `<iron-pages selected="0"><div>Uno</div><div>Dos</div></iron-pages>`
 *
 * Atributos: los de la selección (`selected`, `attr-for-selected`,
 * `fallback-selection`…). Las páginas no se eligen al pulsarlas, como en el
 * original. Métodos `selectNext()`, `selectPrevious()`, `select(valor)`.
 *
 * Un `paper-tabs for="id"` que apunte aquí cambia de página sin script y
 * enlaza cada pestaña con la suya para los lectores de pantalla.
 *
 * Un rótulo, una insignia, un diálogo, un aviso o un desplegable puestos entre
 * las páginas no son una página: no se ocultan ni cuentan en el índice.
 *
 * Usa `iron-resizable-behavior`: al cambiar de página avisa con `iron-resize`
 * a lo que hay dentro de la página nueva, no a las ocultas.
 *
 * @slot - Las páginas.
 */
export class IronPages extends IronResizableMixin(IronSelectableElement) implements IronResizable {
  static readonly choosesForItself: boolean = true;

  static override styles = css`
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none !important;
    }

    ::slotted(:not(slot, .iron-selected, ${asides})) {
      display: none !important;
    }
  `;

  static override properties: PropertyDeclarations = {};

  constructor() {
    super();
    // Pulsar una página no la elige: con la página nueva ya visible, el clic
    // devolvería la selección a la que lo recibió.
    this.activateEvent = '';
    this.addEventListener('iron-select', this._onSelect);
  }

  /** Página que corresponde a un valor de `selected`; la usa `paper-tabs`. */
  panelFor(value: IronSelectableValue | null | undefined): HTMLElement | undefined {
    return this._valueToItem(value);
  }

  /** Las páginas ocultas no tienen tamaño: no se les avisa. */
  override resizerShouldNotify(element: HTMLElement): boolean {
    for (let one: Element | null = element; one && one !== this; ) {
      const parent: Element | null = one.parentElement ?? (one.getRootNode() as Partial<ShadowRoot>).host ?? null;
      if (parent === this) return getComputedStyle(one).display !== 'none';
      one = parent;
    }
    return true;
  }

  private readonly _onSelect = (event: Event): void => {
    if (event.target !== this) return;
    // Después de dibujar la página nueva, para que se mida ya visible.
    requestAnimationFrame(() => this.isConnected && this.notifyResize());
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'iron-pages': IronPages;
  }
}

if (!customElements.get('iron-pages')) customElements.define('iron-pages', IronPages);
