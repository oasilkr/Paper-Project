/**
 * `iron-list` sobre Lit.
 *
 * API tomada de `@polymer/iron-list` 3.x; el cálculo de la lista virtual es
 * propio.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html, render as litRender, type PropertyDeclarations, type PropertyValues } from 'lit';
import { IronScrollTargetMixin, type IronScrollTarget } from '../iron-scroll-target-behavior/iron-scroll-target-behavior.js';
import { IronResizableMixin, type IronResizable } from '../iron-resizable-behavior/iron-resizable-behavior.js';
import { isControl } from '../iron-behaviors/row-action.js';
import { applyBindings, prepareTemplate, stampTemplate, type PreparedTemplate, type StampedTemplate } from '../iron-behaviors/template-stamp.js';

/** Lo que ve cada fila: `item`, `index`, `selected` y `tabIndex` (o los nombres de `as`, `index-as`, `selected-as`). */
export type ListModel = Record<string, unknown>;
export type RenderItem = (item: unknown, index: number, model: ListModel) => unknown;

interface Instance {
  root: HTMLElement;
  bindings: StampedTemplate['bindings'];
  index: number;
  /** La plantilla ya trae el `role` de la fila. */
  fixedRole: boolean;
  /** El papel de la fila lo pone la lista; se sabe la primera vez que se dibuja. */
  ours?: boolean;
  /** Lleva la posición y el total, y si es suya, el papel. */
  placed?: boolean;
}

const ESTIMATE = 48;

/** Sin papel propio, solo estas cajas son una fila cualquiera; un enlace o un botón ya son otra cosa. */
const isBox = (element: Element) => element.localName.includes('-') || /^(div|span|p|li)$/.test(element.localName);

/**
 * Lista virtual: con miles de datos, solo existen las filas que se ven (y unas
 * pocas más), que se reutilizan al desplazarse.
 *
 *     <iron-list id="lista" style="height: 400px" selection-enabled>
 *       <template>
 *         <paper-item>[[item.nombre]] <small>[[index]]</small></paper-item>
 *       </template>
 *     </iron-list>
 *     <script>lista.items = contactos;</script>
 *
 * La plantilla tiene un solo elemento. Enlaces como en el original, sin script:
 * `[[item.campo]]` en texto y en atributos; `campo$="[[…]]"` pone un atributo
 * (`true` lo pone vacío; `false` o nada lo quitan); `campo="[[…]]"` pone la
 * propiedad (`checked="[[selected]]"`); `[[!…]]` niega. Por seguridad no se
 * enlazan manejadores (`on…`) ni HTML, y se descarta un `href` `javascript:`
 * (motor común en `iron-behaviors/template-stamp`). En el ámbito: `item`,
 * `index`, `selected` y `tabIndex` (`as`, `index-as` y `selected-as` cambian
 * los tres primeros). Con Lit, `renderItem(item, index, model)` sustituye a la
 * plantilla. `modelForElement(nodo)` da el modelo de la fila de un nodo.
 *
 * Tamaño: la lista necesita alto (fijo o por flex) y se desplaza sola; o
 * `scroll-target` le da otro que se desplaza. Tras cambiar el contenido de
 * `items`, se asigna de nuevo o se llama a `requestUpdate('items')`.
 *
 * Selección: con un clic o Enter en la fila; no si es en un control de dentro.
 * La fila elegida lleva la clase `iron-selected` y `aria-selected`. Con elección,
 * la lista es un `listbox` y sus filas `option`; sin ella, una `list` y sus
 * filas `listitem` (también un `paper-item`), salvo que sean enlaces, botones o
 * lo que diga la plantilla. Cada una dice su posición y el total (añadido
 * propio). Un `role` puesto en la lista se respeta, y entonces el de las filas
 * también es del autor.
 *
 * Teclado: la lista maneja `tabindex` de las filas (una sola entra con Tab);
 * flechas arriba y abajo (y a los lados en rejilla) mueven el foco.
 *
 * Las filas que cambian de alto se recolocan solas (añadido propio), igual que
 * al cambiar el tamaño de la lista.
 *
 * Eventos: `selected-item-changed` (cambia `selectedItem`; `detail.value`),
 * `selected-items-changed` (cambia `selectedItems`; `detail.value`) e
 * `iron-resize` (ha cambiado de tamaño).
 *
 * Partes: `items` (el contenedor de las filas).
 *
 * @slot - La plantilla, un `<template>` con un solo elemento.
 */
