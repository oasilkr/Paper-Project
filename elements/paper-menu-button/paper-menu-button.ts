/**
 * `paper-menu-button`: un disparador que despliega un menú.
 *
 * Comportamiento y estilos tomados de `@polymer/paper-menu-button` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { forcedEdge } from '../paper-styles/forced-colors.js';
import { isNestedChoice } from '../iron-behaviors/composition.js';
import { IronControlState } from '../iron-behaviors/iron-control-state.js';
import type { DropdownAnimationConfig, IronDropdown } from '../iron-dropdown/iron-dropdown.js';
import '../iron-dropdown/iron-dropdown.js';
import type { HorizontalAlign, VerticalAlign } from '../iron-fit-behavior/iron-fit-behavior.js';
import { paperMenuCloseAnimation, paperMenuOpenAnimation } from './paper-menu-button-animations.js';
import { helperSlot, helperSlotStyles } from '../iron-behaviors/helper-slot.js';

type Named = HTMLElement & { ariaLabelledByElements?: readonly Element[] | null };

/**
 * El disparador va en `slot="dropdown-trigger"` y el menú en
 * `slot="dropdown-content"`. Al elegir se cierra. Si el disparador es un control, lleva `aria-haspopup` y
 * `aria-expanded`; el menú se llama como él para los lectores de pantalla,
 * salvo que traiga `aria-label` o `aria-labelledby`.
 *
 * Solo cuentan las elecciones del menú: las de una pieza anidada en él (un
 * grupo de opciones, unas pestañas, otro desplegable) no lo cierran.
 *
 * Si su contenido cambia de tamaño mientras está abierto, el desplegable se
 * ajusta (en el original se queda con el alto que tenía al abrirse).
 *
 * Eventos: `opened-changed` (se ha abierto o cerrado; `detail.value`. No
 * burbujea), `paper-dropdown-open` (se ha abierto) y `paper-dropdown-close` (se
 * ha cerrado).
 *
 * Variables: `--paper-menu-button-dropdown-background` (el fondo del menú).
 *
 * @slot dropdown-trigger - Lo que se pulsa para abrirlo.
 * @slot dropdown-content - Lo que se despliega, normalmente un `paper-listbox`.
 */
export class PaperMenuButton extends LitElement {
  static readonly keepsOwnChoices: boolean = true;

  static override styles = [
    helperSlotStyles,
    css`
      :host {
        display: inline-block;
        position: relative;
        padding: 8px;
        outline: none;
      }

      :host([disabled]) {
        cursor: auto;
        color: var(--disabled-text-color, light-dark(#9b9b9b, #8a8a8a));
      }

      .dropdown-content {
        position: relative;
        border-radius: 2px;
        background-color: var(--paper-menu-button-dropdown-background, var(--primary-background-color, light-dark(#fff, #303030)));
        box-shadow: var(
          --shadow-elevation-2dp,
          0 2px 2px 0 rgba(0, 0, 0, 0.14),
          0 1px 5px 0 rgba(0, 0, 0, 0.12),
          0 3px 1px -2px rgba(0, 0, 0, 0.2)
        );
      }

      :host([vertical-align='top']) .dropdown-content {
        margin-bottom: 20px;
        margin-top: -10px;
        top: 10px;
      }

      :host([vertical-align='bottom']) .dropdown-content {
        bottom: 10px;
        margin-bottom: -10px;
        margin-top: 20px;
      }

      #trigger {
        cursor: pointer;
      }

      @media (forced-colors: active) {
        .dropdown-content {
          ${forcedEdge}
        }
      }
    `,
  ];

  static override properties: PropertyDeclarations = {
    opened: { type: Boolean, noAccessor: true },
    disabled: { type: Boolean, reflect: true },
    horizontalAlign: { type: String, attribute: 'horizontal-align', reflect: true },
    verticalAlign: { type: String, attribute: 'vertical-align', reflect: true },
    dynamicAlign: { type: Boolean, attribute: 'dynamic-align' },
    horizontalOffset: { type: Number, attribute: 'horizontal-offset' },
    verticalOffset: { type: Number, attribute: 'vertical-offset' },
    noOverlap: { type: Boolean, attribute: 'no-overlap' },
    noAnimations: { type: Boolean, attribute: 'no-animations' },
    animation: { type: String },
    ignoreSelect: { type: Boolean, attribute: 'ignore-select' },
    closeOnActivate: { type: Boolean, attribute: 'close-on-activate' },
    openAnimationConfig: { attribute: false },
    closeAnimationConfig: { attribute: false },
    allowOutsideScroll: { type: Boolean, attribute: 'allow-outside-scroll' },
    restoreFocusOnClose: { attribute: false },
    expandSizingTargetForScrollbars: { type: Boolean, attribute: 'expand-sizing-target-for-scrollbars' },
  };

