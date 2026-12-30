/**
 * `paper-item-body` sobre Lit.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html } from 'lit';
import { paperFontBody1 } from '../paper-styles/typography.js';

/**
 * Texto en varias líneas dentro de una fila. Con `two-line` o `three-line`
 * reserva el alto de dos o de tres; el hijo con `secondary` va en gris.
 *
 * Variables: `--paper-item-body-two-line-min-height` (el alto mínimo con
 * `two-line`), `--paper-item-body-three-line-min-height` (el alto mínimo con
 * `three-line`), `--paper-item-body-secondary-color` (el color del hijo con
 * `secondary`), `--paper-item-body-secondary-font-size` (el tamaño de su letra) y
 * `--paper-item-body-secondary-line-height` (el alto de su línea). Las dos
 * últimas son propias de Paper, para que quepa en una celda de `paper-table`.
 *
 * @slot - Las líneas de texto, una por elemento.
 */
export class PaperItemBody extends LitElement {
  static override styles = css`
    :host {
      display: flex;
      flex-direction: column;
      justify-content: center;
      flex: 1;
      flex-basis: 0.000000001px;
      /* Necesario para que el texto se recorte con puntos suspensivos. */
      overflow: hidden;
    }

    :host([two-line]) {
      min-height: var(--paper-item-body-two-line-min-height, 72px);
    }

    :host([three-line]) {
      min-height: var(--paper-item-body-three-line-min-height, 88px);
    }

    :host([hidden]) {
      display: none !important;
    }

    ::slotted(:not(paper-tooltip, paper-badge)) {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    ::slotted([secondary]) {
      ${paperFontBody1}
      font-size: var(--paper-item-body-secondary-font-size, 14px);
      line-height: var(--paper-item-body-secondary-line-height, 20px);
      color: var(--paper-item-body-secondary-color, var(--secondary-text-color, light-dark(#737373, #bcbcbc)));
    }
  `;

  override render() {
    return html`<slot></slot>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-item-body': PaperItemBody;
  }
}

if (!customElements.get('paper-item-body')) customElements.define('paper-item-body', PaperItemBody);
