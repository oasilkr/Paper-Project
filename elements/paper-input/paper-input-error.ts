/**
 * `paper-input-error` sobre Lit.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html } from 'lit';
import { paperFontCaption } from '../paper-styles/typography.js';
import { announceAddon, type PaperInputAddon, type PaperInputState } from './paper-input-addon.js';

/**
 * El mensaje de error de un `paper-input-container`. Solo se ve cuando el campo
 * no vale: abre su sitio al salir y lo devuelve al irse. `paper-input` ya trae el
 * suyo con `error-message`.
 *
 * @slot - El mensaje.
 */
export class PaperInputError extends LitElement implements PaperInputAddon {
  static override styles = css`
    /* Cerrado no ocupa. Se abre poco a poco: un botón que haya debajo no se va de golpe del puntero. */
    :host {
      display: grid;
      grid-template-rows: 0fr;
      flex: 1 1 0;
      min-width: 0;
      visibility: hidden;
      color: var(--paper-input-container-invalid-color, var(--error-color, light-dark(#dd2c00, #ff8a65)));
      ${paperFontCaption}
      transition: grid-template-rows 0.2s ease-in-out;
    }

    :host([invalid]) {
      grid-template-rows: 1fr;
      visibility: visible;
    }

    :host([hidden]) {
      display: none !important;
    }

    /* Oculta también el texto cuando se referencia con aria-describedby. */
    #a11yWrapper {
      min-height: 0;
      overflow: hidden;
      overflow-wrap: anywhere;
      white-space: normal;
      visibility: hidden;
    }

    :host([invalid]) #a11yWrapper {
      visibility: visible;
    }

    @media (prefers-reduced-motion: reduce) {
      :host {
        transition: none;
      }
    }
  `;

  private _invalid = false;

  /** El campo no vale: el mensaje se ve. */
  get invalid(): boolean {
    return this._invalid;
  }

  /** Lo llama `paper-input-container` cuando cambia el campo. */
  updateAddon(state: PaperInputState): void {
    this._invalid = state.invalid;
    this.toggleAttribute('invalid', state.invalid);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    announceAddon(this);
  }

  override render() {
    return html`<div id="a11yWrapper"><slot></slot></div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-input-error': PaperInputError;
  }
}

if (!customElements.get('paper-input-error')) customElements.define('paper-input-error', PaperInputError);
