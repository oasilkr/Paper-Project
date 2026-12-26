/**
 * `app-scroll-effects-behavior` sobre Lit: efectos que siguen el
 * desplazamiento (`effects`), para `app-header` y `app-box`.
 *
 * Comportamiento tomado de `@polymer/app-layout` 3.x.
 * Valores originales: Copyright (c) 2016 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import type { LitElement, PropertyDeclarations, PropertyValues } from 'lit';
import { notify } from '../iron-behaviors/element-link.js';
import { IronScrollTargetMixin, type IronScrollTarget } from '../iron-scroll-target-behavior/iron-scroll-target-behavior.js';
import { scrollEffects, type ScrollEffect } from './helpers.js';

/** Un efecto preparado para un elemento. */
export interface BoundEffect {
  setUp(): void | boolean;
  run(progress: number, y: number): void;
  tearDown(): void;
}

/** Lo que ofrece quien usa el comportamiento. */
export interface AppScrollEffects extends IronScrollTarget {
  /** Los efectos, separados por espacios, como `waterfall blend-background`. */
  effects: string;
  /** Los ajustes de cada efecto, en JSON: `{"parallax-background": {"scalar": 0.5}}`. */
  effectsConfig: Record<string, Record<string, unknown>>;
  /** No reacciona al desplazamiento. */
  disabled: boolean;
  /** Cuántos píxeles hay que bajar para que `threshold-triggered` se ponga. Con 0, nunca. */
  threshold: number;
  /** Se ha bajado más de `threshold`. */
  readonly thresholdTriggered: boolean;
  /** Prepara un efecto para usarlo a mano: `createEffect('waterfall').run(1, 0)`. */
  createEffect(name: string, config?: Record<string, unknown>): BoundEffect;
  /** Se redefine: llega con cada desplazamiento. */
  _updateScrollState(scrollTop: number, forceUpdate?: boolean): void;
  /** Si se ve ahora mismo. */
  isOnScreen(): boolean;
  /** Si hay contenido por debajo. */
  isContentBelow(): boolean;
  /** Las piezas que tocan los efectos: `background`, `backgroundFrontLayer`, `mainTitle`… */
  _getDOMRef(id: string): HTMLElement | null | undefined;
  /** `transform` de `node` (el propio elemento si no se indica). */
  transform(value: string, node?: HTMLElement): void;
  /** Desplaza `node` (el propio elemento si no se indica). */
  translate3d(x: string | number, y: string | number, z: string | number, node?: HTMLElement): void;
  readonly _clampedScrollTop: number;
  /** Los efectos preparados que corren con cada desplazamiento. */
  _effectsRunFn: Array<(progress: number, y: number) => void>;
  _setUpEffect(): void;
  _runEffects(progress: number, y: number): void;
  _scrollStateChanged(): void;
  _layoutIfDirty(): number;
}

type Constructor<T> = abstract new (...args: any[]) => T;

/**
 * Añade el comportamiento a un elemento de Lit.
 *
 * Eventos: `threshold-triggered-changed` (se ha pasado de `threshold`, o se ha
 * vuelto; `detail.value`, no burbujea).
 */
