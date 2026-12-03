/**
 * Mantiene el nodo visible mientras duran las demás.
 *
 * Comportamiento tomado de `@polymer/neon-animation` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { NeonAnimationElement, defineNeonAnimation, type AnimationConfig } from './neon-animation-behavior.js';

export class OpaqueAnimation extends NeonAnimationElement {
  configure(config: AnimationConfig) {
    const effect = this.keyframes(config, [{ opacity: '1' }, { opacity: '1' }]);
    if (config.node) config.node.style.opacity = '0';
    return effect;
  }

  override complete(config: AnimationConfig): void {
    if (config.node) config.node.style.opacity = '';
  }
}

defineNeonAnimation('opaque-animation', OpaqueAnimation);
