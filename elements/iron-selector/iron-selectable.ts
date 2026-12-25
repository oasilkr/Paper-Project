/**
 * `IronSelectableBehavior` e `IronMultiSelectableBehavior` como clase base.
 *
 * Comportamiento tomado de `@polymer/iron-selector` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, html, type PropertyDeclarations } from 'lit';
import { isAside, isSeparator } from '../iron-behaviors/composition.js';
import { fromRowAction } from '../iron-behaviors/row-action.js';

/** Índice del elemento, o el valor de su atributo `attrForSelected`. */
export type IronSelectableValue = string | number;

const EXCLUDED = new Set(['template', 'style', 'script']);


/**
 * Base de las listas con selección sobre sus hijos.
 *
 * Atributos: `selected`, `multi`, `selected-values`, `attr-for-selected`,
 * `selectable`, `selected-class`, `selected-attribute`, `fallback-selection` y
 * `activate-event`. Propiedades de solo lectura
 * `items`, `selectedItem`, `selectedItems`.
 *
 * Eventos: `selected-changed` (cambió `selected`), `selected-values-changed` (cambió `selectedValues`),
 * `selected-item-changed` (cambió `selectedItem`), `selected-items-changed`
 * (cambió `selectedItems`), `items-changed` (cambió `items`), `iron-activate` (se
 * va a elegir uno, con clic o teclado; se puede impedir), `iron-select`
 * (se ha elegido uno), `iron-deselect` (ha dejado de estar elegido) e
 * `iron-items-changed` (han entrado o salido elementos).
 *
 * Lo que ocurre en un control con `slot="item-action"` dentro de un elemento
 * no lo selecciona, tampoco lo que ocurre en un diálogo o un desplegable
 * declarado dentro. Un rótulo, una insignia, un diálogo, un aviso o un
 * desplegable puestos entre los hijos no son elementos de la lista, salvo que
 * `selectable` los pida.
 *
 * `selectedValues` hay que reemplazarlo; modificar la lista no se detecta.
 */
export abstract class IronSelectableElement extends LitElement {
  static readonly keepsOwnChoices: boolean = true;

  static override properties: PropertyDeclarations = {
    selected: {},
    selectedValues: { type: Array, attribute: 'selected-values' },
    multi: { type: Boolean },
    attrForSelected: { type: String, attribute: 'attr-for-selected' },
    selectable: { type: String },
    selectedClass: { type: String, attribute: 'selected-class' },
    selectedAttribute: { type: String, attribute: 'selected-attribute' },
    fallbackSelection: { attribute: 'fallback-selection' },
    activateEvent: { type: String, attribute: 'activate-event' },
  };

  /** Un selector CSS: solo se eligen los que lo cumplen. */
  declare selectable: string | undefined;
  /** La clase que se pone al elegido. */
  declare selectedClass: string;
  /** El atributo que se pone al elegido. */
  declare selectedAttribute: string | undefined;
  /** El que se elige si el valor de `selected` no es el de ninguno. */
  declare fallbackSelection: IronSelectableValue | undefined;

  private _selected: IronSelectableValue | null | undefined;
  private _selectedValues: IronSelectableValue[] = [];
  private _multi = false;
  private _attrForSelected: string | undefined;
  private _activateEvent = 'click';
  private _items: HTMLElement[] = [];
  /** Elementos marcados ahora mismo, en orden de selección. */
  private _selection: HTMLElement[] = [];
  private _selectedItem: HTMLElement | null = null;

  constructor() {
    super();
    this.selectedClass = 'iron-selected';
  }

  /** El valor del elegido: su puesto, desde 0, o lo que diga `attrForSelected`. */
  get selected(): IronSelectableValue | null | undefined {
    return this._selected;
  }

  set selected(value: IronSelectableValue | null | undefined) {
    if (value === this._selected) return;
    this._selected = value;
    this._updateSelected();
    this._notify('selected-changed', value);
  }

  /** Los valores elegidos, con `multi`. Se reemplaza la lista entera: modificarla no se nota. */
  get selectedValues(): IronSelectableValue[] {
    return this._selectedValues;
  }

