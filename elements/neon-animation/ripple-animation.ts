/**
 * El elemento de destino se extiende como una onda.
 *
 * Comportamiento tomado de `@polymer/neon-animation` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { defineNeonAnimation, type AnimationConfig } from './neon-animation-behavior.js';
import { NeonSharedElementAnimationElement } from './neon-shared-element-animation-behavior.js';

export class RippleAnimation extends NeonSharedElementAnimationElement {
  configure(config: AnimationConfig) {
    const shared = this.findSharedElements(config);
    if (!shared) return null;
    const own = shared.to.getBoundingClientRect();
    const centerX = own.left + own.width / 2;
    const centerY = own.top + own.height / 2;
    let x: number;
    let y: number;
    if (config.gesture) {
      x = config.gesture.x - centerX;
      y = config.gesture.y - centerY;
    } else {
      const other = shared.from.getBoundingClientRect();
      x = other.left + other.width / 2 - centerX;
      y = other.top + other.height / 2 - centerY;
    }
    const translate = `translate(${x}px,${y}px)`;
    const size = Math.max(own.width + Math.abs(x) * 2, own.height + Math.abs(y) * 2);
    const diameter = Math.sqrt(2 * size * size);
    const scale = `scale(${diameter / own.width},${diameter / own.height})`;
    const effect = new KeyframeEffect(shared.to, [{ transform: `${translate} scale(0)` }, { transform: `${translate} ${scale}` }], this.timingFromConfig(config));
    shared.to.style.transformOrigin = '50% 50%';
    shared.to.style.borderRadius = '50%';
    return effect;
  }

  override complete(): void {
    const node = this.sharedElements?.to;
    if (!node) return;
    node.style.transformOrigin = '';
    node.style.borderRadius = '';
  }
}

defineNeonAnimation('ripple-animation', RippleAnimation);
