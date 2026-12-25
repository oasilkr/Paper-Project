/**
 * `iron-overlay-backdrop` sobre Lit: el fondo de las superposiciones.
 *
 * Comportamiento tomado de `@polymer/iron-overlay-behavior` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html } from 'lit';

/**
 * La capa oscura que se pone detrás de una superposición con `with-backdrop`. La
 * crea el gestor, y es una para todas.
 *
 * Variables: `--iron-overlay-backdrop-background-color` (el color de la capa) y
 * `--iron-overlay-backdrop-opacity` (cuánto tapa, de 0 a 1).
 *
 * @slot - Lo que se quiera poner sobre la capa.
 */
export class IronOverlayBackdrop extends LitElement {
  static override styles = css`
    :host {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background-color: var(--iron-overlay-backdrop-background-color, #000);
      opacity: 0;
      transition: opacity 0.2s;
      pointer-events: none;
    }

    :host(.opened) {
      opacity: var(--iron-overlay-backdrop-opacity, 0.6);
      pointer-events: auto;
    }
  `;

  static override properties = {
    opened: { type: Boolean, reflect: true, useDefault: true },
  };

  /** Si se ve. */
  declare opened: boolean;
  /** Dónde se pone mientras está abierto. */
  home: ParentNode = document.body;
  private _frame = 0;

  constructor() {
    super();
    this.opened = false;
    this.addEventListener('transitionend', (event) => event.target === this && this.complete());
  }

  override render() {
    return html`<slot></slot>`;
  }

  /** Se añade al final de `home` (de serie, `body`) mientras está abierto. */
  prepare(): void {
    if (this.opened && this.parentNode !== this.home) this.home.append(this);
  }

  /** Se quita del documento cuando ya está cerrado. */
  complete(): void {
    if (!this.opened && this.parentNode === this.home) this.remove();
  }

  /** Aplica el estado actual: entra o sale con fundido. */
  sync(opened: boolean): void {
    this.opened = opened;
    this.prepare();
    cancelAnimationFrame(this._frame);
    if (!opened && (getComputedStyle(this).opacity === '0' || getComputedStyle(this).transitionDuration === '0s')) {
      this.classList.remove('opened');
      this.complete();
      return;
    }
    void this.offsetWidth;
    this._frame = requestAnimationFrame(() => this.classList.toggle('opened', this.opened));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'iron-overlay-backdrop': IronOverlayBackdrop;
  }
}

if (!customElements.get('iron-overlay-backdrop')) customElements.define('iron-overlay-backdrop', IronOverlayBackdrop);
