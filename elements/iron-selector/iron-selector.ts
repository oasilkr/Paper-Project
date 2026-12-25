/**
 * `iron-selector` sobre Lit.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { IronSelectableElement } from './iron-selectable.js';

/**
 * Lleva la cuenta de cuál de sus hijos está elegido. No tiene aspecto propio.
 *
 * @slot - Los elementos entre los que se elige.
 */
export class IronSelector extends IronSelectableElement {}

declare global {
  interface HTMLElementTagNameMap {
    'iron-selector': IronSelector;
  }
}

if (!customElements.get('iron-selector')) customElements.define('iron-selector', IronSelector);
