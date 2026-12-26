/**
 * `app-drawer-layout` sobre Lit: un `app-drawer` (hijo con `slot="drawer"`)
 * junto al contenido. Con sitio, el cajón queda abierto a un lado; con
 * poco (`narrow`: hasta `responsive-width`, 640px), se oculta y lo abre
 * cualquier elemento con `drawer-toggle` (sin valor, o con el `id` del cajón).
 *
 * Añadido propio: mientras hay sitio, los elementos con `drawer-toggle`
 * sin valor se ocultan solos (en el original lo tenía que hacer el CSS de
 * la página); los que nombran otro cajón siguen a la vista.
 *
 * También propio: lo que se abre en el contenido (un diálogo, un menú) sale por
 * delante del cajón; mientras tanto lleva el atributo `layers-open`.
 *
 * Comportamiento y valores tomados de `@polymer/app-layout` 3.x.
 * Valores originales: Copyright (c) 2016 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html, type PropertyDeclarations } from 'lit';
import { notify } from '../iron-behaviors/element-link.js';
import '../iron-media-query/iron-media-query.js';
import type { IronMediaQuery } from '../iron-media-query/iron-media-query.js';
import { AppLayoutMixin, watchContentLayers } from './app-layout-behavior.js';
import { handledToggles, type AppDrawer } from './app-drawer.js';

/* Oculta los botones del cajón mientras el cajón está a la vista. */
let hideToggles: CSSStyleSheet | undefined;

function adoptHideToggles(root: Node): void {
  if (!(root instanceof Document || root instanceof ShadowRoot)) return;
  if (!hideToggles) {
    hideToggles = new CSSStyleSheet();
    hideToggles.replaceSync(':where(app-drawer-layout:not([narrow])) :where([drawer-toggle=""]) { display: none; }');
  }
  if (!root.adoptedStyleSheets.includes(hideToggles)) root.adoptedStyleSheets = [...root.adoptedStyleSheets, hideToggles];
}

/**
 * Un cajón junto al contenido: fijo si hay sitio, y escondido si no.
 *
 * Eventos: `narrow-changed` (ha dejado de haber sitio, o lo vuelve a haber;
 * `detail.value`, no burbujea).
 *
 * Variables: `--app-drawer-width` (el ancho del cajón),
 * `--app-drawer-layout-content-transition` (con qué transición se aparta el contenido).
 *
 * @slot - El contenido.
 * @slot drawer - El `app-drawer`.
 */
export class AppDrawerLayout extends AppLayoutMixin(LitElement) {
  static override properties: PropertyDeclarations = {
    forceNarrow: { type: Boolean, attribute: 'force-narrow' },
    responsiveWidth: { type: String, attribute: 'responsive-width' },
    openedWhenNarrow: { type: Boolean, attribute: 'opened-when-narrow' },
    _drawerPosition: { state: true },
  };

  static override styles = css`
    :host {
      display: block;
      position: relative;
      z-index: 0;
    }
    :host ::slotted([slot='drawer']) {
      z-index: 1;
    }
    :host([fullbleed]) {
      position: absolute;
      top: 0;
      right: 0;
      bottom: 0;
      left: 0;
    }
    #contentContainer {
      position: relative;
      z-index: 0;
      height: 100%;
      transition: var(--app-drawer-layout-content-transition, none);
    }
    /* Con algo abierto en el contenido: eso sale por delante del cajón; lo demás sigue detrás (añadido propio). */
    :host([layers-open]),
    :host([layers-open]) #contentContainer {
      z-index: auto;
    }
    :host([layers-open]) ::slotted([slot='drawer']) {
      z-index: 9;
    }
    #contentContainer[drawer-position='left'] {
      margin-left: var(--app-drawer-width, 256px);
    }
    #contentContainer[drawer-position='right'] {
      margin-right: var(--app-drawer-width, 256px);
    }

    @media (prefers-reduced-motion: reduce) {
      #contentContainer {
        transition: none;
      }
    }
  `;