  set selectedValues(value: IronSelectableValue[] | null | undefined) {
    const next = value ?? [];
    if (next === this._selectedValues) return;
    this._selectedValues = next;
    this._updateSelected();
    this._notify('selected-values-changed', next);
  }

  /** Se pueden elegir varios. */
  get multi(): boolean {
    return this._multi;
  }

  set multi(value: boolean) {
    if (value === this._multi) return;
    this._multi = value;
    this._multiChanged();
    this._updateSelected();
  }

  /** El atributo cuyo valor usa `selected`. Sin él, `selected` es el puesto, desde 0. */
  get attrForSelected(): string | undefined {
    return this._attrForSelected;
  }

  set attrForSelected(value: string | null | undefined) {
    const next = value ?? undefined;
    if (next === this._attrForSelected) return;
    // La selección actual se traduce al nuevo tipo de valor.
    const current = [...this._selection];
    this._attrForSelected = next;
    if (!current.length) this._updateSelected();
    else if (this.multi) this.selectedValues = current.map((item) => this._valueForItem(item)!);
    else this.selected = this._valueForItem(current[0]!);
  }

  /** El evento que elige. */
  get activateEvent(): string {
    return this._activateEvent;
  }

  set activateEvent(value: string | null | undefined) {
    const next = value ?? '';
    if (next === this._activateEvent) return;
    if (this.isConnected) this._listen(false);
    this._activateEvent = next;
    if (this.isConnected) this._listen(true);
  }

  /** Los elementos que se pueden elegir. */
  get items(): HTMLElement[] {
    return this._items;
  }

  /** El elemento elegido. */
  get selectedItem(): HTMLElement | null {
    return this._selectedItem;
  }

  /** Los elementos elegidos, con `multi`. */
  get selectedItems(): HTMLElement[] {
    return [...this._selection];
  }

  /** Qué puesto ocupa un elemento; -1 si no es de los que se eligen. */
  indexOf(item: Element | null | undefined): number {
    return this._items.indexOf(item as HTMLElement);
  }

  /** Selecciona un valor; con `multi`, lo alterna. */
  select(value: IronSelectableValue): void {
    if (!this.multi) {
      this.selected = value;
      return;
    }
    this.selectedValues = this._selectedValues.includes(value)
      ? this._selectedValues.filter((other) => other !== value)
      : [...this._selectedValues, value];
  }

  /** Elige el que ocupa ese puesto, contando desde 0. */
  selectIndex(index: number): void {
    const value = this._indexToValue(index);
    if (value !== null) this.select(value);
  }

  /** Elige el siguiente; del último pasa al primero. */
  selectNext(): void {
    this._step(1);
  }

  /** Elige el anterior; del primero pasa al último. */
  selectPrevious(): void {
    this._step(-1);
  }

  /** Vuelve a leer los hijos sin esperar a `slotchange`. */
  forceSynchronousItemUpdate(): void {
    this._updateItems();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._listen(true);
    if (this.children.length) this._updateItems();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._listen(false);
  }

