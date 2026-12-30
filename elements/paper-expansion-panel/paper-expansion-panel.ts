/**
 * `paper-expansion-panel`: un panel con una cabecera que lo abre y lo cierra.
 * Polymer no tiene uno.
 *
 * El funcionamiento está tomado de `mat-expansion-panel` de Angular Material
 * (MIT, Google LLC); el código es propio y el aspecto sale de los elementos de
 * esta colección: superficie como `paper-card`, texto con `paper-item-body`,
 * onda de `paper-ripple`, iconos de `iron-icons` y animación de
 * `iron-collapse`.
 */
import { LitElement, css, html, type PropertyDeclarations } from 'lit';
import { fromNestedPopup, isAside, isHelper, pressPath } from '../iron-behaviors/composition.js';
import { isControl } from '../iron-behaviors/row-action.js';
import '../iron-collapse/iron-collapse.js';
import '../iron-icon/iron-icon.js';
import '../iron-icons/iron-icons.js';
import '../paper-item/paper-item-body.js';
import '../paper-ripple/paper-ripple.js';
import { paperMaterialElevation } from '../paper-styles/paper-material-styles.js';
import { paperFontBody1, paperFontSubhead } from '../paper-styles/typography.js';

export type TogglePosition = 'before' | 'after';

/** Lo que un panel pide a su acordeón. */
export interface ExpansionGroup extends Element {
  hideToggle?: boolean;
  togglePosition?: TogglePosition | undefined;
  moveFocus?(from: PaperExpansionPanel, key: string): boolean;
  openFrom?(from: PaperExpansionPanel, step: 1 | -1): void;
}

/** Aviso interno: un panel se abre. */
export const PANEL_OPENING = 'paper-expansion-panel-opening';

/**
 * El acordeón al que pertenece `panel`: el que lo envuelve, sin otro panel ni
 * una superposición de por medio.
 */
export function accordionOf(panel: Element): ExpansionGroup | null {
  for (let one = panel.parentElement; one; one = one.parentElement) {
    if (one.localName === 'paper-accordion') return one as ExpansionGroup;
    if (one.localName === 'paper-expansion-panel' || isAside(one)) return null;
  }
  return null;
}

/**
 * Cerrado de serie; se abre con `opened`, al pulsar su cabecera, o con
 * `open()`, `close()` y `toggle()`. El título va en `heading` y, debajo, el
 * resumen en `description`; para algo más que texto están las ranuras del mismo
 * nombre. Como en una fila, `slot="item-icon"` va al inicio y
 * `slot="item-action"` al final: pulsar un control puesto ahí no abre nada.
 *
 * `disabled` impide que lo abra quien usa la página (por código sí se puede).
 * `hide-toggle` quita la flecha y `toggle-position="before"` la pone al inicio.
 * `noink` quita la onda y `no-animation`, el movimiento. `elevation` (0-5) es
 * la sombra, como en `paper-card`; con sombra deja 8px arriba y abajo.
 *
 * Lo puesto en un `<template lazy>` hijo no se crea hasta la primera vez que se
 * abre. Una `paper-listbox` puesta directamente en el contenido llega de borde a
 * borde, sin CSS de la página.
 *
 * Dentro del contenido o de las acciones, sin escribir JavaScript: pulsar algo
 * con `panel-close` cierra el panel; con `panel-next` o `panel-previous`, en un
 * `paper-accordion`, pasa al siguiente o al anterior (sin más paneles, cierra).
 *
 * Teclado: Intro o Espacio en la cabecera; dentro de un `paper-accordion`,
 * además flechas, Inicio y Fin.
 *
 * Eventos: `opened-changed` (en cuanto cambia; `detail.value`. No burbujea),
 * `paper-expansion-panel-opened` (ha terminado de abrirse) y
 * `paper-expansion-panel-closed` (ha terminado de cerrarse). Evento interno:
 * `paper-expansion-panel-opening` (con él, un `paper-accordion` cierra los
 * demás).
 *
 * Variables: `--paper-card-background-color` (el fondo),
 * `--paper-item-min-height` (el alto mínimo de la cabecera) y
 * `--paper-item-disabled-color` (el texto, deshabilitado).
 *
 * Partes: `header` (la cabecera), `toggle` (la flecha), `content` (lo que se
 * despliega), `content-action` (la caja de `item-action`) y `actions` (la de los
 * botones del pie). Ranura interna: `helpers` (ahí pone el panel los
 * rótulos y las insignias, para que se vean también cerrado).
 *
 * @slot - El contenido.
 * @slot heading - El título, si no basta el atributo.
 * @slot description - El resumen, si no basta el atributo.
 * @slot item-icon - Al inicio de la cabecera.
 * @slot item-action - Al final de la cabecera.
 * @slot actions - Botones al pie del contenido.
 */
