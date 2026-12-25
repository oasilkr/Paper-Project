/**
 * `paper-spinner-lite`: indicador circular de espera de un solo color.
 *
 * `<paper-spinner-lite active alt="Cargando"></paper-spinner-lite>`
 *
 * `seconds` lo detiene solo y `for` lo arranca desde un botón, sin script.
 * Con `variant` cambia de forma: `<paper-spinner-lite active variant="ring">`.
 *
 * Variables: `--paper-spinner-color` (el color) y `--paper-spinner-stroke-width`
 * (el grosor del trazo). Se agranda con `width` y `height`.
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
