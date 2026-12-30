/** Aspecto de `paper-calendar`, con las tintas y tipografías de Paper. */
import { css } from 'lit';
import { paperMaterialElevation } from '../paper-styles/paper-material-styles.js';
import { paperFontBody1, paperFontCaption } from '../paper-styles/typography.js';

const selected = css`var(--paper-calendar-selected-color, var(--primary-color, light-dark(#3f51b5, #9fa8da)))`;
const selectedText = css`var(--paper-calendar-selected-text-color, light-dark(#fff, #212121))`;
const faint = css`var(--secondary-text-color, light-dark(#737373, #bcbcbc))`;
const divider = css`var(--divider-color, light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.16)))`;

export const paperCalendarStyles = css`
  :host {
    display: inline-block;
    box-sizing: border-box;
    width: var(--paper-calendar-width, 304px);
    max-width: 100%;
    padding: 8px;
    border-radius: 2px;
    background: var(--paper-calendar-background, var(--primary-background-color, light-dark(#fff, #303030)));
    color: var(--primary-text-color, light-dark(#212121, #fff));
    ${paperFontBody1}
    text-align: center;
    vertical-align: top;
    -webkit-user-select: none;
    user-select: none;
  }

  ${paperMaterialElevation}

  :host([hidden]),
  [hidden] {
    display: none !important;
  }

  :host(:disabled) .content {
    color: var(--disabled-text-color, light-dark(#9b9b9b, #8a8a8a));
    opacity: 0.6;
  }

  .header {
    display: flex;
    align-items: center;
  }

  .period {
    min-width: 0;
    margin: 0 auto 0 0;
    font-weight: 500;
    text-align: start;
  }

  :host(:dir(rtl)) .period {
    margin: 0 0 0 auto;
  }

  .period iron-icon {
    margin-inline: 2px -6px;
  }

  :host(:dir(rtl)) .previous,
  :host(:dir(rtl)) .next {
    transform: scaleX(-1);
  }

  .announce {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  :host([centered]) .period {
    margin: 0 auto;
    text-transform: none;
    font-size: 16px;
  }

  /* El alto no cambia de un mes a otro ni de una vista a otra. */
  .grid {
    height: 273px;
    outline: none;
  }

  :host([centered]) .grid.month:not(.compact) {
    height: 273px;
  }

  .grid.compact {
    height: 73px;
  }

  .weekdays .current {
    color: var(--primary-text-color, light-dark(#212121, #fff));
    font-weight: 700;
  }

  :host([range]) .day {
    /* Un arrastre en horizontal marca el intervalo; en vertical, desplaza. */
    touch-action: pan-y;
  }

  .week {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    align-items: center;
    height: 40px;
  }

  .weekdays {
    height: 32px;
    border-bottom: 1px solid ${divider};
    color: ${faint};
    ${paperFontCaption}
  }

  .month-name {
    justify-self: start;
    padding-inline-start: 10px;
    font-weight: 500;
    text-transform: uppercase;
    white-space: nowrap;
  }

  .cell {
    display: flex;
    justify-content: center;
    position: relative;
    isolation: isolate;
  }

  /* La franja de un intervalo; en los extremos, desde el centro del día. */
  .cell.in-range::before,
  .cell.range-start::before,
  .cell.range-end::before {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    inset-inline: 0;
    background: ${selected};
    opacity: 0.16;
    z-index: -1;
  }

  .cell.range-start::before {
    inset-inline-start: 50%;
  }

  .cell.range-end::before {
    inset-inline-end: 50%;
  }

  .cell.preview::before {
    opacity: 0.09;
  }

  button {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    border: 1px solid transparent;
    background: transparent;
    color: inherit;
    font: inherit;
    outline: none;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  .day {
    width: 36px;
    max-width: 100%;
    height: 36px;
    border-radius: 50%;
  }

  .grid button:hover {
    background-color: var(--paper-grey-200, rgba(127, 127, 127, 0.18));
  }

  .grid button:focus-visible {
    background-color: var(--paper-grey-300, rgba(127, 127, 127, 0.32));
  }

  .grid button.current {
    border-color: ${faint};
  }

  .grid button.selected {
    border-color: ${selected};
    background-color: ${selected};
    color: ${selectedText};
    font-weight: 500;
  }

  /* Hoy y elegido a la vez: un aro por dentro. */
  .grid button.selected.current {
    box-shadow: inset 0 0 0 1px ${selectedText};
  }

  .grid button.selected:focus-visible {
    outline: 2px solid ${selected};
    outline-offset: 1px;
  }

  .grid button[aria-disabled='true'] {
    color: var(--disabled-text-color, light-dark(#9b9b9b, #8a8a8a));
    cursor: default;
  }

  .grid button[aria-disabled='true']:not(.selected):hover {
    background-color: transparent;
  }

  .grid button[aria-disabled='true']:not(.selected):focus-visible {
    background-color: var(--paper-grey-200, rgba(127, 127, 127, 0.18));
  }

  .grid button.selected[aria-disabled='true'] {
    color: ${selectedText};
    opacity: 0.55;
  }

  .grid .cell:not(.in-range, .range-start, .range-end) button.outside:not(.selected, [aria-disabled]) {
    color: ${faint};
  }

  /*
   * Franja continua: sin círculos en los extremos y redondeada donde empieza y
   * acaba, en el intervalo y en cada semana.
   */
  :host([solid-range]) .cell.in-range::before,
  :host([solid-range]) .cell.range-start::before,
  :host([solid-range]) .cell.range-end::before {
    top: 2px;
    bottom: 2px;
    inset-inline: 0;
    opacity: 1;
  }

  :host([solid-range]) .cell.cap-start::before {
    inset-inline-start: 2px;
    border-start-start-radius: 18px;
    border-end-start-radius: 18px;
  }

  :host([solid-range]) .cell.cap-end::before {
    inset-inline-end: 2px;
    border-start-end-radius: 18px;
    border-end-end-radius: 18px;
  }

  :host([solid-range]) .cell.preview::before {
    opacity: 0.16;
  }

  :host([solid-range]) .cell:is(.in-range, .range-start, .range-end):not(.preview) button {
    border-color: transparent;
    background-color: transparent;
    color: ${selectedText};
    opacity: 1;
  }

  :host([solid-range]) .cell:is(.in-range, .range-start, .range-end):not(.preview) button.current {
    border-color: ${selectedText};
    box-shadow: none;
  }

  :host([solid-range]) .cell:is(.in-range, .range-start, .range-end):not(.preview) button:is(:hover, :focus-visible) {
    background-color: light-dark(rgba(255, 255, 255, 0.2), rgba(0, 0, 0, 0.12));
  }

  :host([solid-range]) .cell:is(.in-range, .range-start, .range-end) button:focus-visible {
    outline: 2px solid ${selectedText};
    outline-offset: -4px;
  }

  :host([solid-range]) .grid button.current:not(.selected) {
    border-color: ${selected};
  }

  .handle {
    display: flex;
    justify-content: center;
    padding: 10px 0 4px;
    outline: none;
    cursor: ns-resize;
    touch-action: none;
  }

  .handle span {
    width: 40%;
    height: 4px;
    border-radius: 2px;
    background: ${divider};
  }

  .handle:hover span,
  .handle:focus-visible span {
    background: ${faint};
  }

  .handle:focus-visible span {
    background: ${selected};
  }

  :host([readonly]) .grid:not(.multi-year, .year) button {
    cursor: default;
  }

  .day.marked::after {
    content: '';
    position: absolute;
    bottom: 3px;
    left: calc(50% - 2px);
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: var(--accent-color, light-dark(#ff4081, #ff80ab));
  }

  .choices {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    justify-items: center;
    align-items: center;
    height: 45px;
  }

  .year .choices {
    height: 91px;
  }

  .multi-year,
  .year {
    border-top: 1px solid ${divider};
    height: 272px;
  }

  .choices > div {
    justify-self: stretch;
    display: flex;
    justify-content: center;
  }

  .choice {
    width: 62px;
    max-width: 100%;
    height: 36px;
    border-radius: 18px;
    overflow: hidden;
  }

  .year .choice {
    text-transform: uppercase;
  }

  .footer {
    display: flex;
    justify-content: space-between;
    margin-top: 4px;
  }

  .footer paper-button,
  .actions ::slotted(paper-button) {
    min-width: 0;
    margin: 0;
    color: ${selected};
    font-weight: 500;
  }

  .footer paper-button[disabled] {
    background: transparent;
    color: var(--disabled-text-color, light-dark(#9b9b9b, #8a8a8a));
  }

  .footer .today {
    margin-inline-start: auto;
  }

  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 4px;
  }

  @media (forced-colors: active) {
    /* El borde transparente se pintaría. */
    button {
      border-style: none;
      border-color: Canvas;
    }

    .grid button.current,
    .grid button.selected {
      border-style: solid;
    }

    .grid button.current {
      border-color: CanvasText;
    }

    .grid button[aria-disabled='true'] {
      color: GrayText;
    }

    .grid button:focus-visible {
      outline: 2px solid Highlight;
      outline-offset: 1px;
    }

    .grid button.selected,
    .grid button.selected[aria-disabled='true'],
    :host([solid-range]) .cell:is(.in-range, .range-start, .range-end):not(.preview) button {
      forced-color-adjust: none;
      border-color: Highlight;
      color: HighlightText;
    }

    .grid button.selected {
      background-color: Highlight;
    }

    .grid button.selected.current {
      box-shadow: inset 0 0 0 1px HighlightText;
    }

    .cell.in-range::before,
    .cell.range-start::before,
    .cell.range-end::before {
      border-block: 1px solid Highlight;
      background: Canvas;
      opacity: 1;
    }

    :host([solid-range]) .cell:is(.in-range, .range-start, .range-end):not(.preview)::before {
      background: Highlight;
    }

    :host([solid-range]) .cell:is(.in-range, .range-start, .range-end):not(.preview) button.current,
    :host([solid-range]) .cell:is(.in-range, .range-start, .range-end):not(.preview) button:focus-visible {
      border-color: HighlightText;
      outline-color: HighlightText;
    }

    .day.marked::after {
      background: currentColor;
    }

    .handle span,
    .handle:hover span {
      background: CanvasText;
    }

    .handle:focus-visible span {
      background: Highlight;
      outline: 2px solid Highlight;
      outline-offset: 2px;
    }
  }
`;