export function AppScrollEffectsMixin<T extends Constructor<LitElement>>(Base: T): T & Constructor<AppScrollEffects> {
  const Parent = IronScrollTargetMixin(Base) as unknown as typeof LitElement & Constructor<IronScrollTarget>;
  class ScrollEffects extends Parent implements AppScrollEffects {
    static override properties: PropertyDeclarations = {
      ...(Parent as unknown as { properties?: PropertyDeclarations }).properties,
      effects: { type: String },
      effectsConfig: { type: Object, attribute: 'effects-config' },
      disabled: { type: Boolean, reflect: true },
      threshold: { type: Number },
    };

    declare effects: string;
    declare effectsConfig: Record<string, Record<string, unknown>>;
    declare disabled: boolean;
    declare threshold: number;

    _effects: BoundEffect[] = [];
    _effectsRunFn: Array<(progress: number, y: number) => void> = [];
    _thresholdTriggered = false;

    constructor(...args: any[]) {
      super(...(args as []));
      this.effects = '';
      this.effectsConfig = {};
      this.disabled = false;
      this.threshold = 0;
    }

    get thresholdTriggered(): boolean {
      return this._thresholdTriggered;
    }

    get _clampedScrollTop(): number {
      return Math.max(0, this._scrollTop);
    }

    override connectedCallback(): void {
      super.connectedCallback();
      if (this.hasUpdated) this._effectsChanged();
      this._scrollStateChanged();
    }

    override disconnectedCallback(): void {
      super.disconnectedCallback();
      this._tearDownEffects();
    }

    protected override updated(changed: PropertyValues): void {
      super.updated(changed);
      if (changed.has('effects') || changed.has('effectsConfig')) this._effectsChanged();
    }

    _updateScrollState(_scrollTop: number, _forceUpdate?: boolean): void {}

    isOnScreen(): boolean {
      return false;
    }

    isContentBelow(): boolean {
      return false;
    }

    _getDOMRef(id: string): HTMLElement | null | undefined {
      console.warn('_getDOMRef', `\`${id}\` no existe`);
      return undefined;
    }

    transform(value: string, node: HTMLElement = this): void {
      node.style.transform = value;
    }

    translate3d(x: string | number, y: string | number, z: string | number, node: HTMLElement = this): void {
      this.transform(`translate3d(${x}, ${y}, ${z})`, node);
    }

    createEffect(name: string, config?: Record<string, unknown>): BoundEffect {
      const effect = scrollEffects[name];
      if (!effect) throw new ReferenceError(undefinedMessage(name));
      const bound = this._boundEffect(effect, config ?? {});
      bound.setUp();
      return bound;
    }

    _effectsChanged(): void {
      this._tearDownEffects();
      if (!this.effects || !this.isConnected) return;
      for (const name of this.effects.split(' ')) {
        if (!name) continue;
        const effect = scrollEffects[name];
        if (effect) this._effects.push(this._boundEffect(effect, this.effectsConfig?.[name] ?? {}));
        else console.warn(undefinedMessage(name));
      }
      this._setUpEffect();
    }

    _layoutIfDirty(): number {
      return this.offsetWidth;
    }

    _boundEffect(effect: ScrollEffect, config: Record<string, unknown>): BoundEffect {
      const startsAt = parseFloat(String(config['startsAt'] ?? 0));
      const endsAt = parseFloat(String(config['endsAt'] ?? 1));
      const span = endsAt - startsAt;
      const run = effect.run;
      return {
        setUp: () => effect.setUp?.call(this, config),
        run: run
          ? startsAt === 0 && endsAt === 1
            ? (progress, y) => run.call(this, progress, y)
            : (progress, y) => run.call(this, Math.max(0, (progress - startsAt) / span), y)
          : () => {},
        tearDown: () => effect.tearDown?.call(this),
      };
    }

    _setUpEffect(): void {
      if (!this.isConnected) return;
      this._effectsRunFn = [];
      for (const effect of this._effects) if (effect.setUp() !== false) this._effectsRunFn.push(effect.run);
    }

    _tearDownEffects(): void {
      for (const effect of this._effects) effect.tearDown();
      this._effectsRunFn = [];
      this._effects = [];
    }

    _runEffects(progress: number, y: number): void {
      for (const run of this._effectsRunFn) run(progress, y);
    }

    override _scrollHandler(): void {
      this._scrollStateChanged();
    }

    _scrollStateChanged(): void {
      if (this.disabled) return;
      const scrollTop = this._clampedScrollTop;
      this._updateScrollState(scrollTop);
      if (this.threshold > 0) this._setThresholdTriggered(scrollTop >= this.threshold);
    }

    _setThresholdTriggered(value: boolean): void {
      if (value === this._thresholdTriggered) return;
      this._thresholdTriggered = value;
      this.toggleAttribute('threshold-triggered', value);
      notify(this, 'threshold-triggered-changed', value);
    }
  }
  return ScrollEffects as unknown as T & Constructor<AppScrollEffects>;
}

function undefinedMessage(name: string): string {
  return `El efecto \`${name}\` no existe. ¿Falta importar app-layout/app-scroll-effects.js?`;
}
