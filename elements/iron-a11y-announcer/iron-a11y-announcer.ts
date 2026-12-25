/**
 * `iron-a11y-announcer` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/iron-a11y-announcer` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html } from 'lit';

/**
 * Lee un texto con el lector de pantalla, sin que se vea en la página. Hay uno
 * para toda la página, y a él llega lo que se pida con el evento
 * `iron-announce`, con el texto en `detail.text`.
 */
export class IronA11yAnnouncer extends LitElement {
  static instance: IronA11yAnnouncer | null = null;

  /** Crea la región compartida en el documento si todavía no existe. */
  static requestAvailability(): void {
    IronA11yAnnouncer.instance ??= document.createElement('iron-a11y-announcer');
    if (!IronA11yAnnouncer.instance.isConnected) document.body.append(IronA11yAnnouncer.instance);
  }

  static override styles = css`
    :host {
      display: inline-block;
      position: fixed;
      clip: rect(0px, 0px, 0px, 0px);
    }
  `;

  static override properties = {
    mode: { type: String },
    timeout: { type: Number },
    _text: { state: true },
  };

  /** `polite` espera a que acabe lo que se esté leyendo; `assertive` lo interrumpe. */
  declare mode: 'polite' | 'assertive';
  /** Los milisegundos entre vaciar la región y escribir el texto. */
  declare timeout: number;
  private declare _text: string;
  private _pending: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    super();
    this.mode = 'polite';
    this.timeout = 150;
    this._text = '';
  }

  override connectedCallback(): void {
    super.connectedCallback();
    IronA11yAnnouncer.instance ??= this;
    // Solo escucha la instancia compartida, para no repetir anuncios.
    if (IronA11yAnnouncer.instance === this) document.addEventListener('iron-announce', this._onAnnounce);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    document.removeEventListener('iron-announce', this._onAnnounce);
    clearTimeout(this._pending);
  }

  /** Lee el texto, aunque sea el mismo de antes. */
  announce(text: string): void {
    this._text = '';
    clearTimeout(this._pending);
    this._pending = setTimeout(() => (this._text = text), this.timeout);
  }

  override render() {
    return html`<div aria-live=${this.mode}>${this._text}</div>`;
  }

  private readonly _onAnnounce = (event: Event): void => {
    const text = (event as CustomEvent<{ text?: string }>).detail?.text;
    if (text) this.announce(text);
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'iron-a11y-announcer': IronA11yAnnouncer;
  }
}

if (!customElements.get('iron-a11y-announcer')) customElements.define('iron-a11y-announcer', IronA11yAnnouncer);
