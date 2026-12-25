/**
 * `iron-swipeable-container` sobre Lit: lo que dentro de él lo pida se descarta
 * arrastrándolo a un lado, con el mouse o con el dedo.
 *
 * Comportamiento tomado de `@polymer/iron-swipeable-container` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html, type PropertyDeclarations } from 'lit';
import { fromNestedPopup, fromOwnDrag, holdPointer, isAside, pressPath } from '../iron-behaviors/composition.js';
import { fromRowAction } from '../iron-behaviors/row-action.js';

export type IronSwipeDirection = 'left' | 'right';

/** Evento `iron-swipe`. */
export type IronSwipeEvent = CustomEvent<{ direction: IronSwipeDirection; target: HTMLElement }>;

/** Movimiento mínimo para que una pulsación sea un arrastre. */
const DRAG_START = 8;
/** Atributo con el que algo de dentro pide deslizarse. */
const SWIPEABLE = '[dismissible]';
/** Clase que deja quieto a lo que lo pide. */
const FIXED_CLASS = 'disable-swipe';
/** Atributo que convierte un control de dentro en el botón de descartar. */
const DISMISS_ATTRIBUTE = 'dismiss';
const ROWS = 'paper-item, paper-icon-item';
/** Filas que se deslizan solas, para descubrir sus acciones. */
const SLIDING_ROWS = 'paper-item[swipe], paper-icon-item[swipe]';
/** Filas que atienden ellas su botón `dismiss`. */
const CLOSING_ROWS = `${SLIDING_ROWS}, paper-item[dismissible], paper-icon-item[dismissible]`;
/** Aquí se escribe o se elige: no se arrastra, y el cursor es el suyo. */
const FIELDS = 'input, textarea, select, [contenteditable]:not([contenteditable="false"]), paper-input, paper-textarea';
/** Aquí arrastrar es escribir, seleccionar o cosa de la propia fila. */
const KEEPS_POINTER = `${FIELDS}, ${SLIDING_ROWS}`;
/** Una página oculta no termina las transiciones: no se espera más que esto. */
const MOTION_MARGIN_MS = 100;
/** Cierre del hueco que deja lo descartado: como el de una fila de `paper-item`. */
const COLLAPSE: KeyframeAnimationOptions = { duration: 160, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' };

/** Una fila sabe anunciar que se cierra, y hay quien puede impedirlo. */
type Row = HTMLElement & {
  dismiss(direction: IronSwipeDirection): Promise<boolean>;
  dismissed: boolean;
  updateComplete: Promise<unknown>;
};
/**
 * Lo que se mueve al deslizar `child`. Una pieza que se recorta a sí misma,
 * como una fila de `paper-item`, ofrece su `swipeSurface`; lo demás va entero.
 */
const moved = (child: HTMLElement): HTMLElement => (child as { swipeSurface?: HTMLElement | null }).swipeSurface ?? child;
/**
 * Marca que se pone a una pieza que se recorta a sí misma mientras se la lleva
 * en curva: debe soltarse y verse entera.
 */
const LIFTED = 'lifted';
/** Filas que, descartadas, se ocultan sin salir de la lista. */
const KEPT_ROWS = 'paper-item[dismissible], paper-icon-item[dismissible]';

/** Cajas a las que se ha quitado un momento el desplazamiento lateral. */
const held = new Map<HTMLElement, { count: number; value: string; priority: string }>();

/** El padre en el árbol que se ve: la ranura, el padre o quien aloja la sombra. */
const above = (node: Element): Element | null =>
  node.assignedSlot ?? node.parentElement ?? (node.getRootNode() as Partial<ShadowRoot>).host ?? null;

/** La caja que decide qué pasa con lo que sobresale a los lados; si no, la página. */
function sidewaysBox(from: Element): HTMLElement {
  for (let node: Element | null = from; node; node = above(node)) {
    if (getComputedStyle(node).overflowX !== 'visible') return node as HTMLElement;
  }
  return from.ownerDocument.documentElement;
}

/**
 * Evita que lo que se mueve añada una barra horizontal a `box`, sin recortarlo
 * antes de su borde. Devuelve cómo deshacerlo; nada que hacer si ya recorta o
 * si ya tenía barra.
 */
function holdSideways(box: HTMLElement): (() => void) | undefined {
  let entry = held.get(box);
  if (!entry) {
    const overflow = getComputedStyle(box).overflowX;
    if (overflow === 'hidden' || overflow === 'clip' || box.scrollWidth > box.clientWidth) return undefined;
    entry = {
      count: 0,
      value: box.style.getPropertyValue('overflow-x'),
      priority: box.style.getPropertyPriority('overflow-x'),
    };
    held.set(box, entry);
    box.style.setProperty('overflow-x', 'hidden', 'important');
  }
  entry.count++;
  const taken = entry;
  return () => {
    if (--taken.count > 0) return;
    held.delete(box);
    if (taken.value) box.style.setProperty('overflow-x', taken.value, taken.priority);
    else box.style.removeProperty('overflow-x');
  };
}

interface Gesture {
  id: number;
  x: number;
  y: number;
  child: HTMLElement;
  width: number;
  dragging: boolean;
}

/**
 * Solo se desliza lo que lleva `dismissible`, sea hijo directo o esté más
 * adentro; lo demás se queda quieto, una lista incluida. En el original se
 * deslizaban todos los hijos, sin pedirlo. También las filas: un `paper-item
 * dismissible` lo desliza el contenedor, y antes de irse emite su
 * `paper-item-dismiss`, que puede cancelarse, y después `paper-item-dismissed`.
 * Con `swipe`, que descubre acciones, la fila se desliza sola y el contenedor
 * no interviene.
 *
 * Arrastrado más de la mitad de su ancho, sale, se cierra su hueco, se quita de
 * la página y se emite su evento. Una fila
 * `dismissible` no se quita: queda oculta con `dismissed`, para que la lista no
 * cambie de índices ni de selección, y vuelve poniéndolo a `false`.
 *
 * Se vuelve translúcido a medida que se arrastra: a la mitad de su ancho va a
 * medias y al recorrerlo entero desaparece (en el original empezaba pasada una
 * quinta parte y a la mitad seguía casi opaco). La clase `disable-swipe` deja
 * quieto al elemento que la lleva.
 *
 * Una fila no depende de dónde esté: se mueve por dentro y se recorta ella, por
 * estrecho que sea el contenedor. Lo demás se mueve entero y sin que el
 * contenedor lo recorte. En curva también la fila sale entera: se le pone
 * `lifted` para que se suelte y se vea como una pieza sobre las vecinas.
 * Mientras algo sale así el contenedor lleva `swiping`, y la página (o la caja
 * con desplazamiento que lo contenga) deja un momento de desplazarse a los
 * lados, para que no le ponga una barra horizontal (en el original sí).
 *
 * Lo que se puede arrastrar muestra la mano abierta, y cerrada mientras se
 * agarra; los campos de dentro conservan su cursor. Las filas ponen el suyo.
 *
 * Añadidos propios: ese cursor; `swipeAway(elemento, sentido)`; un control con `dismiss`
 * dentro de un hijo lo descarta al pulsarlo, o a lo que más cerca lo envuelva
 * con `dismissible` (así vale con teclado; si el hijo es un `paper-item` sin
 * `dismissible` ni `swipe`, también lo hace el contenedor); y no se arrastra
 * desde un deslizador, un interruptor, un campo de texto, las acciones de una
 * fila o una fila `swipe`.
 *
 * Eventos: `iron-swipe` (se ha descartado algo; `detail.target` dice qué y
 * `detail.direction`, por qué lado).
 *
 * @slot - Lo que se quiera, a cualquier profundidad: se desliza lo que lleve `dismissible`.
 */
export class IronSwipeableContainer extends LitElement {
  static readonly keepsOwnDrag: boolean = true;
  static readonly discardsChildren: boolean = true;

  static override styles = css`
    :host {
      display: block;
      /* Dentro de otro que se arrastra, aquí no se agarra el de fuera. */
      cursor: auto;
      --iron-swipeable-row-cursor: initial;
    }

    /* Parado, las filas que dependen de él no se ofrecen para agarrar. */
    :host([disabled]),
    :host([disable-swipe]) {
      --iron-swipeable-row-cursor: pointer;
    }

    :host([hidden]) {
      display: none !important;
    }
  `;

  static override properties: PropertyDeclarations = {
    swipeStyleCurve: { type: Boolean, attribute: 'swipe-style-curve', reflect: true },
    disabled: { type: Boolean, reflect: true },
    disableSwipe: { type: Boolean, attribute: 'disable-swipe', reflect: true },
    widthRatio: { type: Number, attribute: 'width-ratio' },
    opacityRate: { type: Number, attribute: 'opacity-rate' },
    transition: { type: String },
  };

  /** Lo descartado sale describiendo una curva y girando, no en línea recta. */
  declare swipeStyleCurve: boolean;
  /** Nada se desliza. */
  declare disabled: boolean;
  /** Lo mismo que `disabled`, con el nombre que tenía en Polymer. */
  declare disableSwipe: boolean;
  /** Cuántas veces su ancho recorre al salir. */
  declare widthRatio: number;
  /** Qué parte de su ancho se arrastra antes de empezar a desvanecerse, de 0 a 1. */
  declare opacityRate: number;
  /** La transición al soltarlo, como en CSS. */
  declare transition: string;

  private _gesture: Gesture | null = null;
  private _ignoreClick = false;
  private readonly _leaving = new WeakSet<Element>();
  /** Lo que sobresale ahora, con la forma de soltar la caja que lo contiene. */
  private readonly _moving = new Map<Element, (() => void) | undefined>();
  private readonly _prepared = new Set<HTMLElement>();
  /** Aquellos cuyo cursor, en el atributo `style`, lo ha puesto el contenedor. */
  private readonly _pointed = new Set<HTMLElement>();
  private readonly _mutations = new MutationObserver(() => this._prepare());

  constructor() {
    super();
    this.swipeStyleCurve = false;
    this.disabled = false;
    this.disableSwipe = false;
    this.widthRatio = 3;
    this.opacityRate = 0;
    this.transition = '300ms cubic-bezier(0.4, 0.0, 1, 1)';
    this.addEventListener('pointerdown', this._onPointerDown);
    this.addEventListener('click', this._onClickCapture, true);
    this.addEventListener('click', this._onDismissClick);
    this.addEventListener('dragstart', (event) => this._gesture && event.preventDefault());
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._mutations.observe(this, { childList: true, subtree: true, attributeFilter: ['dismissible', 'swipe', 'class', 'disabled'] });
    this._prepare();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._mutations.disconnect();
    this._abandon();
  }

  protected override updated(): void {
    this._prepare();
  }

  override render() {
    return html`<slot @slotchange=${this._prepare}></slot>`;
  }

  /** Descarta algo de dentro como si se hubiera arrastrado. */
  async swipeAway(child: HTMLElement, direction: IronSwipeDirection = 'right'): Promise<void> {
    const parent = child.parentElement;
    if (child === this || !this.contains(child) || this._leaving.has(child) || child.matches('[dismissed]')) return;
    this._leaving.add(child);
    this._motion(child, true);
    const width = child.offsetWidth;
    const distance = width * this.widthRatio * (direction === 'right' ? 1 : -1);
    await this._settle(child, () => {
      this._place(child, distance, width);
      // Se va desvanecido del todo, recorra lo que recorra.
      moved(child).style.opacity = '0';
    });
    const collapse = child.parentElement === parent ? await this._collapse(child) : undefined;
    const stayed = child.parentElement === parent;
    if (stayed) {
      if (child.matches(KEPT_ROWS)) {
        (child as Row).dismissed = true;
        await (child as Row).updateComplete;
      } else child.remove();
    }
    collapse?.cancel();
    this._leaving.delete(child);
    this._motion(child, false);
    if (!stayed) return;
    this._clear(child);
    this.dispatchEvent(
      new CustomEvent('iron-swipe', { bubbles: true, composed: true, detail: { direction, target: child } }),
    );
  }

  private get _isOff(): boolean {
    return this.disabled || this.disableSwipe;
  }

  /**
   * Prepara lo que se puede arrastrar: con el dedo, el desplazamiento vertical
   * de la página sigue siendo suyo; con el mouse, la mano dice que se agarra.
   */
  private readonly _prepare = (): void => {
    // Lo de un contenedor interior lo prepara él.
    const marked = [...this.querySelectorAll<HTMLElement>(SWIPEABLE)].filter(
      (one) => one.parentElement?.closest(this.localName) === this && !isAside(one) && !one.matches(SLIDING_ROWS),
    );
    const still = (one: HTMLElement) => one.matches(`.${FIXED_CLASS}, [disabled]`);
    const wanted = new Set(this._isOff ? [] : marked.filter((one) => !still(one)));
    const cursors = new Map<HTMLElement, string>();
    for (const one of marked) {
      if (one.matches(ROWS)) {
        if (one.classList.contains(FIXED_CLASS)) cursors.set(one, 'pointer');
      } else if (wanted.has(one)) cursors.set(one, this._gesture?.child === one ? 'grabbing' : 'grab');
    }
    for (const one of wanted) {
      for (const field of one.querySelectorAll<HTMLElement>(FIELDS)) cursors.set(field, 'auto');
    }
    this._point(cursors);
    for (const element of this._prepared) {
      if (wanted.has(element)) continue;
      element.style.touchAction = '';
      this._prepared.delete(element);
    }
    for (const element of wanted) {
      element.style.touchAction = 'pan-y';
      this._prepared.add(element);
    }
  };

  /** Pone esos cursores y retira los que ya no tocan. El de la página se respeta. */
  private _point(cursors: Map<HTMLElement, string>): void {
    for (const element of this._pointed) {
      if (cursors.has(element)) continue;
      element.style.cursor = '';
      this._pointed.delete(element);
    }
    for (const [element, cursor] of cursors) {
      if (!this._pointed.has(element) && element.style.cursor) continue;
      element.style.cursor = cursor;
      this._pointed.add(element);
    }
  }

  /** El hijo directo en el que ocurre el evento. */
  private _childOf(path: EventTarget[]): HTMLElement | undefined {
    const child = path.find((node) => node instanceof HTMLElement && node.parentElement === this) as HTMLElement | undefined;
    return child && !isAside(child) ? child : undefined;
  }

  /** Lo más cercano al origen, dentro del contenedor, que pide deslizarse. */
  private _wanting(path: EventTarget[]): HTMLElement | undefined {
    const end = path.indexOf(this);
    return path
      .slice(0, Math.max(end, 0))
      .find((node): node is HTMLElement => node instanceof HTMLElement && this.contains(node) && node.matches(SWIPEABLE));
  }

  /** `true` si entre el origen del evento y `child` manda otra pieza. */
  private _isElsewhere(event: Event, child: HTMLElement): boolean {
    if (fromNestedPopup(event, this) || fromOwnDrag(event, this)) return true;
    if (child.matches(ROWS) && fromRowAction(event, child)) return true;
    const path = event.composedPath();
    return path
      .slice(0, path.indexOf(child) + 1)
      .some((node) => node instanceof Element && node.matches(KEEPS_POINTER));
  }

  private readonly _onPointerDown = (event: PointerEvent): void => {
    this._ignoreClick = false;
    if (this._isOff || this._gesture || event.button !== 0 || event.defaultPrevented) return;
    const child = this._wanting(event.composedPath());
    if (!child || isAside(child) || child.matches(`.${FIXED_CLASS}, [disabled]`) || this._leaving.has(child)) return;
    if (this._isElsewhere(event, child)) return;
    this._gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, child, width: 0, dragging: false };
    this._prepare();
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
  };

  private readonly _onPointerMove = (event: PointerEvent): void => {
    const gesture = this._gesture;
    if (!gesture || event.pointerId !== gesture.id) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    if (!gesture.dragging) {
      if (Math.abs(dx) < DRAG_START && Math.abs(dy) < DRAG_START) return;
      // Hacia arriba o abajo es desplazar.
      if (Math.abs(dy) > Math.abs(dx)) {
        this._release();
        return;
      }
      gesture.dragging = true;
      gesture.width = gesture.child.offsetWidth;
      moved(gesture.child).style.transition = 'none';
      gesture.child.style.userSelect = 'none';
      window.getSelection()?.removeAllRanges();
      holdPointer(gesture.child, gesture.id);
      this._motion(gesture.child, true);
    }
    event.preventDefault();
    this._place(gesture.child, dx, gesture.width);
  };

  private readonly _onPointerUp = (event: PointerEvent): void => {
    const gesture = this._gesture;
    if (!gesture || event.pointerId !== gesture.id) return;
    this._release();
    if (!gesture.dragging) return;
    this._ignoreClick = event.type === 'pointerup';
    gesture.child.style.userSelect = '';
    const dx = event.clientX - gesture.x;
    if (event.type === 'pointerup' && Math.abs(dx) > gesture.width / 2) {
      void this._discard(gesture, dx > 0 ? 'right' : 'left');
    } else void this._putBack(gesture);
  };

  private async _discard(gesture: Gesture, direction: IronSwipeDirection): Promise<void> {
    const { child } = gesture;
    if (!child.matches(ROWS) || !('dismiss' in child)) await this.swipeAway(child, direction);
    else if (!(await (child as Row).dismiss(direction))) await this._putBack(gesture);
  }

  private async _putBack({ child, width }: Gesture): Promise<void> {
    await this._settle(child, () => this._place(child, 0, width));
    if (this._gesture?.child !== child) this._motion(child, false);
    this._clear(child);
  }

  private _release(): void {
    this._gesture = null;
    this._prepare();
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
  }

  private _abandon(): void {
    const gesture = this._gesture;
    this._release();
    if (gesture?.dragging) {
      this._clear(gesture.child);
      this._motion(gesture.child, false);
    }
  }

  /**
   * Mientras algo sobresale, nadie gana una barra horizontal por ello. En
   * horizontal, una pieza que se recorta a sí misma no sobresale.
   */
  private _motion(child: HTMLElement, on: boolean): void {
    if (on) {
      const clipsItself = moved(child) !== child;
      if (this._moving.has(child) || (clipsItself && !this.swipeStyleCurve)) return;
      if (clipsItself) child.setAttribute(LIFTED, '');
      this._moving.set(child, holdSideways(sidewaysBox(above(child) ?? this)));
    } else {
      if (!this._moving.has(child)) return;
      this._moving.get(child)?.();
      this._moving.delete(child);
      child.removeAttribute(LIFTED);
    }
    this.toggleAttribute('swiping', this._moving.size > 0);
  }

  /**
   * Cierra poco a poco el hueco de lo que ya ha salido, para que lo de debajo no
   * suba de golpe (en el original sí). Hay que cancelar la animación al terminar.
   */
  private async _collapse(child: HTMLElement): Promise<Animation | undefined> {
    if (!child.getClientRects().length || matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const height = `${child.offsetHeight}px`;
    child.style.transition = 'none';
    // Lo que va entero ya no se ve: vuelve a su sitio para no sobresalir.
    const whole = moved(child) === child;
    if (whole) {
      child.style.transform = '';
      child.style.opacity = '0';
    }
    const { marginTop, marginBottom, paddingTop, paddingBottom, borderTopWidth, borderBottomWidth } = getComputedStyle(child);
    const common = { boxSizing: 'border-box', minHeight: '0px', overflow: 'hidden' };
    const animation = child.animate(
      [
        { ...common, opacity: whole ? '0' : '1', height, marginTop, marginBottom, paddingTop, paddingBottom, borderTopWidth, borderBottomWidth },
        {
          ...common,
          opacity: '0',
          height: '0px',
          marginTop: '0px',
          marginBottom: '0px',
          paddingTop: '0px',
          paddingBottom: '0px',
          borderTopWidth: '0px',
          borderBottomWidth: '0px',
        },
      ],
      COLLAPSE,
    );
    // Una página oculta no avanza las animaciones: no se espera más que esto.
    await Promise.race([
      animation.finished.catch(() => undefined),
      new Promise((resolve) => setTimeout(resolve, Number(COLLAPSE.duration) + MOTION_MARGIN_MS)),
    ]);
    return animation;
  }

  /** Desplazamiento, giro y transparencia que tocan a `x` píxeles. */
  private _place(child: HTMLElement, x: number, width: number): void {
    const total = width * this.widthRatio || 1;
    const faded = Math.max(0, Math.abs(x) - width * this.opacityRate);
    const bend = Math.min(1, faded / total);
    let transform = `translate3d(${x}px, 0, 0)`;
    if (this.swipeStyleCurve) {
      const y = total - Math.sqrt(Math.max(0, total * total - faded * faded));
      const degrees = bend * Math.sign(x) * 90;
      transform = `translate3d(${x}px, ${y}px, 0) rotate(${degrees}deg)`;
    }
    const target = moved(child);
    target.style.opacity = String(Math.max(0, 1 - faded / (width || 1)));
    target.style.transform = transform;
  }

  /** Aplica `change` con la transición puesta y espera a que termine. */
  private _settle(child: HTMLElement, change: () => void): Promise<void> {
    const target = moved(child);
    target.style.transition = this.transition;
    target.style.transitionProperty = 'opacity, transform';
    const durations = getComputedStyle(target).transitionDuration.split(',').map((one) => parseFloat(one) || 0);
    const longest = Math.max(...durations) * 1000;
    void target.offsetWidth;
    change();
    if (!longest || !target.getClientRects().length) return Promise.resolve();
    return new Promise((resolve) => {
      const done = (event?: TransitionEvent) => {
        if (event && (event.target !== target || event.propertyName !== 'transform')) return;
        clearTimeout(limit);
        target.removeEventListener('transitionend', done);
        resolve();
      };
      const limit = setTimeout(done, longest + MOTION_MARGIN_MS);
      target.addEventListener('transitionend', done);
    });
  }

  private _clear(child: HTMLElement): void {
    if (this._gesture?.child === child) return;
    for (const target of new Set([child, moved(child)])) {
      for (const property of ['transition', 'transform', 'opacity', 'user-select']) target.style.removeProperty(property);
    }
  }

  /** Soltar tras arrastrar no es pulsar. */
  private readonly _onClickCapture = (event: MouseEvent): void => {
    if (!this._ignoreClick || event.detail === 0) return;
    this._ignoreClick = false;
    event.preventDefault();
    event.stopPropagation();
  };

  private readonly _onDismissClick = (event: Event): void => {
    if (event.defaultPrevented || fromNestedPopup(event, this)) return;
    const path = pressPath(event);
    const child = this._childOf(path);
    if (!child || child.matches('[disabled]')) return;
    const inside = path.slice(0, path.indexOf(child) + 1).filter((node): node is Element => node instanceof Element);
    const at = inside.findIndex((node) => node.hasAttribute(DISMISS_ATTRIBUTE) && !node.matches('[disabled]'));
    if (at < 0) return;
    // El de una fila que se cierra sola (una que se desliza, o una más adentro)
    // o el de un contenedor interior es suyo.
    const theirs = (node: Element) =>
      node.matches(CLOSING_ROWS) || (node !== child && node.matches(ROWS)) || node.localName === this.localName;
    if (inside.slice(at).some(theirs)) return;
    event.stopPropagation();
    const wanting = inside.slice(at).find((node): node is HTMLElement => node !== child && node.matches(SWIPEABLE));
    void this.swipeAway(wanting ?? child, 'right');
  };
}

if (!customElements.get('iron-swipeable-container')) {
  customElements.define('iron-swipeable-container', IronSwipeableContainer);
}

declare global {
  interface HTMLElementTagNameMap {
    'iron-swipeable-container': IronSwipeableContainer;
  }
}
