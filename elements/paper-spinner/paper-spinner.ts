/**
 * `paper-spinner`: indicador circular de espera que alterna cuatro colores.
 *
 * `<paper-spinner active alt="Cargando contactos"></paper-spinner>`
 *
 * Variables: `--paper-spinner-layer-1-color` a `-4-color` (azul, rojo, amarillo
 * y verde) y `--paper-spinner-stroke-width` (3px). Se agranda con `width` y
 * `height`.
 *
 * Comportamiento y estilos tomados de `@polymer/paper-spinner` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { PaperSpinnerElement } from './paper-spinner-behavior.js';

export class PaperSpinner extends PaperSpinnerElement {
  protected override _renderLayers() {
    return [1, 2, 3, 4].map((layer) => this._renderLayer(`layer-${layer}`));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-spinner': PaperSpinner;
  }
}

if (!customElements.get('paper-spinner')) customElements.define('paper-spinner', PaperSpinner);
