/**
 * `paper-side-sheet`: una hoja lateral con contenido o acciones del contexto.
 *
 * Propio de Paper. El funcionamiento se adapta de las hojas laterales de
 * Material Design 3: estándar (a un lado del contenido, que se estrecha para
 * dejarle sitio) o modal (por encima, con una capa, hasta cerrarla), con
 * titular, botón de volver y de cerrar, contenido que se desplaza por dentro y
 * acciones abajo. El aspecto es el de Paper.
 */
import { LitElement, css, html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import '../paper-icon-button/paper-icon-button.js';
import { IdWatch } from '../iron-behaviors/element-link.js';
import { getTabbableNodes, keepTabInside, syncScrollerStop } from '../iron-overlay-behavior/iron-focusables-helper.js';
import { IronOverlayManager, type ManagedOverlay } from '../iron-overlay-behavior/iron-overlay-manager.js';
import { forcedEdge } from '../paper-styles/forced-colors.js';
import { paperFontCommonBase } from '../paper-styles/typography.js';
import './paper-side-sheet-icons.js';

/**
 * ```html
 * <div style="display: flex">
 *   <main style="flex: 1">…</main>
 *   <paper-side-sheet for="abrir" headline="Filtros" modal-below="840">
 *     …contenido…
 *     <paper-button slot="actions" dialog-dismiss>Cancelar</paper-button>
 *     <paper-button slot="actions" raised>Aplicar</paper-button>
 *   </paper-side-sheet>
 * </div>
 * <paper-button id="abrir">Filtros</paper-button>
 * ```
 *
 * - `opened`, `open()`, `close()`, `toggle()`. `for="id"` es el `id` de un
 *   botón (o lo que se pulse) que la abre y la cierra, sin script.
 * - Estándar (por defecto): va en el flujo de la página, como un hermano al
 *   lado del contenido en una fila flex, que se estrecha al abrirla y se
 *   ensancha al cerrarla. Modal (`modal`): se pega al borde de la ventana
 *   sobre el contenido, con una capa; se cierra con la capa, con Escape o con lo
 *   que lleve `dialog-dismiss` o `dialog-confirm`; el foco entra al abrirla,
 *   Tab no sale y vuelve a donde estaba al cerrarla.
 * - `modal-below="840"`: es modal con las ventanas más estrechas que esos
 *   píxeles y estándar con las demás.
 * - `align`: `end` (por defecto, el borde del final: el derecho, o el izquierdo
 *   en idiomas de derecha a izquierda) o `start`.
 * - `headline` (o `slot="headline"`), que además es su nombre para los lectores
 *   de pantalla: sin él, póngale `aria-label`. `back` (botón de volver, que
 *   emite `side-sheet-back`), `no-close-button`, `close-label`, `back-label`.
 * - `slot="actions"`: botones abajo, separados del contenido por una línea.
 * - El contenido se desplaza hacia abajo por dentro, nunca hacia los lados. Si
 *   no lleva nada a lo que llegar con Tab, Tab llega a él, para las flechas.
 *
 * Eventos: `opened-changed` (se ha abierto o cerrado; `detail.value`. No
 * burbujea) y `side-sheet-back` (se ha pulsado el botón de volver).
 *
 * Variables: `--paper-side-sheet-width` (el ancho),
 * `--paper-side-sheet-background-color` (el fondo),
 * `--paper-side-sheet-z-index` (su altura sobre lo demás, si es modal) y
 * `--paper-side-sheet-scrim-background` (la capa, si es modal).
 *
 * Partes: `sheet` (la hoja), `header` (el titular y sus botones), `content` (lo
 * que se desplaza), `actions` (los botones de abajo) y `scrim` (la capa).
 *
 * @slot - El contenido.
 * @slot headline - El titular, si no basta con un texto.
 * @slot actions - Los botones de abajo.
 */
export class PaperSideSheet extends LitElement implements ManagedOverlay {
  /* Declarada dentro de otra pieza, lo que pasa en ella es suyo. */
  static readonly keepsOwnFocus: boolean = true;
  static readonly keepsOwnChoices: boolean = true;
  static readonly isPopup: boolean = true;

  static override styles = [
    paperFontCommonBase,
    css`
      :host {
        display: block;
        flex: none;
        position: relative;
        box-sizing: border-box;
        /* El navegador toma el atributo align como alineación del texto. */
        text-align: inherit;
        width: 0;
        overflow: hidden;
        transition: width 0.25s ease;
      }

      :host([opened]:not([modal-active])) {
        width: var(--paper-side-sheet-width, 360px);
      }

      :host([modal-active]) {
        width: 0;
        overflow: visible;
      }

      :host([hidden]) {
        display: none !important;
      }

      #scrim {
        position: fixed;
        inset: 0;
        z-index: var(--paper-side-sheet-z-index, 10);
        background: var(--paper-side-sheet-scrim-background, rgba(0, 0, 0, 0.4));
      }

      #sheet {
        outline: none;
        display: flex;
        flex-direction: column;
        box-sizing: border-box;
        width: var(--paper-side-sheet-width, 360px);
        max-width: 100%;
        height: 100%;
        background: var(--paper-side-sheet-background-color, var(--primary-background-color, light-dark(#fff, #303030)));
        color: var(--primary-text-color, light-dark(#212121, #fff));
      }

      :host(:not([modal-active])[align='start']) #sheet {
        border-inline-end: 1px solid var(--divider-color, light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.16)));
      }

      :host(:not([modal-active]):not([align='start'])) #sheet {
        border-inline-start: 1px solid var(--divider-color, light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.16)));
      }

      :host([modal-active]) #sheet {
        position: fixed;
        inset-block: 0;
        inset-inline-end: 0;
        max-width: 100vw;
        z-index: calc(var(--paper-side-sheet-z-index, 10) + 1);
        box-shadow: 0 0 16px rgba(0, 0, 0, 0.3);
        transition: transform 0.25s ease;
      }

      :host([modal-active][align='start']) #sheet {
        inset-inline-end: auto;
        inset-inline-start: 0;
      }

      :host([modal-active]:not([opened])) #sheet {
        transform: translateX(100%);
      }

      :host([modal-active]:not([opened])[align='start']) #sheet {
        transform: translateX(-100%);
      }

      :host([modal-active]:not([opened])) #sheet:dir(rtl) {
        transform: translateX(-100%);
      }

      :host([modal-active]:not([opened])[align='start']) #sheet:dir(rtl) {
        transform: translateX(100%);
      }

      header {
        display: flex;
        flex: none;
        align-items: center;
        gap: 4px;
        min-height: 56px;
        padding: 0 8px 0 16px;
        box-sizing: border-box;
      }

      header.back {
        padding-inline-start: 4px;
      }

      h2 {
        flex: 1 1 auto;
        margin: 0;
        font-size: 20px;
        font-weight: 500;
        line-height: 28px;
        min-width: 0;
      }

      #content {
        flex: 1 1 auto;
        min-height: 0;
        overflow-x: hidden;
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: 0 16px;
      }

      footer {
        display: none;
        flex: none;
        justify-content: flex-end;
        gap: 8px;
        padding: 12px 16px;
        border-top: 1px solid var(--divider-color, light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.16)));
      }

      footer.has-actions {
        display: flex;
      }

      #sheet[inert] {
        visibility: hidden;
      }

      @media (prefers-reduced-motion: reduce) {
        :host,
        :host([modal-active]) #sheet {
          transition: none;
        }
      }

      @media (forced-colors: active) {
        :host([modal-active]) #sheet {
          ${forcedEdge}
        }
      }
    `,
  ];

  static override properties: PropertyDeclarations = {
    opened: { type: Boolean, reflect: true },
    modal: { type: Boolean, reflect: true },
    modalBelow: { type: Number, attribute: 'modal-below' },
    align: { type: String, reflect: true },
    headline: { type: String },
    back: { type: Boolean },
    noCloseButton: { type: Boolean, attribute: 'no-close-button' },
    closeLabel: { type: String, attribute: 'close-label' },
    backLabel: { type: String, attribute: 'back-label' },
    for: { type: String },
    _narrow: { state: true },
    _hasActions: { state: true },
    _hasHeadline: { state: true },
  };

  /** Si está abierta. */
  declare opened: boolean;
  declare modal: boolean;
  declare modalBelow: number;
  declare align: 'start' | 'end';
  declare headline: string;
  /** Pone un botón de volver delante del titular. */
  declare back: boolean;
  /** Quita el botón de cerrar. */
  declare noCloseButton: boolean;
  /** El nombre del botón de cerrar. */
  declare closeLabel: string;
  /** El nombre del botón de volver. */
  declare backLabel: string;
  declare for: string | null | undefined;
  declare private _narrow: boolean;
  declare private _hasActions: boolean;
  /** Hay algo en `slot="headline"`. */
  declare private _hasHeadline: boolean;
  private readonly _sizes = new ResizeObserver(() => this._syncStop());
  private readonly _mutations = new MutationObserver(() => this._syncStop());

  /** Lo que pide la pila de superposiciones: la hoja modal es una más, y Escape es de la de encima. */
  withBackdrop = false;
  /** Para la pila de superposiciones: no se queda por encima de las que se abran después. */
  alwaysOnTop = false;
  /** Para la pila de superposiciones: lo que se pulsa fuera no llega a lo de debajo. */
  allowClickThrough = false;
  /** Para la pila de superposiciones: el foco lo pone ella. */
  noAutoFocus = true;
  /** Para la pila de superposiciones: toma el relevo de la que tenga debajo. */
  readonly passive = false;
  private _managed = false;

  /** Toma el foco. Lo llama el gestor de superposiciones. */
  takeFocus(): void {
    this._focusFirst();
  }

  /** Pulsaron fuera. Lo llama el gestor de superposiciones. */
  handleOutsideClick(event: Event): void {
    if (!event.composedPath().includes(this)) this.close();
  }

  /** El foco ha cambiado. Lo llama el gestor de superposiciones; aquí no hace nada. */
  handleFocus(): void {}

  /** Pulsaron Escape. Lo llama el gestor de superposiciones. */
  handleEsc(event: KeyboardEvent): void {
    event.stopPropagation();
    this.close();
  }

  /** Pulsaron Tab. Lo llama el gestor de superposiciones; aquí no hace nada. */
  handleTab(): void {}

  private _opener: HTMLElement | null = null;
  private _returnFocus: HTMLElement | null = null;
  /** Lo que tenía el foco antes de que entrara en ella. */
  private _cameFrom: HTMLElement | null = null;

  constructor() {
    super();
    this.opened = false;
    this.modal = false;
    this.modalBelow = 0;
    this.align = 'end';
    this.headline = '';
    this.back = false;
    this.noCloseButton = false;
    this.closeLabel = 'Cerrar';
    this.backLabel = 'Volver';
    this._narrow = false;
    this._hasActions = false;
    this._hasHeadline = false;
    this.addEventListener('keydown', this._onKeyDown);
    this.addEventListener('click', this._onClick);
    this.addEventListener('focusin', (event) => {
      const from = event.relatedTarget;
      if (from instanceof HTMLElement && from !== this && !this.contains(from)) this._cameFrom = from;
    });
  }

  /** `true` si ahora mismo está por encima del contenido. */
  get isModal(): boolean {
    return this.modal || this._narrow;
  }

  /** La abre. */
  open(): void {
    this.opened = true;
  }

  /** La cierra. */
  close(): void {
    this.opened = false;
  }

  /** La abre si está cerrada, y al revés; con `force`, la deja como se diga. */
  toggle(force?: boolean): void {
    this.opened = force ?? !this.opened;
  }

  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, 'aria-label'];
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    if (name === 'aria-label') this.requestUpdate();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._mutations.observe(this, { childList: true, subtree: true });
    window.addEventListener('resize', this._measure);
    this._measure();
    if (this.hasUpdated) this._link();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._mutations.disconnect();
    window.removeEventListener('resize', this._measure);
    this._openerWatch.stop();
    this._opener?.removeEventListener('click', this._onOpenerClick);
    this._opener = null;
    this._manage(false);
  }

  /** Entra en la pila de superposiciones mientras está abierta y es modal. */
  private _manage(on: boolean): void {
    if (on === this._managed) return;
    this._managed = on;
    if (on) IronOverlayManager.addOverlay(this);
    else IronOverlayManager.removeOverlay(this);
  }

  protected override firstUpdated(): void {
    this._link();
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('modalBelow')) this._measure();
    // Al cerrarse deja de poder tener el foco: se mira antes si lo tenía.
    if (changed.has('opened') && !this.opened && !this.isModal && this.matches(':focus-within')) {
      this._returnFocus = this._opener ?? this._cameFrom;
    }
  }

  protected override updated(changed: PropertyValues<this>): void {
    this.toggleAttribute('modal-active', this.isModal);
    this._manage(this.opened && this.isModal);
    this._syncStop();
    if (changed.has('for' as never)) this._link();
    if (changed.has('opened')) {
      this._opener?.setAttribute('aria-expanded', String(this.opened));
      if (changed.get('opened') !== undefined || this.opened) {
        this.dispatchEvent(new CustomEvent('opened-changed', { detail: { value: this.opened }, composed: true }));
      }
      if (!this.opened) {
        this._returnFocus?.focus?.();
        this._returnFocus = null;
        this._cameFrom = null;
      } else if (this.isModal) {
        this._returnFocus = (this.getRootNode() as Document | ShadowRoot).activeElement as HTMLElement | null;
        this.updateComplete.then(() => this._focusFirst());
      }
    }
  }

  override render() {
    const modal = this.isModal;
    const titled = Boolean(this.headline) || this._hasHeadline;
    return html`${modal && this.opened ? html`<div id="scrim" part="scrim" @click=${() => this.close()}></div>` : nothing}
      <div
        id="sheet"
        part="sheet"
        role=${modal ? 'dialog' : 'complementary'}
        tabindex=${modal ? '-1' : nothing}
        aria-modal=${modal ? 'true' : nothing}
        aria-label=${(!titled && this.getAttribute('aria-label')) || nothing}
        aria-labelledby=${titled ? 'headline' : nothing}
        ?inert=${!this.opened}
      >
        <header part="header" class=${this.back ? 'back' : ''}>
          ${this.back
            ? html`<paper-icon-button icon="paper-side-sheet:arrow-back" aria-label=${this.backLabel} @click=${this._onBack}></paper-icon-button>`
            : nothing}
          <h2 id="headline" role=${titled ? nothing : 'none'}><slot name="headline" @slotchange=${this._onHeadline}>${this.headline}</slot></h2>
          ${this.noCloseButton
            ? nothing
            : html`<paper-icon-button id="close" icon="paper-side-sheet:close" aria-label=${this.closeLabel} @click=${() => this.close()}></paper-icon-button>`}
        </header>
        <div id="content" part="content"><slot @slotchange=${this._onContent}></slot></div>
        <footer part="actions" class=${this._hasActions ? 'has-actions' : ''}>
          <slot name="actions" @slotchange=${this._onActions}></slot>
        </footer>
      </div>`;
  }

  private readonly _onHeadline = (event: Event): void => {
    this._hasHeadline = (event.target as HTMLSlotElement).assignedNodes().length > 0;
  };

  private readonly _onContent = (event: Event): void => {
    this._sizes.disconnect();
    this._sizes.observe(this._content);
    for (const element of (event.target as HTMLSlotElement).assignedElements()) this._sizes.observe(element);
  };

  private get _content(): HTMLElement {
    return this.shadowRoot!.querySelector<HTMLElement>('#content')!;
  }

  /** Con las flechas se llega a todo, también si no hay nada que enfocar. */
  private _syncStop(): void {
    if (this.hasUpdated && this.opened) syncScrollerStop(this._content, this._sheet);
  }

  private _onActions = (event: Event): void => {
    this._hasActions = (event.target as HTMLSlotElement).assignedNodes().length > 0;
  };

  private _onBack = (): void => {
    this.dispatchEvent(new CustomEvent('side-sheet-back', { bubbles: true, composed: true }));
  };

  private readonly _measure = (): void => {
    this._narrow = this.modalBelow > 0 && window.innerWidth < this.modalBelow;
  };

  /** El que la abre puede llegar después, o cambiarse por otro. */
  private readonly _openerWatch = new IdWatch(this, () => this._link());

  /** Con `for`, el elemento con ese `id` la abre y la cierra. */
  private _link(): void {
    this._opener?.removeEventListener('click', this._onOpenerClick);
    this._opener = this._openerWatch.watch([this.for])[0] ?? null;
    this._opener?.addEventListener('click', this._onOpenerClick);
    this._opener?.setAttribute('aria-expanded', String(this.opened));
  }

  private readonly _onOpenerClick = (): void => this.toggle();

  private readonly _onClick = (event: Event): void => {
    const path = event.composedPath();
    if (path.some((node) => node instanceof Element && (node.hasAttribute('dialog-dismiss') || node.hasAttribute('dialog-confirm')))) this.close();
  };

  private get _sheet(): HTMLElement {
    return this.shadowRoot!.querySelector<HTMLElement>('#sheet')!;
  }

  /** Al primero que no sea el botón de cerrar; si no hay más, a ese o a la hoja. */
  private _focusFirst(): void {
    const stops = getTabbableNodes(this._sheet);
    const close = this.shadowRoot!.querySelector('#close');
    (stops.find((node) => node !== close) ?? stops[0] ?? this._sheet).focus();
  }

  private readonly _onKeyDown = (event: KeyboardEvent): void => {
    if (!this.opened || !this.isModal || event.defaultPrevented) return;
    if (event.key === 'Escape') {
      event.stopPropagation();
      this.close();
      return;
    }
    keepTabInside(event, this._sheet);
  };
}

if (!customElements.get('paper-side-sheet')) customElements.define('paper-side-sheet', PaperSideSheet);

declare global {
  interface HTMLElementTagNameMap {
    'paper-side-sheet': PaperSideSheet;
  }
}