export class IronList extends IronResizableMixin(IronScrollTargetMixin(LitElement)) implements IronResizable, IronScrollTarget {
  static override styles = css`
    :host {
      display: block;
      position: relative;
    }

    :host([data-scroller]) {
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
    }

    :host([hidden]) {
      display: none !important;
    }

    #items {
      position: relative;
    }

    :host(:not([grid])) #items > ::slotted(*) {
      width: 100%;
    }

    #items > ::slotted(*) {
      box-sizing: border-box;
      margin: 0;
      position: absolute;
      top: 0;
      left: 0;
      will-change: transform;
    }
  `;

  static override properties: PropertyDeclarations = {
    items: { type: Array },
    as: { type: String },
    indexAs: { type: String, attribute: 'index-as' },
    selectedAs: { type: String, attribute: 'selected-as' },
    grid: { type: Boolean, reflect: true },
    selectionEnabled: { type: Boolean, attribute: 'selection-enabled' },
    multiSelection: { type: Boolean, attribute: 'multi-selection' },
    scrollOffset: { type: Number, attribute: 'scroll-offset' },
    maxPhysicalCount: { type: Number, attribute: 'max-physical-count' },
    renderItem: { attribute: false },
  };

  /** Los datos, uno por fila. En el atributo, en JSON. */
  declare items: unknown[] | null | undefined;
  /** Cómo se llama el dato en la plantilla. */
  declare as: string;
  /** Cómo se llama el puesto, desde 0, en la plantilla. */
  declare indexAs: string;
  /** Cómo se llama en la plantilla si la fila está elegida. */
  declare selectedAs: string;
  /** Varias por línea, las que quepan. Todas miden lo mismo: lo que la primera. */
  declare grid: boolean;
  /** Al pulsar una fila, o con Intro, se elige. */
  declare selectionEnabled: boolean;
  /** Se pueden elegir varias. */
  declare multiSelection: boolean;
  /** Lo que hay por encima de la lista dentro de lo que se desplaza, en píxeles. */
  declare scrollOffset: number;
  /** Cuántas filas puede haber a la vez en la página, como mucho. */
  declare maxPhysicalCount: number;
  /** En lugar de la plantilla: una función que da la fila, con `html` de Lit. */
  declare renderItem: RenderItem | null | undefined;

  /** Sin `multi-selection`, el dato elegido o `null`. */
  selectedItem: unknown = null;
  /** Los datos elegidos, en el orden en que se eligieron. */
  selectedItems: unknown[] = [];

  private _prepared: PreparedTemplate | null = null;
  private _bound = new Map<number, Instance>();
  private _free: Instance[] = [];
  private _instances = new WeakMap<Element, Instance>();
  /** El `role` que la lista se ha puesto a sí misma. */
  private _ownRole: 'listbox' | 'list' | null = null;
  /** Las filas pueden ser elementos de una lista. */
  private _plainRows = false;
  private _sizes = new Map<unknown, number>();
  private _average = 0;
  private _offsets: number[] = [0];
  private _offsetsDirty = true;
  private _bindingsDirty = true;
  private _itemWidth = 0;
  private _itemHeight = 0;
  private _perRow = 1;
  private _focusedIndex = -1;
  private _rendering = false;
  private _frame = 0;
  private _selection = new Set<unknown>();
  private _observer: MutationObserver | undefined;
  private readonly _resize = new ResizeObserver(() => this._schedule());

  constructor() {
    super();
    this.as = 'item';
    this.indexAs = 'index';
    this.selectedAs = 'selected';
    this.grid = false;
    this.selectionEnabled = false;
    this.multiSelection = false;
    this.scrollOffset = 0;
    this.maxPhysicalCount = 500;
    this.addEventListener('iron-resize', () => this._schedule());
    this.addEventListener('click', this._onClick);
    this.addEventListener('keydown', this._onKeydown);
    this.addEventListener('focusin', this._onFocusin);
  }

