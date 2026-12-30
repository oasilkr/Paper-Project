/**
 * `paper-listbox` sobre Lit.
 *
 * Aspecto y comportamiento tomados de `@polymer/paper-listbox` 3.0.1.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { IronMenuElement } from '../iron-menu-behavior/iron-menu-behavior.js';

/**
 * Lista Material con selección, normalmente de `paper-item`.
 *
 * Atributos: `selected`, `multi`, `selected-values`, `attr-for-selected`,
 * `selectable`, `selected-class`, `selected-attribute`, `fallback-selection`,
 * `activate-event`, `disabled`, `attr-for-item-title`.
 *
 * Con `required` hay que elegir algo: lo comprueba `validate()`. Así cuenta como un campo más en `paper-step`, `iron-form` o un diálogo.
 * Marcada como no válida, se vuelve a comprobar al elegir. Propio de Paper.
 *
 * Variables: `--paper-listbox-background-color` (el fondo),
 * `--paper-listbox-color` (el color del texto) y `--paper-listbox-invalid-color`
 * (el color del mensaje de error).
 *
 * Partes: `error` (el mensaje de error).
 *
 * @slot - Los elementos de la lista.
 */
export class PaperListbox extends IronMenuElement {
  static override properties: PropertyDeclarations = {
    required: { type: Boolean, reflect: true },
    invalid: { type: Boolean, reflect: true },
    errorMessage: { type: String, attribute: 'error-message' },
  };

  /** Hay que elegir algo; con `multi`, al menos un elemento. */
  declare required: boolean;
  /** No es válida: se ve el mensaje. Lo pone `validate()`, y se quita al elegir. */
  declare invalid: boolean;
  /** El mensaje que se ve debajo cuando no es válida. */
  declare errorMessage: string | undefined;

  constructor() {
    super();
    this.required = false;
    this.invalid = false;
    // Una vez marcada, elegir la corrige.
    const recheck = (event: Event) => {
      if (event.target === this && this.invalid) this.validate();
    };
    this.addEventListener('iron-select', recheck);
    this.addEventListener('iron-deselect', recheck);
  }

  /** `true` si no es obligatoria o tiene algo elegido. */
  validate(): boolean {
    const chosen = this.multi ? this.selectedItems.length > 0 : this.selectedItem !== null;
    this.invalid = this.required && !chosen;
    return !this.invalid;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('required')) {
      if (this.required) this.setAttribute('aria-required', 'true');
      else this.removeAttribute('aria-required');
    }
    if (changed.has('invalid')) {
      if (this.invalid) this.setAttribute('aria-invalid', 'true');
      else this.removeAttribute('aria-invalid');
    }
  }

  override render() {
    const message = this.invalid && this.errorMessage;
    return html`${super.render()}${message ? html`<div class="error" part="error" role="alert">${this.errorMessage}</div>` : nothing}`;
  }

  static override styles = css`
    :host {
      display: block;
      padding: 8px 0;
      background: var(--paper-listbox-background-color, var(--primary-background-color, light-dark(#fff, #303030)));
      color: var(--paper-listbox-color, var(--primary-text-color, light-dark(#212121, #fff)));
    }

    :host([hidden]) {
      display: none !important;
    }

    .error {
      padding: 4px 16px 0;
      font-size: 12px;
      line-height: 16px;
      color: var(--paper-listbox-invalid-color, var(--error-color, light-dark(#dd2c00, #ff8a65)));
    }

    /* Con la lista deshabilitada el clic no elige: sin mano. */
    :host([disabled]) ::slotted(*) {
      cursor: default;
    }
  `;

  protected override get _defaultRole(): string {
    return 'listbox';
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-listbox': PaperListbox;
  }
}

if (!customElements.get('paper-listbox')) customElements.define('paper-listbox', PaperListbox);
