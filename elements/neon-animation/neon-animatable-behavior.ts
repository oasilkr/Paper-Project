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

/**
 * Atributos: `entry-animation`, `exit-animation`. Propiedades: `animationConfig`
 * y `sharedElements` (para las animaciones entre dos páginas).
 */
export abstract class NeonAnimatableElement extends LitElement implements AnimationSource, SharedElementOwner {
  static override properties: PropertyDeclarations = {
    animationConfig: { attribute: false },
    sharedElements: { attribute: false },
    entryAnimation: { type: String, attribute: 'entry-animation', noAccessor: true },
    exitAnimation: { type: String, attribute: 'exit-animation', noAccessor: true },
  };

  declare animationConfig: AnimationSource['animationConfig'];
  declare sharedElements: Record<string, HTMLElement> | undefined;
  private _entry: string | undefined;
  private _exit: string | undefined;

  constructor() {
    super();
    this.sharedElements = {};
  }

  get entryAnimation(): string | undefined {
    return this._entry;
  }

  set entryAnimation(name: string | undefined) {
    this._entry = name;
    this._setNamed('entry', name);
  }

  get exitAnimation(): string | undefined {
    return this._exit;
  }

  set exitAnimation(name: string | undefined) {
    this._exit = name;
    this._setNamed('exit', name);
  }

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