  override get _defaultScrollTarget(): HTMLElement | null {
    return this;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._resize.observe(this);
    this._findTemplate();
    this._schedule();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._resize.disconnect();
    this._observer?.disconnect();
    this._observer = undefined;
    cancelAnimationFrame(this._frame);
    this._frame = 0;
  }

  override render() {
    return html`<div id="items" part="items"><slot></slot></div>`;
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    const map = changed as Map<PropertyKey, unknown>;
    if (map.has('scrollTarget')) this.toggleAttribute('data-scroller', this.scrollTarget === this);
    if (changed.has('multiSelection') && changed.get('multiSelection') !== undefined) this.clearSelection();
    if (changed.has('items')) {
      const items = this._list;
      for (const one of [...this._selection]) if (!items.includes(one)) this._selection.delete(one);
      if (map.get('items') !== undefined) this._announceSelection();
      this._offsetsDirty = true;
    }
    if (changed.has('renderItem')) this._discardInstances();
    if (changed.has('selectionEnabled') || changed.has('multiSelection')) this._updateRole();
    if (changed.has('grid')) {
      this._itemWidth = 0;
      this._itemHeight = 0;
      this._offsetsDirty = true;
    }
    if (['items', 'as', 'indexAs', 'selectedAs', 'renderItem', 'selectionEnabled', 'grid'].some((key) => map.has(key))) {
      this._bindingsDirty = true;
    }
    this._render();
  }

  /** `listbox` mientras se pueda elegir y, si no, `list`; si el autor no puso otro. */
  private _updateRole(): void {
    if (!this._ownRole && this.hasAttribute('role')) return;
    this._ownRole = this.selectionEnabled ? 'listbox' : this._plainRows ? 'list' : null;
    if (this._ownRole) this.setAttribute('role', this._ownRole);
    else this.removeAttribute('role');
    if (this.selectionEnabled && this.multiSelection) this.setAttribute('aria-multiselectable', 'true');
    else this.removeAttribute('aria-multiselectable');
  }

  // --- Modelo -------------------------------------------------------------

  private get _list(): unknown[] {
    return Array.isArray(this.items) ? this.items : [];
  }

  private _model(index: number): ListModel {
    return {
      [this.as]: this._list[index],
      [this.indexAs]: index,
      [this.selectedAs]: this._selection.has(this._list[index]),
      tabIndex: this._tabTarget() === index ? 0 : -1,
    };
  }

  /** El modelo de la fila que contiene `element`, o `null`. */
  modelForElement(element: Element | null): ListModel | null {
    const instance = this._instanceFor(element);
    return instance ? this._model(instance.index) : null;
  }

  private _instanceFor(node: EventTarget | null): Instance | null {
    let element = node instanceof Element ? node : null;
    while (element && element.parentElement !== this) element = element.parentElement;
    const instance = element ? this._instances.get(element) : undefined;
    return instance && this._bound.get(instance.index) === instance ? instance : null;
  }

  // --- Plantilla y filas ----------------------------------------------------

  private _findTemplate(): void {
    if (this._prepared) return;
    const template = this.querySelector<HTMLTemplateElement>(':scope > template');
    if (template) {
      this._prepared = prepareTemplate(template);
      this._bindingsDirty = true;
      this._schedule();
      return;
    }
    if (this._observer) return;
    this._observer = new MutationObserver(() => {
      if (!this.querySelector(':scope > template')) return;
      this._observer?.disconnect();
      this._observer = undefined;
      this._findTemplate();
    });
    this._observer.observe(this, { childList: true });
  }

  /** Quita todas las filas; se crean de nuevo al dibujar. */
  private _discardInstances(): void {
    for (const instance of [...this._bound.values(), ...this._free]) {
      instance.root.remove();
      this._resize.unobserve(instance.root);
    }
    this._bound.clear();
    this._free = [];
  }

