/**
 * Alto contraste (`forced-colors`): el sistema impone sus colores. Quita las
 * sombras y pinta los fondos del color de la página, así que lo que solo se
 * distinguía por ellos necesita un contorno o un color del sistema.
 */
import { css } from 'lit';

/** El foco de teclado de quien lo marca con una onda, un tinte o una sombra. */
export const forcedFocus = css`
  @media (forced-colors: active) {
    :host(:focus-visible) {
      outline: 2px solid Highlight;
      outline-offset: -2px;
    }
  }
`;

/** El borde de una superficie que se separa de la página por su sombra. */
export const forcedEdge = css`
  outline: 1px solid CanvasText;
  outline-offset: -1px;
`;