export class PaperExpansionPanel extends LitElement {
  static override styles = [
    paperMaterialElevation,
    css`
      :host {
        display: block;
        position: relative;
        box-sizing: border-box;
        background-color: var(--paper-card-background-color, var(--primary-background-color, light-dark(#fff, #303030)));
        border-radius: 2px;
        color: var(--primary-text-color, light-dark(#212121, #fff));
        ${paperFontBody1}
        text-align: start;
      }

      /*
       * Como una fila elevada, se separa solo: sin ese sitio, una caja con
       * desplazamiento (la de un diálogo) le recorta la sombra.
       */
      :host([elevation='1']),
      :host([elevation='2']),
      :host([elevation='3']),
      :host([elevation='4']),
      :host([elevation='5']) {
        margin: 8px 0;
      }

      :host([hidden]),
      [hidden] {
        display: none !important;
      }

      .header {
        position: relative;
        display: flex;
        align-items: stretch;
        border-radius: inherit;
        min-height: var(--paper-item-min-height, 48px);
        cursor: pointer;
        ${paperFontSubhead}
      }

      :host([disabled]) .header {
        cursor: default;
        color: var(--paper-item-disabled-color, var(--disabled-text-color, light-dark(#9b9b9b, #8a8a8a)));
      }

      .zone {
        display: flex;
        flex: none;
        align-items: center;
        gap: 8px;
      }

      .start {
        padding-inline-start: 16px;
      }

      .end {
        padding-inline-end: 8px;
      }

      button {
        display: flex;
        flex: 1;
        align-items: center;
        gap: 16px;
        min-width: 0;
        margin: 0;
        padding: 0 16px;
        border: 0;
        background: none;
        color: inherit;
        font: inherit;
        text-align: start;
        cursor: inherit;
        outline: 0;
        -webkit-tap-highlight-color: transparent;
      }

      /* Como en una fila: el foco tiñe la cabecera entera. */
      .header:has(button:focus-visible)::before {
        position: absolute;
        inset: 0;
        background: currentColor;
        content: '';
        border-radius: inherit;
        opacity: var(--dark-divider-opacity, 0.12);
        pointer-events: none;
      }

      paper-item-body:not([two-line]) {
        padding: 8px 0;
      }

      :host([disabled]) paper-item-body {
        --paper-item-body-secondary-color: currentColor;
      }

      iron-icon {
        flex: none;
        color: var(--secondary-text-color, light-dark(#737373, #bcbcbc));
      }

      .before iron-icon {
        order: -1;
      }

      .body {
        padding: 8px 16px 16px;
      }

      /* Una lista puesta directamente llega de borde a borde, como en un menú.
         Solo la hija directa: la lista de un paper-dropdown-menu no se toca. */
      .body ::slotted(paper-listbox) {
        margin-inline: -16px;
      }

      .actions {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 8px;
        padding: 5px 16px;
        border-top: 1px solid var(--divider-color, light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.16)));
      }

      @media (forced-colors: active) {
        .header:has(button:focus-visible) {
          outline: 2px solid Highlight;
          outline-offset: -2px;
        }
      }
    `,
  ];

