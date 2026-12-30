/**
 * `paper-dialog-scrollable` sobre Lit: zona con desplazamiento dentro de un
 * diálogo, con líneas que avisan de que hay más contenido arriba o abajo.
 *
 * Comportamiento y estilos tomados de `@polymer/paper-dialog-scrollable` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html, type PropertyDeclarations, unsafeCSS } from 'lit';
import { ASIDE_SELECTOR } from '../iron-behaviors/composition.js';
import { syncScrollerStop } from '../iron-overlay-behavior/iron-focusables-helper.js';
import { IronScrollTargetMixin, type IronScrollTarget } from '../iron-scroll-target-behavior/iron-scroll-target-behavior.js';
import { PaperDialogBehavior } from '../paper-dialog-behavior/paper-dialog-behavior.js';

const asides = unsafeCSS(ASIDE_SELECTOR);

/**
 * Hijo directo de un diálogo, es lo que se encoge y se desplaza cuando el
 * diálogo no cabe. Fuera de un diálogo llena su propia caja, a la que la página
 * debe dar altura. Si hay algo entre ambos, `dialogElement` señala el diálogo.
 *
 * La línea superior aparece al desplazar y la inferior mientras quede
 * contenido, salvo si es el primer o el último hijo. Clases que se pone:
 * `can-scroll`, `is-scrolled`, `scrolled-to-bottom`. `scroll()` desplaza su
 * zona.
 *
 * Con las flechas también se desplaza: si dentro no hay nada a lo que llegar con
 * Tab, llega a la propia zona.
 *
 * Variables: `--divider-color` (las líneas de arriba y de abajo).
 *
 * Partes: `scrollable` (la zona que se desplaza).
 *
 * @slot - El contenido.
 */
export class PaperDialogScrollable extends IronScrollTargetMixin(LitElement) implements IronScrollTarget {
  static override styles = css`
    :host {
      display: block;
      position: relative;
    }

    :host([hidden]) {
      display: none !important;
    }

    /* La línea separa del contenido vecino: un rótulo o un diálogo no lo son. */
    :host(.is-scrolled:not(:nth-child(1 of :where(:not(${asides})))))::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 1px;
      background: var(--divider-color, light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.16)));
    }

    :host(.can-scroll:not(.scrolled-to-bottom):not(:nth-last-child(1 of :where(:not(${asides})))))::after {
      content: '';
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      height: 1px;
      background: var(--divider-color, light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.16)));
    }

    .scrollable {
      padding: 0 24px;
      overflow: auto;
      -webkit-overflow-scrolling: touch;
    }

    /* Las filas y las opciones ya traen relleno: se descuenta (añadido propio). */
    ::slotted(paper-listbox) {
      margin-inline: -16px;
    }

    ::slotted(paper-radio-group) {
      margin-inline: -12px;
    }

    /* La zona recorta lo que sobresale: sitio para el globo de un deslizador. */
    ::slotted(*) {
      --paper-slider-pin-room: 28px;
    }

    .fit {
      position: absolute;
      top: 0;
      right: 0;
      bottom: 0;
      left: 0;
    }
  `;

  static override properties: PropertyDeclarations = {
    dialogElement: { attribute: false, noAccessor: true },
  };

  /** `dialogElement` dado por la página. */
  private _chosen: HTMLElement | undefined;
  /** El diálogo, o caja, al que está enganchado. */
  private _container: HTMLElement | null = null;
  private _sizingBefore: HTMLElement | null = null;
  private _frame = 0;
  private readonly _resizes = new ResizeObserver(() => this._contentChanged());
  private readonly _mutations = new MutationObserver(() => this._scheduleUpdate());

  /** Por omisión, el elemento padre. */
  get dialogElement(): HTMLElement | undefined {
    return this._chosen ?? this._container ?? undefined;
  }

  set dialogElement(element: HTMLElement | undefined) {
    this._chosen = element;
    if (this.hasUpdated && this.isConnected) this._ensureTarget();
  }

