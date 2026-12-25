/**
 * `iron-collapse` sobre Lit: un bloque que se pliega y despliega.
 *
 * Comportamiento y estilos tomados de `@polymer/iron-collapse` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html, type PropertyDeclarations } from 'lit';
import { IronResizableMixin, type IronResizable } from '../iron-resizable-behavior/iron-resizable-behavior.js';

const OPENED = 'iron-collapse-opened';
const CLOSED = 'iron-collapse-closed';

let nextId = 0;

/**
 * Un bloque que se pliega y se despliega. Lo que se mueve es su alto máximo, o
 * su ancho: el relleno, el margen y el borde van en un elemento de dentro.
 *
 * Eventos: `opened-changed` (se abre o se cierra; `detail.value`),
 * `transitioning-changed` (empieza o termina el movimiento; `detail.value`) e
 * `iron-resize` (ha terminado de cambiar de tamaño).
 *
 * Variables: `--iron-collapse-transition-duration` (cuánto dura el movimiento).
 *
 * @slot - Lo que se pliega.
 */
export class IronCollapse extends IronResizableMixin(LitElement) implements IronResizable {
  static override styles = css`
    :host {
      display: block;
      transition-duration: var(--iron-collapse-transition-duration, 300ms);
      overflow: visible;
    }

    :host(.iron-collapse-closed),
    :host([hidden]) {
      display: none !important;
    }

    :host(:not(.iron-collapse-opened)) {
      overflow: hidden;
    }

    @media (prefers-reduced-motion: reduce) {
      :host {
        transition-duration: 0s !important;
      }
    }
  `;

  static override properties: PropertyDeclarations = {
    horizontal: { type: Boolean, reflect: true, noAccessor: true },
    opened: { type: Boolean, reflect: true, noAccessor: true },
    noAnimation: { type: Boolean, attribute: 'no-animation' },
    trigger: { type: String },
  };

  /** Se abre y se cierra de golpe. */
  declare noAnimation: boolean;
  /** El `id` de lo que lo abre y lo cierra al pulsarlo. Le pone `aria-controls` y `aria-expanded`. */
  declare trigger: string | undefined;

  private _horizontal = false;
  private _opened = false;
  private _transitioning = false;
  private _ready = false;
  /** Tamaño al que va: vacío es el natural. */
  private _desired: string | null = null;
  private _triggered: Element | null = null;
  private _triggerRoot: Document | ShadowRoot | null = null;
  /** Lo que lo abre puede llegar después, o cambiarse por otro. */
  private readonly _triggers = new MutationObserver(() => this._findTrigger() !== this._triggered && this._applyTrigger());

  constructor() {
    super();
    this.noAnimation = false;
    this.addEventListener('transitionend', this._onTransitionEnd);
    this.addEventListener('transitioncancel', this._onTransitionEnd);
  }

  /** Está desplegado. */
  get opened(): boolean {
    return this._opened;
  }

  set opened(value: boolean) {
    const next = Boolean(value);
    if (next === this._opened) return;
    this._opened = next;
    this.requestUpdate('opened', !next);
    if (this._ready) this._apply(true);
    this._announce('opened-changed', next);
    // Si la página lo hizo enfocable, al abrirse recibe el foco, como antes.
    if (next && this._ready) this.focus();
  }

  /** Se pliega a lo ancho. */
  get horizontal(): boolean {
    return this._horizontal;
  }

  set horizontal(value: boolean) {
    const next = Boolean(value);
    if (next === this._horizontal) return;
    this._horizontal = next;
    this.requestUpdate('horizontal', !next);
    if (!this._ready) return;
    this.style.maxWidth = '';
    this.style.maxHeight = '';
    this._desired = null;
    this._apply(false);
  }

  /** Se está moviendo. */
  get transitioning(): boolean {
    return this._transitioning;
  }

  /** Por dónde se pliega. */
  get dimension(): 'height' | 'width' {
    return this.horizontal ? 'width' : 'height';
  }

  /** Lo abre si está cerrado, y al revés. */
  toggle(): void {
    this.opened = !this.opened;
  }

  /** Lo abre. */
  show(): void {
    this.opened = true;
  }

  /** Lo cierra. */
  hide(): void {
    this.opened = false;
  }

  /** Lo lleva a otro tamaño: `80px`, por ejemplo. `auto` es el natural. */
  updateSize(size: string, animated?: boolean): void {
    let target = size === 'auto' ? '' : size;
    let animate = Boolean(animated) && !this.noAnimation && this.isConnected && this._desired !== target;
    this._desired = target;
    this._setTransition(false);
    // Sin caja no habrá transición que terminar.
    if (animate && !this.parentElement?.getClientRects().length && !this.getClientRects().length) animate = false;
    if (animate) {
      const start = this._measure();
      if (target === '') {
        this.style[this._max] = '';
        target = this._measure();
      }
      this.style[this._max] = start;
      // Sin forzar el cálculo no habría desde dónde animar.
      void this.offsetHeight;
      this._setTransition(true);
      // Con duración cero tampoco llegaría `transitionend`.
      const lasts = getComputedStyle(this).transitionDuration.split(',').some((one) => parseFloat(one) > 0);
      animate = lasts && target !== start;
    }
    this.style[this._max] = target;
    if (!animate) this._finish();
  }

