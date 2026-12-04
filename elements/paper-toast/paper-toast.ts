/**
 * `paper-toast` sobre Lit: aviso breve en la parte inferior.
 *
 * Comportamiento tomado de `@polymer/paper-toast` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, html, type PropertyDeclarations } from 'lit';
import { IronA11yAnnouncer } from '../iron-a11y-announcer/iron-a11y-announcer.js';
import { IronOverlayBehavior } from '../iron-overlay-behavior/iron-overlay-behavior.js';
import type { FitTarget } from '../iron-fit-behavior/iron-fit-behavior.js';

export interface PaperToastOptions {
  text?: string;
  duration?: number;
  [property: string]: unknown;
}

// Solo un aviso a la vez.
let currentToast: PaperToast | null = null;

/**
 * Se muestra con `opened`, `open()` o `show()`. `duration` en milisegundos; con
 * 0, un negativo o `Infinity` se queda hasta cerrarlo. El contenido (por
 * ejemplo un botón) va después de `text`.
 *
 * Con un diálogo abierto debajo, el aviso no le quita el cierre al pulsar fuera
 * ni, si es modal, la retención del foco y del Tab (en el original, sí). Escape
 * cierra antes el aviso, que es lo que está encima.
 *
 * Clases: `capsule` y `fit-bottom`. Propiedades CSS:
 * `--paper-toast-background-color` y `--paper-toast-color`.
 */
export class PaperToast extends IronOverlayBehavior {
  /* Un aviso no deja sin cerrar, ni sin su foco, al diálogo que haya debajo. */
  override readonly passive: boolean = true;

  static override styles = css`
    :host {
      display: block;
      position: fixed;
      background-color: var(--paper-toast-background-color, #323232);
      color: var(--paper-toast-color, #f1f1f1);
      min-height: 48px;
      min-width: 288px;
      padding: 16px 24px;
      box-sizing: border-box;
      box-shadow: 0 2px 5px 0 rgba(0, 0, 0, 0.26);
      border-radius: 2px;
      margin: 12px;
      font-family: 'Roboto', 'Noto', sans-serif;
      -webkit-font-smoothing: antialiased;
      font-size: 14px;
      cursor: default;
      transition:
        transform 0.3s,
        opacity 0.3s;
      opacity: 0;
      transform: translateY(100px);
    }

    :host(.capsule) {
      border-radius: 24px;
    }

    :host(.fit-bottom) {
      width: 100%;
      min-width: 0;
      border-radius: 0;
      margin: 0;
    }

    :host(.paper-toast-open) {
      opacity: 1;
      transform: translateY(0px);
    }
  `;

  static override properties: PropertyDeclarations = {
    text: { type: String },
    duration: { type: Number },
  };

  declare text: string;
  declare duration: number;
  private _autoClose: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    super();
    this.text = '';
    this.duration = 3000;
    this.horizontalAlign = 'left';
    this.verticalAlign = 'bottom';
    this.noCancelOnOutsideClick = true;
    this.noAutoFocus = true;
    this.positionTarget = window;
    this.addEventListener('transitionend', this._onTransitionEnd);
  }

  /** El elemento dentro del que se coloca; por omisión, la ventana. */
  override get fitInto(): FitTarget {
    return this.positionTarget ?? window;
  }

  override set fitInto(target: FitTarget) {
    this.positionTarget = target;
  }

  override connectedCallback(): void {
    IronA11yAnnouncer.requestAvailability();
    super.connectedCallback();
  }

  override disconnectedCallback(): void {
    clearTimeout(this._autoClose);
    if (currentToast === this) currentToast = null;
    super.disconnectedCallback();
  }

  /**
   * Abre el aviso, fijando antes las propiedades dadas; un texto suelto es
   * `text`. Si ya estaba abierto, vuelve a anunciarlo y reinicia el plazo.
   */
  show(options?: string | PaperToastOptions): void {
    const values: PaperToastOptions = typeof options === 'string' ? { text: options } : (options ?? {});
    for (const [name, value] of Object.entries(values)) {
      if (name.startsWith('_') || !(name in this)) console.warn(`paper-toast: la propiedad "${name}" no es válida.`);
      else (this as unknown as Record<string, unknown>)[name] = value;
    }
    const wasOpened = this.opened;
    this.open();
    if (wasOpened) this._announceAndTime();
  }

  hide(): void {
    this.close();
  }

  override render() {
    return html`<span id="label" part="label">${this.text}</span><slot></slot>`;
  }

  override updated(changed: Map<PropertyKey, unknown>): void {
    super.updated(changed);
    if (changed.has('text') && this.opened) this.requestRefit();
  }

  protected override _openedChanged(): void {
    clearTimeout(this._autoClose);
    if (this.opened) {
      if (currentToast && currentToast !== this) currentToast.close();
      currentToast = this;
      // Sin conectar todavía, se anuncia al conectarse.
      if (this.isConnected) this._announceAndTime();
    } else {
      if (currentToast === this) currentToast = null;
      this.classList.toggle('paper-toast-closing', this.isConnected);
    }
    super._openedChanged();
  }

  protected override _renderOpened(): void {
    this.classList.add('paper-toast-open');
    if (!this._animates()) this._finishRenderOpened();
  }

  protected override _renderClosed(): void {
    const visible = this.classList.contains('paper-toast-open');
    this.classList.remove('paper-toast-open');
    if (!visible || !this._animates()) this._finishRenderClosed();
  }

  protected override _finishRenderClosed(): void {
    this.classList.remove('paper-toast-closing');
    super._finishRenderClosed();
  }

  private _animates(): boolean {
    return getComputedStyle(this)
      .transitionDuration.split(',')
      .some((value) => parseFloat(value) > 0);
  }

  private _announceAndTime(): void {
    clearTimeout(this._autoClose);
    // El texto puede venir de una propiedad recién fijada: se anuncia ese.
    this.dispatchEvent(new CustomEvent('iron-announce', { detail: { text: this.text }, bubbles: true, composed: true }));
    if (this.duration > 0 && this.duration !== Infinity) {
      this._autoClose = setTimeout(() => this.close(), this.duration);
    }
  }

  private readonly _onTransitionEnd = (event: TransitionEvent): void => {
    // La opacidad es la última transición: marca el final.
    if (event.target !== this || event.propertyName !== 'opacity') return;
    if (this.opened) this._finishRenderOpened();
    else this._finishRenderClosed();
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-toast': PaperToast;
  }
}

if (!customElements.get('paper-toast')) customElements.define('paper-toast', PaperToast);
