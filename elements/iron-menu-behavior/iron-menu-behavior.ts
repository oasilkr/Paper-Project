/**
 * `IronMenuBehavior` como clase base sobre Lit.
 *
 * Comportamiento tomado de `@polymer/iron-menu-behavior` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { type PropertyDeclarations } from 'lit';
import { IronSelectableElement, type IronSelectableValue } from '../iron-selector/iron-selectable.js';

const SEARCH_RESET_MS = 1000;

/**
 * Lista seleccionable que se maneja con teclado. Un solo elemento está en el
 * orden de tabulación: el que tuvo el foco, el seleccionado o el primero.
 *
 * Atributos propios: `disabled`, `attr-for-item-title`. Propiedad de solo
 * lectura `focusedItem` y evento `focused-item-changed`.
 *
 * Teclado: flechas arriba y abajo, Inicio, Fin, Escape (quita el foco) y
 * escribir el principio del texto de un elemento.
 */
export abstract class IronMenuElement extends IronSelectableElement {
  static override properties: PropertyDeclarations = {
    disabled: { type: Boolean, reflect: true },
    attrForItemTitle: { type: String, attribute: 'attr-for-item-title' },
  };

  declare disabled: boolean;
  declare attrForItemTitle: string | undefined;

  private _focusedItem: HTMLElement | null = null;
  private _search = '';
  private _searchTimer: ReturnType<typeof setTimeout> | undefined;
  /** Un elemento que se deshabilita o habilita puede cambiar el de tabulación. */
  private readonly _disabledObserver = new MutationObserver((records) => {
    if (records.some((record) => this.items.includes(record.target as HTMLElement))) this._resetTabindices();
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
    this._disabledObserver.observe(this, { subtree: true, attributeFilter: ['disabled'] });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._disabledObserver.disconnect();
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
    item.setAttribute('aria-selected', String(selected));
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

  protected override _itemsChanged(): void {
    if (this._focusedItem && !this.items.includes(this._focusedItem)) this._focusedItem = null;
    this._resetTabindices();
  }

  protected override _canActivate(): boolean {
    return !this.disabled;
  }

  private _tabStop(): HTMLElement | null {
    if (this.disabled) return null;
    const enabled = (item: HTMLElement | null | undefined) =>
      item && !item.hasAttribute('disabled') ? item : null;
    return (
      enabled(this._focusedItem) ??
      enabled(this.selectedItem) ??
      this.items.find((item) => !item.hasAttribute('disabled')) ??
      null
    );
  }

  private _resetTabindices(): void {
    const stop = this._tabStop();
    for (const item of this.items) {
      item.setAttribute('tabindex', item === stop ? '0' : '-1');
      item.setAttribute('aria-selected', String(this._isSelected(item)));
    }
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

  /** Recorre desde `start` hasta encontrar un elemento que acepte el foco. */
  private _walk(start: number, direction: 1 | -1): void {
    const length = this.items.length;
    for (let step = 1; step <= length; step++) {
      const item = this.items[(((start + direction * step) % length) + length) % length]!;
      if (item.hasAttribute('disabled')) continue;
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
    if (this.disabled || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    // Las teclas dentro de un campo de texto son suyas.
    const origin = event.composedPath()[0] as HTMLElement;
    if (origin.isContentEditable || origin.matches?.('input, textarea, select')) return;

    const from = this._itemIn(event) ?? this._focusedItem;
    const current = from ? this.indexOf(from) : -1;
    if (event.key === 'ArrowDown') this._walk(current, 1);
    else if (event.key === 'ArrowUp') this._walk(current < 0 ? 0 : current, -1);
    else if (event.key === 'Home') this._walk(-1, 1);
    else if (event.key === 'End') this._walk(0, -1);
    else if (event.key === 'Escape') {
      this._focusedItem?.blur();
      return;
    } else if (event.key.length === 1 && (event.key !== ' ' || this._search)) {
      this._typeAhead(event.key);
    } else return;

    event.preventDefault();
    event.stopPropagation();
  }

  private _typeAhead(key: string): void {
    clearTimeout(this._searchTimer);
    this._search += key.toLocaleLowerCase();
    this._searchTimer = setTimeout(() => (this._search = ''), SEARCH_RESET_MS);
    const attribute = this.attrForItemTitle || 'textContent';
    const match = this.items.find((item) => {
      if (item.hasAttribute('disabled')) return false;
      const title = String(
        (item as unknown as Record<string, unknown>)[attribute] || item.getAttribute(attribute) || '',
      ).trim();
      return title.toLocaleLowerCase().startsWith(this._search);
    });
    if (match) this._moveTo(match, true);
  }
}
