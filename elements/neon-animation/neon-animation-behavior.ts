/**
 * Base de las animaciones: cada una es un elemento sin vista que produce efectos.
 *
 * Comportamiento tomado de `@polymer/neon-animation` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
export interface AnimationConfig {
  /** Etiqueta del elemento de animación. */
  name?: string;
  node?: HTMLElement | undefined;
  timing?: OptionalEffectTiming;
  /** Las configuraciones con el mismo `id` se funden en una. */
  id?: string;
  /** Toma la configuración de otro elemento animable. */
  animatable?: AnimationSource;
  type?: string | undefined;
  /** `cascaded-animation`: nodos, animación de cada uno y retardo entre ellos. */
  nodes?: HTMLElement[];
  animation?: string;
  nodeDelay?: number;
  /** Elementos compartidos entre dos páginas. */
  fromPage?: SharedElementOwner | null;
  toPage?: SharedElementOwner | null;
  gesture?: { x: number; y: number };
  axis?: 'x' | 'y';
  transformOrigin?: string;
  transformFrom?: string;
  transformTo?: string;
  isClone?: boolean;
}

export type AnimationConfigMap = Record<string, AnimationConfig | AnimationConfig[]>;

export interface AnimationSource {
  animationConfig?: AnimationConfig | AnimationConfig[] | AnimationConfigMap | undefined;
}

export interface SharedElementOwner {
  sharedElements?: Record<string, HTMLElement> | undefined;
}

export type NeonEffect = KeyframeEffect | KeyframeEffect[] | null;

/** Sin página (al importarlo en un servidor) no hay `HTMLElement`: basta con que el módulo cargue. */
const Base = globalThis.HTMLElement ?? (class {} as typeof HTMLElement);

/**
 * `configure(config)` devuelve el efecto; `complete(config)` deshace lo que se
 * haya tocado en el nodo. Duración 500 ms, `cubic-bezier(0.4, 0, 0.2, 1)` y
 * `fill: both` si la configuración no dice otra cosa.
 */
export abstract class NeonAnimationElement extends Base {
  /** Dice que es una animación de esta familia. */
  readonly isNeonAnimation = true;
  /** Duración, curva y relleno, si la configuración no dice otros. */
  animationTiming: OptionalEffectTiming = { duration: 500, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'both' };

  /** Prepara la animación y devuelve su efecto. */
  abstract configure(config: AnimationConfig): NeonEffect;

  /** Quita lo que dejara puesto al terminar. */
  complete(_config: AnimationConfig): void {}

  /** Sus tiempos, con los que traiga la configuración. */
  timingFromConfig(config: AnimationConfig): OptionalEffectTiming {
    Object.assign(this.animationTiming, config.timing);
    return { ...this.animationTiming };
  }

  /** Efecto sobre `config.node`; `origin` es el `transform-origin` por omisión. */
  protected keyframes(config: AnimationConfig, frames: Keyframe[], origin?: string): KeyframeEffect | null {
    const node = config.node;
    if (!node) return null;
    const transformOrigin = config.transformOrigin ?? origin;
    if (transformOrigin) node.style.transformOrigin = transformOrigin;
    return new KeyframeEffect(node, frames, this.timingFromConfig(config));
  }
}

export function defineNeonAnimation(name: string, type: CustomElementConstructor): void {
  if (typeof customElements !== 'undefined' && !customElements.get(name)) customElements.define(name, type);
}
