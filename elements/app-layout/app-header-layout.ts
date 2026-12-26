/**
 * `app-header-layout` sobre Lit: un `app-header` (hijo con `slot="header"`)
 * sobre el contenido, que se desplaza bajo él. Con `has-scrolling-region`
 * se desplaza el propio contenido en vez de la página; con `fullbleed`
 * ocupa toda la caja que lo contiene.
 *
 * Con `has-scrolling-region`, si el contenido no cabe y no lleva nada a lo que
 * llegar con Tab, Tab llega a él, para las flechas.
 *
 * Lo que se abre en el contenido (un diálogo, un menú) sale por delante de la
 * barra; mientras tanto lleva el atributo `layers-open`.
 *
 * Comportamiento y valores tomados de `@polymer/app-layout` 3.x.
 * Valores originales: Copyright (c) 2016 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { syncScrollerStop } from '../iron-overlay-behavior/iron-focusables-helper.js';
import { AppLayoutMixin, watchContentLayers } from './app-layout-behavior.js';

type HeaderLike = HTMLElement & { scrollTarget?: unknown; fixed?: boolean; condenses?: boolean };

/**
 * Una cabecera con el contenido debajo, a la distancia justa.
 *
 * Partes: `content` (la caja del contenido).
 *
 * @slot - El contenido.
 * @slot header - El `app-header`.
 */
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
    /* Con algo abierto en el contenido: eso sale por delante de la barra; lo demás sigue detrás (añadido propio). */
    :host([layers-open]),
    :host([layers-open]) #contentContainer {
      z-index: auto;
    }
    :host([layers-open]) #wrapper ::slotted([slot='header']) {
      z-index: 9;
    }
    @media print {
      :host([has-scrolling-region]) #wrapper #contentContainer {
        overflow-y: visible;
      }
    }
  `;

  /** Se desplaza el contenido, dentro de su caja, y no la página. */
  declare hasScrollingRegion: boolean;

  _frame = 0;
  private readonly _sizes = new ResizeObserver(() => this._syncStop());

  constructor() {
    super();
    this.hasScrollingRegion = false;
    watchContentLayers(this);
  }

  /** El elemento del hueco `header`. */
  get header(): HeaderLike | undefined {
    const slot = this.renderRoot?.querySelector<HTMLSlotElement>('#headerSlot');
    return (slot?.assignedElements({ flatten: true })[0] as HeaderLike | undefined) ?? undefined;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) this._watchContent();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    cancelAnimationFrame(this._frame);
    this._sizes.disconnect();
  }

  protected override render() {
    return html`
      <div id="wrapper" class="initializing">
        <slot id="headerSlot" name="header" @slotchange=${() => this.resetLayout()}></slot>
        <div id="contentContainer" part="content"><slot @slotchange=${this._watchContent}></slot></div>
      </div>
    `;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (!changed.has('hasScrollingRegion')) return;
    this.resetLayout();
    this._watchContent();
  }

  private get _content(): HTMLElement {
    return this.renderRoot.querySelector<HTMLElement>('#contentContainer')!;
  }

  private _watchContent(): void {
    this._sizes.disconnect();
    if (this.hasScrollingRegion) {
      const slot = this._content.querySelector('slot')!;
      for (const one of [this._content, ...slot.assignedElements()]) this._sizes.observe(one);
    }
    this._syncStop();
  }

  private _syncStop(): void {
    syncScrollerStop(this._content, this);
  }

  override _updateLayoutStates(): void {
    const header = this.header;
    if (!this.isConnected || !header) return;
    const wrapper = this.renderRoot.querySelector<HTMLElement>('#wrapper')!;
    const content = this._content;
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
