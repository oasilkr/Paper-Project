/**
 * `app-toolbar` sobre Lit: barra horizontal de 64px para títulos y botones.
 *
 * Comportamiento y valores tomados de `@polymer/app-layout` 3.x.
 * Valores originales: Copyright (c) 2016 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html } from 'lit';

/**
 * Una fila de 64 píxeles para un título y sus botones. En lo que lleva dentro,
 * `main-title` y `condensed-title` ocupan el sitio libre; `top-item` y
 * `bottom-item` se pegan arriba o abajo; `spacer` deja el hueco de un botón.
 *
 * Variables: `--app-toolbar-font-size` (el tamaño de la letra).
 *
 * @slot - El título y los botones.
 */
export class AppToolbar extends LitElement {
  static override styles = css`
    :host {
      display: flex;
      flex-direction: row;
      align-items: center;
      position: relative;
      height: 64px;
      padding: 0 16px;
      pointer-events: none;
      font-size: var(--app-toolbar-font-size, 20px);
    }
    :host ::slotted(*) {
      pointer-events: auto;
    }
    :host ::slotted(paper-icon-button) {
      font-size: 0;
    }
    :host ::slotted([main-title]),
    :host ::slotted([condensed-title]) {
      pointer-events: none;
      flex: 1;
      flex-basis: 0.000000001px;
    }
    :host ::slotted([bottom-item]) {
      position: absolute;
      right: 0;
      bottom: 0;
      left: 0;
    }
    :host ::slotted([top-item]) {
      position: absolute;
      top: 0;
      right: 0;
      left: 0;
    }
    :host ::slotted([spacer]) {
      margin-left: 64px;
    }
  `;

  protected override render() {
    return html`<slot></slot>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'app-toolbar': AppToolbar;
  }
}

if (!customElements.get('app-toolbar')) customElements.define('app-toolbar', AppToolbar);
