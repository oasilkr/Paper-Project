/**
 * Desaparece con un fundido.
 *
 * Comportamiento tomado de `@polymer/neon-animation` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { NeonAnimationElement, defineNeonAnimation, type AnimationConfig } from './neon-animation-behavior.js';

export class FadeOutAnimation extends NeonAnimationElement {
  configure(config: AnimationConfig) {
    return this.keyframes(config, [{ opacity: '1' }, { opacity: '0' }]);
  }
}

defineNeonAnimation('fade-out-animation', FadeOutAnimation);
