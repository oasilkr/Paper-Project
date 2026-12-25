/**
 * `IronOverlayBehavior` sobre Lit: elementos que se muestran encima del
 * contenido, con apertura, cierre, cancelación, fondo opcional y foco.
 *
 * Comportamiento tomado de `@polymer/iron-overlay-behavior` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import type { PropertyDeclarations } from 'lit';
import { IronFitBehavior } from '../iron-fit-behavior/iron-fit-behavior.js';
import { getTabbableNodes } from './iron-focusables-helper.js';
import { IronOverlayManager, type ManagedOverlay } from './iron-overlay-manager.js';
import { pushScrollLock, removeScrollLock } from './iron-scroll-manager.js';

export type ScrollAction = 'lock' | 'refit' | 'cancel';

export interface ClosingReason {
  canceled?: boolean;
  [key: string]: unknown;
}

const composedContains = (ancestor: Node, node: Node | null): boolean => {
  for (let one: Node | null = node; one; ) {
    if (one === ancestor) return true;
    one = (one as Element).assignedSlot ?? one.parentNode ?? (one as ShadowRoot).host ?? null;
  }
  return false;
};

/**
 * La base de lo que se abre encima de la página: los diálogos, los avisos, los
 * desplegables.
 *
 * Eventos: `opened-changed` (se ha abierto o cerrado; `detail.value`),
 * `iron-overlay-opened` (abierto del todo, con su animación acabada),
 * `iron-overlay-canceled` (se va a cancelar; se puede evitar, y `detail` es el
 * evento que lo causó) e `iron-overlay-closed` (cerrado del todo; `detail` es
 * `closingReason`).
 */
export abstract class IronOverlayBehavior extends IronFitBehavior implements ManagedOverlay {
  static readonly keepsOwnFocus: boolean = true;
  static readonly keepsOwnChoices: boolean = true;
  static readonly isPopup: boolean = true;

  /**
   * `true` en las que acompañan sin tomar el relevo: no quitan el foco, el Tab
   * ni los clics fuera a la que tienen debajo.
   */
  readonly passive: boolean = false;

  static override properties: PropertyDeclarations = {
    opened: { type: Boolean, noAccessor: true },
    withBackdrop: { type: Boolean, attribute: 'with-backdrop' },
    noAutoFocus: { type: Boolean, attribute: 'no-auto-focus' },
    noCancelOnEscKey: { type: Boolean, attribute: 'no-cancel-on-esc-key' },
    noCancelOnOutsideClick: { type: Boolean, attribute: 'no-cancel-on-outside-click' },
    restoreFocusOnClose: { type: Boolean, attribute: 'restore-focus-on-close' },
    allowClickThrough: { type: Boolean, attribute: 'allow-click-through' },
    alwaysOnTop: { type: Boolean, attribute: 'always-on-top' },
    scrollAction: { type: String, attribute: 'scroll-action' },
  };

  /** Pone detrás una capa oscura, y el tabulador no sale mientras está abierto. */
  declare withBackdrop: boolean;
  /** Al abrir no toma el foco. */
  declare noAutoFocus: boolean;
  /** Escape no lo cierra. */
  declare noCancelOnEscKey: boolean;
  /** Pulsar fuera no lo cierra. */
  declare noCancelOnOutsideClick: boolean;
  /** Al cerrar, el foco vuelve a donde estaba antes de abrir. */
  declare restoreFocusOnClose: boolean;
  /** Pulsar fuera llega también a lo que haya debajo. */
  declare allowClickThrough: boolean;
  /** Se queda por encima de los que se abran después. */
  declare alwaysOnTop: boolean;
  /** Qué hace si se desplaza la página: impedirlo (`lock`), recolocarse (`refit`) o cancelarse (`cancel`). */
  declare scrollAction: ScrollAction | undefined;

  /** Por qué se cerró: `canceled` y, si lo cerró un botón de un diálogo, `confirmed`. */
  closingReason: ClosingReason | undefined;

  private _opened = false;
  private _canceled = false;
  private _animating = false;
  private _frame = 0;
  private _refitFrame = 0;
  private _restoreTo: HTMLElement | null = null;
  private _focusedChild: HTMLElement | null = null;
  private _addedTabindex = false;
  private _scroll = { x: 0, y: 0 };
  private _observer: MutationObserver | null = null;

