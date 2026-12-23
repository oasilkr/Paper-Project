/**
 * `paper-item` sobre Lit.
 *
 * Aspecto y comportamiento tomados de `@polymer/paper-item` 3.0.1.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { PaperItemBase } from './paper-item-base.js';

/**
 * Fila de lista que se puede pulsar. `role="option"` salvo que traiga otro.
 *
 * Atributos: `elevation` (0-5; no está en el original), `disabled`, `toggles`,
 * `active`, `aria-active-attribute`; de solo lectura, `pressed` y `focused`. La clase `iron-selected`, que pone la lista,
 * la muestra en negrita. El cursor es una mano (no está en el original); en las
 * filas `swipe` y `dismissible`, la mano abierta, y cerrada mientras se agarran.
 * Se cambia con `paper-item { cursor: default }`.
 *
 * Variables: `--paper-item-min-height`, `--paper-item-selected-weight`,
 * `--paper-item-icon-width` (56px, la columna de `item-icon`),
 * `--paper-item-disabled-color`, `--dark-divider-opacity` (velo del foco),
 * `--paper-material-elevation-{1,2,3,4,5}`.
 *
 * Una fila elevada toma como fondo `--paper-listbox-background-color` (o
 * `--primary-background-color`) y se separa sola de las demás (`margin: 8px
 * 12px`); las planas quedan unidas. Ambas cosas se cambian desde la página con
 * `paper-item[elevation] { background: ...; margin: ... }`.
 *
 * Con `swipe`, las acciones quedan escondidas y se descubren arrastrando la fila
 * a un lado, con el mouse o con el dedo (a la derecha, la del inicio; a la
 * izquierda, las del final). Con `dismissible`, arrastrarla más de la mitad de
 * su ancho la cierra; también Supr o Retroceso. Antes de cerrar emite
 * `paper-item-dismiss` (cancelable, `detail.direction`) y después
 * `paper-item-dismissed`; borrar los datos y ofrecer deshacer le toca a la
 * página (`dismissed = false` la devuelve). Solo una fila queda abierta; se
 * cierra con Escape, con un clic en ella o fuera. De solo lectura, `swiped`;
 * métodos `openSwipe()`, `closeSwipe()` y `dismiss()`; parte `surface`. En estas
 * filas el texto no se puede seleccionar arrastrando. No está en el original.
 *
 * Una acción con el atributo `dismiss` es el botón de cerrar: al pulsarla cierra
 * su fila, con o sin `dismissible`, con los mismos eventos. La conservan un
 * `preventDefault()` en ese clic o en `paper-item-dismiss`.
 *
 * Con `href` es un enlace de verdad, que se puede abrir en otra pestaña
 * (`target`, como en `<a>`): lo sigue al pulsarla o con Intro, y quien la
 * contiene se entera igual que con cualquier fila. Fuera de una lista o de un
 * menú le corresponde `role="link"`. No está en el original.
 *
 * Con `checkbox` lleva al final un `paper-checkbox`, marcado mientras la fila
 * está elegida en su lista (o activa, con `toggles`). No es un control aparte:
 * no toma el foco ni los clics, que son de la fila. Se ajusta con las variables
 * de `paper-checkbox`; parte `checkbox`. No está en el original.
 *
 * Puede llevar un icono al inicio y acciones al final (no están en el
 * original). Si lo del inicio es un control (`paper-button`,
 * `paper-icon-button`, un botón, un enlace o una casilla) es también una acción.
 * Un clic en una acción no activa la fila ni la selecciona en la lista. Partes
 * `content-icon` y `content-action`.
 *
 * @slot item-icon - Opcional: icono, avatar o, como primera acción, un botón.
 * @slot - Contenido de la fila.
 * @slot item-action - Opcional: botones al final de la fila.
 */
export class PaperItem extends PaperItemBase {}

declare global {
  interface HTMLElementTagNameMap {
    'paper-item': PaperItem;
  }
}

if (!customElements.get('paper-item')) customElements.define('paper-item', PaperItem);
