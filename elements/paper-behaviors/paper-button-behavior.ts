/**
 * `PaperButtonBehavior` como clase base sobre Lit.
 *
 * Comportamiento tomado de `@polymer/paper-behaviors` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import type { PropertyValues } from 'lit';
import { PaperRippleBehavior } from './paper-ripple-behavior.js';

/**
 * La base de un botón propio: la onda y una elevación que sube al pulsarlo.
 *
 * Pone `role="button"`, el atributo `animated` y la clase `keyboard-focus`
 * mientras tiene el foco del teclado. `paper-button` ya lo hace por su cuenta.
 */
export abstract class PaperButtonBehavior extends PaperRippleBehavior {
  /** Profundidad de la sombra: 0 deshabilitado, 1 en reposo, 3 con el foco del teclado y 4 pulsado o activo. */
  get elevation(): number {
    if (this.disabled) return 0;
    if (this.active || this._pressed) return 4;
    return this._focusVisible ? 3 : 1;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.setAttribute('animated', '');
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.setAttribute('elevation', String(this.elevation));
    this.classList.toggle('keyboard-focus', this._focusVisible);
  }
}
