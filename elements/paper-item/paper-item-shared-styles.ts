/**
 * Estilos comunes de `paper-item`, aplicables también a `.paper-item`.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css } from 'lit';
import { forcedFocus } from '../paper-styles/forced-colors.js';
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
    background: var(--primary-background-color, light-dark(white, #303030));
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
    color: var(--paper-item-disabled-color, var(--disabled-text-color, light-dark(#9b9b9b, #8a8a8a)));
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

  @media (forced-colors: active) {
    :host([disabled]),
    .paper-item[disabled] {
      color: GrayText;
    }

    .paper-item:focus-visible {
      outline: 2px solid Highlight;
      outline-offset: -2px;
    }
  }

  ${forcedFocus}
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
    background: var(--paper-listbox-background-color, var(--primary-background-color, light-dark(white, #303030)));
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

/** Con `href`, las acciones van por encima del enlace, que ocupa la fila. */
export const paperItemLinkStyles = css`
  :where(#link) ~ .content-action {
    position: relative;
  }

  .content-icon.has-action:where(:has(~ #link)) {
    position: relative;
    z-index: 1;
  }
`;

/**
 * Casilla al final de la fila (`checkbox`): un `paper-checkbox`, con sus
 * variables, sin etiqueta. Solo muestra la selección, que ya anuncia la fila.
 */
export const paperItemCheckStyles = css`
  .check {
    display: flex;
    flex: none;
    margin-inline-start: auto;
    padding-inline-start: 16px;
  }

  .content-action:not([hidden]) + .check {
    padding-inline-start: 12px;
    margin-inline-start: 0;
  }

  .check paper-checkbox::part(label) {
    display: none;
  }
`;

/**
 * Filas que se deslizan (`swipe`, `dismissible`). Se mueve `.surface` dentro de
 * la fila, que recorta; en las demás no ocupa caja. Con `swipe`, las acciones
 * van pegadas a los lados de la tarjeta, fuera de la vista.
 */
export const paperItemSwipeStyles = css`
  .surface {
    display: contents;
  }

  :host([swipe]),
  :host([dismissible]) {
    /* Recorta a los lados, ella misma; hacia abajo no: la salida en curva cae. */
    overflow-x: clip;
    padding: 0;
    touch-action: pan-y;
    -webkit-user-select: none;
    user-select: none;
    cursor: grab;
  }

  :host([swipe]:active),
  :host([dismissible]:active) {
    cursor: grabbing;
  }

  /* La que desliza un iron-swipeable-container: parado, él lo dice aquí. */
  :host([dismissible]:not([swipe])) {
    cursor: var(--iron-swipeable-row-cursor, grab);
  }

  :host([dismissible]:not([swipe]):active) {
    cursor: var(--iron-swipeable-row-cursor, grabbing);
  }

  /* Desde las acciones no se arrastra: se pulsan. */
  :host([swipe]) .content-action ::slotted(*),
  :host([swipe]) .content-icon.has-action ::slotted(*),
  :host([dismissible]) .content-action ::slotted(*),
  :host([dismissible]) .content-icon.has-action ::slotted(*) {
    cursor: pointer;
  }

  :host([swipe]) .surface,
  :host([dismissible]) .surface {
    position: relative;
    display: flex;
    flex: 1;
    flex-direction: row;
    align-items: center;
    align-self: stretch;
    box-sizing: border-box;
    min-width: 0;
    padding: 0 16px;
    transition:
      transform 0.16s cubic-bezier(0.4, 0, 0.2, 1),
      opacity 0.16s;
  }

  :host([swipe]) .surface.dragging,
  :host([dismissible]) .surface.dragging {
    cursor: grabbing;
    transition: opacity 0.16s;
  }

  :host([swipe]) .content-icon.has-action,
  :host([swipe]) .content-action {
    position: absolute;
    top: 0;
    bottom: 0;
    box-sizing: border-box;
    justify-content: center;
    min-width: 64px;
    margin: 0;
    padding: 0 12px;
    background: rgba(127, 127, 127, 0.16);
  }

  :host([swipe]) .content-icon.has-action {
    inset-inline-end: 100%;
  }

  :host([swipe]) .content-action {
    inset-inline-start: 100%;
  }

  :host([swipe]) .content-icon.has-action ::slotted(*) {
    margin-inline: 0;
  }

  :host([swipe]) .content-icon[hidden],
  :host([swipe]) .content-action[hidden] {
    display: none;
  }

  /*
   * En curva, quien la lleva (iron-swipeable-container) le pone lifted: no se
   * recorta y sale entera, con fondo y sombra, por encima de las demás.
   */
  :host([dismissible][lifted]) {
    overflow-x: visible;
    z-index: 1;
  }

  :host([dismissible][lifted]) .surface {
    border-radius: 2px;
    background: var(--paper-listbox-background-color, var(--primary-background-color, light-dark(white, #303030)));
    box-shadow: var(
      --paper-material-elevation-2,
      var(
        --shadow-elevation-4dp,
        0 4px 5px 0 rgba(0, 0, 0, 0.14),
        0 1px 10px 0 rgba(0, 0, 0, 0.12),
        0 2px 4px -1px rgba(0, 0, 0, 0.4)
      )
    );
  }

  :host([dismissed]) {
    display: none !important;
  }

  @media (prefers-reduced-motion: reduce) {
    :host([swipe]) .surface,
    :host([dismissible]) .surface {
      transition: none;
    }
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
