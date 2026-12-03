/**
 * `paper-item` sobre Lit.
 *
 * Aspecto y comportamiento tomados de `@polymer/paper-item` 3.0.1.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { html } from 'lit';
import { IronButtonStateElement } from '../iron-behaviors/iron-button-state.js';
import { paperItemHostStyles, paperItemSharedStyles } from './paper-item-shared-styles.js';

/**
 * Fila de lista que se puede pulsar. `role="option"` salvo que traiga otro.
 *
 * Atributos: `disabled`, `toggles`, `active`, `aria-active-attribute`; de solo
 * lectura, `pressed` y `focused`. La clase `iron-selected`, que pone la lista,
 * la muestra en negrita. El cursor es una mano (no está en el original); se
 * cambia con `paper-item { cursor: default }`.
 *
 * Variables: `--paper-item-min-height`, `--paper-item-selected-weight`,
 * `--paper-item-disabled-color`, `--dark-divider-opacity` (velo del foco).
 *
 * @slot - Contenido de la fila.
 */
export class PaperItem extends IronButtonStateElement {
  static override styles = [paperItemSharedStyles, paperItemHostStyles];

  protected override get _defaultRole(): string {
    return 'option';
  }

  override render() {
    return html`<slot></slot>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-item': PaperItem;
  }
}

if (!customElements.get('paper-item')) customElements.define('paper-item', PaperItem);
