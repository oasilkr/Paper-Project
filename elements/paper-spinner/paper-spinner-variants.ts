/**
 * Otras formas para los indicadores de espera, elegidas con `variant`.
 *
 * Añadido propio: `@polymer/paper-spinner` solo tiene el arco que se estira.
 */
import { css, html, type TemplateResult } from 'lit';

const repeat = (times: number) => Array.from({ length: times }, (_, index) => html`<span style="--i:${index}"></span>`);

const SHAPES: Record<string, () => TemplateResult | TemplateResult[]> = {
  /** Aro tenue con un tramo de color que le da la vuelta. */
  ring: () => html`<span class="track"></span><span class="arc"></span>`,
  /** Dos tramos opuestos. */
  dual: () => html`<span class="arc"></span>`,
  /** Estela que se desvanece. */
  comet: () => html`<span class="tail"></span>`,
  /** Ocho puntos en círculo que se encienden por turno. */
  dots: () => repeat(8),
  /** Tres puntos que saltan. */
  bounce: () => repeat(3),
  /** Cuatro barras que suben y bajan. */
  bars: () => repeat(4),
};

/** Los valores que admite `variant`. */
export const paperSpinnerVariants: readonly string[] = Object.keys(SHAPES);

export function renderVariant(variant: string): TemplateResult | TemplateResult[] | undefined {
  return Object.hasOwn(SHAPES, variant) ? SHAPES[variant]!() : undefined;
}

export const paperSpinnerVariantStyles = css`
  #spinnerContainer.variant {
    opacity: 0;
  }

  #spinnerContainer.variant.active {
    animation: none;
    opacity: 1;
  }

  #spinnerContainer.variant.cooldown {
    animation: fade-out var(--paper-spinner-cooldown-duration) cubic-bezier(0.4, 0, 0.2, 1) forwards;
  }

  .shape {
    position: relative;
    width: 100%;
    height: 100%;
    color: var(--paper-spinner-color, var(--google-blue-500, #4285f4));
  }

  .multi {
    color: var(--paper-spinner-layer-1-color, var(--google-blue-500, #4285f4));
  }

  .active .multi {
    animation: variant-colors var(--paper-spinner-full-cycle-duration) linear infinite;
  }

  @keyframes variant-colors {
    0%, 20%, 100% { color: var(--paper-spinner-layer-1-color, var(--google-blue-500, #4285f4)) }
    25%, 45% { color: var(--paper-spinner-layer-2-color, var(--google-red-500, #db4437)) }
    50%, 70% { color: var(--paper-spinner-layer-3-color, var(--google-yellow-500, #f4b400)) }
    75%, 95% { color: var(--paper-spinner-layer-4-color, var(--google-green-500, #0f9d58)) }
  }

  @keyframes variant-turn {
    to { transform: rotate(360deg) }
  }

  /* ring y dual */
  .ring span,
  .dual span {
    position: absolute;
    inset: 0;
    box-sizing: border-box;
    border: var(--paper-spinner-stroke-width, 3px) solid transparent;
    border-radius: 50%;
  }

  .ring .track {
    border-color: var(--paper-spinner-track-color, currentColor);
    opacity: var(--paper-spinner-track-opacity, 0.25);
  }

  .ring .arc {
    border-top-color: currentColor;
  }

  .dual .arc {
    border-top-color: currentColor;
    border-bottom-color: currentColor;
  }

  .active .ring .arc,
  .active .dual .arc,
  .active .tail {
    animation: variant-turn var(--paper-spinner-duration, 1s) linear infinite;
  }

  /* comet */
  .tail {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background: conic-gradient(transparent 10%, currentColor);
    /* El píxel de transición suaviza el borde interior. */
    -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - var(--paper-spinner-stroke-width, 3px) - 1px), #000 calc(100% - var(--paper-spinner-stroke-width, 3px)));
    mask: radial-gradient(farthest-side, transparent calc(100% - var(--paper-spinner-stroke-width, 3px) - 1px), #000 calc(100% - var(--paper-spinner-stroke-width, 3px)));
  }

  /* Cabeza redondeada. */
  .tail::after {
    content: '';
    position: absolute;
    top: 0;
    left: calc(50% - var(--paper-spinner-stroke-width, 3px) / 2);
    width: var(--paper-spinner-stroke-width, 3px);
    height: var(--paper-spinner-stroke-width, 3px);
    border-radius: 50%;
    background: currentColor;
  }

  /* dots */
  .dots span {
    position: absolute;
    inset: 0;
    transform: rotate(calc(var(--i) * 45deg));
  }

  .dots span::before {
    content: '';
    position: absolute;
    top: 0;
    left: 42%;
    width: 16%;
    height: 16%;
    border-radius: 50%;
    background: currentColor;
  }

  .active .dots span::before {
    animation: variant-dot var(--paper-spinner-duration, 1s) linear infinite;
    animation-delay: calc((var(--i) - 8) * var(--paper-spinner-duration, 1s) / 8);
  }

  @keyframes variant-dot {
    from { opacity: 1; transform: scale(1) }
    to { opacity: 0.15; transform: scale(0.6) }
  }

  /* bounce y bars */
  .bounce,
  .bars {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .bounce span {
    width: 26%;
    aspect-ratio: 1;
    border-radius: 50%;
    background: currentColor;
  }

  .active .bounce span {
    animation: variant-bounce var(--paper-spinner-duration, 1s) ease-in-out infinite;
    animation-delay: calc((var(--i) - 3) * var(--paper-spinner-duration, 1s) / 7);
  }

  @keyframes variant-bounce {
    0%, 60%, 100% { transform: translateY(0) }
    30% { transform: translateY(-90%) }
  }

  .bars span {
    width: 17%;
    height: 100%;
    border-radius: 1px;
    background: currentColor;
    transform: scaleY(0.4);
  }

  .active .bars span {
    animation: variant-bar var(--paper-spinner-duration, 1s) ease-in-out infinite;
    animation-delay: calc((var(--i) - 4) * var(--paper-spinner-duration, 1s) / 8);
  }

  @keyframes variant-bar {
    0%, 60%, 100% { transform: scaleY(0.4) }
    30% { transform: scaleY(1) }
  }
`;