  private _create(): Instance | null {
    let root: HTMLElement | null = null;
    let bindings: Instance['bindings'] = [];
    if (this.renderItem) {
      root = document.createElement('div');
    } else if (this._prepared) {
      const stamped = stampTemplate(this._prepared);
      bindings = stamped.bindings;
      root = stamped.fragment.firstElementChild as HTMLElement | null;
    }
    if (!root) return null;
    const instance: Instance = { root, bindings, index: -1, fixedRole: root.hasAttribute('role') };
    this._instances.set(root, instance);
    this._resize.observe(root);
    return instance;
  }

  private _apply(instance: Instance): void {
    const index = instance.index;
    const model = this._model(index);
    if (this.renderItem) litRender(this.renderItem(this._list[index], index, model), instance.root);
    applyBindings(instance.bindings, model);
    const selected = this._selection.has(this._list[index]);
    instance.root.classList.toggle('iron-selected', selected);
    if (this.selectionEnabled) instance.root.setAttribute('aria-selected', String(selected));
    else instance.root.removeAttribute('aria-selected');
    this._applyRole(instance);
  }

  /** Cada fila dice su lugar: en la página solo están las que se ven. */
  private _applyRole(instance: Instance): void {
    const { root } = instance;
    if (instance.ours === undefined) {
      const role = root.getAttribute('role');
      // Un `paper-item` se dice `option` él solo, haya o no de qué elegir.
      instance.ours = !instance.fixedRole && (role === null || role === 'option');
      const plain = instance.ours && (role !== null || isBox(root));
      if (plain !== this._plainRows) {
        this._plainRows = plain;
        this._updateRole();
      }
    }
    if (this._ownRole) {
      if (instance.ours) root.setAttribute('role', this._ownRole === 'listbox' ? 'option' : 'listitem');
      // Un `listitem` no se llama como su contenido: al llegar con el teclado no se leería nada.
      if (this._ownRole === 'list' && !root.hasAttribute('aria-labelledby')) root.ariaLabelledByElements = [root];
      root.setAttribute('aria-posinset', String(instance.index + 1));
      root.setAttribute('aria-setsize', String(this._list.length));
      instance.placed = true;
      return;
    }
    if (!instance.placed) return;
    for (const name of instance.ours ? ['role', 'aria-posinset', 'aria-setsize'] : ['aria-posinset', 'aria-setsize']) root.removeAttribute(name);
    instance.placed = false;
  }

  // --- Dibujo ---------------------------------------------------------------

  private _schedule(): void {
    if (this._frame || !this.isConnected) return;
    this._frame = requestAnimationFrame(() => {
      this._frame = 0;
      this._render();
    });
  }

  private get _itemsBox(): HTMLElement | null {
    return this.renderRoot?.querySelector?.('#items') ?? null;
  }

  private _viewport(): { start: number; top: number; height: number; width: number } {
    const scroller = this.scrollTarget;
    const box = this._itemsBox;
    if (!scroller || !box) return { start: 0, top: 0, height: 0, width: 0 };
    const page = scroller === this.ownerDocument.documentElement;
    const rect = box.getBoundingClientRect();
    let start: number;
    if (this.scrollOffset) start = this.scrollOffset;
    else if (page) start = rect.top + window.scrollY;
    else start = rect.top - scroller.getBoundingClientRect().top - scroller.clientTop + scroller.scrollTop;
    const scrollTop = page ? window.scrollY : scroller.scrollTop;
    const height = page ? window.innerHeight : scroller.clientHeight;
    return { start, top: scrollTop - start, height, width: box.clientWidth };
  }

  private _computeOffsets(): void {
    const items = this._list;
    const estimate = this._average || ESTIMATE;
    const offsets = new Array<number>(items.length + 1);
    offsets[0] = 0;
    for (let i = 0; i < items.length; i++) offsets[i + 1] = offsets[i]! + (this._sizes.get(items[i]) ?? estimate);
    this._offsets = offsets;
    this._offsetsDirty = false;
  }

