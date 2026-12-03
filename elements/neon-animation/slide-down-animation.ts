/**
 * Sale hacia abajo.
 *
 * Comportamiento tomado de `@polymer/neon-animation` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { NeonAnimationElement, defineNeonAnimation, type AnimationConfig } from './neon-animation-behavior.js';

export class SlideDownAnimation extends NeonAnimationElement {
  configure(config: AnimationConfig) {
    return this.keyframes(config, [{ transform: 'translateY(0%)' }, { transform: 'translateY(100%)' }], '50% 0');
  }
}

defineNeonAnimation('slide-down-animation', SlideDownAnimation);
