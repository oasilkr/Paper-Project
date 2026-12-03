/**
 * Animaciones de apertura y cierre de `paper-menu-button`.
 *
 * Comportamiento tomado de `@polymer/paper-menu-button` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { NeonAnimationElement, defineNeonAnimation, type AnimationConfig } from '../neon-animation/neon-animation-behavior.js';

const sizeOf = (node: HTMLElement) => node.getBoundingClientRect();

/** El alto va de la mitad al total. */
export class PaperMenuGrowHeightAnimation extends NeonAnimationElement {
  configure(config: AnimationConfig) {
    if (!config.node) return null;
    const { height } = sizeOf(config.node);
    return this.keyframes(config, [{ height: `${height / 2}px` }, { height: `${height}px` }]);
  }
}

/** El ancho va de la mitad al total. */
export class PaperMenuGrowWidthAnimation extends NeonAnimationElement {
  configure(config: AnimationConfig) {
    if (!config.node) return null;
    const { width } = sizeOf(config.node);
    return this.keyframes(config, [{ width: `${width / 2}px` }, { width: `${width}px` }]);
  }
}

/** El ancho pierde un veinteavo. */
export class PaperMenuShrinkWidthAnimation extends NeonAnimationElement {
  configure(config: AnimationConfig) {
    if (!config.node) return null;
    const { width } = sizeOf(config.node);
    return this.keyframes(config, [{ width: `${width}px` }, { width: `${width - width / 20}px` }]);
  }
}

/** El alto baja a la mitad mientras el contenido sube. */
export class PaperMenuShrinkHeightAnimation extends NeonAnimationElement {
  configure(config: AnimationConfig) {
    if (!config.node) return null;
    const { height } = sizeOf(config.node);
    return this.keyframes(
      config,
      [
        { height: `${height}px`, transform: 'translateY(0)' },
        { height: `${height / 2}px`, transform: 'translateY(-20px)' },
      ],
      '0 0',
    );
  }
}

defineNeonAnimation('paper-menu-grow-height-animation', PaperMenuGrowHeightAnimation);
defineNeonAnimation('paper-menu-grow-width-animation', PaperMenuGrowWidthAnimation);
defineNeonAnimation('paper-menu-shrink-width-animation', PaperMenuShrinkWidthAnimation);
defineNeonAnimation('paper-menu-shrink-height-animation', PaperMenuShrinkHeightAnimation);
