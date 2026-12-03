/**
 * `paper-icon-item` sobre Lit.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, html } from 'lit';
import { IronButtonStateElement } from '../iron-behaviors/iron-button-state.js';
import { paperItemHostStyles, paperItemSharedStyles } from './paper-item-shared-styles.js';

/**
 * `paper-item` con una columna para el icono.
 *
 * Además de las variables de `paper-item`: `--paper-item-icon-width` (56px);
 * parte `content-icon`.
 *
 * @slot item-icon - El icono o avatar.
 * @slot - Contenido de la fila.
 */
export class PaperIconItem extends IronButtonStateElement {
  static override styles = [
    paperItemSharedStyles,
    paperItemHostStyles,
    css`
      .content-icon {
        display: flex;
        flex: none;
        flex-direction: row;
        align-items: center;
        width: var(--paper-item-icon-width, 56px);
      }
    `,
  ];

  protected override get _defaultRole(): string {
    return 'option';
  }

  override render() {
    return html`<div class="content-icon" part="content-icon"><slot name="item-icon"></slot></div>
      <slot></slot>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-icon-item': PaperIconItem;
  }
}

if (!customElements.get('paper-icon-item')) customElements.define('paper-icon-item', PaperIconItem);