  constructor() {
    super();
    this.withBackdrop = false;
    this.noAutoFocus = false;
    this.noCancelOnEscKey = false;
    this.noCancelOnOutsideClick = false;
    this.restoreFocusOnClose = false;
    this.allowClickThrough = false;
    this.alwaysOnTop = false;
  }

  /** Si está abierto. */
  get opened(): boolean {
    return this._opened;
  }

  set opened(value: boolean) {
    const next = Boolean(value);
    if (next === this._opened) return;
    this._opened = next;
    this.requestUpdate('opened', !next);
    this._openedChanged();
    this.dispatchEvent(new CustomEvent('opened-changed', { detail: { value: next }, bubbles: true, composed: true }));
  }

  /** Verdadero si el último cierre fue una cancelación. */
  get canceled(): boolean {
    return this._canceled;
  }

  /** La capa oscura, que es una para todos. */
  get backdropElement() {
    return IronOverlayManager.backdropElement;
  }

  /** Lo abre. */
  open(): void {
    this._setCanceled(false);
    this.opened = true;
  }

  /** Lo cierra, sin contar como cancelado. */
  close(): void {
    this._setCanceled(false);
    this.opened = false;
  }

  /** Lo abre si está cerrado, y al revés. */
  toggle(): void {
    this._setCanceled(false);
    this.opened = !this.opened;
  }

  /** Cierre por intención del usuario; `iron-overlay-canceled` puede evitarlo. */
  cancel(event?: Event): void {
    if (!this._fire('iron-overlay-canceled', event, true)) return;
    this._setCanceled(true);
    this.opened = false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.style.outline = 'none';
    if (!this.opened) {
      this.style.display = 'none';
      this.setAttribute('aria-hidden', 'true');
    }
    this._observer = new MutationObserver(() => this._scheduleRefit());
    this._observer.observe(this, { childList: true, subtree: true, characterData: true });
    window.addEventListener('resize', this._scheduleRefit);
    document.addEventListener('scroll', this._onScroll, { capture: true, passive: true });
    if (this.opened) this._openedChanged();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._observer?.disconnect();
    window.removeEventListener('resize', this._scheduleRefit);
    document.removeEventListener('scroll', this._onScroll, { capture: true });
    cancelAnimationFrame(this._frame);
    cancelAnimationFrame(this._refitFrame);
    IronOverlayManager.removeOverlay(this);
    removeScrollLock(this);
    if (this._animating) {
      if (this.opened) this._finishRenderOpened();
      else {
        this._applyFocus();
        this._finishRenderClosed();
      }
    }
  }

  /** Recoloca en el siguiente cuadro, si está abierto. */
  requestRefit(): void {
    this._scheduleRefit();
  }