  /** Primer índice cuya fila acaba después de `y`. */
  private _indexAt(y: number): number {
    const offsets = this._offsets;
    const count = offsets.length - 1;
    let low = 0;
    let high = count - 1;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (offsets[middle + 1]! <= y) low = middle + 1;
      else high = middle;
    }
    return Math.max(0, Math.min(low, count - 1));
  }

  private _range(view: { top: number; height: number; width: number }): [number, number] {
    const count = this._list.length;
    const buffer = Math.max(view.height * 0.5, 100);
    const from = Math.max(0, view.top - buffer);
    const to = view.top + view.height + buffer;
    let start: number;
    let end: number;
    if (this.grid) {
      if (!this._itemWidth || !this._itemHeight) return [0, Math.min(1, count)];
      this._perRow = Math.max(1, Math.floor(view.width / this._itemWidth));
      start = Math.floor(from / this._itemHeight) * this._perRow;
      end = Math.ceil(to / this._itemHeight) * this._perRow;
    } else {
      start = this._indexAt(from);
      end = start;
      while (end < count && this._offsets[end]! < to) end++;
    }
    start = Math.min(start, count);
    end = Math.min(count, Math.max(end, start + 1), start + this.maxPhysicalCount);
    return [start, end];
  }

  private _bindRange(start: number, end: number): void {
    const keep = new Set<number>();
    for (let index = start; index < end; index++) keep.add(index);
    // La fila con el foco no se reutiliza aunque salga de la vista.
    const focused = this._bound.get(this._focusedIndex);
    if (focused && focused.root.contains(document.activeElement)) keep.add(this._focusedIndex);
    for (const [index, instance] of this._bound) {
      if (keep.has(index)) continue;
      this._bound.delete(index);
      this._free.push(instance);
    }
    for (const index of keep) {
      const bound = this._bound.get(index);
      if (bound) {
        if (this._bindingsDirty) this._apply(bound);
        continue;
      }
      const instance = this._free.pop() ?? this._create();
      if (!instance) break;
      instance.index = index;
      this._bound.set(index, instance);
      if (instance.root.parentNode !== this) this.append(instance.root);
      this._apply(instance);
    }
    for (const instance of this._free) instance.root.remove();
    this._bindingsDirty = false;
    this._updateTabIndexes();
  }

  /** Mide las filas; `true` si algo cambió. */
  private _measure(): boolean {
    const items = this._list;
    if (this.grid) {
      const first = this._bound.values().next().value as Instance | undefined;
      if (!first) return false;
      const width = first.root.offsetWidth;
      const height = first.root.offsetHeight;
      if (!width || !height || (width === this._itemWidth && height === this._itemHeight)) return false;
      this._itemWidth = width;
      this._itemHeight = height;
      return true;
    }
    let changed = false;
    for (const [index, instance] of this._bound) {
      const height = instance.root.offsetHeight;
      if (height > 0 && this._sizes.get(items[index]) !== height) {
        this._sizes.set(items[index], height);
        changed = true;
      }
    }
    if (changed) {
      let total = 0;
      for (const size of this._sizes.values()) total += size;
      this._average = total / this._sizes.size;
      this._offsetsDirty = true;
    }
    return changed;
  }

  private _position(view: { width: number }): void {
    const box = this._itemsBox;
    if (!box) return;
    const count = this._list.length;
    if (this.grid) {
      const rtl = getComputedStyle(this).direction === 'rtl';
      const offset = (view.width - this._perRow * this._itemWidth) / 2;
      for (const [index, instance] of this._bound) {
        const x = Math.floor((index % this._perRow) * this._itemWidth + offset);
        const y = Math.floor(index / this._perRow) * this._itemHeight;
        instance.root.style.transform = `translate3d(${rtl ? -x : x}px, ${y}px, 0)`;
      }
      box.style.height = `${Math.ceil(count / this._perRow) * this._itemHeight}px`;
      return;
    }
    for (const [index, instance] of this._bound) instance.root.style.transform = `translate3d(0, ${this._offsets[index]}px, 0)`;
    box.style.height = `${this._offsets[count] ?? 0}px`;
  }

  private _render(): void {
    if (this._rendering || !this.isConnected || !this.hasUpdated) return;
    const box = this._itemsBox;
    if (!box) return;
    this._rendering = true;
    try {
      const count = this._list.length;
      if (!count || (!this._prepared && !this.renderItem)) {
        this._bindRange(0, 0);
        box.style.height = '0px';
        return;
      }
      if (!this.getClientRects().length) return;
      for (let pass = 0; pass < 5; pass++) {
        if (this._offsetsDirty && !this.grid) this._computeOffsets();
        const view = this._viewport();
        const anchor = this.grid || view.top <= 0 ? -1 : this._indexAt(view.top);
        const before = anchor >= 0 ? this._offsets[anchor]! : 0;
        const [start, end] = this._range(view);
        this._bindRange(start, end);
        const changed = this._measure();
        if (changed && !this.grid) this._computeOffsets();
        this._position(view);
        // Si cambiaron filas de encima, lo que se veía sigue en su sitio.
        if (anchor >= 0 && changed) {
          const delta = this._offsets[anchor]! - before;
          if (delta) this.scroll({ top: view.start + view.top + delta, behavior: 'instant' });
        }
        if (!changed) break;
      }
    } finally {
      this._rendering = false;
    }
  }

  override _scrollHandler(): void {
    this._render();
  }

  // --- Visibles y desplazamiento ---------------------------------------------

  /** Índice de la primera fila visible. */
  get firstVisibleIndex(): number {
    const count = this._list.length;
    if (!count) return 0;
    const view = this._viewport();
    if (this.grid) return this._itemHeight ? Math.min(count - 1, Math.max(0, Math.floor(view.top / this._itemHeight) * this._perRow)) : 0;
    if (this._offsetsDirty) this._computeOffsets();
    return this._indexAt(Math.max(0, view.top));
  }

  /** Índice de la última fila visible. */
  get lastVisibleIndex(): number {
    const count = this._list.length;
    if (!count) return 0;
    const view = this._viewport();
    const bottom = view.top + view.height;
    if (this.grid) {
      if (!this._itemHeight) return 0;
      return Math.min(count - 1, Math.ceil(bottom / this._itemHeight) * this._perRow - 1);
    }
    if (this._offsetsDirty) this._computeOffsets();
    let index = this._indexAt(Math.max(0, bottom - 1));
    while (index > 0 && this._offsets[index]! >= bottom) index--;
    return index;
  }

  /** Desplaza hasta que la fila `index` quede arriba. */
  scrollToIndex(index: number): void {
    const count = this._list.length;
    if (!count || typeof index !== 'number' || index < 0 || index >= count) return;
    for (let pass = 0; pass < 3; pass++) {
      if (this._offsetsDirty && !this.grid) this._computeOffsets();
      const view = this._viewport();
      const y = this.grid ? Math.floor(index / this._perRow) * this._itemHeight : this._offsets[index]!;
      this.scroll({ top: view.start + y, behavior: 'instant' });
      this._render();
    }
  }

  /** Desplaza hasta que la fila de ese dato quede arriba. */
  scrollToItem(item: unknown): void {
    this.scrollToIndex(this._list.indexOf(item));
  }

  /** Lleva el foco a la fila `index`, desplazando si hace falta. */
  focusItem(index: number): void {
    const count = this._list.length;
    if (index < 0 || index >= count) return;
    if (index < this.firstVisibleIndex || index > this.lastVisibleIndex) this.scrollToIndex(index);
    this._focusedIndex = index;
    this._render();
    const instance = this._bound.get(index);
    if (!instance) return;
    this._updateTabIndexes();
    instance.root.focus();
  }

  /** Vuelve a medir la fila de `index` (si está en la página). */
  updateSizeForIndex(index: number): void {
    if (!this._bound.has(index)) return;
    this._sizes.delete(this._list[index]);
    this._offsetsDirty = true;
    this._render();
  }

  /** Vuelve a medir la fila de ese dato. */
  updateSizeForItem(item: unknown): void {
    this.updateSizeForIndex(this._list.indexOf(item));
  }

  // --- Selección ------------------------------------------------------------

  /** Elige un dato. */
  selectItem(item: unknown): void {
    if (!this._list.includes(item) || this._selection.has(item)) return;
    if (!this.multiSelection) this._selection.clear();
    this._selection.add(item);
    this._selectionChanged();
  }

  /** Elige el que ocupa ese puesto, contando desde 0. */
  selectIndex(index: number): void {
    if (index >= 0 && index < this._list.length) this.selectItem(this._list[index]);
  }

  /** Deja de estar elegido. */
  deselectItem(item: unknown): void {
    if (this._selection.delete(item)) this._selectionChanged();
  }

  /** Deja de estar elegido el de ese puesto. */
  deselectIndex(index: number): void {
    this.deselectItem(this._list[index]);
  }

  /** Lo elige si no lo estaba, y al revés. */
  toggleSelectionForItem(item: unknown): void {
    if (this._selection.has(item)) this.deselectItem(item);
    else this.selectItem(item);
  }

  /** Lo mismo, por su puesto. */
  toggleSelectionForIndex(index: number): void {
    if (index >= 0 && index < this._list.length) this.toggleSelectionForItem(this._list[index]);
  }

  /** Ninguno queda elegido. */
  clearSelection(): void {
    if (!this._selection.size) return;
    this._selection.clear();
    this._selectionChanged();
  }

  private _selectionChanged(): void {
    this._announceSelection();
    this._bindingsDirty = true;
    this._render();
  }

  private _announceSelection(): void {
    const items = [...this._selection];
    const item: unknown = this.multiSelection ? null : (items[0] ?? null);
    if (item !== this.selectedItem) {
      this.selectedItem = item;
      this.dispatchEvent(new CustomEvent('selected-item-changed', { detail: { value: item } }));
    }
    if (items.length !== this.selectedItems.length || items.some((one, i) => one !== this.selectedItems[i])) {
      this.selectedItems = items;
      this.dispatchEvent(new CustomEvent('selected-items-changed', { detail: { value: items } }));
    }
  }

  // --- Foco, teclado y clics ------------------------------------------------

  /** La fila que entra con Tab: la del foco si existe; si no, la primera visible. */
  private _tabTarget(): number {
    return this._bound.has(this._focusedIndex) ? this._focusedIndex : this._firstBoundVisible();
  }

  private _firstBoundVisible(): number {
    if (!this._bound.size) return -1;
    const first = this.firstVisibleIndex;
    if (this._bound.has(first)) return first;
    return Math.min(...this._bound.keys());
  }

  private _updateTabIndexes(): void {
    const target = this._tabTarget();
    for (const [index, instance] of this._bound) instance.root.tabIndex = index === target ? 0 : -1;
  }

  private readonly _onFocusin = (event: FocusEvent): void => {
    const instance = this._instanceFor(event.target);
    if (!instance || instance.index === this._focusedIndex) return;
    this._focusedIndex = instance.index;
    this._updateTabIndexes();
  };

  private readonly _onKeydown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const instance = this._instanceFor(event.target);
    if (!instance || instance.root !== event.target) return;
    const row = this.grid ? this._perRow : 1;
    const step: Record<string, number> = { ArrowDown: row, ArrowUp: -row };
    if (this.grid) Object.assign(step, { ArrowRight: 1, ArrowLeft: -1 });
    if (event.key in step) {
      event.preventDefault();
      const next = instance.index + step[event.key]!;
      if (next >= 0 && next < this._list.length) this.focusItem(next);
    } else if (event.key === 'Enter' && this.selectionEnabled) {
      this.toggleSelectionForIndex(instance.index);
    }
  };

  private readonly _onClick = (event: MouseEvent): void => {
    if (!this.selectionEnabled) return;
    const instance = this._instanceFor(event.target);
    if (!instance) return;
    // Un clic en un control de la fila es del control.
    const path = event.composedPath();
    for (const node of path.slice(0, path.indexOf(instance.root))) {
      if (node instanceof Element && isControl(node)) return;
    }
    this.toggleSelectionForIndex(instance.index);
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'iron-list': IronList;
  }
}

if (!customElements.get('iron-list')) customElements.define('iron-list', IronList);
