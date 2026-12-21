/**
 * `app-drawer` sobre Lit: cajón lateral que entra deslizándose sobre una
 * capa oscura. Se abre con `opened` (o `open()`, `toggle()`), se cierra con
 * la capa, con Escape o arrastrándolo. `persistent` lo deja abierto sin
 * capa; `align` (`left`, `right`, `start`, `end`) elige el lado;
 * `swipe-open` deja un borde de 20px para abrirlo arrastrando.
 *
 * Mientras está abierto (sin `persistent`) la tecla Tab no sale de él y la
 * página no se desplaza. Evento `app-drawer-transitioned` al terminar de
 * abrir o cerrar.
 *
 * Añadidos propios: un elemento de la página con `drawer-toggle="id"` abre y
 * cierra el cajón de ese `id` al pulsarlo, sin script; y con
 * `close-on-activate` el cajón (sin `persistent`) se cierra cuando se elige
 * algo dentro (evento `iron-activate` de una lista o un selector).
 *
 * Variables: `--app-drawer-width` (256px), `--app-drawer-content-padding`
 * (120px 0), `--app-drawer-scrim-background`. La caja del contenido es
 * `::part(content-container)` (en el original, la mezcla
 * `--app-drawer-content-container`); la capa, `::part(scrim)`.
 *
 * Comportamiento y valores tomados de `@polymer/app-layout` 3.x.
 * Valores originales: Copyright (c) 2016 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { fromNestedPopup, fromOwnDrag } from '../iron-behaviors/composition.js';
import { notify } from '../iron-behaviors/element-link.js';

const enum DrawerState {
  INIT,
  OPENED,
  OPENED_PERSISTENT,
  CLOSED,
  TRACKING,
  FLINGING,
}

const MIN_FLING_THRESHOLD = 0.2;
const MIN_TRANSITION_VELOCITY = 1.2;
const FLING_TIMING_FUNCTION = 'cubic-bezier(0.667, 1, 0.667, 1)';
const FLING_INITIAL_SLOPE = 1.5;
/** Lo que hay que mover el puntero para empezar a arrastrar (como el gesto `track`). */
const TRACK_DISTANCE = 5;

const FOCUSABLE = [
  'a[href]:not([tabindex="-1"])',
  'area[href]:not([tabindex="-1"])',
  'input:not([disabled]):not([tabindex="-1"])',
  'select:not([disabled]):not([tabindex="-1"])',
  'textarea:not([disabled]):not([tabindex="-1"])',
  'button:not([disabled]):not([tabindex="-1"])',
  'iframe:not([tabindex="-1"])',
  '[tabindex]:not([tabindex="-1"])',
  '[contentEditable=true]:not([tabindex="-1"])',
].join(',');

/** Pulsaciones de `drawer-toggle` ya atendidas (por `app-drawer-layout`). */
export const handledToggles = new WeakSet<Event>();

interface Track {
  id: number;
  x: number;
  y: number;
  started: boolean;
  dx: number;
}

export class AppDrawer extends LitElement {
  /** Arrastrar dentro es suyo: quien lo contenga no se desliza con ese arrastre. */
  static readonly keepsOwnDrag: boolean = true;
  /* Declarado dentro de otra pieza, lo que pasa en él es suyo. */
  static readonly keepsOwnFocus: boolean = true;
  static readonly keepsOwnChoices: boolean = true;
  static readonly isPopup: boolean = true;

  static override properties: PropertyDeclarations = {
    opened: { type: Boolean, reflect: true, noAccessor: true },
    persistent: { type: Boolean, reflect: true },
    transitionDuration: { type: Number, attribute: 'transition-duration' },
    align: { type: String },
    swipeOpen: { type: Boolean, attribute: 'swipe-open', reflect: true },
    noFocusTrap: { type: Boolean, attribute: 'no-focus-trap' },
    disableSwipe: { type: Boolean, attribute: 'disable-swipe' },
    closeOnActivate: { type: Boolean, attribute: 'close-on-activate' },
  };

