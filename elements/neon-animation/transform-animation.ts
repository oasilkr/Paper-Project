/**
 * Va de `transformFrom` a `transformTo`.
 *
 * Comportamiento tomado de `@polymer/neon-animation` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { NeonAnimationElement, defineNeonAnimation, type AnimationConfig } from './neon-animation-behavior.js';

export class TransformAnimation extends NeonAnimationElement {
  configure(config: AnimationConfig) {
    return this.keyframes(config, [
      { transform: config.transformFrom ?? 'none' },
      { transform: config.transformTo ?? 'none' },
    ]);
  }
}

defineNeonAnimation('transform-animation', TransformAnimation);
