/**
 * Estilos comunes de los dos menús desplegables.
 *
 * Comportamiento tomado de `@polymer/paper-dropdown-menu` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css } from 'lit';

export const paperDropdownMenuSharedStyles = css`
  :host {
    display: inline-block;
    position: relative;
    text-align: left;
    -webkit-tap-highlight-color: transparent;
  }

  /* El foco se delega a un control interior, que ya lo muestra. */
  :host(:focus) {
    outline: none;
  }

  :host(:dir(rtl)) {
    text-align: right;
  }

  :host([disabled]) {
    pointer-events: none;
  }

  :host([hidden]) {
    display: none !important;
  }

  :host([noink]) paper-ripple {
    display: none;
  }

  :host([no-label-float]) paper-ripple {
    top: 8px;
  }

  paper-ripple {
    top: 12px;
    left: 0;
    bottom: 8px;
    right: 0;
  }

  paper-menu-button {
    display: block;
    padding: 0;
  }

  iron-icon {
    color: var(--disabled-text-color, #9b9b9b);
  }
`;
