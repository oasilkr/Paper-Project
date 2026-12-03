/**
 * `paper-input-error` sobre Lit.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html } from 'lit';
import { paperFontCaption } from '../paper-styles/typography.js';
import { announceAddon, type PaperInputAddon, type PaperInputState } from './paper-input-addon.js';

/**
 * Mensaje de error de `paper-input-container`; visible solo cuando el campo no
 * es válido (`invalid`, reflejado y de solo lectura).
 */
export class PaperInputError extends LitElement implements PaperInputAddon {
  static override styles = css`
    :host {
      display: inline-block;
      visibility: hidden;
      color: var(--paper-input-container-invalid-color, var(--error-color, #dd2c00));
      ${paperFontCaption}
      position: absolute;
      left: 0;
      right: 0;
    }

    :host([invalid]) {
      visibility: visible;
    }

    :host([hidden]) {
      display: none !important;
    }

    /* Oculta también el texto cuando se referencia con aria-describedby. */
    #a11yWrapper {
      visibility: hidden;
    }

    :host([invalid]) #a11yWrapper {
      visibility: visible;
    }
  `;

  private _invalid = false;

  get invalid(): boolean {
    return this._invalid;
  }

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
