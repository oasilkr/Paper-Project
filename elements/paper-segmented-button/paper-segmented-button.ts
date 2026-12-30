/**
 * `paper-segmented-button`: un grupo de opciones pegadas, de las que se elige
 * una o varias.
 *
 * Propio de Paper (Polymer no tiene botones segmentados). El funcionamiento se
 * adapta de los botones segmentados de Material Design 3: de 2 a 5 opciones
 * cortas en una sola pieza. El aspecto es el de Paper.
 */
import { css, html, type PropertyDeclarations } from 'lit';
import { IronFormFieldMixin, type IronFormField } from '../iron-behaviors/iron-form-field.js';
import type { IronSelectableValue } from '../iron-selector/iron-selectable.js';
import { IronMenuElement } from '../iron-menu-behavior/iron-menu-behavior.js';
import './../paper-segment/paper-segment.js';
import type { PaperSegment } from '../paper-segment/paper-segment.js';

/**
 * ```html
 * <paper-segmented-button selected="semana">
 *   <paper-segment value="dia">Día</paper-segment>
 *   <paper-segment value="semana">Semana</paper-segment>
 *   <paper-segment value="mes">Mes</paper-segment>
 * </paper-segmented-button>
 * ```
 *
 * - Sin `multi`, se elige una (como un grupo de opciones, `role="radiogroup"`);
 *   con `multi`, varias (`selected-values`, `role="group"`).
 * - `selected`: el `value` del segmento elegido (con `multi`, `selected-values`
 *   es la lista), como en `iron-selector` con `attr-for-selected="value"`, que
 *   aquí es lo que se usa si no se dice otro.
 * - Teclado: las flechas mueven el foco, Inicio y Fin van a los extremos,
 *   Intro y Espacio eligen.
 * - `disabled` deshabilita el grupo; `paper-segment[disabled]`, una opción.
 * - En un `<form>` envía con `name` el `value` elegido; con `multi`, uno por
 *   segmento, en el orden en que se ven.
 *
 * Variable: `--paper-segmented-button-border-color` (el borde).
 *
 * Partes: `container` (la caja de las opciones).
 *
 * @slot - Las opciones, `paper-segment`.
 */
export class PaperSegmentedButton extends IronFormFieldMixin(IronMenuElement) implements IronFormField {
  static override styles = css`
    :host {
      display: inline-flex;
      box-sizing: border-box;
      max-width: 100%;
      overflow: hidden;
      border: 1px solid var(--paper-segmented-button-border-color, light-dark(rgba(0, 0, 0, 0.38), rgba(255, 255, 255, 0.5)));
      border-radius: 6px;
      vertical-align: middle;
    }

    :host([hidden]) {
      display: none !important;
    }

    /* Las de los extremos siguen la esquina del grupo, menos su borde: así su
       contorno de foco sale entero. */
    ::slotted(paper-segment:first-of-type) {
      border-start-start-radius: 5px;
      border-end-start-radius: 5px;
    }

    ::slotted(paper-segment:last-of-type) {
      border-start-end-radius: 5px;
      border-end-end-radius: 5px;
    }

    :host(:disabled) {
      pointer-events: none;
      opacity: 0.6;
    }

    :host([vertical]) {
      flex-direction: column;
    }

    #container {
      display: flex;
      flex: 1;
      min-width: 0;
    }
  `;

  static override properties: PropertyDeclarations = {
    name: { type: String, reflect: true },
  };

  declare name: string | undefined;

  private _default: { selected: IronSelectableValue | null | undefined; values: IronSelectableValue[] } | undefined;

  constructor() {
    super();
    this.selectable = 'paper-segment';
    this.selectedAttribute = 'selected';
    this.attrForSelected = 'value';
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._default ??= { selected: this.selected, values: this.selectedValues };
    this._syncForm();
  }

  override _saveDefault(): void {
    this._default = { selected: this.selected, values: this.selectedValues };
  }

  formResetCallback(): void {
    this.selected = this._default!.selected;
    this.selectedValues = this._default!.values;
  }

  override formStateRestoreCallback(state: unknown): void {
    if (typeof state !== 'string') return;
    if (this.multi) this.selectedValues = JSON.parse(state) as string[];
    else this.selected = state;
  }

  override _syncForm(): void {
    const values = this.items.filter((item) => this._isSelected(item)).map((item) => String(this._valueForItem(item)));
    if (!this.multi) this._internals.setFormValue(values[0] ?? null);
    else {
      const data = new FormData();
      if (this.name) for (const value of values) data.append(this.name, value);
      this._internals.setFormValue(data, JSON.stringify(values));
    }
    this._setValidity(null, '', this.items.find((item) => item.tabIndex === 0));
  }

  protected override _applySelection(item: HTMLElement, selected: boolean): void {
    super._applySelection(item, selected);
    this._syncForm();
  }

  protected override updated(changed: Map<PropertyKey, unknown>): void {
    super.updated(changed);
    if (changed.has('_formDisabled')) {
      this.setAttribute('aria-disabled', String(this._isDisabled));
      this._resetTabindices();
    }
    this._syncForm();
  }

  protected override get _defaultRole(): string {
    return this.multi ? 'group' : 'radiogroup';
  }

  /** Sin `aria-multiselectable`, que un grupo no admite: lo dicen sus casillas. */
  protected override _multiChanged(): void {
    this.setAttribute('role', this._defaultRole);
    for (const item of this.items) (item as PaperSegment).syncRole?.();
  }

  protected override _itemsChanged(added: HTMLElement[], removed: HTMLElement[]): void {
    super._itemsChanged(added, removed);
    for (const item of added) (item as PaperSegment).syncRole?.();
  }

  protected override _moveByKey(key: string, current: number): boolean {
    const rtl = getComputedStyle(this).direction === 'rtl';
    const next = rtl ? 'ArrowLeft' : 'ArrowRight';
    const previous = rtl ? 'ArrowRight' : 'ArrowLeft';
    if (key === next || key === 'ArrowDown') this._walk(current, 1);
    else if (key === previous || key === 'ArrowUp') this._walk(current < 0 ? 0 : current, -1);
    else return super._moveByKey(key, current);
    return true;
  }

  override render() {
    return html`<div id="container" part="container"><slot @slotchange=${this.forceSynchronousItemUpdate}></slot></div>`;
  }
}

if (!customElements.get('paper-segmented-button')) customElements.define('paper-segmented-button', PaperSegmentedButton);

declare global {
  interface HTMLElementTagNameMap {
    'paper-segmented-button': PaperSegmentedButton;
  }
}
