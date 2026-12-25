/**
 * Animaciones de apertura y cierre de `paper-menu-button`.
 *
 * Comportamiento tomado de `@polymer/paper-menu-button` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import '../neon-animation/fade-in-animation.js';
import '../neon-animation/fade-out-animation.js';
import { NeonAnimationElement, defineNeonAnimation, type AnimationConfig } from '../neon-animation/neon-animation-behavior.js';

const EASING = 'cubic-bezier(.3,.95,.5,1)';

/** Cómo se abre un menú: aparece mientras crece desde la mitad. */
export const paperMenuOpenAnimation = (): AnimationConfig[] => [
  { name: 'fade-in-animation', timing: { delay: 100, duration: 200 } },
  { name: 'paper-menu-grow-width-animation', timing: { delay: 100, duration: 150, easing: EASING } },
  { name: 'paper-menu-grow-height-animation', timing: { delay: 100, duration: 275, easing: EASING } },
];

/** Cómo se cierra: se desvanece mientras se encoge. */
export const paperMenuCloseAnimation = (): AnimationConfig[] => [
  { name: 'fade-out-animation', timing: { duration: 150 } },
  { name: 'paper-menu-shrink-width-animation', timing: { delay: 100, duration: 50, easing: EASING } },
  { name: 'paper-menu-shrink-height-animation', timing: { duration: 200, easing: 'ease-in' } },
];

const sizeOf = (node: HTMLElement) => node.getBoundingClientRect();

/** El alto va de la mitad al total. */
export class PaperMenuGrowHeightAnimation extends NeonAnimationElement {
  /** Prepara la animación y devuelve su efecto. */
  configure(config: AnimationConfig) {
    if (!config.node) return null;
    const { height } = sizeOf(config.node);
    return this.keyframes(config, [{ height: `${height / 2}px` }, { height: `${height}px` }]);
  }
}

/** El ancho va de la mitad al total. */
export class PaperMenuGrowWidthAnimation extends NeonAnimationElement {
  /** Prepara la animación y devuelve su efecto. */
  configure(config: AnimationConfig) {
    if (!config.node) return null;
    const { width } = sizeOf(config.node);
    return this.keyframes(config, [{ width: `${width / 2}px` }, { width: `${width}px` }]);
  }
}

/** El ancho pierde un veinteavo. */
export class PaperMenuShrinkWidthAnimation extends NeonAnimationElement {
  /** Prepara la animación y devuelve su efecto. */
  configure(config: AnimationConfig) {
    if (!config.node) return null;
    const { width } = sizeOf(config.node);
    return this.keyframes(config, [{ width: `${width}px` }, { width: `${width - width / 20}px` }]);
  }
}

/** El alto baja a la mitad mientras el contenido sube. */
export class PaperMenuShrinkHeightAnimation extends NeonAnimationElement {
  /** Prepara la animación y devuelve su efecto. */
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