  /**
   * El elemento que se desplaza, siempre su propia zona; existe tras el primer
   * pintado.
   */
  override get scrollTarget(): HTMLElement {
    return this.renderRoot?.querySelector<HTMLElement>('#scrollable') as HTMLElement;
  }

  override set scrollTarget(_value: HTMLElement | string | null | undefined) {}

  override connectedCallback(): void {
    super.connectedCallback();
    this.classList.add('no-padding');
    if (this.hasUpdated) this._attach();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._resizes.disconnect();
    this._mutations.disconnect();
    cancelAnimationFrame(this._frame);
    this._release();
  }

  override firstUpdated(): void {
    if (!this.isConnected) return;
    this.refreshScrollTarget();
    this._attach();
  }

  override _scrollHandler(): void {
    this.updateScrollState();
  }

  override render() {
    return html`<div id="scrollable" class="scrollable" part="scrollable">
      <slot @slotchange=${this._observeContent}></slot>
    </div>`;
  }

  /** Revisa qué líneas tocan; se hace solo al desplazar o cambiar el contenido. */
  updateScrollState(): void {
    const target = this.scrollTarget;
    if (!target) return;
    this.classList.toggle('is-scrolled', target.scrollTop > 0);
    this.classList.toggle('can-scroll', target.offsetHeight < target.scrollHeight);
    // Con zoom, la posición puede quedarse a una fracción del final.
    this.classList.toggle('scrolled-to-bottom', target.scrollTop + target.offsetHeight >= target.scrollHeight - 1);
  }

  private _attach(): void {
    this._ensureTarget();
    this._mutations.observe(this, { childList: true, subtree: true, characterData: true });
    this._observeContent();
  }

  private _observeContent(): void {
    this._resizes.disconnect();
    this._resizes.observe(this.scrollTarget);
    for (const element of this.renderRoot.querySelector('slot')!.assignedElements()) this._resizes.observe(element);
    this._scheduleUpdate();
  }

  private _scheduleUpdate(): void {
    cancelAnimationFrame(this._frame);
    this._frame = requestAnimationFrame(() => this._contentChanged());
  }

  private _contentChanged(): void {
    this.updateScrollState();
    if (this.scrollTarget) syncScrollerStop(this.scrollTarget, this.dialogElement);
  }

  /** En un diálogo, es lo que este limita en tamaño; fuera, llena su caja. */
  private _ensureTarget(): void {
    const container = this._chosen ?? this.parentElement;
    if (container !== this._container) this._release();
    if (!container) return;
    const tag = container.localName;
    if (tag.includes('-') && !customElements.get(tag)) {
      // Puede resultar ser un diálogo.
      void customElements.whenDefined(tag).then(() => this.isConnected && this._ensureTarget());
      return;
    }
    this._container = container;
    const target = this.scrollTarget;
    const dialog = container instanceof PaperDialogBehavior ? container : null;
    target.classList.toggle('fit', !dialog);
    if (!dialog || dialog.sizingTarget === target) return;
    this._sizingBefore = dialog.sizingTarget;
    this._resize(dialog, target);
  }

  private _release(): void {
    const dialog = this._container;
    this._container = null;
    if (!(dialog instanceof PaperDialogBehavior) || dialog.sizingTarget !== this.scrollTarget) return;
    this._resize(dialog, this._sizingBefore ?? dialog);
    this._sizingBefore = null;
  }

  private _resize(dialog: PaperDialogBehavior, target: HTMLElement): void {
    dialog.resetFit();
    dialog.sizingTarget = target;
    dialog.requestRefit();
  }
}

if (!customElements.get('paper-dialog-scrollable')) customElements.define('paper-dialog-scrollable', PaperDialogScrollable);

declare global {
  interface HTMLElementTagNameMap {
    'paper-dialog-scrollable': PaperDialogScrollable;
  }
}
