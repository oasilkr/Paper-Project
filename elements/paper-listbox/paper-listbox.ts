/**
 * `paper-listbox` sobre Lit.
 *
 * Aspecto y comportamiento tomados de `@polymer/paper-listbox` 3.0.1.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css } from 'lit';
import { IronMenuElement } from '../iron-menu-behavior/iron-menu-behavior.js';

/**
 * Lista Material con selección, normalmente de `paper-item`.
 *
 * Atributos: `selected`, `multi`, `selected-values`, `attr-for-selected`,
 * `selectable`, `selected-class`, `selected-attribute`, `fallback-selection`,
 * `activate-event`, `disabled`, `attr-for-item-title`.
 *
 * Variables: `--paper-listbox-background-color`, `--paper-listbox-color`.
 *
 * @slot - Los elementos de la lista.
 */
export class PaperListbox extends IronMenuElement {
  static override styles = css`
    :host {
      display: block;
      padding: 8px 0;
      background: var(--paper-listbox-background-color, var(--primary-background-color, #fff));
      color: var(--paper-listbox-color, var(--primary-text-color, #212121));
    }

    :host([hidden]) {
      display: none !important;
    }

    /* Con la lista deshabilitada el clic no elige: sin mano. */
    :host([disabled]) ::slotted(*) {
      cursor: default;
    }
  `;

  protected override get _defaultRole(): string {
    return 'listbox';
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-listbox': PaperListbox;
  }
}

if (!customElements.get('paper-listbox')) customElements.define('paper-listbox', PaperListbox);