  static override styles = css`
    :host {
      position: fixed;
      top: -120px;
      right: 0;
      bottom: -120px;
      left: 0;
      visibility: hidden;
      transition-property: visibility;
      touch-action: pan-y;
    }
    :host([opened]) {
      visibility: visible;
    }
    :host([persistent]) {
      width: var(--app-drawer-width, 256px);
    }
    :host([persistent][position='left']) {
      right: auto;
    }
    :host([persistent][position='right']) {
      left: auto;
    }
    #contentContainer {
      position: absolute;
      top: 0;
      bottom: 0;
      left: 0;
      width: var(--app-drawer-width, 256px);
      padding: var(--app-drawer-content-padding, 120px 0);
      transition-property: transform;
      transform: translate3d(-100%, 0, 0);
      background-color: #fff;
    }
    #contentContainer[persistent] {
      width: 100%;
    }
    #contentContainer[position='right'] {
      right: 0;
      left: auto;
      transform: translate3d(100%, 0, 0);
    }
    #contentContainer[swipe-open]::after {
      position: fixed;
      top: 0;
      bottom: 0;
      left: 100%;
      visibility: visible;
      width: 20px;
      content: '';
    }
    #contentContainer[swipe-open][position='right']::after {
      right: 100%;
      left: auto;
    }
    #contentContainer[opened] {
      transform: translate3d(0, 0, 0);
    }
    #scrim {
      position: absolute;
      top: 0;
      right: 0;
      bottom: 0;
      left: 0;
      transition-property: opacity;
      transform: translateZ(0);
      opacity: 0;
      background: var(--app-drawer-scrim-background, rgba(0, 0, 0, 0.5));
    }
    #scrim.visible {
      opacity: 1;
    }
    :host([no-transition]) #contentContainer {
      transition-property: none;
    }
  `;

  /** Atributo `persistent`: se queda abierto sin capa (en `app-drawer-layout`, cuando hay sitio). */
  declare persistent: boolean;
  /** Milisegundos de la animación (200). */
  declare transitionDuration: number;
  /** `left` (por omisión), `right`, `start` o `end` (según la dirección del texto). */
  declare align: string;
  /** Deja un borde de 20px para abrirlo arrastrando. */
  declare swipeOpen: boolean;
  /** No retiene el foco al abrirse. */
  declare noFocusTrap: boolean;
  /** No se arrastra. */
  declare disableSwipe: boolean;
  /** Añadido propio: se cierra al elegir algo dentro. */
  declare closeOnActivate: boolean;

  _opened = false;
  _position = 'left';
  _drawerState = DrawerState.INIT;
  _translateOffset = 0;
  _trackDetails: Array<{ dx: number; timeStamp: number }> | null = null;
  _savedWidth: number | null = null;
  _firstTabStop: HTMLElement | null = null;
  _lastTabStop: HTMLElement | null = null;
  _resetTimer = 0;
  _track: Track | null = null;

  constructor() {
    super();
    this.persistent = false;
    this.transitionDuration = 200;
    this.align = 'left';
    this.swipeOpen = false;
    this.noFocusTrap = false;
    this.disableSwipe = false;
    this.closeOnActivate = false;
    this.addEventListener('keydown', this._tabKeydownHandler);
    this.addEventListener('iron-activate', this._onActivate);
    this.addEventListener('pointerdown', this._onPointerDown);
  }

  /** Atributo `opened`; evento `opened-changed`. */
  get opened(): boolean {
    return this._opened;
  }

  set opened(value: boolean) {
    const opened = Boolean(value);
    if (opened === this._opened) return;
    this._opened = opened;
    this.requestUpdate('opened', !opened);
    notify(this, 'opened-changed', opened);
  }

