/**
 * El elemento compartido viaja de su sitio anterior al nuevo.
 *
 * Comportamiento tomado de `@polymer/neon-animation` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { defineNeonAnimation, type AnimationConfig } from './neon-animation-behavior.js';
import { NeonSharedElementAnimationElement } from './neon-shared-element-animation-behavior.js';

export class HeroAnimation extends NeonSharedElementAnimationElement {
  configure(config: AnimationConfig) {
    const shared = this.findSharedElements(config);
    if (!shared) return null;
    const from = shared.from.getBoundingClientRect();
    const to = shared.to.getBoundingClientRect();
    const start = `translate(${from.left - to.left}px,${from.top - to.top}px) scale(${from.width / to.width},${from.height / to.height})`;
    const effect = new KeyframeEffect(shared.to, [{ transform: start }, { transform: 'none' }], this.timingFromConfig(config));
    shared.to.style.transformOrigin = '0 0';
    shared.to.style.zIndex = '10000';
    shared.from.style.visibility = 'hidden';
    return effect;
  }

  override complete(config: AnimationConfig): void {
    const shared = this.findSharedElements(config);
    if (!shared) return;
    shared.to.style.zIndex = '';
    shared.from.style.visibility = '';
  }
}

defineNeonAnimation('hero-animation', HeroAnimation);
