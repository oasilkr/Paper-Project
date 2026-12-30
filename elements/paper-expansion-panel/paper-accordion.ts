/**
 * `paper-accordion`: varios `paper-expansion-panel` que se gobiernan juntos.
 *
 * El funcionamiento está tomado de `mat-accordion` de Angular Material (MIT,
 * Google LLC); el código y el aspecto son propios: los paneles quedan unidos,
 * como las filas de una lista.
 */
import { LitElement, css, html, type PropertyDeclarations, type PropertyValues } from 'lit';
import {
  PANEL_OPENING,
  PaperExpansionPanel,
  accordionOf,
  type ExpansionGroup,
  type TogglePosition,
} from './paper-expansion-panel.js';

/**
 * Solo un panel queda abierto; con `multi`, los que se quiera, y entonces
 * valen `openAll()` y `closeAll()`. `hide-toggle` y `toggle-position` valen
 * para todos sus paneles. Los deshabilitados no se abren ni se cierran en
 * bloque.
 *
 * Un `panel-next` o `panel-previous` dentro de un panel pasa al de al lado.
 *
 * Teclado, en las cabeceras: flechas arriba y abajo (dando la vuelta), Inicio y
 * Fin.
 *
 * @slot - Los paneles.
 */
export class PaperAccordion extends LitElement implements ExpansionGroup {
  static override styles = css`
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none !important;
    }

    /* Unidos: solo queda el sitio de la sombra arriba y abajo del conjunto. */
    ::slotted(paper-expansion-panel:not(:first-child)) {
      margin-top: 0;
      border-top: 1px solid var(--divider-color, light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.16)));
    }

    ::slotted(paper-expansion-panel:not(:last-child)) {
      margin-bottom: 0;
    }
  `;

  static override properties: PropertyDeclarations = {
    multi: { type: Boolean, reflect: true },
    hideToggle: { type: Boolean, attribute: 'hide-toggle' },
    togglePosition: { type: String, attribute: 'toggle-position' },
  };

  declare multi: boolean;
  declare hideToggle: boolean;
  declare togglePosition: TogglePosition | undefined;

  constructor() {
    super();
    this.multi = false;
    this.hideToggle = false;
    this.addEventListener(PANEL_OPENING, this._onOpening);
  }

  /** Sus paneles, en orden. Los de un acordeón interior no cuentan. */
  get panels(): PaperExpansionPanel[] {
    return [...this.querySelectorAll('paper-expansion-panel')].filter((panel) => accordionOf(panel) === this);
  }

  /** Los abre todos, si es `multi`. */
  openAll(): void {
    if (!this.multi) return;
    for (const panel of this.panels) if (!panel.disabled) panel.open();
  }

  /** Los cierra todos. */
  closeAll(): void {
    for (const panel of this.panels) if (!panel.disabled) panel.close();
  }

  /** Lleva el foco a otra cabecera según la tecla; `false` si no es suya. */
  moveFocus(from: PaperExpansionPanel, key: string): boolean {
    const panels = this.panels.filter((panel) => !panel.disabled && panel.getClientRects().length > 0);
    const at = panels.indexOf(from);
    const target =
      key === 'ArrowDown' ? at + 1 : key === 'ArrowUp' ? at - 1 : key === 'Home' ? 0 : key === 'End' ? panels.length - 1 : null;
    if (target === null || at < 0) return false;
    panels[(target + panels.length) % panels.length]!.focus();
    return true;
  }

  /** Cierra `from` y abre el de al lado, saltando los deshabilitados. */
  openFrom(from: PaperExpansionPanel, step: 1 | -1): void {
    const panels = this.panels.filter((panel) => panel === from || !panel.disabled);
    const target = panels[panels.indexOf(from) + step];
    from.close();
    target?.open();
    (target ?? from).focus();
  }

  protected override updated(changed: PropertyValues): void {
    if (changed.has('multi')) this._keepOne();
    this._refresh();
  }

  override render() {
    return html`<slot @slotchange=${this._onSlot}></slot>`;
  }

  private readonly _onSlot = (): void => {
    this._keepOne();
    this._refresh();
  };

  private _refresh(): void {
    for (const panel of this.panels) panel.requestUpdate?.();
  }

  /** Sin `multi`, de los abiertos queda el último. */
  private _keepOne(): void {
    if (this.multi) return;
    for (const panel of this.panels.filter((one) => one.opened).slice(0, -1)) panel.close();
  }

  private readonly _onOpening = (event: Event): void => {
    const opening = event.composedPath()[0] as Element;
    if (this.multi || accordionOf(opening) !== this) return;
    for (const panel of this.panels) if (panel !== opening) panel.close?.();
  };
}

if (!customElements.get('paper-accordion')) customElements.define('paper-accordion', PaperAccordion);

declare global {
  interface HTMLElementTagNameMap {
    'paper-accordion': PaperAccordion;
  }
}
