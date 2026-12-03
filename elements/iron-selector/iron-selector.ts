/**
 * `iron-selector` sobre Lit.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { IronSelectableElement } from './iron-selectable.js';

/** Lista sin estilo que gestiona qué hijo está seleccionado. */
export class IronSelector extends IronSelectableElement {}

declare global {
  interface HTMLElementTagNameMap {
    'iron-selector': IronSelector;
  }
}

if (!customElements.get('iron-selector')) customElements.define('iron-selector', IronSelector);
