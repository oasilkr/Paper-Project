/**
 * `paper-spinner`: indicador circular de espera que alterna cuatro colores.
 *
 * `<paper-spinner active alt="Cargando contactos"></paper-spinner>`
 *
 * `seconds` lo detiene solo y `for` lo arranca desde un botón, sin script.
 * Con `variant` cambia de forma, alternando también los cuatro colores.
 *
 * Variables: `--paper-spinner-layer-1-color` (el primer color),
 * `--paper-spinner-layer-2-color` (el segundo), `--paper-spinner-layer-3-color`
 * (el tercero), `--paper-spinner-layer-4-color` (el cuarto) y
 * `--paper-spinner-stroke-width` (el grosor del trazo). Se agranda con `width` y `height`.
 *
 * Comportamiento y estilos tomados de `@polymer/paper-spinner` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { PaperSpinnerElement } from './paper-spinner-behavior.js';

export class PaperSpinner extends PaperSpinnerElement {
  protected override readonly _multicolor: boolean = true;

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
