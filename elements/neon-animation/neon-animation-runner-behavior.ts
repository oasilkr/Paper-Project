/**
 * Reproduce configuraciones de animación sobre Web Animations.
 *
 * Comportamiento tomado de `@polymer/neon-animation` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { reducedMotion } from '../iron-behaviors/reduced-motion.js';
import type { AnimationConfig, NeonAnimationElement } from './neon-animation-behavior.js';

interface Entry {
  element: NeonAnimationElement;
  config: AnimationConfig;
  animations: Animation[];
}

/** Lo que cambia poco a poco sin que nada se mueva, y cómo se cuenta un fotograma. */
const FADES = /^(opacity|color|.+Color)$/;
const TIMING = /^(offset|easing|composite)$/;

/** Deja en el efecto solo colores y opacidad; `false` si no le queda nada. */
function keepStill(effect: KeyframeEffect): boolean {
  const frames = effect.getKeyframes().map((frame) => Object.entries(frame).filter(([name]) => FADES.test(name) || TIMING.test(name)));
  effect.setKeyframes(frames.map((frame) => Object.fromEntries(frame)) as Keyframe[]);
  return frames.some((frame) => frame.some(([name]) => FADES.test(name)));
}

/**
 * Cuando terminan todas las animaciones de un tipo, `host` emite
 * `neon-animation-finish` (no burbujea; `detail` es el dato pasado a `play`).
 *
 * Si el sistema pide menos movimiento, de cada animación quedan los fundidos: lo
 * que se desliza, crece o encoge va de golpe.
 */
export class NeonAnimationRunner {
  private readonly _host: EventTarget;
  private readonly _active = new Map<string, Entry[]>();

  constructor(host: EventTarget) {
    this._host = host;
  }

  /** `true` mientras quede alguna animación en marcha. */
  get running(): boolean {
    return this._active.size > 0;
  }

  /** Pone en marcha las animaciones de un momento, y corta las que hubiera de ese mismo. */
  play(type: string, configs: AnimationConfig[], detail?: unknown): void {
    const previous = this._active.get(type);
    if (previous) {
      this._complete(previous);
      this._active.delete(type);
    }
    const entries = configs.map((config) => this._start(config)).filter((entry) => entry !== null);
    const animations = entries.flatMap((entry) => entry.animations);
    if (!animations.length) {
      this._complete(entries);
      this._finish(detail);
      return;
    }
    this._active.set(type, entries);
    for (const animation of animations) {
      animation.onfinish = () => {
        if (this._active.get(type) !== entries || animations.some((one) => one.playState !== 'finished')) return;
        this._active.delete(type);
        this._complete(entries);
        this._finish(detail);
      };
    }
  }

  /** Las corta todas y deja los nodos en su sitio. No avisa. */
  cancel(): void {
    const active = [...this._active.values()].flat();
    this._active.clear();
    this._complete(active);
  }

  private _start(config: AnimationConfig): Entry | null {
    const element = document.createElement(config.name ?? '') as NeonAnimationElement;
    if (!element.isNeonAnimation) {
      console.warn(`neon-animation: no se encontró "${config.name}".`);
      return null;
    }
    const result = element.configure(config);
    const configured = Array.isArray(result) ? result : result ? [result] : [];
    const effects = reducedMotion() ? configured.filter(keepStill) : configured;
    const animations = effects.map((effect) => new Animation(effect, document.timeline));
    for (const animation of animations) animation.play();
    return { element, config, animations };
  }

  private _complete(entries: Entry[]): void {
    for (const entry of entries) entry.element.complete(entry.config);
    for (const entry of entries) {
      for (const animation of entry.animations) animation.cancel();
    }
  }

  private _finish(detail: unknown): void {
    this._host.dispatchEvent(new CustomEvent('neon-animation-finish', { detail }));
  }
}
