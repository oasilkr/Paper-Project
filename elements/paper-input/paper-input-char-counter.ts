/**
 * `paper-input-char-counter` sobre Lit.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html } from 'lit';
import { paperFontCaption } from '../paper-styles/typography.js';
import { announceAddon, type PaperInputAddon, type PaperInputState } from './paper-input-addon.js';

/**
 * El contador de un `paper-input-container`: cuántos caracteres hay y, si el
 * control tiene `maxlength`, cuántos caben. `paper-input` ya trae el suyo con
 * `char-counter`.
 */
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
  private _input: HTMLElement | null = null;
  private _length = 0;
  /** El máximo puede cambiar sin que cambie lo escrito. */
  private readonly _maximum = new MutationObserver(() => this._write());

  constructor() {
    super();
    this._text = '0';
  }

  /** Lo llama `paper-input-container` cuando cambia el campo. */
  updateAddon(state: PaperInputState): void {
    const input = state.inputElement;
    if (!input) return;
    if (input !== this._input) {
      this._input = input;
      this._watch();
    }
    this._length = String(state.value ?? '').length;
    this._write();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._watch();
    announceAddon(this);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._maximum.disconnect();
  }

  private _watch(): void {
    this._maximum.disconnect();
    if (this._input) this._maximum.observe(this._input, { attributeFilter: ['maxlength'] });
  }

  private _write(): void {
    const max = this._input?.getAttribute('maxlength') ?? null;
    this._text = max === null ? String(this._length) : `${this._length}/${max}`;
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
