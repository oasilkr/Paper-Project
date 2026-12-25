/**
 * `iron-dropdown`: contenido que se despliega junto a otro elemento.
 *
 * Comportamiento y estilos tomados de `@polymer/iron-dropdown` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { IronControlState } from '../iron-behaviors/iron-control-state.js';
import { IronOverlayBehavior } from '../iron-overlay-behavior/iron-overlay-behavior.js';
import { getAnimationConfig } from '../neon-animation/neon-animatable-behavior.js';
import { dropdownEffect } from '../neon-animation/neon-effects.js';
import type { AnimationConfig } from '../neon-animation/neon-animation-behavior.js';
import { NeonAnimationRunner } from '../neon-animation/neon-animation-runner-behavior.js';

export type DropdownAnimationConfig = AnimationConfig | AnimationConfig[];

/**
 * Algo que se despliega junto a otro elemento, por encima de la página.
 *
 * Eventos: `focused-changed` (entra o sale el foco; `detail.value`) y
 * `neon-animation-finish` (ha terminado la animación de abrir o de cerrar).
 *
 * @slot dropdown-content - Lo que se despliega: un solo elemento.
 */
export class IronDropdown extends IronOverlayBehavior {
  static override styles = css`
    :host {
      position: fixed;
    }

    #contentWrapper ::slotted(*) {
      overflow: auto;
      /*
       * El contenido recorta lo que sobresale: un deslizador que vaya dentro
       * se separa de los bordes y deja sitio a su globo (añadido propio).
       */
      --paper-slider-vertical-room: 8px;
      --paper-slider-pin-room: 28px;
    }

    #contentWrapper.animating ::slotted(*) {
      overflow: hidden;
      pointer-events: none;
    }
  `;

  static override properties: PropertyDeclarations = {
    disabled: { type: Boolean, reflect: true },
    horizontalAlign: { type: String, attribute: 'horizontal-align', reflect: true },
    verticalAlign: { type: String, attribute: 'vertical-align', reflect: true },
    animation: { type: String },
    openAnimationConfig: { attribute: false },
    closeAnimationConfig: { attribute: false },
    focusTarget: { attribute: false },
    noAnimations: { type: Boolean, attribute: 'no-animations' },
    allowOutsideScroll: { type: Boolean, attribute: 'allow-outside-scroll', noAccessor: true },
  };

  /** No se abre. */
  declare disabled: boolean;
  /**
   * Cómo aparece: `fade`, `scale` (crece desde su esquina), `slide-down`,
   * `slide-up`, `slide-left`, `slide-right` o `none`. Está por encima de
   * `openAnimationConfig` y `closeAnimationConfig`.
   */
  declare animation: string | undefined;
  /** Otra animación para abrir, de `neon-animation`. Hay que importarla. */
  declare openAnimationConfig: DropdownAnimationConfig | undefined;
  /** Otra animación para cerrar, de `neon-animation`. Hay que importarla. */
  declare closeAnimationConfig: DropdownAnimationConfig | undefined;
  /** Quién recibe el foco al abrir, en lugar del contenido. */
  declare focusTarget: HTMLElement | undefined;
  /** Se abre y se cierra de golpe, haya la animación que haya. */
  declare noAnimations: boolean;

  private _allowOutsideScroll = false;
  private readonly _runner = new NeonAnimationRunner(this);
  private readonly _controlState = new IronControlState(this);
  private _targetHeight = 0;
  /** Un campo del que cuelga puede crecer o encoger, por ejemplo con su mensaje de error. */
  private readonly _targetResizes = new ResizeObserver(([entry]) => {
    const height = entry!.target.getBoundingClientRect().height;
    if (height === this._targetHeight) return;
    this._targetHeight = height;
    this.requestRefit();
  });

  constructor() {
    super();
    this.disabled = false;
    this.noAnimations = false;
    this.horizontalAlign = 'left';
    this.verticalAlign = 'top';
    this.scrollAction = 'lock';
    this.addEventListener('neon-animation-finish', this._onAnimationFinish);
  }