  static override properties: PropertyDeclarations = {
    opened: { type: Boolean, reflect: true, noAccessor: true },
    disabled: { type: Boolean, reflect: true },
    heading: { type: String },
    description: { type: String },
    hideToggle: { type: Boolean, attribute: 'hide-toggle' },
    togglePosition: { type: String, attribute: 'toggle-position' },
    noink: { type: Boolean },
    noAnimation: { type: Boolean, attribute: 'no-animation' },
    elevation: { type: Number, reflect: true },
    _filled: { state: true },
  };

  declare disabled: boolean;
  declare heading: string | undefined;
  declare description: string | undefined;
  declare hideToggle: boolean;
  declare togglePosition: TogglePosition | undefined;
  declare noink: boolean;
  declare noAnimation: boolean;
  declare elevation: number;
  /** Qué ranuras con nombre tienen algo. */
  declare _filled: ReadonlySet<string>;

  private _opened = false;
  private readonly _made = new WeakSet<HTMLTemplateElement>();

  constructor() {
    super();
    this.disabled = false;
    this.hideToggle = false;
    this.noink = false;
    this.noAnimation = false;
    this.elevation = 1;
    this._filled = new Set();
    this.addEventListener('click', this._onCommand);
  }

  get opened(): boolean {
    return this._opened;
  }

  set opened(value: boolean) {
    const next = Boolean(value);
    if (next === this._opened) return;
    this._opened = next;
    if (next) {
      this._makeLazy();
      this.dispatchEvent(new CustomEvent(PANEL_OPENING, { bubbles: true, composed: true }));
    } else {
      this._takeBackFocus();
    }
    this.requestUpdate('opened', !next);
    this.dispatchEvent(new CustomEvent('opened-changed', { detail: { value: next } }));
  }

  /** Lo abre, también deshabilitado. */
  open(): void {
    this.opened = true;
  }

  /** Lo cierra. */
  close(): void {
    this.opened = false;
  }

  /** Lo abre si está cerrado, y al revés. */
  toggle(): void {
    this.opened = !this.opened;
  }

