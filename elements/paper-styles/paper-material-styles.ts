/**
 * Sombras de elevación de `paper-material-styles`, compartidas por los
 * componentes que tienen el atributo `elevation`.
 * Valores originales: Copyright (c) 2017 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css } from 'lit';
import { forcedEdge } from './forced-colors.js';

/** Las sombras de `elevation`, del 1 al 5. Con alto contraste, donde no hay sombras, un borde. */
export const paperMaterialElevation = css`
    :host([elevation='1']) {
      box-shadow: var(
        --paper-material-elevation-1,
        var(
          --shadow-elevation-2dp,
          0 2px 2px 0 rgba(0, 0, 0, 0.14),
          0 1px 5px 0 rgba(0, 0, 0, 0.12),
          0 3px 1px -2px rgba(0, 0, 0, 0.2)
        )
      );
    }

    :host([elevation='2']) {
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

    :host([elevation='3']) {
      box-shadow: var(
        --paper-material-elevation-3,
        var(
          --shadow-elevation-6dp,
          0 6px 10px 0 rgba(0, 0, 0, 0.14),
          0 1px 18px 0 rgba(0, 0, 0, 0.12),
          0 3px 5px -1px rgba(0, 0, 0, 0.4)
        )
      );
    }

    :host([elevation='4']) {
      box-shadow: var(
        --paper-material-elevation-4,
        var(
          --shadow-elevation-8dp,
          0 8px 10px 1px rgba(0, 0, 0, 0.14),
          0 3px 14px 2px rgba(0, 0, 0, 0.12),
          0 5px 5px -3px rgba(0, 0, 0, 0.4)
        )
      );
    }

    :host([elevation='5']) {
      box-shadow: var(
        --paper-material-elevation-5,
        var(
          --shadow-elevation-16dp,
          0 16px 24px 2px rgba(0, 0, 0, 0.14),
          0 6px 30px 5px rgba(0, 0, 0, 0.12),
          0 8px 10px -5px rgba(0, 0, 0, 0.4)
        )
      );
    }

    /* Con alto contraste no hay sombras: un borde hace de ellas, salvo con el foco, que pone el suyo. */
    @media (forced-colors: active) {
      :host(:is([elevation='1'], [elevation='2'], [elevation='3'], [elevation='4'], [elevation='5']):not(:focus-visible)) {
        ${forcedEdge}
      }
    }
`;
