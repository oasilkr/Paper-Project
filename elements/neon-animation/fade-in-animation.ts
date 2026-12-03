/**
 * Aparece con un fundido.
 *
 * Comportamiento tomado de `@polymer/neon-animation` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { NeonAnimationElement, defineNeonAnimation, type AnimationConfig } from './neon-animation-behavior.js';

export class FadeInAnimation extends NeonAnimationElement {
  configure(config: AnimationConfig) {
    return this.keyframes(config, [{ opacity: '0' }, { opacity: '1' }]);
  }
}

defineNeonAnimation('fade-in-animation', FadeInAnimation);