  /** Solo lectura: el lado donde queda, `left` o `right`. Atributo `position`. */
  get position(): string {
    return this._position;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    document.addEventListener('click', this._onDocumentClick);
    this._resetPosition();
    this._fireResetLayout();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    document.removeEventListener('click', this._onDocumentClick);
    document.removeEventListener('keydown', this._escKeydownHandler);
    this._endTrack();
    clearTimeout(this._resetTimer);
    if (this._drawerState === DrawerState.OPENED) document.body.style.overflow = '';
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (changed.has('align')) this._resetPosition();
  }

  protected override render() {
    return html`
      <div id="scrim" part="scrim" @click=${() => this.close()}></div>
      <div
        id="contentContainer"
        part="content-container"
        ?opened=${this.opened}
        ?persistent=${this.persistent}
        position=${this._position}
        ?swipe-open=${this.swipeOpen}
      >
        <slot></slot>
      </div>
    `;
  }

  protected override updated(changed: PropertyValues): void {
    if (changed.has('transitionDuration')) this._styleTransitionDuration(this.transitionDuration);
    if (changed.has('opened') || changed.has('persistent')) this._openedPersistentChanged();
  }

  open(): void {
    this.opened = true;
  }

  close(): void {
    this.opened = false;
  }

  toggle(): void {
    this.opened = !this.opened;
  }

  /** Ancho del cajón en px. */
  getWidth(): number {
    return this._savedWidth || (this._content?.offsetWidth ?? 0);
  }

  /** Avisa a `app-drawer-layout` (u otro) de que vuelva a colocarse. */
  resetLayout(): void {
    this._fireResetLayout();
  }

  get _content(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('#contentContainer') ?? null;
  }

  get _scrim(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('#scrim') ?? null;
  }

  _fireResetLayout(): void {
    this.dispatchEvent(new CustomEvent('app-reset-layout', { bubbles: true, composed: true }));
  }

  _isRTL(): boolean {
    return getComputedStyle(this).direction === 'rtl';
  }

  _resetPosition(): void {
    let position = this.align;
    if (position === 'start') position = this._isRTL() ? 'right' : 'left';
    else if (position === 'end') position = this._isRTL() ? 'left' : 'right';
    if (position === this._position && this.hasAttribute('position')) return;
    this._position = position;
    this.setAttribute('position', position);
    this.requestUpdate();
    if (this.isConnected) this._fireResetLayout();
  }

  readonly _onDocumentClick = (event: MouseEvent): void => {
    if (!this.id || handledToggles.has(event)) return;
    const toggle = event
      .composedPath()
      .find((node): node is Element => node instanceof Element && node.getAttribute('drawer-toggle') === this.id);
    if (toggle && !this.persistent) {
      handledToggles.add(event);
      this.toggle();
    }
  };

  readonly _onActivate = (event: Event): void => {
    if (!this.closeOnActivate || this.persistent) return;
    // Después de elegir, salvo que alguien lo impida.
    setTimeout(() => !event.defaultPrevented && this.close());
  };

