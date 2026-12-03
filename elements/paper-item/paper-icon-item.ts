/**
 * `paper-icon-item` sobre Lit.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { PaperItemBase } from './paper-item-base.js';

/**
 * `paper-item` que reserva la columna del icono aunque esté vacía, para que
 * los textos queden alineados.
 *
 * Además de las variables de `paper-item`: `--paper-item-icon-width` (56px);
 * partes `content-icon` y `content-action`.
 *
 * @slot item-icon - El icono o avatar.
 * @slot - Contenido de la fila.
 * @slot item-action - Opcional: botones al final de la fila.
 */
export class PaperIconItem extends PaperItemBase {
  protected override get _keepsIconColumn(): boolean {
    return true;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-icon-item': PaperIconItem;
  }
}

if (!customElements.get('paper-icon-item')) customElements.define('paper-icon-item', PaperIconItem);
