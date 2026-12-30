/**
 * `paper-toolbar`: barra de herramientas con título, navegación y acciones, en
 * una, dos o tres alturas.
 *
 * El original está marcado como obsoleto en favor de `app-layout`.
 *
 * Comportamiento y estilos tomados de `@polymer/paper-toolbar` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, html, LitElement, type PropertyDeclarations, unsafeCSS } from 'lit';
import { ASIDE_SELECTOR } from '../iron-behaviors/composition.js';
import { paperFontCommonBase } from '../paper-styles/typography.js';

const asides = unsafeCSS(ASIDE_SELECTOR);

export type PaperToolbarJustify = '' | 'start' | 'center' | 'end' | 'justified' | 'around';

/** Marca el título que va detrás de un botón de icono: no necesita margen. */
const AFTER_BUTTON = 'data-after-icon-button';

let labels = 0;

/**
 * `<paper-toolbar><span slot="top" class="title">Título</span></paper-toolbar>`
 *
 * Lo que no lleva `slot` no se muestra, como en el original. Clases: `tall` (tres alturas), `medium-tall` (dos), `animate`
 * (anima el cambio de altura). En los hijos: `title` y `fit`.
 *
 * Con `dir="rtl"` (en la barra o en cualquier elemento que la contenga) se
 * refleja: el título, el botón de menú y las acciones cambian de lado.
 *
 * `role="toolbar"`; los elementos con clase `title` le dan nombre, salvo que ya
 * traiga `aria-label` o `aria-labelledby`.
 *
 * Los controles puestos en un hueco (casillas, opciones, interruptores,
 * campos, desplegables, esperas, pestañas) toman el color de texto de la barra
 * y se separan entre sí; el progreso y el indicador de las pestañas, el color de
 * acento. El original los dejaba con sus colores. Vale para
 * los hijos directos y para lo que vaya dentro de un envoltorio propio; una
 * regla de la página gana.
 *
 * Variables: `--paper-toolbar-background` (el fondo), `--paper-toolbar-color`
 * (el color del texto y de los controles), `--paper-toolbar-height` (el alto de
 * cada sección), `--paper-toolbar-sm-height` (el mismo alto, en ventanas de hasta
 * 600px), `--paper-toolbar-transition` (cómo cambia el alto con la clase
 * `animate`) y `--accent-color` (el progreso, el globo del deslizador y el
 * indicador de las pestañas).
 *
 * Partes: `bar` (cada sección), `top-bar` (la de arriba), `middle-bar` (la del
 * medio) y `bottom-bar` (la de abajo).
 *
 * @slot top - La sección de arriba; con una sola altura, la única.
 * @slot middle - La del medio, con la clase `tall` o `medium-tall`.
 * @slot bottom - La de abajo, con la clase `tall` o `medium-tall`.
 * @slot - Lo que no ocupa sitio: rótulos, diálogos y avisos.
 */
