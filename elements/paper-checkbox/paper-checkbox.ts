/**
 * `paper-checkbox` sobre Lit.
 *
 * Comportamiento y estilos tomados de `@polymer/paper-checkbox` 3.x.
 * Valores originales: Copyright (c) 2016 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { PaperCheckedElementBehavior } from '../paper-behaviors/paper-checked-element-behavior.js';
import { forcedFocus } from '../paper-styles/forced-colors.js';
import { paperFontCommonBase } from '../paper-styles/typography.js';

/**
 * Casilla de verificación. El contenido es su etiqueta.
 *
 * Atributos: `checked`, `value` (`on`), `name`, `required`, `invalid`,
 * `disabled`, `noink`. Participa en formularios: se envía solo si está marcada.
 *
 * `indeterminate` (añadido propio, como en las casillas del navegador): ni
 * marcada ni sin marcar, con una raya; por ejemplo «todas» cuando solo hay
 * algunas. Se ve igual esté o no `checked` y pone `aria-checked="mixed"`. Al
 * pulsarla se quita y la casilla cambia como siempre.
 *
 * Eventos: `change` (la cambió el usuario), `iron-change` (cambió, por
 * cualquier vía), `checked-changed` (cambió `checked`; no burbujea) e
 * `indeterminate-changed` (cambió `indeterminate`; no burbujea).
 *
 * Variables: `--paper-checkbox-size` (el tamaño de la casilla),
 * `--paper-checkbox-ink-size` (el tamaño de la onda: si no, 8/3 del de la casilla),
 * `--paper-checkbox-checked-color` (el color marcada),
 * `--paper-checkbox-checked-ink-color` (la onda, marcada),
 * `--paper-checkbox-unchecked-color` (el borde sin marcar),
 * `--paper-checkbox-unchecked-ink-color` (la onda, sin marcar),
 * `--paper-checkbox-unchecked-background-color` (el fondo sin marcar),
 * `--paper-checkbox-checkmark-color` (la marca y la raya),
 * `--paper-checkbox-label-color` (la etiqueta),
 * `--paper-checkbox-label-checked-color` (la etiqueta de una marcada),
 * `--paper-checkbox-label-spacing` (la separación de la etiqueta),
 * `--paper-checkbox-error-color` (el borde cuando no vale),
 * `--paper-checkbox-margin` (el margen de la casilla, sin la etiqueta),
 * `--paper-checkbox-vertical-align` (cómo se alinea la casilla con la etiqueta) y
 * `--paper-checkbox-animation-duration` (cuánto tarda en marcarse).
 *
 * Partes: `checkbox` (la casilla), `checkmark` (la marca), `dash` (la raya de
 * `indeterminate`) y `label` (la etiqueta).
 *
 * @slot - La etiqueta.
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

    :host(:disabled) {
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
      color: var(--paper-checkbox-unchecked-ink-color, var(--primary-text-color, light-dark(#212121, #fff)));
      opacity: 0.6;
      pointer-events: none;
    }

    #ink[checked],
    :host([indeterminate]) #ink {
      color: var(--paper-checkbox-checked-ink-color, var(--primary-color, light-dark(#3f51b5, #9fa8da)));
    }

    #checkbox {
      position: relative;
      box-sizing: border-box;
      height: 100%;
      border: solid 2px;
      border-color: var(--paper-checkbox-unchecked-color, var(--primary-text-color, light-dark(#212121, #fff)));
      border-radius: 2px;
      pointer-events: none;
      transition: background-color 140ms, border-color 140ms;
      transition-duration: var(--paper-checkbox-animation-duration, 140ms);
    }

    #checkbox.checked,
    #checkbox.indeterminate {
      background-color: var(--paper-checkbox-checked-color, var(--primary-color, light-dark(#3f51b5, #9fa8da)));
      border-color: var(--paper-checkbox-checked-color, var(--primary-color, light-dark(#3f51b5, #9fa8da)));
    }

    /* La raya de «ni sí ni no», del mismo grosor que la marca. */
    #dash {
      position: absolute;
      left: 15%;
      right: 15%;
      top: calc(50% - 1 / 15 * var(--calculated-paper-checkbox-size));
      height: calc(2 / 15 * var(--calculated-paper-checkbox-size));
      background-color: var(--paper-checkbox-checkmark-color, light-dark(white, #212121));
      animation: dash-expand 140ms ease-out forwards;
      animation-duration: var(--paper-checkbox-animation-duration, 140ms);
    }

    @keyframes dash-expand {
      0% {
        transform: scaleX(0);
      }
      100% {
        transform: scaleX(1);
      }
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
      border-color: var(--paper-checkbox-checkmark-color, light-dark(white, #212121));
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
      color: var(--paper-checkbox-label-color, var(--primary-text-color, light-dark(#212121, #fff)));
    }

    :host([checked]) #checkboxLabel {
      color: var(
        --paper-checkbox-label-checked-color,
        var(--paper-checkbox-label-color, var(--primary-text-color, light-dark(#212121, #fff)))
      );
    }

    #checkboxLabel:dir(rtl) {
      padding-right: var(--paper-checkbox-label-spacing, 8px);
      padding-left: 0;
    }

    :host(:disabled) #checkbox {
      opacity: 0.5;
      border-color: var(--paper-checkbox-unchecked-color, var(--primary-text-color, light-dark(#212121, #fff)));
    }

    :host([checked]:disabled) #checkbox,
    :host([indeterminate]:disabled) #checkbox {
      background-color: var(--paper-checkbox-unchecked-color, var(--primary-text-color, light-dark(#212121, #fff)));
      opacity: 0.5;
    }

    :host(:disabled) #checkboxLabel {
      opacity: 0.65;
    }

    #checkbox.invalid:not(.checked) {
      border-color: var(--paper-checkbox-error-color, var(--error-color, light-dark(#dd2c00, #ff8a65)));
    }

    @media (prefers-reduced-motion: reduce) {
      #dash,
      #checkbox.checked #checkmark {
        animation: none;
      }

      /* El giro lo ponía la animación. */
      #checkmark {
        transform: rotate(45deg);
      }
    }

    @media (forced-colors: active) {
      :host {
        --_on: Highlight;
      }

      :host(:disabled) {
        --_on: GrayText;
      }

      :host(:disabled) #checkbox,
      :host([checked]:disabled) #checkbox,
      :host([indeterminate]:disabled) #checkbox {
        opacity: 1;
        border-color: GrayText;
      }

      #checkbox.checked,
      #checkbox.indeterminate {
        border-color: var(--_on) !important;
        background-color: var(--_on) !important;
      }

      #dash {
        background-color: Canvas;
      }

      #checkmark {
        border-color: Canvas;
      }
    }

    ${forcedFocus}

    /* Por fuera, sin pisar el dibujo. */
    @media (forced-colors: active) {
      :host(:focus-visible) {
        outline-offset: 2px;
      }
    }
  `;

  static override properties: PropertyDeclarations = {
    indeterminate: { type: Boolean, reflect: true },
  };

  /** Ni marcada ni sin marcar: con una raya. Al pulsarla se quita. */
  declare indeterminate: boolean;

  constructor() {
    super();
    this.ariaActiveAttribute = 'aria-checked';
    this.indeterminate = false;
  }

  /** Al pulsarla deja de estar a medias y cambia como siempre. */
  protected override _canToggle(): boolean {
    if (this.indeterminate) this.indeterminate = false;
    return super._canToggle();
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('indeterminate') || changed.has('checked') || changed.has('active')) {
      if (this.indeterminate) this.setAttribute('aria-checked', 'mixed');
      else if (this.toggles) this.setAttribute(this.ariaActiveAttribute, String(this.active));
    }
    if (changed.has('indeterminate') && changed.get('indeterminate') !== undefined) {
      this.dispatchEvent(new CustomEvent('indeterminate-changed', { detail: { value: this.indeterminate } }));
    }
  }

  protected override get _defaultRole(): string {
    return 'checkbox';
  }

  protected override get _rippleContainer(): ParentNode | null {
    return this.shadowRoot?.getElementById('checkboxContainer') ?? null;
  }

  override render() {
    const state = `${this.checked ? 'checked' : ''} ${this.indeterminate ? 'indeterminate' : ''} ${this.invalid ? 'invalid' : ''}`;
    // Sin espacios entre las dos cajas: contarían como separación.
    return html`<div id="checkboxContainer"
        ><div id="checkbox" part="checkbox" class=${state}><div
          id="checkmark" part="checkmark" class=${this.checked && !this.indeterminate ? '' : 'hidden'}></div><div
          id="dash" part="dash" class=${this.indeterminate ? '' : 'hidden'}></div></div></div
      ><div id="checkboxLabel" part="label"><slot></slot></div>`;
  }
}

if (!customElements.get('paper-checkbox')) customElements.define('paper-checkbox', PaperCheckbox);

declare global {
  interface HTMLElementTagNameMap {
    'paper-checkbox': PaperCheckbox;
  }
}