  /** No se puede abrir. */
  declare disabled: boolean;
  /** Con qué lado del disparador se alinea en horizontal. */
  declare horizontalAlign: HorizontalAlign;
  /** Con qué lado del disparador se alinea en vertical. */
  declare verticalAlign: VerticalAlign;
  /** Si no cabe, se alinea por el lado contrario. */
  declare dynamicAlign: boolean;
  /** Cuánto se separa en horizontal, en píxeles. */
  declare horizontalOffset: number;
  /** Cuánto se separa en vertical, en píxeles. */
  declare verticalOffset: number;
  /** Sale debajo del disparador, sin taparlo. */
  declare noOverlap: boolean;
  /** Se abre y se cierra sin movimiento. */
  declare noAnimations: boolean;
  /**
   * Cómo se abre y se cierra: `fade`, `scale`, `slide-down`, `slide-up`,
   * `slide-left`, `slide-right` o `none`. Sin ella, crece desde la mitad.
   */
  declare animation: string | undefined;
  /** Elegir no lo cierra: para marcar varias opciones. */
  declare ignoreSelect: boolean;
  /** Se cierra también al pulsar lo que ya estaba elegido. */
  declare closeOnActivate: boolean;
  /** La animación de apertura, con nombres de `neon-animation`. */
  declare openAnimationConfig: DropdownAnimationConfig | undefined;
  /** La animación de cierre, con nombres de `neon-animation`. */
  declare closeAnimationConfig: DropdownAnimationConfig | undefined;
  /** La página se puede desplazar con él abierto. */
  declare allowOutsideScroll: boolean;
  /** Al cerrar, el foco vuelve al disparador. */
  declare restoreFocusOnClose: boolean;
  /** Suma a sus límites el grosor de las barras de desplazamiento que le salgan. */
  declare expandSizingTargetForScrollbars: boolean;

  private _opened = false;
  private readonly _controlState = new IronControlState(this);
  /** Abierto, sigue el tamaño de su contenido. */
  private readonly _resizes = new ResizeObserver(() => this.refit());

  /** Con `no-overlap`: debajo o encima antes que al costado. */
  _stacks = false;

  constructor() {
    super();
    this.disabled = false;
    this.horizontalAlign = 'left';
    this.verticalAlign = 'top';
    this.dynamicAlign = false;
    this.horizontalOffset = 0;
    this.verticalOffset = 0;
    this.noOverlap = false;
    this.noAnimations = false;
    this.ignoreSelect = false;
    this.closeOnActivate = false;
    this.openAnimationConfig = paperMenuOpenAnimation();
    this.closeAnimationConfig = paperMenuCloseAnimation();
    this.allowOutsideScroll = false;
    this.restoreFocusOnClose = true;
    this.expandSizingTargetForScrollbars = false;
    this.addEventListener('iron-select', this._onSelect);
    this.addEventListener('iron-activate', this._onActivate);
  }

  /** Si está abierto. */
  get opened(): boolean {
    return this._opened;
  }

  set opened(value: boolean) {
    const next = Boolean(value);
    if (next === this._opened) return;
    this._opened = next;
    this.requestUpdate('opened', !next);
    if (!next) this._resizes.disconnect();
    const dropdown = this._dropdown;
    if (next) this._nameContent();
    if (dropdown) {
      // El contenido puede haber cambiado desde el último dibujo.
      if (next) dropdown.focusTarget = this.contentElement;
      if (dropdown.opened !== next) dropdown.opened = next;
    }
    this._applyExpanded();
    this.dispatchEvent(new CustomEvent('opened-changed', { detail: { value: next } }));
    this._fire(next ? 'paper-dropdown-open' : 'paper-dropdown-close');
  }

  /** Si tiene el foco. */
  get focused(): boolean {
    return this._controlState.focused;
  }

  /** El elemento de `slot="dropdown-content"`. */
  get contentElement(): HTMLElement | undefined {
    return this._slotted('dropdown-content');
  }

  /** Lo abre, salvo deshabilitado. */
  open(): void {
    if (this.disabled) return;
    const dropdown = this._dropdown;
    if (!dropdown) {
      this.opened = true;
      return;
    }
    dropdown.focusTarget = this.contentElement;
    dropdown.open();
  }

  /** Lo cierra. */
  close(): void {
    const dropdown = this._dropdown;
    if (dropdown) dropdown.close();
    else this.opened = false;
  }

  /** Lo abre si está cerrado, y al revés. */
  toggle(): void {
    if (this.opened) this.close();
    else this.open();
  }

