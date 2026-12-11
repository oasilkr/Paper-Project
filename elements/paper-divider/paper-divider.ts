/**
 * `paper-divider` sobre Lit: una línea que separa contenido.
 *
 * Propio de Paper: Polymer no tiene divisor. El funcionamiento (`vertical`,
 * `inset`, `role="separator"`) se adapta de `mat-divider` de Angular Material
 * (MIT); el aspecto es el de las líneas de Paper (`--divider-color`).
 */
import { LitElement, css, type PropertyDeclarations, type PropertyValues } from 'lit';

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
 * la página ponga otro `role`.
 *
 * Variables: `--paper-divider-color` (por defecto `--divider-color`),
 * `--paper-divider-width` (grosor, 1 px) y `--paper-divider-inset` (72 px).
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
        var(--paper-divider-color, var(--divider-color, rgba(0, 0, 0, 0.12)));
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
        var(--paper-divider-color, var(--divider-color, rgba(0, 0, 0, 0.12)));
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

  declare vertical: boolean;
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
    if (!this.hasAttribute('role')) {
      this.setAttribute('role', 'separator');
      this._ownRole = true;
    }
  }

  override updated(changed: PropertyValues): void {
    if (changed.has('vertical') && (this._ownRole || this.getAttribute('role') === 'separator')) {
      this.setAttribute('aria-orientation', this.vertical ? 'vertical' : 'horizontal');
    }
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