  protected override updated(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('selectable')) this._updateItems();
    if (changed.has('fallbackSelection')) this._updateSelected();
  }

  override render() {
    return html`<slot @slotchange=${this._updateItems}></slot>`;
  }

  /** Marca o desmarca un elemento. */
  protected _applySelection(item: HTMLElement, selected: boolean): void {
    if (this.selectedClass) item.classList.toggle(this.selectedClass, selected);
    if (this.selectedAttribute) item.toggleAttribute(this.selectedAttribute, selected);
    this._selectionChange();
    this._fire(selected ? 'iron-select' : 'iron-deselect', { item });
  }

  protected _multiChanged(): void {}

  /** Se llama después de cambiar la lista de elementos. */
  protected _itemsChanged(_added: HTMLElement[], _removed: HTMLElement[]): void {}

  protected _isSelected(item: HTMLElement): boolean {
    return this._selection.includes(item);
  }

  protected _valueForItem(item: HTMLElement): IronSelectableValue | null {
    if (!this.attrForSelected) {
      const index = this.indexOf(item);
      return index === -1 ? null : index;
    }
    const property = this.attrForSelected.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
    const value = (item as unknown as Record<string, unknown>)[property];
    return (value ?? item.getAttribute(this.attrForSelected)) as IronSelectableValue | null;
  }

  protected _valueToItem(value: IronSelectableValue | null | undefined): HTMLElement | undefined {
    if (value === null || value === undefined) return undefined;
    if (!this.attrForSelected) return this._items[Number(value)];
    return this._items.find((item) => String(this._valueForItem(item)) === String(value));
  }

  protected _indexToValue(index: number): IronSelectableValue | null {
    if (!this.attrForSelected) return index;
    const item = this._items[index];
    return item ? this._valueForItem(item) : null;
  }

  protected _notify(type: string, value: unknown): void {
    this.dispatchEvent(new CustomEvent(type, { detail: { value } }));
  }

  private _fire(type: string, detail: unknown, cancelable = false): boolean {
    return this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true, cancelable }));
  }

  private _step(direction: 1 | -1): void {
    const length = this._items.length;
    if (!length) return;
    const current = this._valueToItem(this.selected);
    const start = current ? this.indexOf(current) : direction === 1 ? -1 : 0;
    const value = this._indexToValue((start + direction + length) % length);
    if (value !== null) this.selected = value;
  }

  private _updateItems(): void {
    const nodes = [...this.children].flatMap((child) =>
      child instanceof HTMLSlotElement ? child.assignedElements({ flatten: true }) : [child],
    ) as HTMLElement[];
    const items = nodes.filter(
      (node) => !EXCLUDED.has(node.localName) && !isSeparator(node) && (this.selectable ? node.matches(this.selectable) : !isAside(node)),
    );
    const added = items.filter((item) => !this._items.includes(item));
    const removed = this._items.filter((item) => !items.includes(item));
    if (!added.length && !removed.length && items.every((item, i) => item === this._items[i])) return;
    this._items = items;
    this._updateSelected();
    this._itemsChanged(added, removed);
    this._notify('items-changed', items);
    this.dispatchEvent(new CustomEvent('iron-items-changed', { detail: { addedNodes: added, removedNodes: removed } }));
  }

  private _updateSelected(): void {
    const values = this.multi ? this._selectedValues : [this.selected];
    const wanted = values.map((value) => this._valueToItem(value)).filter((item) => item !== undefined);
    for (const item of [...this._selection]) {
      if (!wanted.includes(item)) this._setItemSelected(item, false);
    }
    for (const item of wanted) this._setItemSelected(item, true);

    const fallback = this.fallbackSelection;
    if (fallback === undefined || this._selection.length || !this._valueToItem(fallback)) return;
    this.select(fallback);
  }

  private _setItemSelected(item: HTMLElement, selected: boolean): void {
    if (selected === this._isSelected(item)) return;
    if (selected) this._selection.push(item);
    else this._selection.splice(this._selection.indexOf(item), 1);
    this._applySelection(item, selected);
  }

  private _selectionChange(): void {
    this._notify('selected-items-changed', this.selectedItems);
    const first = this._selection[0] ?? null;
    if (first === this._selectedItem) return;
    this._selectedItem = first;
    this._notify('selected-item-changed', first);
  }

  private _listen(add: boolean): void {
    if (!this._activateEvent) return;
    this[add ? 'addEventListener' : 'removeEventListener'](this._activateEvent, this._activate);
  }

  private readonly _activate = (event: Event): void => {
    if (!this._canActivate()) return;
    for (const node of event.composedPath()) {
      if (node === this) return;
      const index = this.indexOf(node as Element);
      if (index < 0) continue;
      const item = node as HTMLElement;
      const value = this._indexToValue(index);
      if (value === null || fromRowAction(event, item)) return;
      this._activateItem(value, item);
      return;
    }
  };

  protected _canActivate(): boolean {
    return true;
  }

  /** Elige a petición del usuario; `iron-activate` puede impedirlo. */
  protected _activateItem(value: IronSelectableValue, item: HTMLElement): void {
    if (this._fire('iron-activate', { selected: value, item }, true)) this.select(value);
  }
}
