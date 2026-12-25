/**
 * `IronMenuBehavior` como clase base sobre Lit.
 *
 * Comportamiento tomado de `@polymer/iron-menu-behavior` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { type PropertyDeclarations } from 'lit';
import { inNestedPopup, inOwnFocusScope, isHelper } from '../iron-behaviors/composition.js';
import { ROW_ACTION_SLOT, ROW_ICON_SLOT, fromRowAction, isRowAction, itemText } from '../iron-behaviors/row-action.js';
import { IronSelectableElement, type IronSelectableValue } from '../iron-selector/iron-selectable.js';

const SEARCH_RESET_MS = 1000;
/* Con `editable`, un `paper-slider` no tiene `tabindex`, pero sabe recibir el foco. */
const FOCUSABLE = 'button, a[href], input, select, textarea, [tabindex], paper-slider';

/** Un elemento deshabilitado, cerrado u oculto (al filtrar la lista) no se recorre. */
const isUnavailable = (item: Element) =>
  item.hasAttribute('disabled') || item.hasAttribute('dismissed') || item.hasAttribute('hidden');

const setTabindex = (element: Element, value: string) => {
  if (element.getAttribute('tabindex') !== value) element.setAttribute('tabindex', value);
};

/** Roles en los que vale `aria-selected`; los demás dicen lo elegido a su manera (`aria-checked`, `aria-current`). */
const SELECTED_ROLES = new Set(['option', 'tab', 'row', 'gridcell', 'treeitem']);

const markSelected = (item: Element, selected: boolean) => {
  const role = item.getAttribute('role');
  if (role && !SELECTED_ROLES.has(role)) item.removeAttribute('aria-selected');
  else item.setAttribute('aria-selected', String(selected));
};

/**
 * Lista seleccionable que se maneja con teclado. Un solo elemento está en el
 * orden de tabulación: el que tuvo el foco, el seleccionado o el primero.
 *
 * Atributos propios: `disabled`, `attr-for-item-title`. De solo lectura:
 * `focusedItem` (el elemento con el foco, o el último que lo tuvo).
 *
 * Evento: `focused-item-changed` (el foco pasa a otro elemento).
 *
 * Teclado: flechas arriba y abajo, Inicio, Fin, Escape (quita el foco) y
 * escribir el principio del texto de un elemento.
 *
 * Un elemento puede tener acciones: al final (`slot="item-action"`) y al inicio
 * (un control con `slot="item-icon"`). Solo las del elemento tabulable entran
 * en el orden de tabulación. Las flechas laterales las recorren como se ven
 * (inicio, fila, final; al revés en RTL) y Escape regresa a la fila. No está en
 * el original. Los elementos cerrados (`dismissed`) y los ocultos (`hidden`) se
 * saltan, como los deshabilitados.
 *
 * Una acción puede ser otra pieza (un desplegable, un grupo de opciones, otra
 * lista): lo que ella maneja por dentro no se toca, y las teclas que nacen en
 * un desplegable o un diálogo declarado dentro de la lista no la mueven. Los
 * rótulos e insignias no cuentan como acciones.
 *
 * @slot - Los elementos de la lista.
 */
export abstract class IronMenuElement extends IronSelectableElement {
  static readonly keepsOwnFocus: boolean = true;

  static override properties: PropertyDeclarations = {
    disabled: { type: Boolean, reflect: true },
    attrForItemTitle: { type: String, attribute: 'attr-for-item-title' },
  };

  /** Deshabilita el conjunto: no se elige ni recibe el foco. */
  declare disabled: boolean;
  /** De qué propiedad o atributo sale el texto con el que se busca al teclear. */
  declare attrForItemTitle: string | undefined;

  private _focusedItem: HTMLElement | null = null;
  private _search = '';
  private _searchTimer: ReturnType<typeof setTimeout> | undefined;
  /** `tabindex` propio de las acciones que están fuera del orden de tabulación. */
  private readonly _actionTabindex = new WeakMap<Element, string | null>();
  /** Deshabilitar un elemento o cambiar sus acciones afecta a la tabulación. */
  private readonly _itemObserver = new MutationObserver((records) => {
    const inItem = (node: Node) => this.items.some((item) => item.contains(node));
    if (records.some((record) => inItem(record.target))) this._resetTabindices();
  });

