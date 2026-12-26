/**
 * Base de las animaciones entre elementos compartidos de dos páginas.
 *
 * Comportamiento tomado de `@polymer/neon-animation` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { NeonAnimationElement, type AnimationConfig } from './neon-animation-behavior.js';

export interface SharedPair {
  from: HTMLElement;
  to: HTMLElement;
}

/** Base de las animaciones que llevan un elemento de una página a la otra. */
export abstract class NeonSharedElementAnimationElement extends NeonAnimationElement {
  /** Los dos elementos que encontró: el de la página que sale y el de la que entra. */
  sharedElements: SharedPair | undefined;

  /** Busca `config.id` en `fromPage.sharedElements` y `toPage.sharedElements`. */
  findSharedElements(config: AnimationConfig): SharedPair | null {
    const { fromPage, toPage, id } = config;
    const from = id ? fromPage?.sharedElements?.[id] : undefined;
    const to = id ? toPage?.sharedElements?.[id] : undefined;
    if (!from || !to) {
      console.warn(`${this.localName}: no se encontraron los elementos compartidos "${id}".`);
      return null;
    }
    this.sharedElements = { from, to };
    return this.sharedElements;
  }
}
