import { css } from 'lit';

export const paperSwatchPickerStyles = css`
  :host {
    display: inline-block;
    position: relative;
    outline: none;
    --swatch-size: var(--paper-swatch-picker-color-size, 20px);
    --swatch-accent: var(--paper-indigo-500, light-dark(#3f51b5, #9fa8da));
    --swatch-muted: var(--secondary-text-color, light-dark(#737373, #bcbcbc));
    --swatch-line: var(--divider-color, light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.16)));
  }

  :host([hidden]) {
    display: none !important;
  }

  :host(:disabled) {
    cursor: auto;
    color: var(--disabled-text-color, light-dark(#9b9b9b, #8a8a8a));
  }

  :host([inline]:disabled) .panel {
    opacity: 0.5;
  }

  paper-menu-button {
    padding: 0;
    display: block;
  }

  /*
   * El panel no hereda nada de lo que lo rodea: puede abrirse desde una barra
   * de color, una fila o un botón en mayúsculas.
   */
  .panel {
    display: block;
    box-sizing: border-box;
    width: max-content;
    min-width: min(312px, calc(var(--swatch-size) * 14 + 32px));
    max-width: calc(100vw - 16px);
    color: var(--primary-text-color, light-dark(#212121, #fff));
    background: var(--primary-background-color, light-dark(#fff, #303030));
    font-family: Roboto, Noto, sans-serif;
    font-size: 13px;
    font-weight: 400;
    font-style: normal;
    line-height: normal;
    letter-spacing: normal;
    text-align: start;
    text-transform: none;
    white-space: normal;
    cursor: auto;
    --primary-color: var(--swatch-accent);
  }

  :host([inline]) .panel {
    border: 1px solid var(--swatch-line);
    border-radius: 2px;
  }

  /* Estas zonas no ensanchan el panel: se ajustan al ancho de los colores. */
  .header,
  paper-tabs,
  .custom,
  .footer,
  .empty,
  .actions {
    width: 0;
    min-width: 100%;
    box-sizing: border-box;
  }

  .header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    min-height: 56px;
    padding: 4px 16px;
  }

  .header paper-dropdown-menu,
  .header paper-input,
  .question {
    flex: 1 1 auto;
    min-width: 0;
  }

  .title {
    flex: 1 1 0;
    min-width: 0;
    padding-block: 4px;
    font-size: 16px;
    font-weight: 500;
    overflow-wrap: break-word;
  }

  /* Con título, la elección de paleta va debajo. */
  .header .title ~ paper-dropdown-menu {
    flex-basis: 100%;
  }

  .header paper-button {
    flex: none;
    min-width: 0;
    margin: 0;
    padding: 6px 8px;
    font-size: 13px;
    color: var(--swatch-accent);
  }

  .header paper-menu-button {
    flex: none;
    margin-inline-end: -8px;
    color: var(--swatch-muted);
  }

  .footer paper-menu-button {
    flex: none;
    margin-inline-start: -8px;
  }

  .footer paper-menu-button paper-icon-button {
    margin: 0;
    color: var(--swatch-muted);
  }

  paper-tabs {
    height: 44px;
    border-bottom: 1px solid var(--swatch-line);
    --paper-tabs-selection-bar-color: var(--swatch-accent);
  }

  paper-tab {
    padding: 0 4px;
  }

  paper-tab.iron-selected {
    color: var(--swatch-accent);
  }

  .body {
    padding: 12px 16px;
  }

  /* ------------------------------------------------------------ muestras */

  .row {
    display: flex;
  }

  .swatch,
  .gap {
    flex: none;
    width: var(--swatch-size);
    height: var(--swatch-size);
  }

  .swatch {
    position: relative;
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: var(--paper-swatch-picker-color-radius, 0);
    cursor: pointer;
    outline: none;
    transition: transform 0.2s;
    -webkit-tap-highlight-color: transparent;
    /* Cuadros bajo los colores transparentes. */
    background: repeating-conic-gradient(#ccc 0 25%, #fff 0 50%) 0 0 / 8px 8px;
  }

  .swatch::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: var(--swatch);
  }

  .swatch:hover {
    transform: scale(1.3);
    z-index: 2;
  }

  .swatch[aria-selected='true'] {
    z-index: 1;
    box-shadow: 0 0 0 2px light-dark(#212121, #fff);
  }

  .swatch[aria-selected='true']::after {
    box-shadow: inset 0 0 0 2px light-dark(#fff, #212121);
  }

  .swatch:focus-visible {
    z-index: 3;
    transform: scale(1.3);
    box-shadow: 0 0 0 2px var(--swatch-accent);
  }

  .swatch:focus-visible::after {
    box-shadow: inset 0 0 0 1px light-dark(#fff, #212121);
  }

  .empty {
    padding: 24px 0;
    text-align: center;
    color: var(--swatch-muted);
  }

  /* --------------------------------------------------------------- lista */

  .scroller {
    position: relative;
    overflow-y: auto;
    overflow-x: hidden;
    max-height: var(--paper-swatch-picker-list-height, 280px);
    margin-inline-end: -12px;
    padding: 0 12px 0 2px;
    overscroll-behavior: contain;
  }

  /*
   * Barra siempre a la vista. Donde existe, la de WebKit: con las propiedades
   * estándar puestas, el navegador volvería a la que se esconde.
   */
  .scroller::-webkit-scrollbar {
    width: 10px;
  }

  .scroller::-webkit-scrollbar-track {
    background: var(--paper-grey-100, light-dark(#f5f5f5, #424242));
    border-radius: 5px;
  }

  .scroller::-webkit-scrollbar-thumb {
    background: var(--paper-grey-400, light-dark(#bdbdbd, #757575));
    border: 2px solid var(--paper-grey-100, light-dark(#f5f5f5, #424242));
    border-radius: 5px;
  }

  .scroller::-webkit-scrollbar-thumb:hover {
    background: var(--paper-grey-600, light-dark(#757575, #bdbdbd));
  }

  @supports not selector(::-webkit-scrollbar) {
    .scroller {
      scrollbar-width: thin;
      scrollbar-color: var(--paper-grey-400, light-dark(#bdbdbd, #757575)) var(--paper-grey-100, light-dark(#f5f5f5, #424242));
    }
  }

  .group-name {
    display: flex;
    align-items: center;
    gap: 4px;
    width: 100%;
    margin: 0;
    padding: 6px 0 4px;
    border: 0;
    background: none;
    color: var(--swatch-muted);
    font: inherit;
    text-align: start;
    cursor: pointer;
  }

  .group-name:focus-visible {
    outline: 2px solid var(--swatch-accent);
    outline-offset: -2px;
  }

  .group-name iron-icon {
    --iron-icon-width: 18px;
    --iron-icon-height: 18px;
  }

  .group {
    padding: 3px 3px 5px;
  }

  .group .row {
    gap: 6px;
    padding-block: 3px;
  }

  .grip {
    display: flex;
    justify-content: center;
    align-items: center;
    height: 16px;
    margin-top: 4px;
    border-top: 1px solid var(--swatch-line);
    cursor: ns-resize;
    touch-action: none;
    outline: none;
  }

  .grip::after {
    content: '';
    width: 36px;
    height: 4px;
    border-block: 1px solid var(--paper-grey-500, #9e9e9e);
  }

  .grip:hover::after,
  .grip:focus-visible::after,
  .grip.dragging::after {
    border-color: var(--swatch-accent);
  }

  .grip:focus-visible {
    background: color-mix(in srgb, var(--swatch-accent) 10%, transparent);
  }

  /* ------------------------------------------------------- personalizado */

  .custom paper-color-picker {
    width: 100%;
  }

  /* ---------------------------------------------------------------- pie */

  .footer {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 8px 10px 16px;
    border-top: 1px solid var(--swatch-line);
  }

  .preview {
    position: relative;
    flex: none;
    width: 40px;
    height: 40px;
    border-radius: 2px;
    background: repeating-conic-gradient(#ccc 0 25%, #fff 0 50%) 0 0 / 10px 10px;
  }

  .preview::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    border: 1px solid light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.16));
    background: var(--swatch, #fff);
  }

  .chosen {
    flex: 1 1 auto;
    min-width: 0;
    line-height: 1.4;
  }

  .chosen div {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .chosen-name {
    font-weight: 500;
  }

  .code {
    color: var(--swatch-muted);
    font-family: 'Roboto Mono', Menlo, Consolas, monospace;
  }

  .footer paper-icon-button {
    flex: none;
    margin-inline-start: -8px;
    color: var(--swatch-accent);
  }

  .footer paper-icon-button[disabled] {
    color: var(--disabled-text-color, light-dark(#9b9b9b, #8a8a8a));
  }

  /* ------------------------------------------------------------- valores */

  .values {
    width: 0;
    min-width: 100%;
    border-top: 1px solid var(--swatch-line);
    background: transparent;
    font-size: 13px;
    --paper-item-min-height: 40px;
    --paper-item-body-min-height: 0;
  }

  .values::part(header) {
    font-size: 13px;
    font-weight: 500;
  }

  .values::part(content) {
    font-size: 13px;
  }

  .codes {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
    column-gap: 12px;
    margin-block: -12px -8px;
  }

  .codes .hex {
    grid-column: 1 / -1;
  }

  .codes paper-input {
    min-width: 0;
  }

  /* Dos por fila: el CMYK más largo tiene que verse entero. */
  .codes paper-input::part(input) {
    font-size: 13px;
    font-variant-numeric: tabular-nums;
  }

  .codes paper-icon-button {
    margin-inline-end: -8px;
    color: var(--swatch-accent);
  }

  .codes paper-icon-button[disabled] {
    color: var(--disabled-text-color, light-dark(#9b9b9b, #8a8a8a));
  }

  /*
   * Con los valores a la vista, el panel guarda su tamaño: lo que ocupan sale
   * de los colores, que se desplazan.
   */
  .panel.valued {
    display: flex;
    flex-direction: column;
  }

  .panel.valued > * {
    flex: none;
  }

  .panel.valued > .body {
    flex: 1 1 var(--swatch-body-basis, 96px);
    min-height: 0;
    overflow: hidden auto;
    overscroll-behavior: contain;
  }

  .panel.valued > .body:has(> .scroller) {
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .panel.valued .scroller {
    flex: 1 1 0;
    min-height: 0;
    height: auto !important;
    max-height: none !important;
  }

  .panel.valued .grip {
    display: none;
  }

  @media (prefers-reduced-motion: reduce) {
    .swatch {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    /* Aquí el color es lo que se enseña. */
    .swatch,
    .preview {
      forced-color-adjust: none;
    }

    .swatch:focus-visible,
    .grip:focus-visible {
      outline: 2px solid Highlight;
      outline-offset: 2px;
    }

    .preview::after {
      border-color: CanvasText;
    }
  }
`;