  /** Deja mover la página mientras está abierto, y se recoloca. */
  get allowOutsideScroll(): boolean {
    return this._allowOutsideScroll;
  }

  set allowOutsideScroll(value: boolean) {
    const old = this._allowOutsideScroll;
    this._allowOutsideScroll = value;
    if (!value) this.scrollAction = 'lock';
    else if (!this.scrollAction || this.scrollAction === 'lock') this.scrollAction = 'refit';
    this.requestUpdate('allowOutsideScroll', old);
  }

  /** Tiene el foco. */
  get focused(): boolean {
    return this._controlState.focused;
  }

  /** Lo que se despliega. */
  get containedElement(): HTMLElement | undefined {
    const child = [...this.children].find((one) => one.slot === 'dropdown-content');
    if (child instanceof HTMLSlotElement) return child.assignedElements({ flatten: true })[0] as HTMLElement | undefined;
    return child as HTMLElement | undefined;
  }

  override disconnectedCallback(): void {
    this._runner.cancel();
    this._targetResizes.disconnect();
    super.disconnectedCallback();
  }

  override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('disabled')) this._controlState.applyDisabled(this.disabled);
    const moved = ['positionTarget', 'horizontalAlign', 'verticalAlign', 'horizontalOffset', 'verticalOffset'];
    if (this.opened && moved.some((name) => changed.has(name as keyof IronDropdown))) this.requestRefit();
  }

  override render() {
    return html`<div id="contentWrapper"><slot name="dropdown-content"></slot></div>`;
  }

  protected override _openedChanged(): void {
    if (this.opened && this.disabled) {
      // Después, para que `opened-changed` llegue en orden.
      queueMicrotask(() => this.opened && this.cancel());
      return;
    }
    this._runner.cancel();
    if (this.opened && this.sizingTarget === this) {
      const content = this.containedElement;
      if (content) {
        this.resetFit();
        this.sizingTarget = content;
      }
    }
    super._openedChanged();
    this._targetResizes.disconnect();
    if (!this.opened || !(this.positionTarget instanceof Element)) return;
    this._targetHeight = this.positionTarget.getBoundingClientRect().height;
    this._targetResizes.observe(this.positionTarget);
  }

  protected override _renderOpened(): void {
    if (!this._play('open')) super._renderOpened();
  }

  protected override _renderClosed(): void {
    if (!this._play('close')) super._renderClosed();
  }

  protected override _applyFocus(): void {
    const target = this.focusTarget ?? this.containedElement;
    if (target && this.opened && !this.noAutoFocus) target.focus();
    else super._applyFocus();
  }

  private _configFor(type: 'open' | 'close'): DropdownAnimationConfig | undefined {
    if (this.animation) {
      const x = this.horizontalAlign === 'right' ? '100%' : this.horizontalAlign === 'center' ? '50%' : '0';
      const y = this.verticalAlign === 'bottom' ? '100%' : this.verticalAlign === 'middle' ? '50%' : '0';
      const effect = dropdownEffect(this.animation, `${x} ${y}`);
      if (effect) return effect[type];
    }
    return type === 'open' ? this.openAnimationConfig : this.closeAnimationConfig;
  }

  private _play(type: 'open' | 'close'): boolean {
    if (this.noAnimations || this.animation === 'none') return false;
    const config = this._configFor(type);
    if (!config) return false;
    const node = this.containedElement;
    const configs = [config].flat().map((one) => ({ ...one, node }));
    this._setAnimating(true);
    this._runner.play(type, getAnimationConfig({ animationConfig: configs }));
    return true;
  }

  private _setAnimating(value: boolean): void {
    this.renderRoot.querySelector('#contentWrapper')?.classList.toggle('animating', value);
  }

  private readonly _onAnimationFinish = (event: Event): void => {
    if (event.target !== this) return;
    this._setAnimating(false);
    if (this.opened) this._finishRenderOpened();
    else this._finishRenderClosed();
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'iron-dropdown': IronDropdown;
  }
}

if (!customElements.get('iron-dropdown')) customElements.define('iron-dropdown', IronDropdown);
