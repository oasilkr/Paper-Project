/**
 * Tipografías de `paper-styles` usadas por varios componentes.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css } from 'lit';

/** La letra de todo, Roboto. Va dentro de las demás. */
export const paperFontCommonBase = css`
  font-family: 'Roboto', 'Noto', sans-serif;
  -webkit-font-smoothing: antialiased;
`;

/** La de los textos pequeños: 12 px en una línea de 20. Si no cabe, se corta con puntos suspensivos. */
export const paperFontCaption = css`
  ${paperFontCommonBase}
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 12px;
  font-weight: 400;
  letter-spacing: 0.011em;
  line-height: 20px;
`;

/** La de los campos y las filas: 16 px en una línea de 24. */
export const paperFontSubhead = css`
  ${paperFontCommonBase}
  font-size: 16px;
  font-weight: 400;
  line-height: 24px;
`;

/**
 * Quita a un `<input>` el aspecto del navegador y le pone la letra de los
 * campos. En Polymer era `--paper-input-container-shared-input-style`.
 */
export const paperInputSharedInputStyle = css`
  position: relative;
  outline: none;
  box-shadow: none;
  padding: 0;
  margin: 0;
  width: 100%;
  max-width: 100%;
  background: transparent;
  border: none;
  color: var(--paper-input-container-input-color, var(--primary-text-color, light-dark(#212121, #fff)));
  -webkit-appearance: none;
  text-align: inherit;
  vertical-align: var(--paper-input-container-input-align, bottom);
  ${paperFontSubhead}
`;

/** La del texto corriente: 14 px en una línea de 20. */
export const paperFontBody1 = css`
  ${paperFontCommonBase}
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
`;

/** La de los títulos: 20 px, algo más gruesa, en una línea de 28. Si no cabe, se corta con puntos suspensivos. */
export const paperFontTitle = css`
  ${paperFontCommonBase}
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 20px;
  font-weight: 500;
  line-height: 28px;
`;
