/**
 * `paper-checkbox` sobre Lit.
 *
 * Comportamiento y estilos tomados de `@polymer/paper-checkbox` 3.x.
 * Valores originales: Copyright (c) 2016 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, html } from 'lit';
import { PaperCheckedElementBehavior } from '../paper-behaviors/paper-checked-element-behavior.js';
import { paperFontCommonBase } from '../paper-styles/typography.js';

/**
 * Casilla de verificación. El contenido es su etiqueta.
 *
 * Atributos: `checked`, `value` (`on`), `name`, `required`, `invalid`,
 * `disabled`, `noink`. Participa en formularios: se envía solo si está marcada.
 *
 * Eventos: `change` (la cambió el usuario), `iron-change` (cambió, por
 * cualquier vía) y `checked-changed` (`detail.value`, no burbujea).
 *
 * Variables: `--paper-checkbox-size` (18px), `--paper-checkbox-ink-size` (8/3
 * del tamaño), `--paper-checkbox-checked-color`,
 * `--paper-checkbox-checked-ink-color`, `--paper-checkbox-unchecked-color`,
 * `--paper-checkbox-unchecked-ink-color`,
 * `--paper-checkbox-unchecked-background-color`,
 * `--paper-checkbox-checkmark-color`, `--paper-checkbox-label-color`,
 * `--paper-checkbox-label-checked-color`, `--paper-checkbox-label-spacing`,
 * `--paper-checkbox-error-color`, `--paper-checkbox-margin`,
 * `--paper-checkbox-vertical-align`, `--paper-checkbox-animation-duration`.
 *
 * Partes: `checkbox`, `checkmark` y `label`.
 */
export class PaperCheckbox extends PaperCheckedElementBehavior {
  static override styles = css`
    :host {
      display: inline-block;
      white-space: nowrap;
      cursor: pointer;
      --calculated-paper-checkbox-size: var(--paper-checkbox-size, 18px);
      --calculated-paper-checkbox-ink-size: var(
        --paper-checkbox-ink-size,
        calc(var(--calculated-paper-checkbox-size) * 8 / 3)
      );
      ${paperFontCommonBase}
      line-height: 0;
      -webkit-tap-highlight-color: transparent;
    }

    :host([hidden]) {
      display: none !important;
    }

    :host(:focus) {
      outline: none;
    }

    :host([disabled]) {
      cursor: auto;
      pointer-events: none;
    }

    .hidden {
      display: none;
    }

    #checkboxContainer {
      display: inline-block;
      position: relative;
      width: var(--calculated-paper-checkbox-size);
      height: var(--calculated-paper-checkbox-size);
      min-width: var(--calculated-paper-checkbox-size);
      margin: var(--paper-checkbox-margin, initial);
      vertical-align: var(--paper-checkbox-vertical-align, middle);
      background-color: var(--paper-checkbox-unchecked-background-color, transparent);
    }

    /* La onda, centrada sobre la casilla. */
    #ink {
      position: absolute;
      top: calc((var(--calculated-paper-checkbox-size) - var(--calculated-paper-checkbox-ink-size)) / 2);
      left: calc((var(--calculated-paper-checkbox-size) - var(--calculated-paper-checkbox-ink-size)) / 2);
      right: auto;
      bottom: auto;
      width: var(--calculated-paper-checkbox-ink-size);
      height: var(--calculated-paper-checkbox-ink-size);
      color: var(--paper-checkbox-unchecked-ink-color, var(--primary-text-color, #212121));
      opacity: 0.6;
      pointer-events: none;
    }

    #ink[checked] {
      color: var(--paper-checkbox-checked-ink-color, var(--primary-color, #3f51b5));
    }

    #checkbox {
      position: relative;
      box-sizing: border-box;
      height: 100%;
      border: solid 2px;
      border-color: var(--paper-checkbox-unchecked-color, var(--primary-text-color, #212121));
      border-radius: 2px;
      pointer-events: none;
      transition: background-color 140ms, border-color 140ms;
      transition-duration: var(--paper-checkbox-animation-duration, 140ms);
    }

    #checkbox.checked {
      background-color: var(--paper-checkbox-checked-color, var(--primary-color, #3f51b5));
      border-color: var(--paper-checkbox-checked-color, var(--primary-color, #3f51b5));
    }

    #checkbox.checked #checkmark {
      animation: checkmark-expand 140ms ease-out forwards;
      animation-duration: var(--paper-checkbox-animation-duration, 140ms);
    }

    @keyframes checkmark-expand {
      0% {
        transform: scale(0, 0) rotate(45deg);
      }
      100% {
        transform: scale(1, 1) rotate(45deg);
      }
    }

    #checkmark {
      position: absolute;
      width: 36%;
      height: 70%;
      border-style: solid;
      border-top: none;
      border-left: none;
      border-right-width: calc(2 / 15 * var(--calculated-paper-checkbox-size));
      border-bottom-width: calc(2 / 15 * var(--calculated-paper-checkbox-size));
      border-color: var(--paper-checkbox-checkmark-color, white);
      transform-origin: 97% 86%;
      box-sizing: content-box;
    }

    #checkmark:dir(rtl) {
      transform-origin: 50% 14%;
    }

    #checkboxLabel {
      position: relative;
      display: inline-block;
      vertical-align: middle;
      padding-left: var(--paper-checkbox-label-spacing, 8px);
      white-space: normal;
      line-height: normal;
      color: var(--paper-checkbox-label-color, var(--primary-text-color, #212121));
    }

    :host([checked]) #checkboxLabel {
      color: var(
        --paper-checkbox-label-checked-color,
        var(--paper-checkbox-label-color, var(--primary-text-color, #212121))
      );
    }

    #checkboxLabel:dir(rtl) {
      padding-right: var(--paper-checkbox-label-spacing, 8px);
      padding-left: 0;
    }

    :host([disabled]) #checkbox {
      opacity: 0.5;
      border-color: var(--paper-checkbox-unchecked-color, var(--primary-text-color, #212121));
    }

    :host([disabled][checked]) #checkbox {
      background-color: var(--paper-checkbox-unchecked-color, var(--primary-text-color, #212121));
      opacity: 0.5;
    }

    :host([disabled]) #checkboxLabel {
      opacity: 0.65;
    }

    #checkbox.invalid:not(.checked) {
      border-color: var(--paper-checkbox-error-color, var(--error-color, #dd2c00));
    }
  `;

  constructor() {
    super();
    this.ariaActiveAttribute = 'aria-checked';
  }

  protected override get _defaultRole(): string {
    return 'checkbox';
  }

  protected override get _rippleContainer(): ParentNode | null {
    return this.shadowRoot?.getElementById('checkboxContainer') ?? null;
  }

  override render() {
    const state = `${this.checked ? 'checked' : ''} ${this.invalid ? 'invalid' : ''}`;
    // Sin espacios entre las dos cajas: contarían como separación.
    return html`<div id="checkboxContainer"
        ><div id="checkbox" part="checkbox" class=${state}><div
          id="checkmark" part="checkmark" class=${this.checked ? '' : 'hidden'}></div></div></div
      ><div id="checkboxLabel" part="label"><slot></slot></div>`;
  }
}

if (!customElements.get('paper-checkbox')) customElements.define('paper-checkbox', PaperCheckbox);

declare global {
  interface HTMLElementTagNameMap {
    'paper-checkbox': PaperCheckbox;
  }
}
