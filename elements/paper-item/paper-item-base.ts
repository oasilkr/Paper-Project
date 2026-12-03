/**
 * Lo común de `paper-item` y `paper-icon-item`.
 */
import { type PropertyDeclarations } from 'lit';
import { IronButtonStateElement } from '../iron-behaviors/iron-button-state.js';
import { paperMaterialElevation } from '../paper-styles/paper-material-styles.js';
import { paperItemElevationStyles, paperItemHostStyles, paperItemSharedStyles } from './paper-item-shared-styles.js';

export const paperItemElementStyles = [
  paperItemSharedStyles,
  paperItemHostStyles,
  paperMaterialElevation,
  paperItemElevationStyles,
];

export abstract class PaperItemBase extends IronButtonStateElement {
  static override properties: PropertyDeclarations = {
    // `useDefault`: sin elevación, la fila no lleva el atributo.
    elevation: { type: Number, reflect: true, useDefault: true },
  };

  /** Altura de la sombra, de 0 (plana, como el original) a 5. */
  declare elevation: number;

  constructor() {
    super();
    this.elevation = 0;
  }

  protected override get _defaultRole(): string {
    return 'option';
  }
}
