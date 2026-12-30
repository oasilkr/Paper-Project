/**
 * `paper-radio-button` sobre Lit.
 *
 * Comportamiento y estilos tomados de `@polymer/paper-radio-button` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, html } from 'lit';
import { PaperCheckedElementBehavior } from '../paper-behaviors/paper-checked-element-behavior.js';
import { forcedFocus } from '../paper-styles/forced-colors.js';
import { paperFontCommonBase } from '../paper-styles/typography.js';

/**
 * Botón de opción. El contenido es su etiqueta. Suelto, un clic lo marca o lo
 * desmarca; para elegir una entre varias, dentro de un `paper-radio-group`.
 *
 * Atributos: `checked`, `value` (`on`), `name`, `required`, `invalid`,
 * `disabled`, `noink`. Participa en formularios: se envía solo si está marcado.
 *
 * Eventos: `change` (lo cambió el usuario; en un grupo lo emite al elegirlo,
 * también con las flechas), `iron-change` (cambió, por cualquier vía) y
 * `checked-changed` (cambió `checked`; no burbujea). Los usa su grupo:
 * `paper-radio-button-reset` (se ha restaurado el formulario) y
 * `paper-radio-button-save` (guarda a qué se vuelve al restaurarlo).
 *
 * Variables: `--paper-radio-button-size` (el tamaño del círculo),
 * `--paper-radio-button-ink-size` (el tamaño de la onda: si no, el triple),
 * `--paper-radio-button-checked-color` (el color marcado),
 * `--paper-radio-button-checked-ink-color` (la onda, marcado),
 * `--paper-radio-button-unchecked-color` (el borde sin marcar),
 * `--paper-radio-button-unchecked-ink-color` (la onda, sin marcar),
 * `--paper-radio-button-unchecked-background-color` (el fondo sin marcar),
 * `--paper-radio-button-error-color` (el borde cuando no vale),
 * `--paper-radio-button-label-color` (la etiqueta) y
 * `--paper-radio-button-label-spacing` (la separación de la etiqueta).
 *
 * Partes: `radio` (el círculo) y `label` (la etiqueta).
 *
 * @slot - La etiqueta.
 */
