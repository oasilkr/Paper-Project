/**
 * Base de los elementos que declaran sus animaciones.
 *
 * Comportamiento tomado de `@polymer/neon-animation` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, type PropertyDeclarations } from 'lit';
import type { AnimationConfig, AnimationSource, SharedElementOwner } from './neon-animation-behavior.js';

/**
 * Reúne las configuraciones de un tipo (`entry`, `exit`, `open`…), siguiendo
 * las que remiten a otro elemento y fundiendo las que comparten `id`.
 */
export function getAnimationConfig(source: AnimationSource, type?: string): AnimationConfig[] {
  const merged = new Map<string, AnimationConfig>();
  const all: AnimationConfig[] = [];
  const collect = (from: AnimationSource, wanted?: string) => {
    const root = from.animationConfig;
    if (!root) return;
    const chosen = wanted ? (root as Record<string, unknown>)[wanted] : root;
    for (const config of (Array.isArray(chosen) ? chosen : [chosen]) as (AnimationConfig | undefined)[]) {
      if (!config) continue;
      if (config.animatable) collect(config.animatable, config.type ?? wanted);
      else if (!config.id) all.push(config);
      else {
        const known = merged.get(config.id);
        if (!known) merged.set(config.id, config);
        else merged.set(config.id, { ...known, ...config, isClone: true });
      }
    }
  };
  collect(source, type);
  return [...all, ...merged.values()];
}

/** Base de lo que dice con qué animaciones entra y sale. */
export abstract class NeonAnimatableElement extends LitElement implements AnimationSource, SharedElementOwner {
  static override properties: PropertyDeclarations = {
    animationConfig: { attribute: false },
    sharedElements: { attribute: false },
    entryAnimation: { type: String, attribute: 'entry-animation', noAccessor: true },
    exitAnimation: { type: String, attribute: 'exit-animation', noAccessor: true },
  };

  /** Sus animaciones, por momento: `{ entry: […], exit: […] }`. Cada una, con `name`, `node` y `timing`. */
  declare animationConfig: AnimationSource['animationConfig'];
  /** Lo que tiene en común con otra página, con un nombre: `{ foto: elemento }`. Lo usa `hero-animation`. */
  declare sharedElements: Record<string, HTMLElement> | undefined;
  private _entry: string | undefined;
  private _exit: string | undefined;

  constructor() {
    super();
    this.sharedElements = {};
  }

  /** La animación con que entra, por su etiqueta: `fade-in-animation`. */
  get entryAnimation(): string | undefined {
    return this._entry;
  }

  set entryAnimation(name: string | undefined) {
    this._entry = name;
    this._setNamed('entry', name);
  }

  /** La animación con que sale, por su etiqueta. */
  get exitAnimation(): string | undefined {
    return this._exit;
  }

  set exitAnimation(name: string | undefined) {
    this._exit = name;
    this._setNamed('exit', name);
  }

  /** Las animaciones de un momento, como `entry`, con las de otros a los que remitan. */
  getAnimationConfig(type?: string): AnimationConfig[] {
    return getAnimationConfig(this, type);
  }

  private _setNamed(type: string, name: string | undefined): void {
    const config = { ...(this.animationConfig as Record<string, AnimationConfig[]> | undefined) };
    if (name) config[type] = [{ name, node: this }];
    else delete config[type];
    this.animationConfig = config;
  }
}