  /** Siempre estrecho: el cajón nunca queda fijo. */
  declare forceNarrow: boolean;
  /** Hasta qué ancho de ventana se esconde el cajón. */
  declare responsiveWidth: string;
  /** Al pasar a estrecho, el cajón queda abierto. */
  declare openedWhenNarrow: boolean;
  declare _drawerPosition: string | null;

  _narrow: boolean | undefined = undefined;
  _drawerNeedsReset = false;

  constructor() {
    super();
    this.forceNarrow = false;
    this.responsiveWidth = '640px';
    this.openedWhenNarrow = false;
    this._drawerPosition = null;
    this.addEventListener('click', this._clickHandler);
    watchContentLayers(this);
  }

  /** Hay poco sitio, y el cajón está escondido. */
  get narrow(): boolean {
    return Boolean(this._narrow);
  }

  /** El `app-drawer` del hueco `drawer`. */
  get drawer(): AppDrawer | undefined {
    const slot = this.renderRoot?.querySelector<HTMLSlotElement>('#drawerSlot');
    return (slot?.assignedElements({ flatten: true })[0] as AppDrawer | undefined) ?? undefined;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    adoptHideToggles(this.getRootNode());
    // Sin animación hasta la primera colocación.
    this.querySelector(':scope > [slot="drawer"]')?.setAttribute('no-transition', '');
  }

  protected override render() {
    return html`
      <slot id="drawerSlot" name="drawer" @slotchange=${() => this.resetLayout()}></slot>
      <div id="contentContainer" drawer-position=${this._drawerPosition ?? ''}><slot></slot></div>
      <iron-media-query
        .query=${this.forceNarrow ? '(min-width: 0px)' : `(max-width: ${this.responsiveWidth})`}
        @query-matches-changed=${(event: CustomEvent<{ value: boolean }>) => this._setNarrow(event.detail.value)}
      ></iron-media-query>
    `;
  }

  protected override firstUpdated(): void {
    const query = this.renderRoot.querySelector<IronMediaQuery>('iron-media-query')!;
    // El primer valor también cuenta, aunque sea `false`.
    void query.updateComplete.then(() => this._setNarrow(query.queryMatches, true));
  }

  _setNarrow(narrow: boolean, first = false): void {
    if (narrow === this._narrow && !(first && this._narrow === undefined)) return;
    this._narrow = narrow;
    this.toggleAttribute('narrow', narrow);
    notify(this, 'narrow-changed', narrow);
    this._drawerNeedsReset = true;
    this.resetLayout();
  }

  readonly _clickHandler = (event: Event): void => {
    const path = event.composedPath();
    const toggle = path
      .slice(0, path.indexOf(this))
      .find((node): node is Element => node instanceof Element && node.hasAttribute('drawer-toggle'));
    if (!toggle) return;
    const drawer = this.drawer;
    // `drawer-toggle="id"` de otro cajón no es para este.
    const target = toggle.getAttribute('drawer-toggle');
    if (target && target !== drawer?.id) return;
    handledToggles.add(event);
    if (drawer && !drawer.persistent) drawer.toggle();
  };

  override _updateLayoutStates(): void {
    const drawer = this.drawer;
    if (!this.isConnected || !drawer || this._narrow === undefined) return;
    this._drawerPosition = this.narrow ? null : drawer.position;
    if (!this._drawerNeedsReset) return;
    if (this.narrow) {
      drawer.opened = this.openedWhenNarrow;
      drawer.persistent = false;
    } else drawer.opened = drawer.persistent = true;
    if (drawer.hasAttribute('no-transition')) {
      // Tras el siguiente dibujo, ya con su sitio.
      requestAnimationFrame(() => setTimeout(() => drawer.removeAttribute('no-transition')));
    }
    this._drawerNeedsReset = false;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'app-drawer-layout': AppDrawerLayout;
  }
}

if (!customElements.get('app-drawer-layout')) customElements.define('app-drawer-layout', AppDrawerLayout);
