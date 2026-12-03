/**
 * Aplica una animación a varios nodos, uno tras otro.
 *
 * Comportamiento tomado de `@polymer/neon-animation` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { NeonAnimationElement, defineNeonAnimation, type AnimationConfig } from './neon-animation-behavior.js';

/** `animation` es la etiqueta que se aplica a cada nodo de `nodes`. */
export class CascadedAnimation extends NeonAnimationElement {
  private _parts: { element: NeonAnimationElement; config: AnimationConfig }[] = [];

  configure(config: AnimationConfig) {
    const step = config.nodeDelay ?? 50;
    const start = config.timing?.delay ?? 0;
    const effects: KeyframeEffect[] = [];
    this._parts = [];
    for (const [index, node] of (config.nodes ?? []).entries()) {
      const element = document.createElement(config.animation ?? '') as NeonAnimationElement;
      if (!element.isNeonAnimation) {
        console.warn(`cascaded-animation: no se encontró "${config.animation}".`);
        return null;
      }
      const own: AnimationConfig = { ...config, node, timing: { ...config.timing, delay: start + step * (index + 1) } };
      const effect = element.configure(own);
      this._parts.push({ element, config: own });
      effects.push(...(Array.isArray(effect) ? effect : effect ? [effect] : []));
    }
    return effects;
  }

  override complete(): void {
    for (const { element, config } of this._parts) element.complete(config);
  }
}

defineNeonAnimation('cascaded-animation', CascadedAnimation);