  /** Recoloca el desplegable abierto. Si su contenido cambia de tamaño lo hace solo. */
  refit(): void {
    if (this.opened) this._dropdown?.requestRefit();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) this.setAttribute('role', 'group');
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._resizes.disconnect();
  }

  protected override updated(changed: PropertyValues): void {
    if (!changed.has('disabled')) return;
    this._controlState.applyDisabled(this.disabled);
    if (this.disabled && this.opened) this.close();
  }

  override render() {
    return html`
      <div id="trigger" @click=${this.toggle}>
        <slot name="dropdown-trigger" @slotchange=${this._applyExpanded}></slot>
      </div>
      <iron-dropdown
        id="dropdown"
        .opened=${this.opened}
        .horizontalAlign=${this.horizontalAlign}
        .verticalAlign=${this.verticalAlign}
        .dynamicAlign=${this.dynamicAlign}
        .horizontalOffset=${this.horizontalOffset}
        .verticalOffset=${this.verticalOffset}
        .noOverlap=${this.noOverlap}
        ._stacks=${this._stacks}
        .openAnimationConfig=${this.openAnimationConfig}
        .closeAnimationConfig=${this.closeAnimationConfig}
        .noAnimations=${this.noAnimations}
        .animation=${this.animation}
        .focusTarget=${this.contentElement}
        .allowOutsideScroll=${this.allowOutsideScroll}
        .restoreFocusOnClose=${this.restoreFocusOnClose}
        .expandSizingTargetForScrollbars=${this.expandSizingTargetForScrollbars}
        @opened-changed=${this._onDropdownOpened}
        @iron-overlay-opened=${this._watchContent}
        @iron-overlay-canceled=${this._onCanceled}
      >
        <div slot="dropdown-content" class="dropdown-content">
          <slot id="content" name="dropdown-content" @slotchange=${this._onContentChange}></slot>
        </div>
      </iron-dropdown>
      ${helperSlot}
    `;
  }

  private get _dropdown(): IronDropdown | null {
    return this.renderRoot?.querySelector<IronDropdown>('#dropdown') ?? null;
  }

  private _slotted(name: string): HTMLElement | undefined {
    const child = [...this.children].find((one) => one.slot === name);
    if (child instanceof HTMLSlotElement) return child.assignedElements({ flatten: true })[0] as HTMLElement | undefined;
    return child as HTMLElement | undefined;
  }

  private _applyExpanded(): void {
    const trigger = this._slotted('dropdown-trigger');
    // En un contenedor sin papel ni foco estos atributos no dicen nada.
    if (!trigger || (!trigger.hasAttribute('role') && trigger.tabIndex < 0)) return;
    if (!trigger.hasAttribute('aria-haspopup')) trigger.setAttribute('aria-haspopup', 'true');
    trigger.setAttribute('aria-expanded', String(this.opened));
  }

  /** El menú o la lista se llama como su disparador, si no trae su nombre. */
  private _nameContent(): void {
    const content = this.contentElement as Named | undefined;
    const trigger = this._slotted('dropdown-trigger');
    if (!content || !trigger || !('ariaLabelledByElements' in content) || content.getRootNode() !== trigger.getRootNode()) return;
    if (!content.hasAttribute('role') || content.hasAttribute('aria-label') || content.getAttribute('aria-labelledby')) return;
    content.ariaLabelledByElements = [trigger];
  }

  private _onContentChange(): void {
    this.requestUpdate();
    this._watchContent();
    this._dropdown?.requestRefit();
  }

  /** Al terminar de abrirse: lo que cambió mientras tanto también cuenta. */
  private _watchContent(): void {
    this._resizes.disconnect();
    if (this.opened && this.contentElement) this._resizes.observe(this.contentElement);
  }

  private _onDropdownOpened(event: Event): void {
    event.stopPropagation();
    this.opened = (event.currentTarget as IronDropdown).opened;
  }

  /** Un clic en el disparador no cancela: ya lo alterna él. */
  private _onCanceled(event: CustomEvent<Event | undefined>): void {
    const trigger = this.renderRoot.querySelector('#trigger')!;
    if (event.detail?.composedPath().includes(trigger)) event.preventDefault();
  }

  private readonly _onSelect = (event: Event): void => {
    if (!this.ignoreSelect && !isNestedChoice(event, this.contentElement)) this.close();
  };

  private readonly _onActivate = (event: Event): void => {
    if (this.closeOnActivate && !isNestedChoice(event, this.contentElement)) this.close();
  };

  private _fire(type: string): void {
    this.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true }));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-menu-button': PaperMenuButton;
  }
}

if (!customElements.get('paper-menu-button')) customElements.define('paper-menu-button', PaperMenuButton);
