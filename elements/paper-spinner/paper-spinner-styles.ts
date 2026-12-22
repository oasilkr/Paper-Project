/**
 * Estilos y animaciones compartidos por `paper-spinner` y `paper-spinner-lite`.
 *
 * Comportamiento y estilos tomados de `@polymer/paper-spinner` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css } from 'lit';

export const paperSpinnerStyles = css`
    :host {
      display: inline-block;
      /* En línea con texto, botones y casillas va centrado como ellos. */
      vertical-align: middle;
      position: relative;
      width: 28px;
      height: 28px;

      --paper-spinner-container-rotation-duration: 1568ms;

      --paper-spinner-expand-contract-duration: 1333ms;

      --paper-spinner-full-cycle-duration: 5332ms;

      --paper-spinner-cooldown-duration: 400ms;
    }

    #spinnerContainer {
      width: 100%;
      height: 100%;

      direction: ltr;
    }

    #spinnerContainer.active {
      animation: container-rotate var(--paper-spinner-container-rotation-duration) linear infinite;
    }

    @keyframes container-rotate {
      to { transform: rotate(360deg) }
    }

    .spinner-layer {
      position: absolute;
      width: 100%;
      height: 100%;
      opacity: 0;
      /* Las dos mitades, pegadas: en línea, los blancos de la plantilla las separan. */
      display: flex;
      color: var(--paper-spinner-color, var(--google-blue-500, #4285f4));
    }

    .layer-1 {
      color: var(--paper-spinner-layer-1-color, var(--google-blue-500, #4285f4));
    }

    .layer-2 {
      color: var(--paper-spinner-layer-2-color, var(--google-red-500, #db4437));
    }

    .layer-3 {
      color: var(--paper-spinner-layer-3-color, var(--google-yellow-500, #f4b400));
    }

    .layer-4 {
      color: var(--paper-spinner-layer-4-color, var(--google-green-500, #0f9d58));
    }

    .active .spinner-layer {
      animation-name: fill-unfill-rotate;
      animation-duration: var(--paper-spinner-full-cycle-duration);
      animation-timing-function: cubic-bezier(0.4, 0.0, 0.2, 1);
      animation-iteration-count: infinite;
      opacity: 1;
    }

    .active .spinner-layer.layer-1 {
      animation-name: fill-unfill-rotate, layer-1-fade-in-out;
    }

    .active .spinner-layer.layer-2 {
      animation-name: fill-unfill-rotate, layer-2-fade-in-out;
    }

    .active .spinner-layer.layer-3 {
      animation-name: fill-unfill-rotate, layer-3-fade-in-out;
    }

    .active .spinner-layer.layer-4 {
      animation-name: fill-unfill-rotate, layer-4-fade-in-out;
    }

    @keyframes fill-unfill-rotate {
      12.5% { transform: rotate(135deg) }
      25%   { transform: rotate(270deg) }
      37.5% { transform: rotate(405deg) }
      50%   { transform: rotate(540deg) }
      62.5% { transform: rotate(675deg) }
      75%   { transform: rotate(810deg) }
      87.5% { transform: rotate(945deg) }
      to    { transform: rotate(1080deg) }
    }

    @keyframes layer-1-fade-in-out {
      0% { opacity: 1 }
      25% { opacity: 1 }
      26% { opacity: 0 }
      89% { opacity: 0 }
      90% { opacity: 1 }
      to { opacity: 1 }
    }

    @keyframes layer-2-fade-in-out {
      0% { opacity: 0 }
      15% { opacity: 0 }
      25% { opacity: 1 }
      50% { opacity: 1 }
      51% { opacity: 0 }
      to { opacity: 0 }
    }

    @keyframes layer-3-fade-in-out {
      0% { opacity: 0 }
      40% { opacity: 0 }
      50% { opacity: 1 }
      75% { opacity: 1 }
      76% { opacity: 0 }
      to { opacity: 0 }
    }

    @keyframes layer-4-fade-in-out {
      0% { opacity: 0 }
      65% { opacity: 0 }
      75% { opacity: 1 }
      90% { opacity: 1 }
      to { opacity: 0 }
    }

    .circle-clipper {
      display: inline-block;
      position: relative;
      width: 50%;
      height: 100%;
      overflow: hidden;
    }

    .spinner-layer::after {
      content: '';
      left: 45%;
      width: 10%;
      border-top-style: solid;
    }

    .spinner-layer::after,
    .circle-clipper .circle {
      box-sizing: border-box;
      position: absolute;
      top: 0;
      border-width: var(--paper-spinner-stroke-width, 3px);
      border-radius: 50%;
    }

    .circle-clipper .circle {
      bottom: 0;
      width: 200%;
      border-style: solid;
      border-bottom-color: transparent !important;
    }

    .circle-clipper.left .circle {
      left: 0;
      border-right-color: transparent !important;
      transform: rotate(129deg);
    }

    .circle-clipper.right .circle {
      left: -100%;
      border-left-color: transparent !important;
      transform: rotate(-129deg);
    }

    .active .circle-clipper .circle {
      animation-duration: var(--paper-spinner-expand-contract-duration);
      animation-timing-function: cubic-bezier(0.4, 0.0, 0.2, 1);
      animation-iteration-count: infinite;
    }

    .active .circle-clipper.left .circle {
      animation-name: left-spin;
    }

    .active .circle-clipper.right .circle {
      animation-name: right-spin;
    }

    @keyframes left-spin {
      0% { transform: rotate(130deg) }
      50% { transform: rotate(-5deg) }
      to { transform: rotate(130deg) }
    }

    @keyframes right-spin {
      0% { transform: rotate(-130deg) }
      50% { transform: rotate(5deg) }
      to { transform: rotate(-130deg) }
    }

    #spinnerContainer.cooldown {
      animation: container-rotate var(--paper-spinner-container-rotation-duration) linear infinite, fade-out var(--paper-spinner-cooldown-duration) cubic-bezier(0.4, 0.0, 0.2, 1);
    }

    @keyframes fade-out {
      0% { opacity: 1 }
      to { opacity: 0 }
    }

    @media (forced-colors: active) {
      /* Los lados transparentes del círculo se pintarían. */
      :host {
        forced-color-adjust: none;
      }

      .spinner-layer {
        color: CanvasText;
      }
    }
`;
