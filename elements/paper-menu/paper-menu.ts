/**
 * `paper-menu`: un menú de acciones que se abre sobre la página: al pulsar un
 * elemento, con el botón derecho, o donde se pida; con submenús.
 *
 * Propio de Paper. `paper-menu-button` despliega un menú desde su propio
 * botón; este va suelto, con `for` o con `open()`. El funcionamiento se adapta
 * de los menús de Material Design 3: acciones (no una elección), submenús al
 * lado y flechas para recorrerlos. El aspecto es el de Paper.
 */
import { css, html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { forcedEdge } from '../paper-styles/forced-colors.js';
import { IronMenuElement } from '../iron-menu-behavior/iron-menu-behavior.js';
import { IronOverlayManager, type ManagedOverlay } from '../iron-overlay-behavior/iron-overlay-manager.js';
import { IdWatch } from '../iron-behaviors/element-link.js';
import { itemText } from '../iron-behaviors/row-action.js';
import '../paper-item/paper-item.js';
import '../paper-divider/paper-divider.js';

type Named = HTMLElement & { ariaLabelledByElements?: readonly Element[] | null };

export interface PaperMenuOpenOptions {
  /** Sitio, en coordenadas de la ventana (un clic derecho). */
  x?: number;
  y?: number;
  /** Elemento del que cuelga; sin él, `x` e `y`. */
  anchor?: HTMLElement;
  /** Se abre al lado del elemento (un submenú), no debajo. */
  side?: boolean;
}

/**
 * ```html
 * <paper-button id="archivo">Archivo</paper-button>
 * <paper-menu for="archivo">
 *   <paper-item value="nuevo">Nuevo</paper-item>
 *   <paper-item value="abrir">Abrir</paper-item>
 *   <paper-divider></paper-divider>
 *   <paper-item>Exportar
 *     <paper-menu>
 *       <paper-item value="pdf">PDF</paper-item>
 *       <paper-item value="csv">CSV</paper-item>
 *     </paper-menu>
 *   </paper-item>
 * </paper-menu>
 * ```
 *
 * Un menú de acciones que sale sobre la página. El elemento que lo abre lleva
 * `aria-haspopup` y `aria-expanded`, y le da nombre, salvo que la página le ponga
 * otro.
 *
 * - Un `paper-menu` dentro de un `paper-item` es su submenú: se abre al lado
 *   con el puntero, un clic o la flecha de lado, y se cierra con la contraria.
 * - Elegir una acción cierra todo y no deja nada «seleccionado».
 * - Cierra con Escape (solo el de encima), con un clic fuera y con Tab. Al
 *   cerrarse devuelve el foco a donde estaba. Dentro de un diálogo, Escape
 *   cierra antes el menú.
 * - Se coloca solo, dentro de la ventana, con `position: fixed`: un
 *   antepasado con `transform` lo desplazaría.
 *
 * Teclado: las flechas arriba y abajo recorren, Inicio y Fin van a los
 * extremos, escribir busca por texto, Intro y Espacio activan.
 *
 * Eventos: `menu-select` (se ha elegido una acción; `detail.item` y
 * `detail.value`, su `value` o su texto. Si se cancela, el menú sigue abierto) y
 * `opened-changed` (se ha abierto o cerrado; `detail.value`. No burbujea).
 *
 * Variables: `--paper-menu-background-color` (el fondo), `--paper-menu-color`
 * (el texto), `--paper-menu-z-index` (su altura sobre lo demás) y
 * `--paper-menu-min-width` (el ancho mínimo).
 *
 * @slot - Las acciones: `paper-item`, `paper-icon-item` o `paper-divider`.
 */
export class PaperMenu extends IronMenuElement implements ManagedOverlay {
  static readonly isPopup: boolean = true;

  static override styles = css`
    :host {
      display: block;
      position: fixed;
      z-index: var(--paper-menu-z-index, 20);
      box-sizing: border-box;
      min-width: var(--paper-menu-min-width, 112px);
      max-width: 280px;
      max-height: calc(100vh - 16px);
      padding: 8px 0;
      overflow-y: auto;
      border-radius: 4px;
      background: var(--paper-menu-background-color, var(--primary-background-color, light-dark(#fff, #303030)));
      color: var(--paper-menu-color, var(--primary-text-color, light-dark(#212121, #fff)));
      box-shadow:
        0 2px 2px 0 rgba(0, 0, 0, 0.14),
        0 3px 1px -2px rgba(0, 0, 0, 0.12),
        0 1px 5px 0 rgba(0, 0, 0, 0.2);
      outline: none;
    }

    :host(:not([opened])),
    :host([hidden]) {
      display: none !important;
    }

    ::slotted(paper-divider) {
      margin: 8px 0;
    }

    ::slotted(paper-item[aria-haspopup]) {
      position: relative;
      padding-inline-end: 36px;
    }

    ::slotted(paper-item[aria-haspopup])::after {
      content: '';
      position: absolute;
      inset-inline-end: 14px;
      top: calc(50% - 4px);
      width: 6px;
      height: 6px;
      border-top: 2px solid currentColor;
      border-right: 2px solid currentColor;
      transform: rotate(45deg);
      opacity: 0.6;
      pointer-events: none;
    }

    :host(:dir(rtl)) ::slotted(paper-item[aria-haspopup])::after {
      transform: rotate(-135deg);
    }

    @media (forced-colors: active) {
      :host {
        ${forcedEdge}
      }
    }
  `;

  static override properties: PropertyDeclarations = {
    opened: { type: Boolean, reflect: true },
    for: { type: String },
    trigger: { type: String },
  };

  /** Si está abierto. */
  declare opened: boolean;
  /** El `id` del elemento que lo abre. */
  declare for: string | null | undefined;
  /**
   * Cómo lo abre: `click`, debajo de él y también con la flecha abajo;
   * `contextmenu`, con el botón derecho y donde se pulsó; o los dos, separados por
   * un espacio.
   */
  declare trigger: string;

  /** Lo que pide la pila de superposiciones. */
  withBackdrop = false;
  /** Para la pila de superposiciones: no se queda por encima de las que se abran después. */
  alwaysOnTop = false;
  /** Para la pila de superposiciones: lo que se pulsa fuera llega también a lo de debajo. */
  allowClickThrough = true;
  /** Para la pila de superposiciones: el foco lo pone él. */
  noAutoFocus = true;
  /** Para la pila de superposiciones: toma el relevo de la que tenga debajo. */
  readonly passive = false;

  private _managed = false;
  private _anchor: HTMLElement | null = null;
  private _side = false;
  /** Dónde se pidió. Sin sitio ni elemento, sale junto al de `for`. */
  private _x: number | undefined;
  private _y: number | undefined;
  private _target: HTMLElement | null = null;
  private _returnTo: HTMLElement | null = null;
  private _hover: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    super();
    this.opened = false;
    this.trigger = 'click';
    this.addEventListener('click', this._onClick);
    this.addEventListener('keydown', this._onMenuKey);
    this.addEventListener('pointerover', this._onPointerOver);
  }

  protected override _canActivate(): boolean {
    // Elegir una acción no deja nada seleccionado: lo hace `_onClick`.
    return false;
  }

  /** El menú de más arriba de esta cadena de submenús. */
  get root(): PaperMenu {
    let menu: PaperMenu = this;
    for (;;) {
      const parent = menu.parentElement?.closest('paper-menu') as PaperMenu | null;
      if (!parent) return menu;
      menu = parent;
    }
  }

  /** Este menú y todos sus submenús. */
  private get _chain(): PaperMenu[] {
    const root = this.root;
    return [root, ...(root.querySelectorAll('paper-menu') as NodeListOf<PaperMenu>)];
  }

  /* ---------- abrir y cerrar ---------- */

  /** Lo abre junto a lo que diga `for`, en unas coordenadas (`x`, `y`) o junto a otro elemento (`anchor`). */
  open(options: PaperMenuOpenOptions = {}): void {
    this._anchor = options.anchor ?? null;
    this._side = Boolean(options.side);
    this._x = options.x;
    this._y = options.y;
    if (!this.opened) this._returnTo = IronOverlayManager.deepActiveElement;
    this.opened = true;
    // Ya abierto, vuelve a colocarlo donde se pidió.
    if (this.hasUpdated && !this.isUpdatePending) this._afterOpen();
  }

  /** Lo abre en unas coordenadas de la ventana. */
  openAt(x: number, y: number): void {
    this.open({ x, y });
  }

  /** Lo abre debajo de un elemento. */
  openFor(anchor: HTMLElement): void {
    this.open({ anchor });
  }

  /** Lo cierra, con sus submenús. */
  close(): void {
    for (const sub of this.querySelectorAll<PaperMenu>('paper-menu[opened]')) sub.close();
    this.opened = false;
  }

  /** Lo abre si está cerrado, y al revés. */
  toggle(): void {
    if (this.opened) this.close();
    else if (this._target) this.openFor(this._target);
    else this.open();
  }

  /* ---------- la pila de superposiciones ---------- */

  /** Toma el foco. Lo llama el gestor de superposiciones. */
  takeFocus(): void {
    this.focus();
  }

  /** Pulsaron fuera. Lo llama el gestor de superposiciones. */
  handleOutsideClick(event: Event): void {
    const path = event.composedPath();
    // El elemento que lo abre lo cierra él mismo al pulsarlo; los de su cadena, también.
    if ((this._target && path.includes(this._target)) || this._chain.some((menu) => path.includes(menu))) return;
    this.root.close();
  }

  /** El foco ha cambiado. Lo llama el gestor de superposiciones; aquí no hace nada. */
  handleFocus(): void {}

  /** Pulsaron Escape. Lo llama el gestor de superposiciones. */
  handleEsc(event: KeyboardEvent): void {
    event.stopPropagation();
    this.close();
  }

  /** Pulsaron Tab: cierra toda la cadena. Lo llama el gestor de superposiciones. */
  handleTab(): void {
    this.root.close();
  }

  private _manage(on: boolean): void {
    if (on === this._managed) return;
    this._managed = on;
    if (on) IronOverlayManager.addOverlay(this);
    else IronOverlayManager.removeOverlay(this);
  }

  /* ---------- el elemento que lo abre ---------- */

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) this._link();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._targetWatch.stop();
    clearTimeout(this._hover);
    this._unlink();
    this._manage(false);
  }

  protected override firstUpdated(changed: PropertyValues<this>): void {
    super.firstUpdated(changed);
    this._link();
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    if (changed.has('for') || changed.has('trigger')) this._link();
    if (changed.has('opened')) {
      if (this.opened) this._afterOpen();
      else if (changed.get('opened') !== undefined) this._afterClose();
      this._notify('opened-changed', this.opened);
      this._announce();
    }
  }

  protected override _itemsChanged(added: HTMLElement[], removed: HTMLElement[]): void {
    super._itemsChanged(added, removed);
    for (const item of added) {
      const role = item.getAttribute('role');
      // `option` es la de serie de `paper-item`, si se creó antes de llegar aquí.
      if (!role || role === 'option') item.setAttribute('role', 'menuitem');
      const sub = this._subOf(item);
      if (sub) {
        if (!sub._named) sub.setAttribute('aria-label', itemText(item));
        item.setAttribute('aria-haspopup', 'menu');
        item.setAttribute('aria-expanded', 'false');
      }
    }
  }

  protected override get _defaultRole(): string {
    return 'menu';
  }

  /** El destino puede llegar después, o cambiarse por otro. */
  private readonly _targetWatch = new IdWatch(this, () => this._link());

  private _link(): void {
    this._unlink();
    const target = this._targetWatch.watch([this.for])[0];
    if (!target) return;
    this._target = target;
    if (this._opensWith('click')) {
      target.addEventListener('click', this._onTargetClick);
      target.addEventListener('keydown', this._onTargetKey);
    }
    if (this._opensWith('contextmenu')) target.addEventListener('contextmenu', this._onTargetContext);
    this._announce();
  }

  private _opensWith(trigger: string): boolean {
    return (this.trigger || 'click').split(/\s+/).includes(trigger);
  }

  /** Lo que solo lo abre con el botón derecho es una zona cualquiera: no admite estos atributos. */
  private _announce(): void {
    if (!this._target || !this._opensWith('click')) return;
    this._target.setAttribute('aria-haspopup', 'menu');
    this._target.setAttribute('aria-expanded', String(this.opened));
    if (!this._named) (this as Named).ariaLabelledByElements = [this._target];
  }

  /** La página le ha puesto nombre. */
  private get _named(): boolean {
    return this.hasAttribute('aria-label') || Boolean(this.getAttribute('aria-labelledby'));
  }

  private _unlink(): void {
    const target = this._target;
    if (!target) return;
    target.removeEventListener('click', this._onTargetClick);
    target.removeEventListener('keydown', this._onTargetKey);
    target.removeEventListener('contextmenu', this._onTargetContext);
    target.removeAttribute('aria-haspopup');
    target.removeAttribute('aria-expanded');
    if (!this._named) (this as Named).ariaLabelledByElements = null;
    this._target = null;
  }

  private readonly _onTargetClick = (event: Event): void => {
    if (this.opened) this.close();
    else this.openFor(event.currentTarget as HTMLElement);
  };

  private readonly _onTargetKey = (event: KeyboardEvent): void => {
    if (event.key !== 'ArrowDown' || event.defaultPrevented) return;
    event.preventDefault();
    this.openFor(event.currentTarget as HTMLElement);
  };

  private readonly _onTargetContext = (event: MouseEvent): void => {
    if (event.defaultPrevented) return;
    event.preventDefault();
    if (event.clientX === 0 && event.clientY === 0) this.openFor(event.currentTarget as HTMLElement);
    else this.openAt(event.clientX, event.clientY);
  };

  /* ---------- colocación ---------- */

  private _afterOpen(): void {
    this._returnTo ??= IronOverlayManager.deepActiveElement;
    this._place();
    this._manage(true);
    this.focus();
  }

  private _afterClose(): void {
    clearTimeout(this._hover);
    this._manage(false);
    this._anchor = null;
    this._side = false;
    this._x = this._y = undefined;
    const back = this._returnTo;
    this._returnTo = null;
    if (back && back.isConnected && (this.matches(':focus-within') || document.activeElement === document.body)) back.focus();
    // Si es un submenú, su elemento deja de estar expandido.
    const parent = this.parentElement;
    if (parent?.hasAttribute('aria-haspopup')) parent.setAttribute('aria-expanded', 'false');
  }

  private _place(): void {
    const gap = 8;
    const width = this.offsetWidth;
    const height = this.offsetHeight;
    const viewW = document.documentElement.clientWidth;
    const viewH = document.documentElement.clientHeight;
    const rtl = getComputedStyle(this).direction === 'rtl';
    let x = this._x ?? 0;
    let y = this._y ?? 0;
    const anchor = this._anchor ?? (this._x === undefined && this._y === undefined ? this._target : null);
    if (anchor) {
      const a = anchor.getBoundingClientRect();
      if (this._side) {
        x = rtl ? a.left - width : a.right;
        y = a.top - 8;
        if (rtl ? x < gap : x + width > viewW - gap) x = rtl ? a.right : a.left - width;
      } else {
        x = rtl ? a.right - width : a.left;
        y = a.bottom;
        if (x + width > viewW - gap) x = a.right - width;
        if (y + height > viewH - gap && a.top - height >= gap) y = a.top - height;
      }
    } else {
      if (x + width > viewW - gap) x -= width;
      if (y + height > viewH - gap) y -= height;
    }
    this.style.left = `${Math.min(Math.max(x, gap), Math.max(gap, viewW - width - gap))}px`;
    this.style.top = `${Math.min(Math.max(y, gap), Math.max(gap, viewH - height - gap))}px`;
  }

  /* ---------- submenús y acciones ---------- */

  private _subOf(item: Element): PaperMenu | null {
    return item.querySelector(':scope > paper-menu');
  }

  private _openSub(item: HTMLElement, sub: PaperMenu): void {
    for (const other of this.items) {
      const one = this._subOf(other);
      if (one && one !== sub) one.close();
    }
    sub.open({ anchor: item, side: true });
    item.setAttribute('aria-expanded', 'true');
  }

  private readonly _onClick = (event: Event): void => {
    const path = event.composedPath();
    const index = path.findIndex((node) => this.items.includes(node as HTMLElement));
    if (index < 0) return;
    const item = path[index] as HTMLElement;
    // Lo que se pulsa dentro de un submenú es de ese submenú.
    if (path.slice(0, index).some((node) => node instanceof PaperMenu && node !== this)) return;
    if (item.hasAttribute('disabled')) return;
    const sub = this._subOf(item);
    if (sub) {
      this._openSub(item, sub);
      return;
    }
    const value = item.getAttribute('value') ?? itemText(item);
    const proceed = this.dispatchEvent(
      new CustomEvent('menu-select', { detail: { item, value }, bubbles: true, composed: true, cancelable: true }),
    );
    if (proceed) this.root.close();
  };

  private readonly _onPointerOver = (event: PointerEvent): void => {
    if (event.pointerType === 'touch') return;
    const item = event.composedPath().find((node) => this.items.includes(node as HTMLElement)) as HTMLElement | undefined;
    if (!item || event.composedPath().slice(0, event.composedPath().indexOf(item)).some((n) => n instanceof PaperMenu && n !== this)) return;
    clearTimeout(this._hover);
    const sub = this._subOf(item);
    this._hover = setTimeout(() => {
      if (sub) {
        if (!sub.opened) this._openSub(item, sub);
      } else {
        for (const other of this.items) this._subOf(other)?.close();
      }
    }, 120);
  };

  private readonly _onMenuKey = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const origin = event.composedPath()[0] as HTMLElement;
    // Las teclas que nacen en un submenú son de él.
    if (event.composedPath().slice(0, event.composedPath().indexOf(this)).some((n) => n instanceof PaperMenu && n !== this)) return;
    const rtl = getComputedStyle(this).direction === 'rtl';
    const open = rtl ? 'ArrowLeft' : 'ArrowRight';
    const back = rtl ? 'ArrowRight' : 'ArrowLeft';
    if (event.key === open) {
      const item = this.items.find((one) => one === origin || one.contains(origin));
      const sub = item ? this._subOf(item) : null;
      if (item && sub) {
        event.preventDefault();
        event.stopPropagation();
        this._openSub(item, sub);
      }
    } else if (event.key === back && this.parentElement?.closest('paper-menu')) {
      event.preventDefault();
      event.stopPropagation();
      this.close();
    }
  };

  override render() {
    return html`<slot @slotchange=${this.forceSynchronousItemUpdate}></slot>`;
  }
}

if (!customElements.get('paper-menu')) customElements.define('paper-menu', PaperMenu);

declare global {
  interface HTMLElementTagNameMap {
    'paper-menu': PaperMenu;
  }
}
