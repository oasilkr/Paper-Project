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
 * Con sombra hace falta fondo propio: toma el de la lista que la contiene. Y se
 * separa sola de las demás, porque pegada la sombra no se lee como altura; las
 * filas planas quedan unidas.
 */
export const paperItemElevationStyles = css`
  :host([elevation='1']),
  :host([elevation='2']),
  :host([elevation='3']),
  :host([elevation='4']),
  :host([elevation='5']) {
    background: var(--paper-listbox-background-color, var(--primary-background-color, white));
    border-radius: 2px;
    margin: 8px 12px;
  }
`;

/** Columnas opcionales: icono o acción al inicio y acciones al final. */
export const paperItemSlotStyles = css`
  .content-icon {
    display: flex;
    flex: none;
    flex-direction: row;
    align-items: center;
    width: var(--paper-item-icon-width, 56px);
  }

  .content-action {
    display: flex;
    flex: none;
    flex-direction: row;
    align-items: center;
    gap: 4px;
    margin-inline-start: auto;
    padding-inline-start: 8px;
    /* La negrita de la fila seleccionada no pasa a los botones. */
    font-size: 14px;
    font-weight: normal;
  }

  /* Un botón al inicio: la columna mide lo mismo y crece si no cabe. */
  .content-icon.has-action {
    box-sizing: border-box;
    width: auto;
    min-width: var(--paper-item-icon-width, 56px);
    padding-inline-end: 16px;
    font-size: 14px;
    font-weight: normal;
  }

  .content-icon.has-action ::slotted(paper-button) {
    min-width: 0;
    margin-inline: 0;
  }

  /* Su relleno se descuenta para que quede en la línea de los iconos. */
  .content-icon.has-action ::slotted(paper-icon-button),
  .content-icon.has-action ::slotted(paper-button:not([raised])) {
    margin-inline-start: -8px;
  }

  .content-icon[hidden],
  .content-action[hidden] {
    display: none;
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