  constructor() {
    super();
    this.disabled = false;
    this.addEventListener('keydown', this._onKeyDown);
    this.addEventListener('focusin', this._onFocusIn);
  }

  get focusedItem(): HTMLElement | null {
    return this._focusedItem;
  }

  /** Uno de formulario cuenta también el `fieldset` que lo contiene. */
  get _isDisabled(): boolean {
    return this.disabled;
  }

  protected get _defaultRole(): string {
    return 'menu';
  }

  /** Un elemento deshabilitado no se puede seleccionar. */
  override select(value: IronSelectableValue): void {
    const item = this._valueToItem(value);
    if (item?.hasAttribute('disabled')) return;
    if (item) this._moveTo(item, this._hasFocus());
    super.select(value);
  }

  /** Lleva el foco al elemento que está en el orden de tabulación. */
  override focus(options?: FocusOptions): void {
    const item = this._tabStop();
    if (item) item.focus(options);
    else super.focus(options);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) this.setAttribute('role', this._defaultRole);
    this._resetTabindices();
    this._itemObserver.observe(this, { subtree: true, childList: true, attributeFilter: ['disabled', 'dismissed', 'hidden', 'role', 'tabindex', 'slot'] });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._itemObserver.disconnect();
    clearTimeout(this._searchTimer);
    this._search = '';
  }

  protected override updated(changed: Map<PropertyKey, unknown>): void {
    super.updated(changed);
    if (!changed.has('disabled') || (!this.disabled && changed.get('disabled') === undefined)) return;
    this.setAttribute('aria-disabled', String(this.disabled));
    this._resetTabindices();
  }

  protected override _applySelection(item: HTMLElement, selected: boolean): void {
    markSelected(item, selected);
    super._applySelection(item, selected);
    if (!this._hasFocus()) {
      this._focusedItem = null;
      this._resetTabindices();
    }
  }

  protected override _multiChanged(): void {
    if (this.multi) this.setAttribute('aria-multiselectable', 'true');
    else this.removeAttribute('aria-multiselectable');
  }

  protected override _itemsChanged(_added: HTMLElement[], removed: HTMLElement[]): void {
    for (const item of removed) this._syncActions(item, true);
    if (this._focusedItem && !this.items.includes(this._focusedItem)) this._focusedItem = null;
    this._resetTabindices();
  }

  protected override _canActivate(): boolean {
    return !this._isDisabled;
  }

  private _tabStop(): HTMLElement | null {
    if (this._isDisabled) return null;
    const enabled = (item: HTMLElement | null | undefined) => (item && !isUnavailable(item) ? item : null);
    return (
      enabled(this._focusedItem) ??
      enabled(this.selectedItem) ??
      this.items.find((item) => !isUnavailable(item)) ??
      null
    );
  }

  protected _resetTabindices(): void {
    const stop = this._tabStop();
    for (const item of this.items) {
      setTabindex(item, item === stop ? '0' : '-1');
      markSelected(item, this._isSelected(item));
      // Con la lista deshabilitada, las acciones se dejan como estaban.
      this._syncActions(item, this._isDisabled || item === stop);
    }
  }

  /** Controles de las acciones de un elemento que pueden recibir el foco. */
  private _actionsOf(item: HTMLElement, slot: string): HTMLElement[] {
    return [...item.children]
      .filter((child) => child.getAttribute('slot') === slot && isRowAction(child))
      .flatMap((child) => [child, ...child.querySelectorAll('*')] as HTMLElement[])
      .filter(
        (node) => node.matches(FOCUSABLE) && !node.hasAttribute('disabled') && !isHelper(node) && !inOwnFocusScope(node, item),
      );
  }

  private _syncActions(item: HTMLElement, tabbable: boolean): void {
    for (const action of [ROW_ICON_SLOT, ROW_ACTION_SLOT].flatMap((slot) => this._actionsOf(item, slot))) {
      if (!tabbable) {
        if (!this._actionTabindex.has(action)) this._actionTabindex.set(action, action.getAttribute('tabindex'));
        setTabindex(action, '-1');
        continue;
      }
      if (!this._actionTabindex.has(action)) continue;
      const own = this._actionTabindex.get(action)!;
      this._actionTabindex.delete(action);
      if (own === null) action.removeAttribute('tabindex');
      else setTabindex(action, own);
    }
  }

  /** Flechas laterales y Escape entre la fila y sus acciones. */
  private _moveInRow(event: KeyboardEvent, item: HTMLElement): boolean {
    const rtl = getComputedStyle(this).direction === 'rtl';
    const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
    const back = rtl ? 'ArrowRight' : 'ArrowLeft';
    const leaving = event.key === 'Escape' && fromRowAction(event, item);
    if (event.key !== forward && event.key !== back && !leaving) return false;

    const start = this._actionsOf(item, ROW_ICON_SLOT);
    const stops = [...start, item, ...this._actionsOf(item, ROW_ACTION_SLOT)];
    if (stops.length === 1) return false;
    const current = event.composedPath().find((node) => stops.includes(node as HTMLElement));
    if (!current) return false;
    const index = leaving ? start.length : stops.indexOf(current as HTMLElement) + (event.key === forward ? 1 : -1);
    stops[index]?.focus();
    return true;
  }

  /** Texto de un elemento para buscarlo, sin el del icono, las acciones ni los rótulos. */
  private _titleOf(item: HTMLElement): string {
    if (this.attrForItemTitle) {
      const property = (item as unknown as Record<string, unknown>)[this.attrForItemTitle];
      return String(property || item.getAttribute(this.attrForItemTitle) || '').trim();
    }
    return itemText(item);
  }

  private _hasFocus(): boolean {
    return this.matches(':focus-within');
  }

  private _setFocusedItem(item: HTMLElement): void {
    if (item === this._focusedItem) return;
    this._focusedItem = item;
    this._resetTabindices();
    this._notify('focused-item-changed', item);
  }

  private _moveTo(item: HTMLElement, focus: boolean): void {
    this._setFocusedItem(item);
    if (focus) item.focus();
  }

  /** Teclas que recorren la lista; `current` es el índice de partida, o -1. */
  protected _moveByKey(key: string, current: number): boolean {
    if (key === 'ArrowDown') this._walk(current, 1);
    else if (key === 'ArrowUp') this._walk(current < 0 ? 0 : current, -1);
    else if (key === 'Home') this._walk(-1, 1);
    else if (key === 'End') this._walk(0, -1);
    else return false;
    return true;
  }

  /** Recorre desde `start` hasta encontrar un elemento que acepte el foco. */
  protected _walk(start: number, direction: 1 | -1): void {
    const length = this.items.length;
    for (let step = 1; step <= length; step++) {
      const item = this.items[(((start + direction * step) % length) + length) % length]!;
      if (isUnavailable(item)) continue;
      this._moveTo(item, true);
      if ((item.getRootNode() as Document | ShadowRoot).activeElement === item) return;
    }
  }

  private _itemIn(event: Event): HTMLElement | undefined {
    return event.composedPath().find((node) => this.items.includes(node as HTMLElement)) as HTMLElement | undefined;
  }

  private _onFocusIn(event: FocusEvent): void {
    const item = this._itemIn(event);
    if (item) this._setFocusedItem(item);
  }

  private _onKeyDown(event: KeyboardEvent): void {
    if (this._isDisabled || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    // Las teclas dentro de un campo de texto son suyas.
    const origin = event.composedPath()[0] as HTMLElement;
    if (origin.isContentEditable || origin.matches?.('input, textarea, select')) return;

    const item = this._itemIn(event);
    if (inNestedPopup(origin, item ?? this)) return;
    const from = item ?? this._focusedItem;
    if (from && this._moveInRow(event, from)) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const inAction = from ? fromRowAction(event, from) : false;
    const current = from ? this.indexOf(from) : -1;
    if (this._moveByKey(event.key, current)) {
      // Ya atendida.
    } else if (event.key === 'Escape') {
      this._focusedItem?.blur();
      return;
    } else if (!inAction && event.key.length === 1 && (event.key !== ' ' || this._search)) {
      this._typeAhead(event.key);
    } else return;

    event.preventDefault();
    event.stopPropagation();
  }

  private _typeAhead(key: string): void {
    clearTimeout(this._searchTimer);
    this._search += key.toLocaleLowerCase();
    this._searchTimer = setTimeout(() => (this._search = ''), SEARCH_RESET_MS);
    const match = this.items.find(
      (item) => !isUnavailable(item) && this._titleOf(item).toLocaleLowerCase().startsWith(this._search),
    );
    if (match) this._moveTo(match, true);
  }
}
