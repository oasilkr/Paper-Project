/**
 * La onda de `paper-dropdown-menu` sobre todo un campo, para los que abren algo
 * al pulsarlos: `paper-date-picker`, `paper-timepicker` y
 * `paper-country-picker`. Una sola, del campo: si lleva botón, va con `noink`.
 * No está en los originales de Polymer.
 *
 * El campo va en un `.trigger`, detrás de `paperFieldRipple()`. Cada componente
 * decide qué pulsaciones la hacen (lo que abre su panel) y llama a
 * `pressFieldRipple()`.
 */
import { css, html } from 'lit';
import '../paper-ripple/paper-ripple.js';
import type { PaperRipple, RipplePoint } from '../paper-ripple/paper-ripple.js';

/** Dónde cae la onda dentro de `.trigger`, con etiqueta, sin ella y con borde. */
export const paperFieldRippleStyles = css`
  .trigger {
    position: relative;
  }

  /* La onda ocupa el campo, sin el sitio del rótulo de arriba ni el de abajo. */
  .trigger paper-ripple {
    top: 12px;
    right: 0;
    bottom: 8px;
    left: 0;
  }

  :host([no-label-float]) .trigger paper-ripple {
    top: 8px;
  }

  /* Con borde, lo que hay dentro de él. */
  :host([outlined]) .trigger paper-ripple {
    top: 16px;
    border-radius: 4px;
  }

  :host([outlined][no-label-float]) .trigger paper-ripple {
    top: 0;
  }
`;

/** La onda, para poner delante del campo. No escucha nada por su cuenta. */
export const paperFieldRipple = (noink: boolean) => html`<paper-ripple .target=${null} .noink=${noink} aria-hidden="true"></paper-ripple>`;

/** Hace la onda desde donde se pulsa y la suelta al levantar el puntero. */
export function pressFieldRipple(ripple: PaperRipple, event: PointerEvent): void {
  ripple.uiDownAction(event as RipplePoint);
  const release = () => {
    window.removeEventListener('pointerup', release);
    window.removeEventListener('pointercancel', release);
    ripple.uiUpAction();
  };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
}
