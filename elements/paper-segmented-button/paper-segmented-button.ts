/**
 * `paper-segmented-button`: un grupo de opciones pegadas, de las que se elige
 * una o varias.
 *
 * Propio de Paper (Polymer no tiene botones segmentados). El funcionamiento se
 * adapta de los botones segmentados de Material Design 3: de 2 a 5 opciones
 * cortas en una sola pieza. El aspecto es el de Paper.
 */
import { css, html } from 'lit';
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
 * - Avisos: `selected-changed`, `selected-values-changed`, `iron-select`,
 *   `iron-deselect`.
 * - `disabled` deshabilita el grupo; `paper-segment[disabled]`, una opción.
 *
 * Variables: `--paper-segmented-button-height` (40px),
 * `--paper-segmented-button-border-color`. Parte: `container`.
 */
export class PaperSegmentedButton extends IronMenuElement {
  static override styles = css`
    :host {
      display: inline-flex;
      box-sizing: border-box;
      max-width: 100%;
      overflow: hidden;
      border: 1px solid var(--paper-segmented-button-border-color, rgba(0, 0, 0, 0.38));
      border-radius: calc(var(--paper-segmented-button-height, 40px) / 2);
      vertical-align: middle;
    }

    :host([hidden]) {
      display: none !important;
    }

    :host([disabled]) {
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

  constructor() {
    super();
    this.selectable = 'paper-segment';
    this.selectedAttribute = 'selected';
    this.attrForSelected = 'value';
  }

  protected override get _defaultRole(): string {
    return this.multi ? 'group' : 'radiogroup';
  }

  protected override _multiChanged(): void {
    super._multiChanged();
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
    return html`<div id="container" part="container"><slot></slot></div>`;
  }
}

if (!customElements.get('paper-segmented-button')) customElements.define('paper-segmented-button', PaperSegmentedButton);

declare global {
  interface HTMLElementTagNameMap {
    'paper-segmented-button': PaperSegmentedButton;
  }
}
