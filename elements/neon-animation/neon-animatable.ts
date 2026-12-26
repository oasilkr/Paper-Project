/**
 * `neon-animatable`: contenedor con sus propias animaciones.
 *
 * Comportamiento tomado de `@polymer/neon-animation` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, html } from 'lit';
import { NeonAnimatableElement } from './neon-animatable-behavior.js';

/**
 * Una página, o cualquier caja, con sus propias animaciones.
 *
 * @slot - Lo que se anima.
 */
export class NeonAnimatable extends NeonAnimatableElement {
  static override styles = css`
    :host {
      display: block;
    }
  `;

  override render() {
    return html`<slot></slot>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'neon-animatable': NeonAnimatable;
  }
}

if (!customElements.get('neon-animatable')) customElements.define('neon-animatable', NeonAnimatable);
