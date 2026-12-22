/**
 * `app-header-layout` sobre Lit: un `app-header` (hijo con `slot="header"`)
 * sobre el contenido, que se desplaza bajo él. Con `has-scrolling-region`
 * se desplaza el propio contenido en vez de la página; con `fullbleed`
 * ocupa toda la caja que lo contiene.
 *
 * Parte `content` (la caja del contenido).
 *
 * Comportamiento y valores tomados de `@polymer/app-layout` 3.x.
 * Valores originales: Copyright (c) 2016 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { AppLayoutMixin } from './app-layout-behavior.js';

type HeaderLike = HTMLElement & { scrollTarget?: unknown; fixed?: boolean; condenses?: boolean };

export class AppHeaderLayout extends AppLayoutMixin(LitElement) {
  static override properties: PropertyDeclarations = {
    hasScrollingRegion: { type: Boolean, attribute: 'has-scrolling-region', reflect: true },
  };

  static override styles = css`
    :host {
      display: block;
      position: relative;
      z-index: 0;
    }
    #wrapper ::slotted([slot='header']) {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      z-index: 1;
    }
    #wrapper.initializing ::slotted([slot='header']) {
      position: relative;
    }
    :host([has-scrolling-region]) {
      height: 100%;
    }
    :host([has-scrolling-region]) #wrapper ::slotted([slot='header']) {
      position: absolute;
    }
    :host([has-scrolling-region]) #wrapper.initializing ::slotted([slot='header']) {
      position: relative;
    }
    :host([has-scrolling-region]) #wrapper #contentContainer {
      position: absolute;
      top: 0;
      right: 0;
      bottom: 0;
      left: 0;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
    }
    :host([has-scrolling-region]) #wrapper.initializing #contentContainer {
      position: relative;
    }
    :host([fullbleed]) {
      display: flex;
      flex-direction: column;
      position: absolute;
      top: 0;
      right: 0;
      bottom: 0;
      left: 0;
    }
    :host([fullbleed]) #wrapper,
    :host([fullbleed]) #wrapper #contentContainer {
      display: flex;
      flex-direction: column;
      flex: 1;
      flex-basis: 0.000000001px;
    }
    #contentContainer {
      position: relative;
      z-index: 0;
    }
    @media print {
      :host([has-scrolling-region]) #wrapper #contentContainer {
        overflow-y: visible;
      }
    }
  `;

  /** El contenido se desplaza dentro, no la página. */
  declare hasScrollingRegion: boolean;

  _frame = 0;

  constructor() {
    super();
    this.hasScrollingRegion = false;
  }

  /** El elemento del hueco `header`. */
  get header(): HeaderLike | undefined {
    const slot = this.renderRoot?.querySelector<HTMLSlotElement>('#headerSlot');
    return (slot?.assignedElements({ flatten: true })[0] as HeaderLike | undefined) ?? undefined;
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    cancelAnimationFrame(this._frame);
  }

  protected override render() {
    return html`
      <div id="wrapper" class="initializing">
        <slot id="headerSlot" name="header" @slotchange=${() => this.resetLayout()}></slot>
        <div id="contentContainer" part="content"><slot></slot></div>
      </div>
    `;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('hasScrollingRegion')) this.resetLayout();
  }

  override _updateLayoutStates(): void {
    const header = this.header;
    if (!this.isConnected || !header) return;
    const wrapper = this.renderRoot.querySelector<HTMLElement>('#wrapper')!;
    const content = this.renderRoot.querySelector<HTMLElement>('#contentContainer')!;
    wrapper.classList.remove('initializing');
    header.scrollTarget = this.hasScrollingRegion ? content : this.ownerDocument.documentElement;
    const headerHeight = header.offsetHeight;
    cancelAnimationFrame(this._frame);
    if (!this.hasScrollingRegion) {
      // La cabecera fija toma el ancho de este elemento.
      this._frame = requestAnimationFrame(() => {
        const rect = this.getBoundingClientRect();
        header.style.left = `${rect.left}px`;
        header.style.right = `${document.documentElement.clientWidth - rect.right}px`;
      });
    } else {
      header.style.left = '';
      header.style.right = '';
    }
    if (header.fixed && !header.condenses && this.hasScrollingRegion) {
      content.style.marginTop = `${headerHeight}px`;
      content.style.paddingTop = '';
    } else {
      content.style.paddingTop = `${headerHeight}px`;
      content.style.marginTop = '';
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'app-header-layout': AppHeaderLayout;
  }
}

if (!customElements.get('app-header-layout')) customElements.define('app-header-layout', AppHeaderLayout);
