/**
 * `neon-animated-pages`: páginas que se relevan con animación.
 *
 * Comportamiento tomado de `@polymer/neon-animation` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, type PropertyDeclarations } from 'lit';
import { IronSelectableElement } from '../iron-selector/iron-selectable.js';
import { getAnimationConfig } from './neon-animatable-behavior.js';
import type { AnimationConfig, SharedElementOwner } from './neon-animation-behavior.js';
import { NeonAnimationRunner } from './neon-animation-runner-behavior.js';
import { pageEffect } from './neon-effects.js';

type Page = HTMLElement & SharedElementOwner & { getAnimationConfig?: unknown };

/**
 * Muestra la página elegida con `selected`. Lo más corto es `animation`:
 * `fade`, `scale`, `slide-down`, `slide-up`, `slide-left`, `slide-right` o
 * `none`, sin importar nada más. `entry-animation` y `exit-animation` tienen
 * preferencia sobre él; sin ninguno, vale la `animationConfig` de cada página. Con `animate-initial-selection` anima también la primera.
 */
export class NeonAnimatedPages extends IronSelectableElement {
  static override styles = css`
    :host {
      display: block;
      position: relative;
    }

    ::slotted(*) {
      position: absolute;
      top: 0;
      left: 0;
      bottom: 0;
      right: 0;
    }

    ::slotted(:not(.iron-selected):not(.neon-animating)) {
      display: none !important;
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

  declare animation: string | undefined;
  declare entryAnimation: string | undefined;
  declare exitAnimation: string | undefined;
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

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._runner.cancel();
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
    // Un cuadro después, para que las páginas ya tengan tamaño.
    requestAnimationFrame(() => {
      if (this._previous !== page || !this.isConnected) return;
      this._runner.play('page', getAnimationConfig({ animationConfig: configs }), { from: old, to: page });
    });
  };

  private _settle(from: Page | null, to: Page): void {
    from?.classList.remove('neon-animating');
    to.classList.remove('neon-animating');
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'neon-animated-pages': NeonAnimatedPages;
  }
}

if (!customElements.get('neon-animated-pages')) customElements.define('neon-animated-pages', NeonAnimatedPages);
