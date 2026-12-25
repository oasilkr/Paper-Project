/**
 * `paper-radio-group` sobre Lit: entre varios `paper-radio-button`, uno
 * elegido como mucho.
 *
 * Comportamiento y estilos tomados de `@polymer/paper-radio-group` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, type PropertyDeclarations, unsafeCSS } from 'lit';
import { ASIDE_SELECTOR } from '../iron-behaviors/composition.js';
import { IronMenubarElement } from '../iron-menu-behavior/iron-menubar-behavior.js';
import type { IronSelectableValue } from '../iron-selector/iron-selectable.js';
import '../paper-radio-button/paper-radio-button.js';
import type { PaperRadioButton } from '../paper-radio-button/paper-radio-button.js';

const asides = unsafeCSS(ASIDE_SELECTOR);

const ARROWS = new Set(['ArrowUp', 'ArrowDown']);

/**
 * `<paper-radio-group selected="b"><paper-radio-button name="a">…`
 *
 * Cada botón necesita `name`. Atributos: `selected` (el `name` del elegido), `allow-empty-selection` (pulsar el elegido lo desmarca),
 * `disabled`, `attr-for-selected` (`name`). Si no se da `selected`, vale el
 * botón que traiga `checked`. Al restaurar un formulario vuelve la selección
 * inicial.
 *
 * Eventos: `change`, como en los botones de opción nativos: cuando el usuario
 * cambia la selección con clic o teclado, lo emite el botón pulsado o elegido,
 * con `selected` ya puesto; no por código.
 *
 * Al elegir, también por código con `select()`, emite además
 * `paper-radio-group-changed`.
 *
 * Teclado: las flechas eligen el anterior o el siguiente, saltando los
 * deshabilitados; Inicio y Fin, los extremos; Espacio y Enter, el enfocado.
 *
 * Variable: `--paper-radio-group-item-padding` (el espacio alrededor de cada botón).
 *
 * @slot - Los `paper-radio-button`.
 */
export class PaperRadioGroup extends IronMenubarElement {
  static readonly choosesForItself: boolean = true;

  static override styles = css`
    :host {
      display: inline-block;
    }

    :host([hidden]) {
      display: none !important;
    }

    :host([disabled]) {
      pointer-events: none;
      opacity: 0.6;
    }

    /* A un rótulo, una insignia o un diálogo puestos dentro no se les da relleno. */
    ::slotted(:not(${asides})) {
      padding: var(--paper-radio-group-item-padding, 12px);
    }
  `;

  static override properties: PropertyDeclarations = {
    allowEmptySelection: { type: Boolean, attribute: 'allow-empty-selection' },
  };

  /** Pulsar el elegido lo quita. */
  declare allowEmptySelection: boolean;

  /** Selección a la que vuelve un formulario restaurado. */
  private _initial: IronSelectableValue | null | undefined;

  constructor() {
    super();
    this.allowEmptySelection = false;
    this.attrForSelected = 'name';
    this.selectedAttribute = 'checked';
    this.selectable = 'paper-radio-button';
    this.addEventListener('paper-radio-button-reset', this._onReset);
    this.addEventListener('selected-item-changed', this._onChoice);
    this.addEventListener('paper-radio-button-save', () => (this._initial = this.selected));
  }

  protected override get _defaultRole(): string {
    return 'radiogroup';
  }

  /** Elige un valor; el ya elegido se mantiene, o se quita si se permite. */
  override select(value: IronSelectableValue): void {
    if (this._valueToItem(value)?.hasAttribute('disabled')) return;
    const current = this._valueToItem(this.selected);
    if (current && current === this._valueToItem(value)) {
      if (!this.allowEmptySelection) {
        current.setAttribute('checked', '');
        return;
      }
      value = '';
    }
    super.select(value);
    this.dispatchEvent(new CustomEvent('paper-radio-group-changed', { bubbles: true, composed: true }));
  }

  protected override firstUpdated(): void {
    this._initial = this.selected;
  }

  /** Lo que se pide en un botón lo cumple cualquiera del grupo. */
  private readonly _onChoice = (): void => {
    for (const item of this.items as PaperRadioButton[]) {
      if (!item.required) continue;
      item._syncForm();
      if (this.selectedItem) item.invalid = false;
    }
  };

  protected override _applySelection(item: HTMLElement, selected: boolean): void {
    super._applySelection(item, selected);
    // Ningún otro queda marcado, aunque se hubiera marcado por su cuenta.
    if (selected) this._checkOnly(item);
  }

  protected override _itemsChanged(added: HTMLElement[], removed: HTMLElement[]): void {
    super._itemsChanged(added, removed);
    if (this.selected !== undefined && this.selected !== null) {
      // Con selección propia, un botón que llegue marcado no añade un segundo.
      this._checkOnly(this._valueToItem(this.selected));
      return;
    }
    const checked = added.filter((item) => item.hasAttribute('checked')).at(-1);
    const value = checked ? this._valueForItem(checked) : null;
    if (value !== null) this.selected = value;
  }

  /** Como en el original, moverse con el teclado también elige. */
  protected override _moveByKey(key: string, current: number): boolean {
    if (ARROWS.has(key)) {
      const direction = key === 'ArrowDown' ? 1 : -1;
      this._walk(current < 0 ? (direction === 1 ? -1 : 0) : current, direction);
    } else if (!super._moveByKey(key, current)) return false;
    this._activateFocused();
    return true;
  }

  /** Clic y teclado pasan por aquí; la selección por código, no. */
  protected override _activateItem(value: IronSelectableValue, item: HTMLElement): void {
    const previous = this.selected;
    super._activateItem(value, item);
    if (this.selected !== previous) item.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  }

  private _activateFocused(): void {
    const item = this.focusedItem;
    // Sin otro al que ir, no se quita la selección con las flechas.
    if (!item || item === this.selectedItem) return;
    const value = this._valueForItem(item);
    if (value !== null) this._activateItem(value, item);
  }

  private _checkOnly(chosen: Element | undefined): void {
    for (const item of this.items) {
      if (item !== chosen && item.hasAttribute('checked')) item.removeAttribute('checked');
    }
  }

  private readonly _onReset = (): void => {
    // Cuando todos los botones se hayan restaurado.
    setTimeout(() => {
      this.selected = this._initial;
      const chosen = this._valueToItem(this._initial);
      chosen?.setAttribute('checked', '');
      this._checkOnly(chosen);
    });
  };
}

if (!customElements.get('paper-radio-group')) customElements.define('paper-radio-group', PaperRadioGroup);

declare global {
  interface HTMLElementTagNameMap {
    'paper-radio-group': PaperRadioGroup;
  }
}
