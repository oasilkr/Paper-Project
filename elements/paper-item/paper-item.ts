/**
 * `paper-item` sobre Lit.
 *
 * Aspecto y comportamiento tomados de `@polymer/paper-item` 3.0.1.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { html } from 'lit';
import { PaperItemBase, paperItemElementStyles } from './paper-item-base.js';

/**
 * Fila de lista que se puede pulsar. `role="option"` salvo que traiga otro.
 *
 * Atributos: `elevation` (0-5; no está en el original), `disabled`, `toggles`,
 * `active`, `aria-active-attribute`; de solo lectura, `pressed` y `focused`. La clase `iron-selected`, que pone la lista,
 * la muestra en negrita. El cursor es una mano (no está en el original); se
 * cambia con `paper-item { cursor: default }`.
 *
 * Variables: `--paper-item-min-height`, `--paper-item-selected-weight`,
 * `--paper-item-disabled-color`, `--dark-divider-opacity` (velo del foco),
 * `--paper-material-elevation-1..5`.
 *
 * Una fila elevada toma como fondo `--paper-listbox-background-color` (o
 * `--primary-background-color`); se cambia con `paper-item[elevation] {
 * background: ... }`. La separación entre filas la pone la página con `margin`:
 * pegadas, la sombra no se lee como altura.
 *
 * @slot - Contenido de la fila.
 */
export class PaperItem extends PaperItemBase {
  static override styles = paperItemElementStyles;

  override render() {
    return html`<slot></slot>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-item': PaperItem;
  }
}

if (!customElements.get('paper-item')) customElements.define('paper-item', PaperItem);
