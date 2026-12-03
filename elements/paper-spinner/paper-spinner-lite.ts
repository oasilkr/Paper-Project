/**
 * `paper-spinner-lite`: indicador circular de espera de un solo color.
 *
 * `<paper-spinner-lite active alt="Cargando"></paper-spinner-lite>`
 *
 * Variables: `--paper-spinner-color` (azul) y `--paper-spinner-stroke-width`
 * (3px). Se agranda con `width` y `height`.
 *
 * Comportamiento y estilos tomados de `@polymer/paper-spinner` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { PaperSpinnerElement } from './paper-spinner-behavior.js';

export class PaperSpinnerLite extends PaperSpinnerElement {
  protected override _renderLayers() {
    return this._renderLayer();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-spinner-lite': PaperSpinnerLite;
  }
}

if (!customElements.get('paper-spinner-lite')) customElements.define('paper-spinner-lite', PaperSpinnerLite);