export class PaperRadioButton extends PaperCheckedElementBehavior {
  static override styles = css`
    :host {
      display: inline-block;
      white-space: nowrap;
      cursor: pointer;
      ${paperFontCommonBase}
      line-height: 0;
      -webkit-tap-highlight-color: transparent;
      --calculated-paper-radio-button-size: var(--paper-radio-button-size, 16px);
      --calculated-paper-radio-button-ink-size: var(
        --paper-radio-button-ink-size,
        calc(var(--calculated-paper-radio-button-size) * 3)
      );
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

    #radioContainer {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      position: relative;
      width: var(--calculated-paper-radio-button-size);
      height: var(--calculated-paper-radio-button-size);
      vertical-align: middle;
    }

    #ink {
      position: absolute;
      top: 50%;
      left: 50%;
      right: auto;
      bottom: auto;
      width: var(--calculated-paper-radio-button-ink-size);
      height: var(--calculated-paper-radio-button-ink-size);
      color: var(--paper-radio-button-unchecked-ink-color, var(--primary-text-color, light-dark(#212121, #fff)));
      opacity: 0.6;
      pointer-events: none;
      transform: translate(-50%, -50%);
    }

    #ink[checked] {
      color: var(--paper-radio-button-checked-ink-color, var(--primary-color, light-dark(#3f51b5, #9fa8da)));
    }

    #offRadio,
    #onRadio {
      position: absolute;
      box-sizing: border-box;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      border-radius: 50%;
    }

    #offRadio {
      border: 2px solid var(--paper-radio-button-unchecked-color, var(--primary-text-color, light-dark(#212121, #fff)));
      background-color: var(--paper-radio-button-unchecked-background-color, transparent);
      transition: border-color 0.28s;
    }

    #onRadio {
      background-color: var(--paper-radio-button-checked-color, var(--primary-color, light-dark(#3f51b5, #9fa8da)));
      transform: scale(0);
      transition: transform ease 0.28s;
      will-change: transform;
    }

    :host([checked]) #offRadio {
      border-color: var(--paper-radio-button-checked-color, var(--primary-color, light-dark(#3f51b5, #9fa8da)));
    }

    :host([checked]) #onRadio {
      transform: scale(0.5);
    }

    #radioLabel {
      line-height: normal;
      position: relative;
      display: inline-block;
      vertical-align: middle;
      margin-left: var(--paper-radio-button-label-spacing, 10px);
      white-space: normal;
      color: var(--paper-radio-button-label-color, var(--primary-text-color, light-dark(#212121, #fff)));
    }

    #radioLabel:dir(rtl) {
      margin-left: 0;
      margin-right: var(--paper-radio-button-label-spacing, 10px);
    }

    :host([invalid]:not([checked])) #offRadio {
      border-color: var(--paper-radio-button-error-color, var(--error-color, light-dark(#dd2c00, #ff8a65)));
    }

    :host(:disabled) #offRadio {
      border-color: var(--paper-radio-button-unchecked-color, var(--primary-text-color, light-dark(#212121, #fff)));
      opacity: 0.5;
    }

    :host([checked]:disabled) #onRadio {
      background-color: var(--paper-radio-button-unchecked-color, var(--primary-text-color, light-dark(#212121, #fff)));
      opacity: 0.5;
    }

    :host(:disabled) #radioLabel {
      opacity: 0.65;
    }

    @media (prefers-reduced-motion: reduce) {
      #onRadio {
        transition: none;
      }
    }

    @media (forced-colors: active) {
      :host([checked]) #offRadio {
        border-color: Highlight;
      }

      #onRadio {
        background-color: Highlight;
      }

      :host(:disabled) #offRadio,
      :host([checked]:disabled) #offRadio {
        border-color: GrayText;
        opacity: 1;
      }

      :host([checked]:disabled) #onRadio {
        background-color: GrayText;
        opacity: 1;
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

  constructor() {
    super();
    this.ariaActiveAttribute = 'aria-checked';
  }

  protected override get _defaultRole(): string {
    return 'radio';
  }

  protected override get _rippleContainer(): ParentNode | null {
    return this.shadowRoot?.getElementById('radioContainer') ?? null;
  }

  /** En un grupo no cambia por sí mismo: marca, desmarca y avisa el grupo. */
  protected override _canToggle(): boolean {
    return !this._group;
  }

  /** Su grupo: directo, o llevado hasta él por un `slot`. */
  private get _group(): (Element & { selectedItem?: Element | null }) | null {
    const parent = this.assignedSlot?.parentElement ?? this.parentElement;
    return parent?.localName === 'paper-radio-group' ? parent : null;
  }

  /** En un grupo basta con que haya uno elegido, como en los nativos. */
  protected override get _hasRequired(): boolean {
    return super._hasRequired || Boolean(this._group?.selectedItem);
  }

  override _saveDefault(): void {
    super._saveDefault();
    // El grupo guarda la suya.
    this.dispatchEvent(new CustomEvent('paper-radio-button-save', { bubbles: true }));
  }

  override formResetCallback(): void {
    super.formResetCallback();
    // El grupo tiene que volver a su selección inicial.
    this.dispatchEvent(new CustomEvent('paper-radio-button-reset', { bubbles: true }));
  }

  override render() {
    // Sin espacios entre las cajas: contarían como separación.
    return html`<div id="radioContainer" part="radio"><div id="offRadio"></div><div id="onRadio"></div></div
      ><div id="radioLabel" part="label"><slot></slot></div>`;
  }
}

if (!customElements.get('paper-radio-button')) customElements.define('paper-radio-button', PaperRadioButton);

declare global {
  interface HTMLElementTagNameMap {
    'paper-radio-button': PaperRadioButton;
  }
}
