/** Aspecto común de los selectores de fecha. */
import { css } from 'lit';
import { forcedEdge } from '../paper-styles/forced-colors.js';
import { helperSlotStyles } from '../iron-behaviors/helper-slot.js';
import { paperFieldRippleStyles } from '../paper-behaviors/paper-field-ripple.js';

export const paperDatePickerStyles = [
  helperSlotStyles,
  paperFieldRippleStyles,
  css`
    :host {
      display: block;
      outline: none;
    }

    :host([hidden]),
    [hidden] {
      display: none !important;
    }

    .toggle {
      color: var(--paper-date-picker-icon-color, var(--secondary-text-color, light-dark(#737373, #bcbcbc)));
    }

    .toggle[slot='suffix'] {
      margin-inline: 4px -8px;
    }

    .toggle[slot='prefix'] {
      margin-inline: -8px 4px;
    }

    .toggle[aria-expanded='true'] {
      color: var(--primary-color, light-dark(#3f51b5, #9fa8da));
    }

    .toggle[disabled] {
      color: var(--disabled-text-color, light-dark(#9b9b9b, #8a8a8a));
    }

    .popup {
      border-radius: 2px;
      background: var(--paper-date-picker-background, var(--primary-background-color, light-dark(#fff, #303030)));
      color: var(--primary-text-color, light-dark(#212121, #fff));
      outline: none;
    }

    iron-dropdown .popup {
      box-shadow: var(
        --shadow-elevation-4dp,
        0 4px 5px 0 rgba(0, 0, 0, 0.14),
        0 1px 10px 0 rgba(0, 0, 0, 0.12),
        0 2px 4px -1px rgba(0, 0, 0, 0.4)
      );
    }

    paper-dialog.surface {
      margin: 24px 8px;
      border-radius: 2px;
    }

    /* El diálogo no añade sus márgenes de texto al calendario. */
    paper-dialog > .popup {
      margin: 0;
      padding: 0;
    }

    .calendar {
      display: block;
      background: transparent;
    }

    /*
     * Al abrirse, el panel crece desde la mitad: el calendario no se estrecha
     * con él, se va descubriendo, como las filas de un menú.
     */
    .popup .calendar {
      width: var(--paper-calendar-width, 304px);
      max-width: calc(100vw - 32px);
    }

    @media (forced-colors: active) {
      iron-dropdown .popup {
        ${forcedEdge}
      }
    }
  `,
];
