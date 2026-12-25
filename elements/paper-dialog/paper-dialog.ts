/**
 * `paper-dialog` sobre Lit: cuadro de diálogo con animaciones opcionales.
 *
 * Comportamiento y estilos tomados de `@polymer/paper-dialog` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { html, type PropertyDeclarations } from 'lit';
import { getAnimationConfig } from '../neon-animation/neon-animatable-behavior.js';
import type { AnimationConfig, AnimationSource } from '../neon-animation/neon-animation-behavior.js';
import { NeonAnimationRunner } from '../neon-animation/neon-animation-runner-behavior.js';
import { dropdownEffect } from '../neon-animation/neon-effects.js';
import { PaperDialogBehavior } from '../paper-dialog-behavior/paper-dialog-behavior.js';
import { paperDialogSharedStyles } from '../paper-dialog-behavior/paper-dialog-shared-styles.js';

/**
 * `<paper-button id="abrir">Abrir</paper-button>`
 * `<paper-dialog for="abrir"><h2>Título</h2><p>…</p></paper-dialog>`
 *
 * Un cuadro sobre la página para pedir una decisión o enseñar un detalle. Lo que
 * lleva `dialog-confirm` o `dialog-dismiss` lo cierra al pulsarlo, y `autofocus`
 * elige quién recibe el foco al abrir.
 *
 * Variables: `--paper-dialog-background-color` (el fondo),
 * `--paper-dialog-color` (el texto) y `--paper-dialog-button-color` (el texto
 * de los botones de `buttons`).
 *
 * @slot - Un `h2` de título, el contenido y un elemento con la clase `buttons`.
 */
export class PaperDialog extends PaperDialogBehavior {
  static override styles = paperDialogSharedStyles;

  static override properties: PropertyDeclarations = {
    for: { type: String },
    animation: { type: String },
    entryAnimation: { type: String, attribute: 'entry-animation' },
    exitAnimation: { type: String, attribute: 'exit-animation' },
    animationConfig: { attribute: false },
  };

  /**
   * El `id` de lo que lo abre al pulsarlo, o varios separados por espacios. Con
   * `horizontal-align` o `vertical-align`, sale junto al que se pulsó.
   */
  declare for: string | undefined;
  /** Cómo entra y sale: `fade`, `scale`, `slide-down`, `slide-up`, `slide-left`, `slide-right` o `none`. */
  declare animation: string | undefined;
  /** La animación de entrada, con su nombre de `neon-animation`. */
  declare entryAnimation: string | undefined;
  /** La animación de salida, con su nombre de `neon-animation`. */
  declare exitAnimation: string | undefined;
  /** Las dos, con sus opciones: `{ entry, exit }`. */
  declare animationConfig: AnimationSource['animationConfig'];

  private readonly _runner = new NeonAnimationRunner(this);
  /** Donde se escuchan los clics en los elementos de `for`. */
  private _clickRoot: Node | null = null;

  constructor() {
    super();
    this.addEventListener('neon-animation-finish', this._onAnimationFinish);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._clickRoot = this.getRootNode();
    this._clickRoot.addEventListener('click', this._onTriggerClick, true);
  }

  override disconnectedCallback(): void {
    this._clickRoot?.removeEventListener('click', this._onTriggerClick, true);
    this._clickRoot = null;
    this._runner.cancel();
    super.disconnectedCallback();
  }

  override render() {
    return html`<slot></slot>`;
  }

  /** Pulsar el elemento que lo abre no cuenta como clic fuera. */
  override handleOutsideClick(event: Event): void {
    if (!this._triggerIn(event)) super.handleOutsideClick(event);
  }

  protected override _openedChanged(): void {
    this._runner.cancel();
    super._openedChanged();
  }

  protected override _renderOpened(): void {
    if (!this._play('entry')) super._renderOpened();
  }

  protected override _renderClosed(): void {
    if (!this._play('exit')) super._renderClosed();
  }

  private _configsFor(type: 'entry' | 'exit'): AnimationConfig[] {
    if (this.animation === 'none') return [];
    if (this.animation) {
      const effect = dropdownEffect(this.animation, '50% 50%');
      if (effect) return effect[type === 'entry' ? 'open' : 'close'].map((config) => ({ ...config, node: this }));
    }
    const name = type === 'entry' ? this.entryAnimation : this.exitAnimation;
    if (name) return [{ name, node: this }];
    return getAnimationConfig({ animationConfig: this.animationConfig }, type).map((config) => ({
      ...config,
      node: config.node ?? this,
    }));
  }

  private _play(type: 'entry' | 'exit'): boolean {
    const configs = this._configsFor(type);
    if (!configs.length) return false;
    this._runner.play(type, configs);
    return true;
  }

  private _triggerIn(event: Event): HTMLElement | undefined {
    const ids = this.for?.split(/\s+/).filter(Boolean);
    const path = event.composedPath();
    if (!ids?.length || path.includes(this)) return undefined;
    const root = this.getRootNode();
    return path.find((node): node is HTMLElement => node instanceof HTMLElement && ids.includes(node.id) && node.getRootNode() === root);
  }

  private readonly _onTriggerClick = (event: Event): void => {
    const trigger = this._triggerIn(event);
    if (!trigger || trigger.hasAttribute('disabled')) return;
    this.positionTarget = trigger;
    if (this.opened) this.requestRefit();
    else this.open();
  };

  private readonly _onAnimationFinish = (event: Event): void => {
    if (event.target !== this) return;
    if (this.opened) this._finishRenderOpened();
    else this._finishRenderClosed();
  };
}

if (!customElements.get('paper-dialog')) customElements.define('paper-dialog', PaperDialog);

declare global {
  interface HTMLElementTagNameMap {
    'paper-dialog': PaperDialog;
  }
}
