/**
 * Estilos comunes de `paper-item`, aplicables también a `.paper-item`.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css } from 'lit';
import { paperFontSubhead } from '../paper-styles/typography.js';

export const paperItemSharedStyles = css`
  :host,
  .paper-item {
    display: block;
    position: relative;
    min-height: var(--paper-item-min-height, 48px);
    padding: 0px 16px;
    cursor: pointer;
  }

  .paper-item {
    ${paperFontSubhead}
    border: none;
    outline: none;
    background: var(--primary-background-color, white);
    color: inherit;
    width: 100%;
    text-align: left;
  }

  :host([hidden]),
  .paper-item[hidden] {
    display: none !important;
  }

  :host(.iron-selected),
  .paper-item.iron-selected {
    font-weight: var(--paper-item-selected-weight, bold);
  }

  :host([disabled]),
  .paper-item[disabled] {
    color: var(--paper-item-disabled-color, var(--disabled-text-color, #9b9b9b));
    pointer-events: none;
  }

  :host(:focus),
  .paper-item:focus {
    position: relative;
    outline: 0;
  }

  :host(:focus)::before,
  .paper-item:focus::before {
    position: absolute;
    inset: 0;
    background: currentColor;
    content: '';
    border-radius: inherit;
    opacity: var(--dark-divider-opacity, 0.12);
    pointer-events: none;
  }
`;

/**
 * Superficie de una fila elevada (la sombra la pone `paperMaterialElevation`).
 * Con sombra hace falta fondo propio: toma el de la lista que la contiene.
 */
export const paperItemElevationStyles = css`
  :host([elevation='1']),
  :host([elevation='2']),
  :host([elevation='3']),
  :host([elevation='4']),
  :host([elevation='5']) {
    background: var(--paper-listbox-background-color, var(--primary-background-color, white));
    border-radius: 2px;
  }
`;

/** Disposición de `paper-item` y `paper-icon-item`. */
export const paperItemHostStyles = css`
  :host {
    display: flex;
    flex-direction: row;
    align-items: center;
    ${paperFontSubhead}
  }
`;
