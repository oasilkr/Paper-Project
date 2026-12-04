/**
 * Tipografías de `paper-styles` usadas por varios componentes.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css } from 'lit';

export const paperFontCommonBase = css`
  font-family: 'Roboto', 'Noto', sans-serif;
  -webkit-font-smoothing: antialiased;
`;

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

export const paperFontSubhead = css`
  ${paperFontCommonBase}
  font-size: 16px;
  font-weight: 400;
  line-height: 24px;
`;

/** `--paper-input-container-shared-input-style` del original. */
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
  color: var(--paper-input-container-input-color, var(--primary-text-color, #212121));
  -webkit-appearance: none;
  text-align: inherit;
  vertical-align: var(--paper-input-container-input-align, bottom);
  ${paperFontSubhead}
`;

export const paperFontBody1 = css`
  ${paperFontCommonBase}
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
`;

export const paperFontTitle = css`
  ${paperFontCommonBase}
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 20px;
  font-weight: 500;
  line-height: 28px;
`;
