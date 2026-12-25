/**
 * Lo común de `paper-item` y `paper-icon-item`.
 */
import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { live } from 'lit/directives/live.js';
import { IronButtonStateElement } from '../iron-behaviors/iron-button-state.js';
import { ItemLinkMixin, itemLinkStyles, type ItemLink } from '../iron-behaviors/item-link.js';
import {
  ROW_ACTION_PART,
  ROW_ACTION_SLOT,
  ROW_ICON_PART,
  ROW_ICON_SLOT,
  fromRowAction,
  isRowControl,
} from '../iron-behaviors/row-action.js';
import '../paper-checkbox/paper-checkbox.js';
import { paperMaterialElevation } from '../paper-styles/paper-material-styles.js';
import {
  paperItemCheckStyles,
  paperItemElevationStyles,
  paperItemHostStyles,
  paperItemLinkStyles,
  paperItemSharedStyles,
  paperItemSlotStyles,
  paperItemSwipeStyles,
} from './paper-item-shared-styles.js';
import { PaperItemSwipe, type PaperItemDirection, type PaperItemSide } from './paper-item-swipe.js';

export const paperItemElementStyles = [
  paperItemSharedStyles,
  paperItemHostStyles,
  paperItemSlotStyles,
  itemLinkStyles,
  paperItemLinkStyles,
  paperMaterialElevation,
  paperItemElevationStyles,
  paperItemSwipeStyles,
  paperItemCheckStyles,
];

const stop = (event: Event): void => event.stopPropagation();

export abstract class PaperItemBase extends ItemLinkMixin(IronButtonStateElement) implements ItemLink {
  static override styles = paperItemElementStyles;

  static override properties: PropertyDeclarations = {
    // `useDefault`: sin elevación, la fila no lleva el atributo.
    elevation: { type: Number, reflect: true, useDefault: true },
    swipe: { type: Boolean, reflect: true },
    dismissible: { type: Boolean, reflect: true },
    dismissed: { type: Boolean, reflect: true },
    checkbox: { type: Boolean, reflect: true },
    _hasIcon: { state: true },
    _hasAction: { state: true },
    _hasStartAction: { state: true },
  };

  /** Altura de la sombra, de 0 (plana, como el original) a 5. */
  declare elevation: number;
  /** Las acciones quedan escondidas y se descubren deslizando la fila. */
  declare swipe: boolean;
  /** La fila se puede cerrar arrastrándola, o con Supr o Retroceso. */
  declare dismissible: boolean;
  /** `true` una vez cerrada; ponerlo a `false` la devuelve. */
  declare dismissed: boolean;
  /** Muestra al final un `paper-checkbox`, marcado mientras la fila está elegida. */
  declare checkbox: boolean;
  private readonly _swipeGesture: PaperItemSwipe;
  private declare _hasIcon: boolean;
  private declare _hasAction: boolean;
  private declare _hasStartAction: boolean;

  constructor() {
    super();
    this._swipeGesture = new PaperItemSwipe(this);
    this.elevation = 0;
    this.swipe = false;
    this.dismissible = false;
    this.dismissed = false;
    this.checkbox = false;
    this._hasIcon = false;
    this._hasAction = false;
    this._hasStartAction = false;
  }

  /** La clase `iron-selected` la pone la lista: la casilla tiene que enterarse. */
  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, 'class'];
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    if (name === 'class' && this.checkbox) this.requestUpdate();
  }

  /** Lado cuyas acciones están descubiertas, o `null`. */
  get swiped(): PaperItemSide | null {
    return this._swipeGesture.side;
  }

  /** Descubre las acciones de un lado (con `swipe`). `false` si no se puede. */
  openSwipe(side: PaperItemSide): boolean {
    return this._swipeGesture.open(side);
  }

  /** Vuelve a esconder las acciones. */
  closeSwipe(): void {
    this._swipeGesture.close();
  }

  /**
   * Lo que se mueve al deslizar: la fila se queda en su sitio y lo recorta, esté
   * donde esté. `null` si no se desliza. Quien la deslice desde fuera mueve esto.
   */
  get swipeSurface(): HTMLElement | null {
    return this.swipe || this.dismissible ? this.renderRoot.querySelector<HTMLElement>('.surface') : null;
  }

  /**
   * Cierra la fila: emite `paper-item-dismiss` (cancelable), la anima y la
   * oculta, y emite `paper-item-dismissed`. No la quita del documento.
   */
  dismiss(direction: PaperItemDirection = null): Promise<boolean> {
    return this._swipeGesture.dismiss(direction);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._swipeGesture.disconnect();
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('swipe') || changed.has('disabled') || changed.has('dismissed')) this._swipeGesture.refresh();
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
    return html`<div class="surface" part="surface">
      <div
        class=${this._hasStartAction ? 'content-icon has-action' : 'content-icon'}
        part=${ROW_ICON_PART}
        ?hidden=${!this._keepsIconColumn && !this._hasIcon}
      >
        <slot name=${ROW_ICON_SLOT} @slotchange=${this._onIconSlot}></slot>
      </div>
      <slot></slot>
      ${this._renderLink()}
      <div class="content-action" part=${ROW_ACTION_PART} ?hidden=${!this._hasAction}>
        <slot name=${ROW_ACTION_SLOT} @slotchange=${this._onActionSlot}></slot>
      </div>
      ${this.checkbox ? this._renderCheckbox() : nothing}
    </div>`;
  }

  /** `true` mientras la fila está elegida (o activa, con `toggles`). */
  protected get _checked(): boolean {
    return this.classList.contains('iron-selected') || (this.toggles && this.active);
  }

  /**
   * Un `paper-checkbox` de verdad, pero solo muestra: la fila es el control y
   * la que se anuncia. `inert` lo deja sin foco, sin clics y fuera de la
   * accesibilidad. Sus eventos no salen de la fila, y si algo lo cambia por
   * fuera (el `reset()` de `iron-form`, que también mira dentro de las
   * sombras), vuelve al estado de la fila.
   */
  private _renderCheckbox() {
    return html`<span class="check" inert
      ><paper-checkbox
        part="checkbox"
        noink
        ?disabled=${this.disabled}
        .checked=${live(this._checked)}
        @checked-changed=${this._onCheckboxChanged}
        @iron-change=${stop}
        @change=${stop}
      ></paper-checkbox
    ></span>`;
  }

  private readonly _onCheckboxChanged = (event: Event): void => {
    event.stopPropagation();
    if ((event.target as HTMLInputElement).checked !== this._checked) this.requestUpdate();
  };

  private _onIconSlot(event: Event): void {
    const assigned = (event.target as HTMLSlotElement).assignedElements();
    this._hasIcon = assigned.length > 0;
    this._hasStartAction = assigned.some(isRowControl);
  }

  private _onActionSlot(event: Event): void {
    this._hasAction = (event.target as HTMLSlotElement).assignedElements().length > 0;
  }
}
