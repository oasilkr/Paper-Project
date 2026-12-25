/**
 * `iron-scroll-target-behavior` sobre Lit: un elemento reacciona al
 * desplazamiento de otro, o de la página.
 *
 * Comportamiento tomado de `@polymer/iron-scroll-target-behavior` 3.x.
 * Valores originales: Copyright (c) 2016 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import type { LitElement, PropertyDeclarations } from 'lit';
import { IdWatch } from '../iron-behaviors/element-link.js';

/** Lo que ofrece quien usa el comportamiento. */
export interface IronScrollTarget {
  /**
   * Lo que se desplaza. Atributo `scroll-target`: el `id` de un elemento o
   * `document`; la propiedad admite también el elemento.
   */
  get scrollTarget(): HTMLElement | null;
  set scrollTarget(value: HTMLElement | string | null | undefined);
  /** Pone o quita la escucha. */
  toggleScrollListener(yes: boolean): void;
  /** Vuelve a buscar el destino, por si cambió la página. */
  refreshScrollTarget(): void;
  /** Lleva el destino a una posición; lo que no se diga se queda como está. */
  scroll(options?: ScrollToOptions): void;
  scroll(left: number, top: number): void;
  /** Se redefine: llega con cada desplazamiento del destino. */
  _scrollHandler(event: Event): void;
  /** Destino cuando no se indica ninguno: la página. */
  readonly _defaultScrollTarget: HTMLElement | null;
  _scrollTop: number;
  _scrollLeft: number;
  readonly _scrollTargetWidth: number;
  readonly _scrollTargetHeight: number;
}

type Constructor<T> = abstract new (...args: any[]) => T;

/**
 * Añade el comportamiento a un elemento. Escucha solo mientras está en la
 * página.
 */
export function IronScrollTargetMixin<T extends Constructor<LitElement>>(Base: T): T & Constructor<IronScrollTarget> {
  const Parent = Base as unknown as typeof LitElement;

  class ScrollTarget extends Parent implements IronScrollTarget {
    static override properties: PropertyDeclarations = {
      scrollTarget: { type: String, attribute: 'scroll-target', noAccessor: true },
    };

    /** Lo indicado: un elemento, un `id`, `document` o nada. */
    _scrollChoice: HTMLElement | string | undefined;
    /** Dónde está puesta la escucha. */
    _scrollListening: EventTarget | null = null;
    _scrollEnabled = true;
    /** El elemento señalado por su `id` puede llegar después, o cambiarse por otro. */
    readonly _scrollNamed = new IdWatch(this, () => this._listenToTarget());

    get scrollTarget(): HTMLElement | null {
      const choice = this._scrollChoice;
      if (choice === undefined || choice === '') return this._defaultScrollTarget;
      if (typeof choice !== 'string') return choice;
      if (choice === 'document') return this._pageScroller;
      const root = this.getRootNode() as Document | ShadowRoot;
      return root.getElementById?.(choice) ?? this.ownerDocument.getElementById(choice);
    }

    set scrollTarget(value: HTMLElement | string | null | undefined) {
      const old = this._scrollChoice;
      this._scrollChoice = value ?? undefined;
      if (this.isConnected) this.refreshScrollTarget();
      this.requestUpdate('scrollTarget', old);
    }

    get _defaultScrollTarget(): HTMLElement | null {
      return this._pageScroller;
    }

    get _pageScroller(): HTMLElement {
      return this.ownerDocument.documentElement;
    }

    override connectedCallback(): void {
      super.connectedCallback();
      this.refreshScrollTarget();
    }

    override disconnectedCallback(): void {
      super.disconnectedCallback();
      this._scrollNamed.stop();
      this._listenScroll(null);
    }

    toggleScrollListener(yes: boolean): void {
      this._scrollEnabled = yes;
      this.refreshScrollTarget();
    }

    refreshScrollTarget(): void {
      const choice = this._scrollChoice;
      this._scrollNamed.watch([typeof choice === 'string' && choice !== 'document' ? choice : null]);
      this._listenToTarget();
    }

    _listenToTarget(): void {
      const target = this.isConnected && this._scrollEnabled ? this.scrollTarget : null;
      // El desplazamiento de la página se anuncia en la ventana.
      this._listenScroll(target === this._pageScroller ? window : target);
    }

    _listenScroll(target: EventTarget | null): void {
      if (target === this._scrollListening) return;
      this._scrollListening?.removeEventListener('scroll', this._onTargetScroll);
      this._scrollListening = target;
      target?.addEventListener('scroll', this._onTargetScroll, { passive: true });
    }

    readonly _onTargetScroll = (event: Event): void => this._scrollHandler(event);

    _scrollHandler(_event: Event): void {}

    get _scrollTop(): number {
      return this.scrollTarget?.scrollTop ?? 0;
    }

    set _scrollTop(top: number) {
      this.scroll({ top });
    }

    get _scrollLeft(): number {
      return this.scrollTarget?.scrollLeft ?? 0;
    }

    set _scrollLeft(left: number) {
      this.scroll({ left });
    }

    get _scrollTargetWidth(): number {
      const target = this.scrollTarget;
      if (!target) return 0;
      return target === this._pageScroller ? window.innerWidth : target.offsetWidth;
    }

    get _scrollTargetHeight(): number {
      const target = this.scrollTarget;
      if (!target) return 0;
      return target === this._pageScroller ? window.innerHeight : target.offsetHeight;
    }

    override scroll(first?: ScrollToOptions | number, top?: number): void {
      const options: ScrollToOptions =
        typeof first === 'object' ? first : { ...(first !== undefined && { left: first }), ...(top !== undefined && { top }) };
      const target = this.scrollTarget;
      if (!target) return;
      if (target === this._pageScroller) window.scrollTo(options);
      else target.scrollTo(options);
    }
  }

  return ScrollTarget as unknown as T & Constructor<IronScrollTarget>;
}
