/**
 * `paper-dialog-shared-styles`: aspecto de diálogo, con título (`h2`), contenido
 * y zona de botones (`.buttons`).
 *
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, unsafeCSS } from 'lit';
import { ASIDE_SELECTOR } from '../iron-behaviors/composition.js';
import { paperFontBody1, paperFontTitle } from '../paper-styles/typography.js';

const asides = unsafeCSS(ASIDE_SELECTOR);

/* Con relleno propio: la sangría del diálogo les llega como margen, para no pisárselo. */
const padded = css`paper-button, paper-icon-button, paper-fab, paper-chip, paper-checkbox, paper-toggle-button,
  paper-radio-button, paper-swatch-picker, paper-spinner, paper-spinner-lite, paper-avatar,
  paper-segmented-button, paper-page-indicator, paper-paginator, paper-card-stack, paper-color-picker,
  paper-progress[circular], paper-calendar, paper-navigation-rail, paper-navigation-drawer, paper-input-container`;

/* De los anteriores, los que ocupan el ancho: también dejan la sangría al final. */
const paddedWide = css`paper-card-stack, paper-navigation-drawer, paper-input-container`;

/* No ocupan sitio, así que no son el primero ni el último del contenido. */
const unplaced = css`${asides}, [hidden], .iron-collapse-closed`;

/**
 * `paper-tabs` y `paper-toolbar` hijos directos ocupan todo el ancho, y la barra
 * como primer hijo queda pegada arriba. En una lista o un grupo de opciones
 * hijos directos, sus filas empiezan donde el título.
 *
 * Variables: `--paper-dialog-background-color`, `--paper-dialog-color` y
 * `--paper-dialog-button-color`.
 */
export const paperDialogSharedStyles = css`
  :host {
    display: block;
    margin: 24px 40px;
    background: var(--paper-dialog-background-color, var(--primary-background-color, light-dark(#fff, #303030)));
    color: var(--paper-dialog-color, var(--primary-text-color, light-dark(#212121, #fff)));
    ${paperFontBody1}
    box-shadow: var(
      --shadow-elevation-16dp,
      0 16px 24px 2px rgba(0, 0, 0, 0.14),
      0 6px 30px 5px rgba(0, 0, 0, 0.12),
      0 8px 10px -5px rgba(0, 0, 0, 0.4)
    );
  }

  :host([hidden]) {
    display: none !important;
  }

  /*
   * Un rótulo, una insignia u otra superposición declarados dentro no son
   * contenido del diálogo: no toman sus márgenes (añadido propio).
   */
  :host > ::slotted(:not(${asides})) {
    margin-top: 20px;
  }

  :host > ::slotted(:not(${asides}, :where(${padded}))) {
    padding: 0 24px;
  }

  :host > ::slotted(:where(${padded})) {
    margin-inline-start: 24px;
  }

  :host > ::slotted(:where(${paddedWide})) {
    margin-inline-end: 24px;
  }

  :host > ::slotted(.no-padding) {
    padding: 0;
  }

  /*
   * Primero y último del contenido: lo declarado antes o después no cuenta, ni
   * tampoco lo oculto o un pliegue cerrado.
   */
  :host > ::slotted(:nth-child(1 of :where(:not(${unplaced})))) {
    margin-top: 24px;
  }

  :host > ::slotted(:nth-last-child(1 of :where(:not(${unplaced})))) {
    margin-bottom: 24px;
  }

  /* Las filas y las opciones ya traen relleno: se descuenta (añadido propio). */
  :host > ::slotted(paper-listbox) {
    padding: 8px;
  }

  :host > ::slotted(paper-radio-group) {
    padding: 0 12px;
  }

  /*
   * Los deslizadores ocupan el ancho, con la bola del mínimo donde empieza el
   * título: ellos ya dejan hueco a los lados (añadido propio).
   */
  :host > ::slotted(paper-slider),
  :host > ::slotted(paper-slider-range) {
    width: auto;
    padding: 0 14px;
  }

  /* Pestañas y barra de herramientas, de lado a lado (añadido propio). */
  :host > ::slotted(paper-tabs),
  :host > ::slotted(paper-toolbar) {
    padding: 0;
  }

  :host > ::slotted(paper-toolbar:nth-child(1 of :where(:not(${unplaced})))) {
    margin-top: 0;
  }

  :host > ::slotted(h2) {
    position: relative;
    margin: 0;
    ${paperFontTitle}
  }

  :host > ::slotted(h2:nth-child(1 of :where(:not(${unplaced})))) {
    margin-top: 24px;
  }

  :host > ::slotted(h2:nth-last-child(1 of :where(:not(${unplaced})))) {
    margin-bottom: 24px;
  }

  :host > ::slotted(.paper-dialog-buttons),
  :host > ::slotted(.buttons) {
    display: flex;
    flex-direction: row;
    justify-content: flex-end;
    position: relative;
    padding: 8px 8px 8px 24px;
    margin: 0;
    color: var(--paper-dialog-button-color, var(--primary-color, light-dark(#3f51b5, #9fa8da)));
  }

  @media (forced-colors: active) {
    :host {
      /* La superposición se lo quita en el propio elemento. */
      outline: 1px solid CanvasText !important;
      outline-offset: -1px;
    }
  }
`;
