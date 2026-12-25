/**
 * `PaperInkyFocusBehavior` como clase base sobre Lit.
 *
 * Comportamiento tomado de `@polymer/paper-behaviors` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import type { PropertyValues } from 'lit';
import type { PaperRipple } from '../paper-ripple/paper-ripple.js';
import { PaperRippleBehavior } from './paper-ripple-behavior.js';

/**
 * La base de lo que se señala con un círculo: además de la onda al pulsar, una
 * en el centro mientras tiene el foco del teclado.
 */
export abstract class PaperInkyFocusBehavior extends PaperRippleBehavior {
  /** Si tiene el foco y le llegó con el teclado. */
  get receivedFocusFromKeyboard(): boolean {
    return this._focusVisible;
  }

  protected override _createRipple(): PaperRipple {
    const ripple = super._createRipple();
    ripple.id = 'ink';
    ripple.setAttribute('center', '');
    ripple.classList.add('circle');
    return ripple;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (!changed.has('_focusVisible')) return;
    if (this._focusVisible) this.ensureRipple();
    if (this.hasRipple()) this.getRipple().holdDown = this._focusVisible;
  }
}
