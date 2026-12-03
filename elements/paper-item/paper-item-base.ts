/**
 * Lo común de `paper-item` y `paper-icon-item`.
 */
import { html, type PropertyDeclarations } from 'lit';
import { IronButtonStateElement } from '../iron-behaviors/iron-button-state.js';
import {
  ROW_ACTION_PART,
  ROW_ACTION_SLOT,
  ROW_ICON_PART,
  ROW_ICON_SLOT,
  fromRowAction,
  isRowControl,
} from '../iron-behaviors/row-action.js';
import { paperMaterialElevation } from '../paper-styles/paper-material-styles.js';
import {
  paperItemElevationStyles,
  paperItemHostStyles,
  paperItemSharedStyles,
  paperItemSlotStyles,
} from './paper-item-shared-styles.js';

export const paperItemElementStyles = [
  paperItemSharedStyles,
  paperItemHostStyles,
  paperItemSlotStyles,
  paperMaterialElevation,
  paperItemElevationStyles,
];

export abstract class PaperItemBase extends IronButtonStateElement {
  static override styles = paperItemElementStyles;

  static override properties: PropertyDeclarations = {
    // `useDefault`: sin elevación, la fila no lleva el atributo.
    elevation: { type: Number, reflect: true, useDefault: true },
    _hasIcon: { state: true },
    _hasAction: { state: true },
    _hasStartAction: { state: true },
  };

  /** Altura de la sombra, de 0 (plana, como el original) a 5. */
  declare elevation: number;
  private declare _hasIcon: boolean;
  private declare _hasAction: boolean;
  private declare _hasStartAction: boolean;

  constructor() {
    super();
    this.elevation = 0;
    this._hasIcon = false;
    this._hasAction = false;
    this._hasStartAction = false;
  }

  /** `true` si la columna del icono se reserva aunque esté vacía. */
  protected get _keepsIconColumn(): boolean {
    return false;
  }

  protected override get _defaultRole(): string {
    return 'option';
  }

  /** Un clic o una pulsación en una acción no son de la fila. */
  protected override _isForeign(event: Event): boolean {
    return fromRowAction(event, this);
  }

  override render() {
    return html`<div
        class=${this._hasStartAction ? 'content-icon has-action' : 'content-icon'}
        part=${ROW_ICON_PART}
        ?hidden=${!this._keepsIconColumn && !this._hasIcon}
      >
        <slot name=${ROW_ICON_SLOT} @slotchange=${this._onIconSlot}></slot>
      </div>
      <slot></slot>
      <div class="content-action" part=${ROW_ACTION_PART} ?hidden=${!this._hasAction}>
        <slot name=${ROW_ACTION_SLOT} @slotchange=${this._onActionSlot}></slot>
      </div>`;
  }

  private _onIconSlot(event: Event): void {
    const assigned = (event.target as HTMLSlotElement).assignedElements();
    this._hasIcon = assigned.length > 0;
    this._hasStartAction = assigned.some(isRowControl);
  }

  private _onActionSlot(event: Event): void {
    this._hasAction = (event.target as HTMLSlotElement).assignedElements().length > 0;
  }
}
