/**
 * Mengua hasta desaparecer; con `axis`, en un solo eje.
 *
 * Comportamiento tomado de `@polymer/neon-animation` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { NeonAnimationElement, defineNeonAnimation, type AnimationConfig } from './neon-animation-behavior.js';

export class ScaleDownAnimation extends NeonAnimationElement {
  configure(config: AnimationConfig) {
    const to = config.axis === 'x' ? 'scale(0, 1)' : config.axis === 'y' ? 'scale(1, 0)' : 'scale(0, 0)';
    return this.keyframes(config, [{ transform: 'scale(1,1)' }, { transform: to }]);
  }
}

defineNeonAnimation('scale-down-animation', ScaleDownAnimation);