  /** Mientras se anima no se avisa en cada cuadro, solo al terminar. */
  override observesOwnResize(): boolean {
    return !this._transitioning;
  }

  override connectedCallback(): void {
    if (!this.hasAttribute('role')) this.setAttribute('role', 'group');
    super.connectedCallback();
    if (!this._ready) {
      this._ready = true;
      this._apply(false);
    }
    this._watchTrigger(true);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._watchTrigger(false);
    if (this._transitioning) this._finish();
  }

  protected override updated(changed: Map<PropertyKey, unknown>): void {
    if (!changed.has('trigger')) return;
    this._watchTriggers();
    this._applyTrigger();
  }

  override render() {
    return html`<slot></slot>`;
  }

  private get _max(): 'maxHeight' | 'maxWidth' {
    return this.horizontal ? 'maxWidth' : 'maxHeight';
  }

  private _apply(animated: boolean): void {
    this.setAttribute('aria-hidden', String(!this.opened));
    this.style.transitionProperty = this.horizontal ? 'max-width' : 'max-height';
    if (animated) this._setTransitioning(true);
    this.classList.remove(OPENED, CLOSED);
    this.updateSize(this.opened ? 'auto' : '0px', animated);
    this._applyTrigger();
  }

  private _measure(): string {
    return `${this.horizontal ? this.offsetWidth : this.offsetHeight}px`;
  }

  private _setTransition(enabled: boolean): void {
    this.style.transitionDuration = enabled && !this.noAnimation ? '' : '0s';
  }

  private _finish(): void {
    this.style[this._max] = this._desired ?? '';
    this.classList.toggle(CLOSED, !this.opened);
    this.classList.toggle(OPENED, this.opened);
    this._setTransition(false);
    const was = this._transitioning;
    this._setTransitioning(false);
    if (was || this.hasUpdated) this.notifyResize();
  }

  private _setTransitioning(value: boolean): void {
    if (value === this._transitioning) return;
    this._transitioning = value;
    this._announce('transitioning-changed', value);
  }

  private readonly _onTransitionEnd = (event: Event): void => {
    if (event.composedPath()[0] !== this || !this._transitioning) return;
    const property = (event as TransitionEvent).propertyName;
    if (property !== (this.horizontal ? 'max-width' : 'max-height')) return;
    // Una transición cortada por otra en sentido contrario no termina esta.
    if (event.type === 'transitioncancel' && this.getAnimations().length) return;
    this._finish();
  };

  /* ---------------------------------------------------------- `trigger` */

  private _watchTrigger(on: boolean): void {
    const root = this.getRootNode() as Document | ShadowRoot;
    if (on) {
      root.addEventListener('click', this._onTriggerClick);
      void Promise.resolve().then(() => this._applyTrigger());
    } else {
      this._triggerRoot?.removeEventListener('click', this._onTriggerClick);
    }
    this._triggerRoot = on ? root : null;
    this._watchTriggers();
  }

  private _watchTriggers(): void {
    this._triggers.disconnect();
    if (this.trigger && this._triggerRoot) this._triggers.observe(this._triggerRoot, { childList: true, subtree: true, attributes: true, attributeFilter: ['id'] });
  }

  private _findTrigger(): Element | null {
    return (this.trigger && this._triggerRoot?.getElementById(this.trigger)) || null;
  }

  private readonly _onTriggerClick = (event: Event): void => {
    if (!this.trigger || event.defaultPrevented) return;
    const isTrigger = (node: EventTarget) =>
      node instanceof Element && node.id === this.trigger && node.getRootNode() === this._triggerRoot;
    if (event.composedPath().some(isTrigger)) this.toggle();
  };

  private _applyTrigger(): void {
    const next = this._findTrigger();
    if (this._triggered && this._triggered !== next) {
      this._triggered.removeAttribute('aria-expanded');
      this._triggered.removeAttribute('aria-controls');
    }
    this._triggered = next;
    if (!next) return;
    this.id ||= `iron-collapse-${++nextId}`;
    next.setAttribute('aria-controls', this.id);
    next.setAttribute('aria-expanded', String(this.opened));
  }

  private _announce(type: string, value: unknown): void {
    this.dispatchEvent(new CustomEvent(type, { detail: { value } }));
  }
}

if (!customElements.get('iron-collapse')) customElements.define('iron-collapse', IronCollapse);

declare global {
  interface HTMLElementTagNameMap {
    'iron-collapse': IronCollapse;
  }
}