export class PaperToolbar extends LitElement {
  static override styles = css`
    :host {
      --calculated-paper-toolbar-height: var(--paper-toolbar-height, 64px);
      --calculated-paper-toolbar-sm-height: var(--paper-toolbar-sm-height, 56px);
      display: block;
      position: relative;
      box-sizing: border-box;
      height: var(--calculated-paper-toolbar-height);
      background: var(--paper-toolbar-background, var(--primary-color, var(--paper-indigo-500, #3f51b5)));
      color: var(--paper-toolbar-color, var(--dark-theme-text-color, #fff));
    }

    :host([hidden]) {
      display: none !important;
    }

    :host(.animate) {
      transition: var(--paper-toolbar-transition, height 0.18s ease-in);
    }

    :host(.medium-tall) {
      height: calc(var(--calculated-paper-toolbar-height) * 2);
    }

    :host(.tall) {
      height: calc(var(--calculated-paper-toolbar-height) * 3);
    }

    .toolbar-tools {
      display: flex;
      align-items: center;
      position: relative;
      height: var(--calculated-paper-toolbar-height);
      padding: 0 16px;
      pointer-events: none;
    }

    @media (max-width: 600px) {
      :host {
        height: var(--calculated-paper-toolbar-sm-height);
      }

      :host(.medium-tall) {
        height: calc(var(--calculated-paper-toolbar-sm-height) * 2);
      }

      :host(.tall) {
        height: calc(var(--calculated-paper-toolbar-sm-height) * 3);
      }

      .toolbar-tools {
        height: var(--calculated-paper-toolbar-sm-height);
      }
    }

    #middleBar {
      position: absolute;
      top: 0;
      inset-inline: 0;
    }

    :host(.tall) #middleBar,
    :host(.medium-tall) #middleBar {
      transform: translateY(100%);
    }

    #bottomBar {
      position: absolute;
      inset-inline: 0;
      bottom: 0;
    }

    /* Las barras superpuestas no reciben el puntero; su contenido, sí. */
    .toolbar-tools > ::slotted(*:not([disabled])) {
      pointer-events: auto;
    }

    .toolbar-tools > ::slotted(.title) {
      ${paperFontCommonBase}
      flex: 1 1 0.000000001px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      font-size: 20px;
      font-weight: 400;
      line-height: 1;
      pointer-events: none;
      margin-inline-start: 56px;
    }

    .toolbar-tools > ::slotted(.title[data-after-icon-button]) {
      margin-inline-start: 0;
    }

    .toolbar-tools > ::slotted(paper-icon-button[icon='menu']),
    .toolbar-tools > ::slotted(paper-icon-button[icon='icons:menu']) {
      margin-inline-end: 24px;
    }

    .toolbar-tools > ::slotted(.fit) {
      position: absolute;
      top: auto;
      inset-inline: 0;
      bottom: 0;
      width: auto;
      margin: 0;
    }

    /*
     * Lo que se pone en la barra toma su color de texto: con los colores de
     * siempre (índigo y gris oscuro) no se vería sobre ella. currentColor se
     * resuelve en cada pieza, así que dentro de un menú que se abra desde aquí
     * vuelve a ser el color del menú. Una regla de la página gana a estas.
     */
    .toolbar-tools > ::slotted(*) {
      --paper-input-container-color: color-mix(in srgb, currentColor 70%, transparent);
      --paper-input-container-focus-color: currentColor;
      --paper-input-container-input-color: currentColor;
      --paper-dropdown-menu-color: currentColor;
      --paper-dropdown-menu-focus-color: currentColor;
      /* Estas dos van pegadas al borde: en el color del texto se confundirían con la página. */
      --paper-progress-active-color: var(--accent-color, light-dark(#ff4081, #ff80ab));
      --paper-progress-secondary-color: color-mix(in srgb, currentColor 55%, transparent);
      --paper-progress-container-color: color-mix(in srgb, currentColor 30%, transparent);
      --paper-spinner-color: currentColor;
      --paper-spinner-layer-1-color: currentColor;
      --paper-spinner-layer-2-color: currentColor;
      --paper-spinner-layer-3-color: currentColor;
      --paper-spinner-layer-4-color: currentColor;
      --paper-tabs-selection-bar-color: var(--accent-color, light-dark(#ff4081, #ff80ab));
      --paper-tab-ink: currentColor;
      --paper-slider-knob-color: currentColor;
      --paper-slider-active-color: currentColor;
      --paper-slider-secondary-color: color-mix(in srgb, currentColor 55%, transparent);
      --paper-slider-container-color: color-mix(in srgb, currentColor 30%, transparent);
      --paper-slider-knob-start-border-color: color-mix(in srgb, currentColor 70%, transparent);
      --paper-slider-halo-color: color-mix(in srgb, currentColor 25%, transparent);
      /* El globo sale de la barra: en el color del texto se perdería sobre la página. */
      --paper-slider-pin-color: var(--accent-color, light-dark(#ff4081, #ff80ab));
      --paper-slider-pin-start-color: var(--accent-color, light-dark(#ff4081, #ff80ab));
    }

    /* A los menús no, para que las casillas de sus opciones sigan en índigo. */
    .toolbar-tools > ::slotted(:not(paper-menu-button, paper-dropdown-menu, paper-dropdown-menu-light, paper-dropdown-menu-multi)) {
      --paper-checkbox-checked-color: currentColor;
      --paper-checkbox-unchecked-color: currentColor;
      --paper-checkbox-checkmark-color: var(--primary-color, #3f51b5);
      --paper-checkbox-checked-ink-color: currentColor;
      --paper-checkbox-unchecked-ink-color: currentColor;
      --paper-checkbox-label-color: currentColor;
      --paper-radio-button-checked-color: currentColor;
      --paper-radio-button-unchecked-color: currentColor;
      --paper-radio-button-checked-ink-color: currentColor;
      --paper-radio-button-unchecked-ink-color: currentColor;
      --paper-radio-button-label-color: currentColor;
      --paper-toggle-button-checked-bar-color: currentColor;
      --paper-toggle-button-checked-button-color: currentColor;
      --paper-toggle-button-checked-ink-color: currentColor;
      --paper-toggle-button-unchecked-bar-color: currentColor;
      --paper-toggle-button-unchecked-button-color: var(--paper-grey-400, #bdbdbd);
      --paper-toggle-button-unchecked-ink-color: currentColor;
      --paper-toggle-button-label-color: currentColor;
    }

    /* Separados entre sí: sin esto la etiqueta de uno toca el siguiente. */
    .toolbar-tools > ::slotted(paper-checkbox),
    .toolbar-tools > ::slotted(paper-radio-button),
    .toolbar-tools > ::slotted(paper-radio-group),
    .toolbar-tools > ::slotted(paper-toggle-button),
    .toolbar-tools > ::slotted(paper-spinner),
    .toolbar-tools > ::slotted(paper-spinner-lite),
    .toolbar-tools > ::slotted(paper-progress),
    .toolbar-tools > ::slotted(paper-input),
    .toolbar-tools > ::slotted(paper-dropdown-menu),
    .toolbar-tools > ::slotted(paper-dropdown-menu-light),
    .toolbar-tools > ::slotted(paper-dropdown-menu-multi) {
      margin: 0 8px;
    }

    .start-justified {
      justify-content: flex-start;
    }

    .center-justified {
      justify-content: center;
    }

    .end-justified {
      justify-content: flex-end;
    }

    .around-justified {
      justify-content: space-around;
    }

    .justified {
      justify-content: space-between;
    }

    /*
     * Sin ranura propia no se ve nada, salvo lo que no ocupa sitio en la barra: un
     * rótulo, una insignia, un diálogo, un aviso o un desplegable.
     */
    slot.helpers {
      display: block;
      height: 0;
      font-size: 0;
      line-height: 0;
    }

    slot.helpers::slotted(*) {
      line-height: normal;
    }

    slot.helpers::slotted(:not(${asides}, [role='dialog'])) {
      display: none !important;
    }

    slot.helpers::slotted(iron-dropdown) {
      font-size: 14px;
    }

    @media (prefers-reduced-motion: reduce) {
      :host(.animate) {
        transition: none;
      }
    }
  `;

