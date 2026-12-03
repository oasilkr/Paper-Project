/**
 * Entra desde abajo.
 *
 * Comportamiento tomado de `@polymer/neon-animation` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { NeonAnimationElement, defineNeonAnimation, type AnimationConfig } from './neon-animation-behavior.js';

export class SlideFromBottomAnimation extends NeonAnimationElement {
  configure(config: AnimationConfig) {
    return this.keyframes(config, [{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], '50% 0');
  }
}

defineNeonAnimation('slide-from-bottom-animation', SlideFromBottomAnimation);
