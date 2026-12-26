/**
 * `neon-animated-pages`: páginas que se relevan con animación.
 *
 * Comportamiento tomado de `@polymer/neon-animation` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, type PropertyDeclarations, unsafeCSS } from 'lit';
import { ASIDE_SELECTOR } from '../iron-behaviors/composition.js';
import { IronResizableMixin, type IronResizable } from '../iron-resizable-behavior/iron-resizable-behavior.js';
import { IronSelectableElement, type IronSelectableValue } from '../iron-selector/iron-selectable.js';
import { getAnimationConfig } from './neon-animatable-behavior.js';
import type { AnimationConfig, SharedElementOwner } from './neon-animation-behavior.js';
import { NeonAnimationRunner } from './neon-animation-runner-behavior.js';
import { pageEffect } from './neon-effects.js';

const asides = unsafeCSS(ASIDE_SELECTOR);

type Page = HTMLElement & SharedElementOwner & { getAnimationConfig?: unknown };

/**
 * Muestra la página elegida con `selected`. Lo más corto es `animation`; con
 * `entry-animation` y `exit-animation` se elige cada una, y sin ninguno vale la
 * `animationConfig` de cada página.
 *
 * Añadidos propios: sin un alto puesto por la página, mide como su página más
 * alta (en el original se queda en 0); y con `animation`, lo que se desliza
 * fuera se recorta mientras dura el cambio.
 *
 * Usa `iron-resizable-behavior`: al terminar un relevo avisa con `iron-resize`
 * a quien lo use dentro de la página elegida, no al de las ocultas.
 *
 * Eventos: `neon-animation-finish` (ha terminado el cambio de página; no burbujea).
 *
 * @slot - Las páginas.
 */
export class NeonAnimatedPages extends IronResizableMixin(IronSelectableElement) implements IronResizable {
  static readonly choosesForItself: boolean = true;

  static override styles = css`
    /* Todas las páginas comparten una celda: la llenan si hay alto, y si no, la
       más alta marca el del contenedor, que así no salta al cambiar. */
    :host {
      display: grid;
      grid-template: minmax(0, 1fr) / minmax(0, 1fr);
      position: relative;
    }

    :host([hidden]) {
      display: none !important;
    }

    :host([data-clipping]) {
      overflow: clip;
    }

    /* Un rótulo, un diálogo o un aviso puestos entre las páginas no son una. */
    ::slotted(:not(${asides})) {
      grid-area: 1 / 1;
      position: relative;
      box-sizing: border-box;
      min-width: 0;
      min-height: 0;
    }

    /* Siguen ocupando sitio. La opacidad, por si algo dentro pide verse. */
    ::slotted(:not(.iron-selected, .neon-animating, ${asides})) {
      visibility: hidden !important;
      opacity: 0 !important;
      pointer-events: none !important;
    }

    ::slotted(.neon-animating) {
      pointer-events: none;
    }
  `;

  static override properties: PropertyDeclarations = {
    animation: { type: String },
    entryAnimation: { type: String, attribute: 'entry-animation' },
    exitAnimation: { type: String, attribute: 'exit-animation' },
    animateInitialSelection: { type: Boolean, attribute: 'animate-initial-selection' },
  };

  /** El efecto con que cambian: `fade`, `scale`, `slide-down`, `slide-up`, `slide-left`, `slide-right` o `none`. */
  declare animation: string | undefined;
  /** La animación de la que entra, por su etiqueta. Manda sobre `animation`. */
  declare entryAnimation: string | undefined;
  /** La animación de la que sale, por su etiqueta. Manda sobre `animation`. */
  declare exitAnimation: string | undefined;
  /** Anima también la primera página que se ve. */
  declare animateInitialSelection: boolean;

  private readonly _runner = new NeonAnimationRunner(this);
  private _previous: Page | null = null;

  constructor() {
    super();
    this.animateInitialSelection = false;
    // Las páginas no se eligen al pulsarlas.
    this.activateEvent = '';
    this.addEventListener('iron-select', this._onSelect);
    this.addEventListener('neon-animation-finish', (event) => {
      if (event.target !== this) return;
      const { from, to } = (event as CustomEvent<{ from: Page | null; to: Page }>).detail;
      this._settle(from, to);
    });
  }

  /** Página que corresponde a un valor de `selected`; la usa `paper-tabs`. */
  panelFor(value: IronSelectableValue | null | undefined): HTMLElement | undefined {
    return this._valueToItem(value);
  }

  /** Las páginas ocultas conservan su tamaño: de ellas no se ocupa. */
  override resizerShouldNotify(element: HTMLElement): boolean {
    const selected = this._previous;
    for (let one: Element | null = element; one && one !== this; ) {
      const parent: Element | null = one.parentElement ?? (one.getRootNode() as Partial<ShadowRoot>).host ?? null;
      if (parent === this) return !selected || one === selected;
      one = parent;
    }
    return true;
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._runner.cancel();
    this.removeAttribute('data-clipping');
    for (const page of this.items) page.classList.remove('neon-animating');
  }

  private readonly _onSelect = (event: Event): void => {
    const page = (event as CustomEvent<{ item: Page }>).detail.item;
    if (this.indexOf(page) < 0) return;
    const old = this._previous;
    this._previous = page;
    if (!old && !this.animateInitialSelection) {
      this._settle(null, page);
      return;
    }
    if (this._runner.running) {
      this._runner.cancel();
      for (const one of this.items) one.classList.remove('neon-animating');
    }
    const configs: AnimationConfig[] = [];
    const add = (target: Page, type: 'entry' | 'exit', name: string | undefined) => {
      if (name) configs.push({ name, node: target });
      else if (target.getAnimationConfig) configs.push({ animatable: target as AnimationConfig['animatable'] & Page, type });
    };
    const none = this.animation === 'none';
    const effect = this.animation && !none ? pageEffect(this.animation) : undefined;
    if (none && !this.entryAnimation && !this.exitAnimation) {
      this._settle(old, page);
      return;
    }
    add(page, 'entry', this.entryAnimation ?? effect?.entry);
    if (old && old !== page) {
      add(old, 'exit', this.exitAnimation ?? effect?.exit);
      old.classList.add('neon-animating');
    }
    page.classList.add('neon-animating');
    this.toggleAttribute('data-clipping', effect !== undefined);
    // Un cuadro después, para que las páginas ya tengan tamaño.
    requestAnimationFrame(() => {
      if (this._previous !== page || !this.isConnected) return;
      this._runner.play('page', getAnimationConfig({ animationConfig: configs }), { from: old, to: page });
    });
  };

  private _settle(from: Page | null, to: Page): void {
    this.removeAttribute('data-clipping');
    from?.classList.remove('neon-animating');
    to.classList.remove('neon-animating');
    // Un cuadro después, cuando la página ya se ve.
    if (from && from !== to) requestAnimationFrame(() => this._previous === to && this.notifyResize());
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'neon-animated-pages': NeonAnimatedPages;
  }
}

if (!customElements.get('neon-animated-pages')) customElements.define('neon-animated-pages', NeonAnimatedPages);