  readonly _escKeydownHandler = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' || event.keyCode === 27) {
      event.preventDefault();
      this.close();
    }
  };

  /* Arrastre: con el puntero, como el gesto `track` del original. */

  readonly _onPointerDown = (event: PointerEvent): void => {
    if (this.persistent || this.disableSwipe || event.button !== 0 || this._track) return;
    // Un deslizador o un menú abierto dentro se arrastran solos.
    if (fromOwnDrag(event, this) || fromNestedPopup(event, this)) return;
    this._track = { id: event.pointerId, x: event.clientX, y: event.clientY, started: false, dx: 0 };
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
  };

  readonly _onPointerMove = (event: PointerEvent): void => {
    const track = this._track;
    if (!track || event.pointerId !== track.id) return;
    track.dx = event.clientX - track.x;
    if (!track.started) {
      if (Math.abs(track.dx) < TRACK_DISTANCE && Math.abs(event.clientY - track.y) < TRACK_DISTANCE) return;
      track.started = true;
      this._trackStart();
    }
    event.preventDefault();
    this._trackMove(track.dx);
  };

  readonly _onPointerUp = (event: PointerEvent): void => {
    const track = this._track;
    if (!track || event.pointerId !== track.id) return;
    this._endTrack();
    if (track.started) {
      // El clic que sigue a un arrastre no cierra con la capa.
      if (event.type === 'pointerup') this.addEventListener('click', stopClick, { capture: true, once: true });
      setTimeout(() => this.removeEventListener('click', stopClick, { capture: true }));
      this._trackEnd(track.dx);
    }
  };

  _endTrack(): void {
    this._track = null;
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
  }

  _trackStart(): void {
    this._drawerState = DrawerState.TRACKING;
    const rect = this._content!.getBoundingClientRect();
    this._savedWidth = rect.width;
    this._translateOffset = this._position === 'left' ? rect.left : rect.right - window.innerWidth;
    this._trackDetails = [];
    this._styleTransitionDuration(0);
    this.style.visibility = 'visible';
  }

  _trackMove(dx: number): void {
    this._translateDrawer(dx + this._translateOffset);
    this._trackDetails?.push({ dx, timeStamp: Date.now() });
  }

  _trackEnd(dx: number): void {
    const x = dx + this._translateOffset;
    const drawerWidth = this.getWidth();
    const isPositionLeft = this._position === 'left';
    const isInEndState = isPositionLeft ? x >= 0 || x <= -drawerWidth : x <= 0 || x >= drawerWidth;
    if (!isInEndState) {
      const details = this._trackDetails ?? [];
      this._trackDetails = null;
      this._flingDrawer(dx, details);
      if (this._drawerState === DrawerState.FLINGING) return;
    }
    // Si se soltó a más de la mitad, cambia de estado.
    const halfWidth = drawerWidth / 2;
    if (dx < -halfWidth) this.opened = this._position === 'right';
    else if (dx > halfWidth) this.opened = this._position === 'left';
    this._debounceReset(isInEndState ? 0 : this.transitionDuration);
    this._styleTransitionDuration(this.transitionDuration);
    this._resetDrawerTranslate();
    this.style.visibility = '';
  }

  _calculateVelocity(dx: number, details: Array<{ dx: number; timeStamp: number }>): number {
    const now = Date.now();
    const lowerBound = now - 100;
    let detail: { dx: number; timeStamp: number } | undefined;
    let min = 0;
    let max = details.length - 1;
    // El primer punto de los últimos 100ms.
    while (min <= max) {
      const mid = (min + max) >> 1;
      const one = details[mid]!;
      if (one.timeStamp >= lowerBound) {
        detail = one;
        max = mid - 1;
      } else min = mid + 1;
    }
    if (!detail) return 0;
    return (dx - detail.dx) / (now - detail.timeStamp || 1);
  }

  _flingDrawer(trackDx: number, details: Array<{ dx: number; timeStamp: number }>): void {
    let velocity = this._calculateVelocity(trackDx, details);
    if (Math.abs(velocity) < MIN_FLING_THRESHOLD) return;
    this._drawerState = DrawerState.FLINGING;
    const x = trackDx + this._translateOffset;
    const drawerWidth = this.getWidth();
    const isPositionLeft = this._position === 'left';
    const isVelocityPositive = velocity > 0;
    const isClosingLeft = !isVelocityPositive && isPositionLeft;
    const isClosingRight = isVelocityPositive && !isPositionLeft;
    const dx = isClosingLeft ? -(x + drawerWidth) : isClosingRight ? drawerWidth - x : -x;
    // Una velocidad mínima para que la animación no sea lenta.
    if (isVelocityPositive) {
      velocity = Math.max(velocity, MIN_TRANSITION_VELOCITY);
      this.opened = this._position === 'left';
    } else {
      velocity = Math.min(velocity, -MIN_TRANSITION_VELOCITY);
      this.opened = this._position === 'right';
    }
    const time = (FLING_INITIAL_SLOPE * dx) / velocity;
    this._styleTransitionDuration(time);
    this._styleTransitionTimingFunction(FLING_TIMING_FUNCTION);
    this._resetDrawerTranslate();
    this._debounceReset(time);
  }

  _styleTransitionDuration(duration: number): void {
    const value = `${duration}ms`;
    this.style.transitionDuration = value;
    if (this._content) this._content.style.transitionDuration = value;
    if (this._scrim) this._scrim.style.transitionDuration = value;
  }

  _styleTransitionTimingFunction(timing: string): void {
    if (this._content) this._content.style.transitionTimingFunction = timing;
    if (this._scrim) this._scrim.style.transitionTimingFunction = timing;
  }

  _translateDrawer(x: number): void {
    const drawerWidth = this.getWidth();
    if (this._position === 'left') {
      x = Math.max(-drawerWidth, Math.min(x, 0));
      this._scrim!.style.opacity = String(1 + x / drawerWidth);
    } else {
      x = Math.max(0, Math.min(x, drawerWidth));
      this._scrim!.style.opacity = String(1 - x / drawerWidth);
    }
    this._content!.style.transform = `translate3d(${x}px, 0, 0)`;
  }

  _resetDrawerTranslate(): void {
    if (this._scrim) this._scrim.style.opacity = '';
    if (this._content) this._content.style.transform = '';
  }

  _debounceReset(wait: number): void {
    clearTimeout(this._resetTimer);
    this._resetTimer = window.setTimeout(() => this._resetDrawerState(), wait);
  }

  _resetDrawerState(): void {
    const oldState = this._drawerState;
    if (oldState === DrawerState.FLINGING) {
      this._styleTransitionDuration(this.transitionDuration);
      this._styleTransitionTimingFunction('');
      this.style.visibility = '';
    }
    this._savedWidth = null;
    if (this.opened) this._drawerState = this.persistent ? DrawerState.OPENED_PERSISTENT : DrawerState.OPENED;
    else this._drawerState = DrawerState.CLOSED;
    if (oldState === this._drawerState) return;
    if (this._drawerState === DrawerState.OPENED) {
      this._setKeyboardFocusTrap();
      document.addEventListener('keydown', this._escKeydownHandler);
      document.body.style.overflow = 'hidden';
    } else {
      document.removeEventListener('keydown', this._escKeydownHandler);
      document.body.style.overflow = '';
    }
    if (oldState !== DrawerState.INIT) {
      this.dispatchEvent(new CustomEvent('app-drawer-transitioned', { bubbles: true, composed: true }));
    }
  }

  _setKeyboardFocusTrap(): void {
    if (this.noFocusTrap) return;
    const focusable = [...this.querySelectorAll<HTMLElement>(FOCUSABLE)];
    this._firstTabStop = focusable[0] ?? null;
    this._lastTabStop = focusable[focusable.length - 1] ?? null;
    const tabindex = this.getAttribute('tabindex');
    if (tabindex && parseInt(tabindex, 10) > -1) this.focus();
    else this._firstTabStop?.focus();
  }

  readonly _tabKeydownHandler = (event: KeyboardEvent): void => {
    if (this.noFocusTrap || this._drawerState !== DrawerState.OPENED || event.key !== 'Tab') return;
    if (event.shiftKey) {
      if (this._firstTabStop && event.target === this._firstTabStop) {
        event.preventDefault();
        this._lastTabStop?.focus();
      }
    } else if (this._lastTabStop && event.target === this._lastTabStop) {
      event.preventDefault();
      this._firstTabStop?.focus();
    }
  };

  _openedPersistentChanged(): void {
    this._scrim?.classList.toggle('visible', this.opened && !this.persistent);
    this._debounceReset(this.transitionDuration);
  }
}

function stopClick(event: Event): void {
  event.stopPropagation();
  event.preventDefault();
}

declare global {
  interface HTMLElementTagNameMap {
    'app-drawer': AppDrawer;
  }
}

if (!customElements.get('app-drawer')) customElements.define('app-drawer', AppDrawer);