  static override properties: PropertyDeclarations = {
    justify: { type: String },
    middleJustify: { type: String, attribute: 'middle-justify' },
    bottomJustify: { type: String, attribute: 'bottom-justify' },
  };

  /** Cómo se reparte la sección de arriba. */
  declare justify: PaperToolbarJustify;
  /** Cómo se reparte la del medio. */
  declare middleJustify: PaperToolbarJustify;
  /** Cómo se reparte la de abajo. */
  declare bottomJustify: PaperToolbarJustify;

  /** El `aria-labelledby` lo puso este elemento. */
  private _labelled = false;
  private readonly _observer = new MutationObserver(() => this._refresh());

  constructor() {
    super();
    this.justify = '';
    this.middleJustify = '';
    this.bottomJustify = '';
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) this.setAttribute('role', 'toolbar');
    this._observer.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'slot', 'id'] });
    if (this.hasUpdated) this._refresh();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._observer.disconnect();
  }

  override render() {
    return html`${this._renderBar('top', this.justify)}${this._renderBar('middle', this.middleJustify)}${this._renderBar(
      'bottom',
      this.bottomJustify,
    )}<slot class="helpers"></slot>`;
  }

  private _renderBar(name: 'top' | 'middle' | 'bottom', justify: PaperToolbarJustify) {
    const extra = !justify ? '' : justify === 'justified' ? justify : `${justify}-justified`;
    return html`<div id="${name}Bar" part="bar ${name}-bar" class="toolbar-tools ${extra}">
      <slot name=${name} @slotchange=${this._refresh}></slot>
    </div>`;
  }

  private _refresh(): void {
    const titles: Element[] = [];
    for (const slot of this.renderRoot.querySelectorAll('slot[name]') as NodeListOf<HTMLSlotElement>) {
      let previous: Element | undefined;
      for (const element of slot.assignedElements()) {
        const title = element.classList.contains('title');
        if (title) titles.push(element);
        element.toggleAttribute(AFTER_BUTTON, title && previous?.localName === 'paper-icon-button');
        previous = element;
      }
    }
    this._label(titles);
  }

  private _label(titles: Element[]): void {
    if (!this._labelled && (this.hasAttribute('aria-labelledby') || this.hasAttribute('aria-label'))) return;
    if (!titles.length) {
      if (this._labelled) this.removeAttribute('aria-labelledby');
      this._labelled = false;
      return;
    }
    const ids = titles.map((title) => (title.id ||= `paper-toolbar-label-${++labels}`));
    this.setAttribute('aria-labelledby', ids.join(' '));
    this._labelled = true;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-toolbar': PaperToolbar;
  }
}

if (!customElements.get('paper-toolbar')) customElements.define('paper-toolbar', PaperToolbar);
