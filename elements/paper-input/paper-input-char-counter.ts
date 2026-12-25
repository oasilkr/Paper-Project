/**
 * `paper-input-char-counter` sobre Lit.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html } from 'lit';
import { paperFontCaption } from '../paper-styles/typography.js';
import { announceAddon, type PaperInputAddon, type PaperInputState } from './paper-input-addon.js';

/** Contador de caracteres, con el máximo si el control tiene `maxlength`. */
export class PaperInputCharCounter extends LitElement implements PaperInputAddon {
  static override styles = css`
    :host {
      display: inline-block;
      float: right;
      /* En el campo comparte renglón con el error, al final, y no lo hace más alto. */
      flex: none;
      height: 0;
      margin-inline-start: auto;
      padding-inline-start: 8px;
      ${paperFontCaption}
      overflow: visible;
    }

    :host([hidden]) {
      display: none !important;
    }

    :host(:dir(rtl)) {
      float: left;
    }
  `;

  static override properties = { _text: { state: true } };

  private declare _text: string;

  constructor() {
    super();
    this._text = '0';
  }

  updateAddon(state: PaperInputState): void {
    const input = state.inputElement;
    if (!input) return;
    const length = String(state.value ?? '').length;
    const max = input.getAttribute('maxlength');
    this._text = max === null ? String(length) : `${length}/${max}`;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    announceAddon(this);
  }

  override render() {
    return html`<span>${this._text}</span>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-input-char-counter': PaperInputCharCounter;
  }
}

if (!customElements.get('paper-input-char-counter')) {
  customElements.define('paper-input-char-counter', PaperInputCharCounter);
}
