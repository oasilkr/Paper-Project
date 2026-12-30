/**
 * `paper-tab`: una pestaña, para usar dentro de `paper-tabs`.
 *
 * Comportamiento y estilos tomados de `@polymer/paper-tabs` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { PaperRippleBehavior } from '../paper-behaviors/paper-ripple-behavior.js';
import { forcedFocus } from '../paper-styles/forced-colors.js';
import { paperFontCommonBase } from '../paper-styles/typography.js';

/**
 * `role="tab"`. Con `link`, pulsar la pestaña pulsa su primer `<a>`, que llena
 * la pestaña y sale del orden de tabulación si no trae `tabindex`. `noink` se
 * hereda de `paper-tabs`.
 *
 * Variables: `--paper-tab-ink` (el color de la onda), `--paper-tab-content` (el
 * color del texto; si falta, el que hereda) y `--paper-tab-content-unselected`
 * (el color del texto de las no elegidas; si falta, el mismo al 80 %).
 *
 * Partes: `content` (el contenido, para lo que no sea su color).
 *
 * En el original la onda era amarilla, y los colores del texto eran mixins.
 *
 * @slot - El texto, un icono o, con `link`, un `<a>`.
 */
export class PaperTab extends PaperRippleBehavior {
  static override styles = css`
    :host {
      display: inline-flex;
      flex: 1 1 auto;
      align-items: center;
      justify-content: center;
      position: relative;
      padding: 0 12px;
      overflow: hidden;
      outline: none;
      cursor: pointer;
      vertical-align: middle;
      ${paperFontCommonBase}
    }

    :host([link]) {
      padding: 0;
    }

    :host([disabled]) {
      cursor: auto;
      pointer-events: none;
    }

    :host([hidden]) {
      display: none !important;
    }

    .tab-content {
      display: flex;
      flex: 1 1 auto;
      align-items: center;
      justify-content: center;
      height: 100%;
      color: var(--paper-tab-content, inherit);
      transform: translateZ(0);
      transition: opacity 0.1s cubic-bezier(0.4, 0, 1, 1);
    }

    /*
     * Un color no vale como opacidad, y entonces CSS la deja en 1: si la página
     * pide un color para las no elegidas, se ve ese, sin atenuar.
     */
    :host(:not(.iron-selected)) .tab-content {
      color: var(--paper-tab-content-unselected, var(--paper-tab-content, inherit));
      opacity: var(--paper-tab-content-unselected, 0.8);
    }

    :host(:focus) .tab-content {
      opacity: 1;
      font-weight: 700;
    }

    :host([disabled]) .tab-content {
      opacity: 0.38;
    }

    paper-ripple {
      color: var(--paper-tab-ink, var(--paper-indigo-500, light-dark(#3f51b5, #9fa8da)));
    }

    .tab-content > ::slotted(a) {
      display: flex;
      flex: 1 1 auto;
      align-items: center;
      justify-content: center;
      height: 100%;
      color: inherit;
      text-decoration: none;
    }

    ${forcedFocus}
  `;

  static override properties: PropertyDeclarations = {
    link: { type: Boolean, reflect: true },
  };

  declare link: boolean;

  constructor() {
    super();
    this.link = false;
    this.addEventListener('click', this._onLinkClick);
  }

  protected override get _defaultRole(): string {
    return 'tab';
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if ((this.parentElement as { noink?: boolean } | null)?.noink) this.noink = true;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('link' as keyof PaperTab)) this._prepareAnchor();
  }

  override render() {
    return html`<div class="tab-content" part="content"><slot @slotchange=${this._prepareAnchor}></slot></div>`;
  }

  /** El foco y el teclado son de la pestaña, no del enlace. */
  private _prepareAnchor(): void {
    if (!this.link) return;
    const anchor = this.querySelector('a');
    if (anchor && !anchor.hasAttribute('tabindex')) anchor.setAttribute('tabindex', '-1');
  }

  private readonly _onLinkClick = (event: Event): void => {
    if (!this.link || this.disabled) return;
    const anchor = this.querySelector('a');
    // Si el clic ya es del enlace, repetirlo no acabaría.
    if (anchor && !event.composedPath().includes(anchor)) anchor.click();
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-tab': PaperTab;
  }
}

if (!customElements.get('paper-tab')) customElements.define('paper-tab', PaperTab);