  override updated(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('scrollAction') && this.opened && !this._animating) this._syncScrollLock();
    if (!changed.has('withBackdrop')) return;
    if (this.withBackdrop && !this.hasAttribute('tabindex')) {
      this.setAttribute('tabindex', '-1');
      this._addedTabindex = true;
    } else if (!this.withBackdrop && this._addedTabindex) {
      this.removeAttribute('tabindex');
      this._addedTabindex = false;
    }
    if (this.opened) IronOverlayManager.trackBackdrop();
  }

  /** Pulsaron fuera. Lo llama el gestor de superposiciones. */
  handleOutsideClick(event: Event): void {
    if (!this.noCancelOnOutsideClick) this.cancel(event);
  }

  /** Pulsaron Escape. Lo llama el gestor de superposiciones. */
  handleEsc(event: KeyboardEvent): void {
    if (!this.noCancelOnEscKey) this.cancel(event);
  }

  /** El foco ha cambiado. Lo llama el gestor de superposiciones. */
  handleFocus(event: Event): void {
    if (!this.withBackdrop) return;
    const path = event.composedPath();
    if (path.includes(this)) this._focusedChild = path[0] as HTMLElement;
    else {
      event.stopPropagation();
      this._applyFocus();
    }
  }

  /** Con fondo, Tab da la vuelta dentro de la superposición. */
  handleTab(event: KeyboardEvent): void {
    if (!this.withBackdrop) return;
    const nodes = this._focusableNodes;
    const from = event.shiftKey ? nodes[0] : nodes.at(-1);
    const to = event.shiftKey ? nodes.at(-1) : nodes[0];
    const active = IronOverlayManager.deepActiveElement;
    if (from === to || active === from || active === this) {
      event.preventDefault();
      this._focusedChild = to ?? null;
      this._applyFocus();
    }
  }

  protected get _focusableNodes(): HTMLElement[] {
    return getTabbableNodes(this).filter((node) => node !== this);
  }

  protected get _focusNode(): HTMLElement {
    return this._focusedChild ?? this.querySelector<HTMLElement>('[autofocus]') ?? this;
  }

  protected _openedChanged(): void {
    if (this.opened) this.removeAttribute('aria-hidden');
    else if (this.isConnected) this.setAttribute('aria-hidden', 'true');
    if (!this.isConnected) return;
    this._animating = true;
    cancelAnimationFrame(this._frame);
    this._frame = requestAnimationFrame(() => {
      if (this.opened) {
        this._prepareRenderOpened();
        IronOverlayManager.addOverlay(this);
        this._syncScrollLock();
        this._applyFocus();
        this._renderOpened();
      } else {
        IronOverlayManager.removeOverlay(this);
        removeScrollLock(this);
        this._applyFocus();
        this._renderClosed();
      }
    });
  }

  /** Las subclases con animación lo sustituyen y llaman a `_finishRender…` al terminar. */
  protected _renderOpened(): void {
    this._finishRenderOpened();
  }

  protected _renderClosed(): void {
    this._finishRenderClosed();
  }

  protected _finishRenderOpened(): void {
    if (!this._animating) return;
    this._animating = false;
    this._fire('iron-overlay-opened');
  }

  protected _finishRenderClosed(): void {
    if (!this._animating) return;
    this.style.display = 'none';
    this.style.zIndex = '';
    this._animating = false;
    this._fire('iron-overlay-closed', this.closingReason);
  }

  private _prepareRenderOpened(): void {
    this._restoreTo = IronOverlayManager.deepActiveElement;
    // Se mide sin transición ni transformación, y se reactivan antes de animar.
    this.style.transition = 'none';
    this.style.transform = 'none';
    this.style.display = '';
    this.refit();
    this.style.display = 'none';
    void this.offsetWidth;
    this.style.transition = '';
    this.style.transform = '';
    this.style.display = '';
    void this.offsetWidth;
  }

  /** Pone el foco al abrir y lo devuelve al cerrar. */
  protected _applyFocus(): void {
    if (this.opened) {
      if (!this.noAutoFocus) this._focusNode.focus();
      return;
    }
    const active = IronOverlayManager.deepActiveElement;
    const held = composedContains(this, active);
    // Solo se devuelve el foco si nadie lo ha llevado a otra parte.
    if (this.restoreFocusOnClose && this._restoreTo && (active === document.body || held)) {
      this._restoreTo.focus();
    } else if (held) {
      active.blur();
    }
    // El foco que tenía no se queda en la página si debajo hay otra superposición.
    if (held && IronOverlayManager.deepActiveElement === document.body) {
      IronOverlayManager.returnFocus(this._restoreTo);
    }
    this._restoreTo = null;
    this._focusedChild = null;
  }

  /** Toma el foco, si ya está abierta y se puede enfocar. Lo pide el gestor. */
  takeFocus(previous: HTMLElement | null): void {
    if (previous && composedContains(this, previous)) previous.focus();
    if (!composedContains(this, IronOverlayManager.deepActiveElement)) this._focusNode.focus();
  }

  private _syncScrollLock(): void {
    if (this.scrollAction !== 'lock') {
      removeScrollLock(this);
      return;
    }
    // La rueda y el dedo se anulan; el teclado y la barra se deshacen al desplazar.
    this._scroll = { x: window.scrollX, y: window.scrollY };
    pushScrollLock(this);
  }

  private _setCanceled(value: boolean): void {
    this._canceled = value;
    this.closingReason = { ...this.closingReason, canceled: value };
  }

  private _fire(type: string, detail?: unknown, cancelable = false): boolean {
    return this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true, cancelable }));
  }

  private readonly _scheduleRefit = (): void => {
    if (!this.opened || this._animating) return;
    cancelAnimationFrame(this._refitFrame);
    this._refitFrame = requestAnimationFrame(() => this.refit());
  };

  private readonly _onScroll = (event: Event): void => {
    if (!this.opened || this._animating || event.composedPath().includes(this)) return;
    if (this.scrollAction === 'refit') this._scheduleRefit();
    else if (this.scrollAction === 'cancel') this.cancel(event);
    else if (this.scrollAction === 'lock') window.scrollTo(this._scroll.x, this._scroll.y);
  };
}
