/**
 * Sale hacia la derecha.
 *
 * Comportamiento tomado de `@polymer/neon-animation` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { NeonAnimationElement, defineNeonAnimation, type AnimationConfig } from './neon-animation-behavior.js';

export class SlideRightAnimation extends NeonAnimationElement {
  configure(config: AnimationConfig) {
    return this.keyframes(config, [{ transform: 'none' }, { transform: 'translateX(100%)' }], '0 50%');
  }
}

defineNeonAnimation('slide-right-animation', SlideRightAnimation);