  override focus(options?: FocusOptions): void {
    this._button?.focus(options);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.opened) this._makeLazy();
    // El acordeón puede haber cambiado.
    this.requestUpdate();
  }

  override render() {
    const group = accordionOf(this);
    const before = (this.togglePosition ?? group?.togglePosition) === 'before';
    const toggle = !(this.hideToggle || group?.hideToggle || this.disabled);
    const described = Boolean(this.description) || this._filled.has('description');
    return html`
      <div
        class="header"
        part="header"
        @click=${this._onClick}
        @pointerdown=${{ handleEvent: this._onPress, capture: true }}
        @keydown=${{ handleEvent: this._onPress, capture: true }}
      >
        <div class="zone start" ?hidden=${!this._filled.has('item-icon')}><slot name="item-icon" @slotchange=${this._onSlot}></slot></div>
        <button
          id="header"
          type="button"
          class=${before ? 'before' : 'after'}
          aria-expanded=${String(this.opened)}
          aria-controls="content"
          ?disabled=${this.disabled}
          @keydown=${this._onKey}
        >
          <paper-item-body ?two-line=${described}>
            <div><slot name="heading">${this.heading}</slot></div>
            <div secondary ?hidden=${!described}><slot name="description" @slotchange=${this._onSlot}>${this.description}</slot></div>
          </paper-item-body>
          <iron-icon part="toggle" icon=${this.opened ? 'icons:expand-less' : 'icons:expand-more'} aria-hidden="true" ?hidden=${!toggle}></iron-icon>
        </button>
        <div class="zone end" part="content-action" ?hidden=${!this._filled.has('item-action')}><slot name="item-action" @slotchange=${this._onSlot}></slot></div>
        <paper-ripple></paper-ripple>
      </div>
      <iron-collapse
        id="content"
        part="content"
        role="region"
        aria-labelledby="header"
        .opened=${this.opened}
        .noAnimation=${this.noAnimation}
        ?inert=${!this.opened}
        @transitioning-changed=${this._onTransitioning}
      >
        <div class="body"><slot @slotchange=${this._onContent}></slot></div>
        <div class="actions" part="actions" ?hidden=${!this._filled.has('actions')}><slot name="actions" @slotchange=${this._onSlot}></slot></div>
      </iron-collapse>
      <slot name="helpers"></slot>
    `;
  }

  private get _button(): HTMLButtonElement | null {
    return this.renderRoot.querySelector('button');
  }

  private readonly _onSlot = (event: Event): void => {
    const slot = event.target as HTMLSlotElement;
    const filled = new Set(this._filled);
    if (slot.assignedNodes().length) filled.add(slot.name);
    else filled.delete(slot.name);
    this._filled = filled;
  };

  private readonly _onContent = (event: Event): void => {
    // Un rótulo o una insignia del panel no son contenido: se ven aun cerrado.
    for (const element of (event.target as HTMLSlotElement).assignedElements()) {
      if (isHelper(element)) element.slot = 'helpers';
    }
    if (this.opened) this._makeLazy();
  };

  private _makeLazy(): void {
    for (const template of this.querySelectorAll<HTMLTemplateElement>(':scope > template[lazy]')) {
      if (this._made.has(template)) continue;
      this._made.add(template);
      this.insertBefore(this.ownerDocument.importNode(template.content, true), template);
    }
  }

  /** Si el foco estaba en lo que se cierra, vuelve a la cabecera. */
  private _takeBackFocus(): void {
    const focused = (this.getRootNode() as Document | ShadowRoot).activeElement;
    if (!focused || focused === this || !this.contains(focused)) return;
    let child: Element = focused;
    while (child.parentElement && child.parentElement !== this) child = child.parentElement;
    const slot = child.getAttribute('slot');
    if (slot === null || slot === 'actions') this.focus({ preventScroll: true });
  }

  private readonly _onClick = (event: MouseEvent): void => {
    if (this.disabled || event.defaultPrevented) return;
    if (!this._isTheirs(event)) this.toggle();
  };

  /** La onda es de la cabecera: se apaga para lo que es de otro. */
  private readonly _onPress = (event: Event): void => {
    const ripple = this.renderRoot.querySelector('paper-ripple')!;
    ripple.noink = this.noink || this.disabled || this._isTheirs(event);
  };

  /** Un control puesto en la cabecera, y la zona del final, hacen lo suyo. */
  private _isTheirs(event: Event): boolean {
    if (fromNestedPopup(event, this)) return true;
    const path = pressPath(event);
    const header = this.renderRoot.querySelector('.header')!;
    const own = this._button;
    return path
      .slice(0, path.indexOf(header))
      .some((node) => node instanceof Element && node !== own && (node.classList.contains('end') || isControl(node)));
  }

  /** Un clic en el contenido sobre `panel-close`, `-next` o `-previous`. */
  private readonly _onCommand = (event: Event): void => {
    if (event.defaultPrevented) return;
    const path = pressPath(event);
    const inner = path.slice(0, Math.max(path.indexOf(this), 0)).filter((node) => node instanceof Element);
    // Lo de un panel interior o de una superposición no es de este.
    if (inner.some((node) => node.localName === 'paper-expansion-panel' || isAside(node))) return;
    const command = inner.find((node) => node.matches('[panel-close], [panel-next], [panel-previous]'));
    if (!command) return;
    if (command.hasAttribute('panel-close')) this.close();
    else accordionOf(this)?.openFrom?.(this, command.hasAttribute('panel-next') ? 1 : -1);
  };

  private readonly _onKey = (event: KeyboardEvent): void => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (accordionOf(this)?.moveFocus?.(this, event.key)) event.preventDefault();
  };

  private _fire(type: string): void {
    this.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true }));
  }

  private readonly _onTransitioning = (event: Event): void => {
    if ((event as CustomEvent<{ value: boolean }>).detail.value) return;
    this._fire(this.opened ? 'paper-expansion-panel-opened' : 'paper-expansion-panel-closed');
  };
}

if (!customElements.get('paper-expansion-panel')) customElements.define('paper-expansion-panel', PaperExpansionPanel);

declare global {
  interface HTMLElementTagNameMap {
    'paper-expansion-panel': PaperExpansionPanel;
  }
}
