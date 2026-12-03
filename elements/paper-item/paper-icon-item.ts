/**
 * `paper-icon-item` sobre Lit.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, html } from 'lit';
import { PaperItemBase, paperItemElementStyles } from './paper-item-base.js';

/**
 * `paper-item` con una columna para el icono.
 *
 * Además de las variables de `paper-item`: `--paper-item-icon-width` (56px);
 * parte `content-icon`.
 *
 * @slot item-icon - El icono o avatar.
 * @slot - Contenido de la fila.
 */
export class PaperIconItem extends PaperItemBase {
  static override styles = [
    ...paperItemElementStyles,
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
