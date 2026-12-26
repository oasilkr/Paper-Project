/**
 * Deslizar una fila para descubrir sus acciones (`swipe`) o para cerrarla
 * (`dismissible`), con el mouse o con el dedo, y cerrarla desde una acción con
 * `dismiss`. No está en los originales de Polymer.
 *
 * Una fila `dismissible` sin `swipe` dentro de un `iron-swipeable-container` le
 * deja el movimiento: el contenedor la desliza, la cierra y emite `iron-swipe`.
 */
import { discardedByParent, discarderOf, fromOwnDrag, holdPointer, type Discarder } from '../iron-behaviors/composition.js';
import { ROW_ACTION_SLOT, ROW_ICON_SLOT, fromRowAction, isRowAction } from '../iron-behaviors/row-action.js';
import type { PaperItemBase } from './paper-item-base.js';

/** Lado de las acciones descubiertas. */
export type PaperItemSide = 'start' | 'end';

/** Sentido en que sale la tarjeta; `null` si no se cerró arrastrando. */
export type PaperItemDirection = 'left' | 'right' | null;

/** Evento `paper-item-dismiss`. */
export type PaperItemDismissEvent = CustomEvent<{ direction: PaperItemDirection }>;

/** Atributo que convierte una acción en el botón de cerrar de su fila. */
const DISMISS_ATTRIBUTE = 'dismiss';
/** Movimiento mínimo para que una pulsación sea un arrastre. */
const DRAG_START = 8;
/** Lo que hay que pasar de las acciones, como poco, para cerrar. */
const DISMISS_MARGIN = 48;
const MOTION: KeyframeAnimationOptions = { duration: 160, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' };
/** Una página oculta no avanza las animaciones: no se espera más que esto. */
const MOTION_LIMIT_MS = 600;

interface Gesture {
  id: number;
  x: number;
  y: number;
  /** Desplazamiento al empezar, positivo hacia el final de la línea. */
  base: number;
  offset: number;
  dragging: boolean;
}

const finished = (animation: Animation) =>
  Promise.race([
    animation.finished.then(
      () => undefined,
      () => undefined,
    ),
    new Promise<void>((resolve) => setTimeout(resolve, MOTION_LIMIT_MS)),
  ]);

export class PaperItemSwipe {
  /** Solo hay una fila abierta a la vez. */
  private static _current: PaperItemSwipe | null = null;

  private _side: PaperItemSide | null = null;
  private _gesture: Gesture | null = null;
  /** Hay una pulsación en la fila: los cambios de foco son suyos. */
  private _pressing = false;
  private _ignoreClick = false;
  private _leaving = false;

  constructor(private readonly _host: PaperItemBase) {
    _host.addEventListener('pointerdown', this._onPointerDown);
    // En captura: debe llegar antes que la fila y que la lista.
    _host.addEventListener('click', this._onClick, true);
    // Sin captura: antes la ven los manejadores del propio botón.
    _host.addEventListener('click', this._onDismissClick);
    _host.addEventListener('keydown', this._onKeyDown);
    _host.addEventListener('focusin', this._onFocusIn);
    _host.addEventListener('focusout', this._onFocusOut);
    _host.addEventListener('dragstart', this._onDragStart);
  }

  get side(): PaperItemSide | null {
    return this._side;
  }

  /** Descubre las acciones de un lado. `false` si no se puede. */
  open(side: PaperItemSide): boolean {
    if (!this._host.swipe || this._host.disabled || this._host.dismissed || this._leaving) return false;
    const width = this._widths()[side];
    if (!width) return false;
    if (PaperItemSwipe._current !== this) PaperItemSwipe._current?.close();
    PaperItemSwipe._current = this;
    this._side = side;
    this._host.setAttribute('swiped', side);
    this._move(side === 'start' ? width : -width);
    document.addEventListener('pointerdown', this._onOutsidePointer, true);
    document.addEventListener('keydown', this._onOutsideKey, true);
    return true;
  }

  /** Devuelve la fila a su sitio y tapa las acciones. */
  close(): void {
    this._forget();
    this._move(0);
  }

  /** Descarta la fila. `false` si alguien canceló `paper-item-dismiss` o ya se iba. */
  async dismiss(direction: PaperItemDirection = null): Promise<boolean> {
    const host = this._host;
    if (!host.isConnected || host.dismissed || this._leaving) return false;
    const accepted = host.dispatchEvent(
      new CustomEvent('paper-item-dismiss', { detail: { direction }, bubbles: true, composed: true, cancelable: true }),
    );
    if (!accepted) {
      this.close();
      return false;
    }
    this._leaving = true;
    const discarder = this._discarder;
    if (discarder) {
      this._forget();
      this._passFocus();
      await discarder.swipeAway(host, direction ?? 'right');
      this._leaving = false;
      host.dispatchEvent(new CustomEvent('paper-item-dismissed', { detail: { direction }, bubbles: true, composed: true }));
      return true;
    }
    // Si no se arrastró, la tarjeta sale hacia donde ya estaba desplazada.
    const sign = direction ? (direction === 'right' ? 1 : -1) : (this._side === 'end' ? -1 : 1) * this._direction;
    this._forget();
    this._passFocus();
    const animations = await this._leave(sign);
    host.dismissed = true;
    await host.updateComplete;
    for (const animation of animations) animation.cancel();
    this._move(0);
    this._leaving = false;
    host.dispatchEvent(new CustomEvent('paper-item-dismissed', { detail: { direction }, bubbles: true, composed: true }));
    return true;
  }

  /** Cierra si la fila ya no admite deslizarse. */
  refresh(): void {
    if (!this._side) return;
    if (!this.open(this._side)) this.close();
  }

  /** Al salir la fila de la página: suelta el gesto y la cierra. */
  disconnect(): void {
    this._endGesture();
    this._pressing = false;
    this.close();
  }

  private get _surface(): HTMLElement | null {
    return this._host.renderRoot.querySelector<HTMLElement>('.surface');
  }

  private get _enabled(): boolean {
    const host = this._host;
    return (host.swipe || host.dismissible) && !host.disabled && !host.dismissed && !this._leaving && !this._discarder;
  }

  /** El contenedor que desliza esta fila. Con `swipe` se desliza ella sola. */
  private get _discarder(): Discarder | null {
    const host = this._host;
    return host.dismissible && !host.swipe ? discarderOf(host) : null;
  }

  /** 1 de izquierda a derecha, -1 en RTL. */
  private get _direction(): 1 | -1 {
    return getComputedStyle(this._host).direction === 'rtl' ? -1 : 1;
  }

  private _widths(): Record<PaperItemSide, number> {
    const width = (selector: string) => this._host.renderRoot.querySelector<HTMLElement>(selector)?.offsetWidth ?? 0;
    if (!this._host.swipe) return { start: 0, end: 0 };
    return { start: width('.content-icon.has-action'), end: width('.content-action') };
  }

  /** `offset` es positivo hacia el final de la línea. */
  private _move(offset: number): void {
    const surface = this._surface;
    if (!surface) return;
    surface.style.transform = offset ? `translateX(${offset * this._direction}px)` : '';
    surface.style.opacity = this._opacity(offset);
  }

  /**
   * Una fila que se cierra se vuelve translúcida a medida que se va. Mientras
   * descubre sus acciones sigue entera: hay que poder leerlas.
   */
  private _opacity(offset: number): string {
    if (!this._host.dismissible || !offset) return '';
    const row = this._host.offsetWidth;
    const actions = this._widths()[offset > 0 ? 'start' : 'end'];
    const past = Math.abs(offset) - actions;
    return past > 0 && row > actions ? String(Math.max(0, 1 - past / (row - actions))) : '';
  }

  private _forget(): void {
    this._side = null;
    this._host.removeAttribute('swiped');
    if (PaperItemSwipe._current === this) PaperItemSwipe._current = null;
    document.removeEventListener('pointerdown', this._onOutsidePointer, true);
    document.removeEventListener('keydown', this._onOutsideKey, true);
  }

  private _dismissDistance(offset: number): number {
    const row = this._host.offsetWidth;
    const actions = this._widths()[offset > 0 ? 'start' : 'end'];
    return Math.min(row * 0.9, Math.max(row / 2, actions + DISMISS_MARGIN));
  }

  private _arms(offset: number): boolean {
    return this._host.dismissible && Math.abs(offset) > this._dismissDistance(offset);
  }

  private readonly _onPointerDown = (event: PointerEvent): void => {
    if (!this._enabled || event.button !== 0 || this._gesture) return;
    this._pressing = true;
    window.addEventListener('pointerup', this._onPointerEnd);
    window.addEventListener('pointercancel', this._onPointerEnd);
    const origin = event.composedPath()[0] as HTMLElement;
    // Los botones, los campos de texto y las piezas que se arrastran conservan su gesto.
    if (fromRowAction(event, this._host) || fromOwnDrag(event, this._host)) return;
    if (origin.isContentEditable || origin.matches?.('input, textarea, select')) return;
    const width = this._side ? this._widths()[this._side] : 0;
    const base = this._side === 'end' ? -width : width;
    this._gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, base, offset: base, dragging: false };
    window.addEventListener('pointermove', this._onPointerMove);
  };

  private readonly _onPointerMove = (event: PointerEvent): void => {
    const gesture = this._gesture;
    if (!gesture || event.pointerId !== gesture.id) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    if (!gesture.dragging) {
      if (Math.abs(dx) < DRAG_START && Math.abs(dy) < DRAG_START) return;
      // En vertical se está desplazando la página.
      if (Math.abs(dy) >= Math.abs(dx)) {
        this._endGesture();
        return;
      }
      gesture.dragging = true;
      if (PaperItemSwipe._current !== this) PaperItemSwipe._current?.close();
      this._surface?.classList.add('dragging');
      holdPointer(this._host, gesture.id);
    }
    const row = this._host.offsetWidth;
    const widths = this._widths();
    const [min, max] = this._host.dismissible ? [-row, row] : [-widths.end, widths.start];
    gesture.offset = Math.max(min, Math.min(max, gesture.base + dx * this._direction));
    this._move(gesture.offset);
  };

  private readonly _onPointerEnd = (event: PointerEvent): void => {
    const gesture = this._gesture;
    this._pressing = false;
    this._endGesture();
    if (!gesture?.dragging) return;
    // El clic que sigue a un arrastre no es un clic.
    this._ignoreClick = true;
    setTimeout(() => (this._ignoreClick = false));
    if (event.type === 'pointercancel') {
      if (this._side) this.open(this._side);
      else this.close();
      return;
    }
    const { offset } = gesture;
    if (this._arms(offset)) {
      void this.dismiss(offset * this._direction > 0 ? 'right' : 'left');
      return;
    }
    const side: PaperItemSide = offset > 0 ? 'start' : 'end';
    const width = this._widths()[side];
    if (!width || Math.abs(offset) < width / 2 || !this.open(side)) this.close();
  };

  private _endGesture(): void {
    this._gesture = null;
    this._surface?.classList.remove('dragging');
    window.removeEventListener('pointermove', this._onPointerMove);
    if (this._pressing) return;
    window.removeEventListener('pointerup', this._onPointerEnd);
    window.removeEventListener('pointercancel', this._onPointerEnd);
  }

  private readonly _onClick = (event: Event): void => {
    const afterDrag = this._ignoreClick;
    // Un clic en la tarjeta abierta la cierra, sin activarla.
    if (!afterDrag && (!this._side || fromRowAction(event, this._host))) return;
    if (!afterDrag) this.close();
    event.preventDefault();
    event.stopImmediatePropagation();
  };

  /**
   * Pulsar una acción con `dismiss` cierra la fila; `preventDefault()` lo evita.
   * Si la fila no se desliza y está en algo que descarta a sus hijos, es de eso.
   */
  private readonly _onDismissClick = (event: Event): void => {
    if (event.defaultPrevented || this._host.disabled || !fromRowAction(event, this._host)) return;
    if (!this._host.swipe && !this._host.dismissible && discardedByParent(this._host)) return;
    const path = event.composedPath();
    const closes = path
      .slice(0, path.indexOf(this._host))
      .some((node) => node instanceof Element && node.hasAttribute(DISMISS_ATTRIBUTE) && !node.hasAttribute('disabled'));
    if (closes) void this.dismiss();
  };

  private readonly _onKeyDown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape' && this._side) {
      event.preventDefault();
      this.close();
      if (fromRowAction(event, this._host)) this._host.focus();
    } else if (
      (event.key === 'Delete' || event.key === 'Backspace') &&
      this._host.dismissible &&
      !this._host.disabled &&
      event.composedPath()[0] === this._host
    ) {
      event.preventDefault();
      if (!event.repeat) void this.dismiss();
    }
  };

  /** Con el foco en una acción escondida, se descubre. */
  private readonly _onFocusIn = (event: FocusEvent): void => {
    if (!this._host.swipe) return;
    const action = event
      .composedPath()
      .find((node) => node instanceof Element && node.parentElement === this._host && isRowAction(node)) as
      | Element
      | undefined;
    if (action) {
      const slot = action.getAttribute('slot');
      if (slot === ROW_ICON_SLOT) this.open('start');
      else if (slot === ROW_ACTION_SLOT) this.open('end');
    } else if (!this._pressing && this._contains(event.relatedTarget)) {
      this.close();
    }
  };

  private readonly _onFocusOut = (event: FocusEvent): void => {
    if (!this._side || this._pressing || !event.relatedTarget) return;
    if (event.relatedTarget !== this._host && !this._contains(event.relatedTarget)) this.close();
  };

  private _contains(target: EventTarget | null): boolean {
    return target instanceof Node && target !== this._host && this._host.contains(target);
  }

  private readonly _onDragStart = (event: Event): void => {
    if (this._enabled) event.preventDefault();
  };

  private readonly _onOutsidePointer = (event: Event): void => {
    if (!event.composedPath().includes(this._host)) this.close();
  };

  private readonly _onOutsideKey = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && !event.composedPath().includes(this._host)) this.close();
  };

  /** Si la fila tiene el foco, pasa a la siguiente (o a la anterior). */
  private _passFocus(): void {
    if (!this._host.matches(':focus-within')) return;
    const usable = (node: Element) =>
      node instanceof HTMLElement && !node.hidden && node.matches('[tabindex]:not([disabled]):not([dismissed])');
    for (const step of ['nextElementSibling', 'previousElementSibling'] as const) {
      for (let node = this._host[step]; node; node = node[step]) {
        if (!usable(node)) continue;
        (node as HTMLElement).focus();
        return;
      }
    }
    (document.activeElement as HTMLElement | null)?.blur();
  }

  /** La tarjeta sale y después se cierra el hueco. `sign`: 1 a la derecha, -1 a la izquierda. */
  private async _leave(sign: number): Promise<Animation[]> {
    const host = this._host;
    const surface = this._surface;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return [];
    const animations: Animation[] = [];
    // Una fila que no se desliza solo cierra su hueco.
    if (surface && (host.swipe || host.dismissible)) {
      const out = surface.animate(
        [
          { transform: surface.style.transform || 'translateX(0)' },
          { transform: `translateX(${sign * host.offsetWidth}px)`, opacity: 0 },
        ],
        MOTION,
      );
      animations.push(out);
      await finished(out);
    }
    const { marginTop, marginBottom } = getComputedStyle(host);
    const collapse = host.animate(
      [
        { height: `${host.offsetHeight}px`, minHeight: '0px', overflow: 'hidden', marginTop, marginBottom },
        { height: '0px', minHeight: '0px', overflow: 'hidden', marginTop: '0px', marginBottom: '0px', opacity: 0 },
      ],
      MOTION,
    );
    animations.push(collapse);
    await finished(collapse);
    return animations;
  }
}
