/**
 * Lo que comparten `paper-navigation-bar`, `paper-navigation-rail` y
 * `paper-navigation-drawer`: una lista de destinos de los que uno está siempre
 * activo, que se recorre con el teclado y puede llevar unas páginas.
 */
import type { PropertyDeclarations, PropertyValues } from 'lit';
import { IdWatch } from '../iron-behaviors/element-link.js';
import { IronMenuElement } from '../iron-menu-behavior/iron-menu-behavior.js';
import './paper-navigation-item.js';

type Pages = HTMLElement & { selected?: unknown };

/**
 * Lo que comparten:
 *
 * - `selected`: el destino activo, por su puesto, desde 0, o por el atributo que
 *   diga `attr-for-selected`. Siempre hay uno: si no se elige ninguno, el primero.
 *
 * Con `attr-for-selected`, un valor que no es de ninguno deja a todos sin
 * activar: la página está en otro sitio. Las flechas mueven el foco, Inicio y Fin
 * van a los extremos, Intro y Espacio activan.
 *
 * Eventos: `navigation-reselect` (se vuelve a pulsar el destino que ya está
 * activo; `detail.item`).
 */
export abstract class NavigationBase extends IronMenuElement {
  /** Ir a un destino no es elegir en el menú que la contenga. */
  static readonly choosesForItself: boolean = true;

  static override properties: PropertyDeclarations = {
    for: { type: String },
    reselectScroll: { type: String, attribute: 'reselect-scroll' },
  };

  /** El `id` de unas páginas que siguen al destino activo, y él a ellas. */
  declare for: string | null | undefined;
  /** El `id` de lo que vuelve arriba al pulsar otra vez el destino activo. */
  declare reselectScroll: string | null | undefined;

  private _watched: Pages | null = null;

  constructor() {
    super();
    this.selectable = 'paper-navigation-item';
    this.selectedAttribute = 'selected';
    // En captura: antes de que la selección cambie se sabe si se pulsó el activo.
    this.addEventListener('click', this._onClick, true);
    this.addEventListener('selected-changed', () => this._syncTarget());
  }

  /** `true` si el teclado recorre de arriba abajo. */
  protected get vertical(): boolean {
    return false;
  }

  /** Cómo se colocan el icono y el rótulo de cada destino. */
  protected get itemLayout(): 'vertical' | 'horizontal' {
    return 'vertical';
  }

  protected override get _defaultRole(): string {
    return 'navigation';
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) this._link();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._targetWatch.stop();
    this._watch(null);
  }

  protected override firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    // Los destinos que lleguen o se vayan después también cuentan.
    this.renderRoot.addEventListener('slotchange', () => this.forceSynchronousItemUpdate());
    this._link();
    this._ensureOne();
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('for' as never)) this._link();
  }

  protected override _itemsChanged(added: HTMLElement[], removed: HTMLElement[]): void {
    super._itemsChanged(added, removed);
    this.applyLayout();
    queueMicrotask(() => this._ensureOne());
  }

  /** Pone en cada destino su disposición; quien cambie `itemLayout` la vuelve a llamar. */
  protected applyLayout(): void {
    for (const item of this.items) item.setAttribute('layout', this.itemLayout);
  }

  protected override _moveByKey(key: string, current: number): boolean {
    const rtl = getComputedStyle(this).direction === 'rtl';
    const next = this.vertical ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight';
    const previous = this.vertical ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft';
    if (key === next) this._walk(current, 1);
    else if (key === previous) this._walk(current < 0 ? 0 : current, -1);
    else if (key === 'Home' || key === 'End') return super._moveByKey(key, current);
    else return false;
    return true;
  }

  /** Siempre hay un destino activo, salvo que se diga otro que no está aquí. */
  private _ensureOne(): void {
    if (!this.hasUpdated || this.selectedItem) return;
    if (this.attrForSelected && this.selected !== undefined && this.selected !== null) return;
    const index = this.items.findIndex((item) => !item.hasAttribute('disabled'));
    if (index >= 0) this.selectIndex(index);
  }

  private readonly _onClick = (event: Event): void => {
    const item = event.composedPath().find((node) => this.items.includes(node as HTMLElement)) as HTMLElement | undefined;
    if (!item || item.hasAttribute('disabled') || item !== this.selectedItem) return;
    this.dispatchEvent(new CustomEvent('navigation-reselect', { detail: { item }, bubbles: true, composed: true }));
    const target = this.reselectScroll ? this._byId(this.reselectScroll) : null;
    target?.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };

  /* ---------- for ---------- */

  private _byId(id: string): HTMLElement | null {
    return ((this.getRootNode() as Document | ShadowRoot).getElementById?.(id) as HTMLElement | null) ?? null;
  }

  /** El destino puede llegar después, o cambiarse por otro. */
  private readonly _targetWatch = new IdWatch(this, () => this._link());

  private _link(): void {
    this._watch((this._targetWatch.watch([this.for])[0] as Pages | undefined) ?? null);
    this._syncTarget();
  }

  private _watch(target: Pages | null): void {
    if (target === this._watched) return;
    this._watched?.removeEventListener('selected-changed', this._onTargetSelected);
    this._watched = target;
    target?.addEventListener('selected-changed', this._onTargetSelected);
    if (target && !target.matches(':defined')) {
      void customElements.whenDefined(target.localName).then(() => this._syncTarget());
    }
  }

  private _syncTarget(): void {
    const target = this._watched;
    if (!target || this.selected === undefined || this.selected === null) return;
    if (target.selected !== this.selected) target.selected = this.selected;
  }

  private readonly _onTargetSelected = (): void => {
    const value = this._watched?.selected;
    if (value !== undefined && value !== null && value !== this.selected) this.selected = value as string | number;
  };
}
