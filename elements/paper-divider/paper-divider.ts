/**
 * `paper-divider` sobre Lit: una línea que separa contenido.
 *
 * Propio de Paper: Polymer no tiene divisor. El funcionamiento (`vertical`,
 * `inset`, `role="separator"`) se adapta de `mat-divider` de Angular Material
 * (MIT); el aspecto es el de las líneas de Paper (`--divider-color`).
 */
import { LitElement, css, type PropertyDeclarations, type PropertyValues } from 'lit';

/** Quien puede tenerlo entre sus opciones. */
const LISTS = 'paper-listbox, paper-autocomplete, paper-search, [role="listbox"]';

/**
 * `<paper-divider></paper-divider>`: línea horizontal de 1 px a todo el ancho.
 *
 * - `vertical`: línea vertical, del alto de lo que la rodea (en una fila
 *   flexible se estira sola).
 * - `inset`: empieza donde el texto de un `paper-icon-item`, para separar
 *   filas con icono.
 *
 * Dentro de un `paper-listbox` o un `paper-menu` no es una fila: no se elige
 * ni recibe el foco. Pone `role="separator"` y `aria-orientation`, salvo que
 * la página ponga otro `role`. En una lista de opciones, que solo admite
 * opciones, es un adorno (`role="presentation"`).
 *
 * Variables: `--paper-divider-color` (el color de la línea),
 * `--paper-divider-width` (su grosor), `--paper-divider-inset` (lo que deja libre
 * al principio con `inset`) y `--divider-color` (el color de las líneas del tema).
 */
export class PaperDivider extends LitElement {
  static override properties: PropertyDeclarations = {
    vertical: { type: Boolean, reflect: true },
    inset: { type: Boolean, reflect: true },
  };

  static override styles = css`
    :host {
      display: block;
      flex: none;
      box-sizing: border-box;
      margin: 0;
      border-top: var(--paper-divider-width, 1px) solid
        var(--paper-divider-color, var(--divider-color, light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.16))));
    }

    :host([vertical]) {
      display: inline-block;
      align-self: stretch;
      min-height: 1.5em;
      height: auto;
      margin-inline: 8px;
      vertical-align: middle;
      border-top: 0;
      border-left: var(--paper-divider-width, 1px) solid
        var(--paper-divider-color, var(--divider-color, light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.16))));
    }

    :host([inset]:not([vertical])) {
      margin-inline-start: var(--paper-divider-inset, 72px);
    }

    :host([inset][vertical]) {
      margin-block: 8px;
    }

    :host([hidden]) {
      display: none !important;
    }
  `;

  /** Línea vertical, del alto de lo que la rodea. */
  declare vertical: boolean;
  /** Empieza donde el texto de un `paper-icon-item`. */
  declare inset: boolean;

  /** El `role` lo puso este elemento. */
  private _ownRole = false;

  constructor() {
    super();
    this.vertical = false;
    this.inset = false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._ownRole ||= !this.hasAttribute('role');
    if (!this._ownRole) return;
    const list = this.parentElement?.closest(LISTS);
    // Una lista que aún no se ha registrado no tiene `role`: será de opciones.
    this.setAttribute('role', list && (list.getAttribute('role') ?? 'listbox') === 'listbox' ? 'presentation' : 'separator');
    if (this.hasUpdated) this._syncOrientation();
  }

  override updated(changed: PropertyValues): void {
    if (changed.has('vertical')) this._syncOrientation();
  }

  private _syncOrientation(): void {
    if (this.getAttribute('role') === 'separator') this.setAttribute('aria-orientation', this.vertical ? 'vertical' : 'horizontal');
    else if (this._ownRole) this.removeAttribute('aria-orientation');
  }

  override render() {
    return null;
  }
}

if (!customElements.get('paper-divider')) customElements.define('paper-divider', PaperDivider);

declare global {
  interface HTMLElementTagNameMap {
    'paper-divider': PaperDivider;
  }
}
