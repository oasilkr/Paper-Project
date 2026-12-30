/**
 * `paper-dropdown-menu-light`: el menú desplegable sin `paper-input`.
 *
 * Comportamiento tomado de `@polymer/paper-dropdown-menu` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, html, nothing } from 'lit';
import { paperFontCaption, paperFontSubhead } from '../paper-styles/typography.js';
import { PaperDropdownMenuBase } from './paper-dropdown-menu-base.js';
import { paperDropdownMenuSharedStyles } from './paper-dropdown-menu-shared-styles.js';
import { helperSlotStyles } from '../iron-behaviors/helper-slot.js';

/**
 * Más ligero que `paper-dropdown-menu`; dibuja él mismo el campo. Ancho de 200
 * px por omisión.
 *
 * Variables: `--paper-dropdown-menu-color` (el rótulo, el texto y la línea; sin
 * ella, los del tema), `--paper-dropdown-menu-focus-color` (el rótulo y la línea
 * con el foco; sin ella, el del tema), `--paper-dropdown-menu-disabled-opacity`
 * (la opacidad deshabilitado, 0.33) y `--paper-dropdown-error-color` (el rótulo,
 * la línea y el mensaje si no es válido; sin ella, el del tema).
 *
 * Partes: `trigger` (todo el campo), `label` (el rótulo), `input` (el texto
 * elegido), `icon` (la flecha) y `error` (el mensaje de error).
 *
 * @slot dropdown-content - El menú: un `paper-listbox` o cualquier selector.
 */
export class PaperDropdownMenuLight extends PaperDropdownMenuBase {
  static override styles = [
    paperDropdownMenuSharedStyles,
    helperSlotStyles,
    css`
      :host {
        width: 200px;
      }

      .dropdown-trigger {
        box-sizing: border-box;
        position: relative;
        width: 100%;
        padding: 16px 0 8px 0;
      }

      .dropdown-trigger:focus {
        outline: none;
      }

      :host(:disabled) .dropdown-trigger {
        pointer-events: none;
        opacity: var(--paper-dropdown-menu-disabled-opacity, 0.33);
      }

      :host([no-label-float]) .dropdown-trigger {
        padding-top: 8px;
      }

      #input {
        ${paperFontSubhead}
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        line-height: 1.5;
        border-bottom: 1px solid var(--paper-dropdown-menu-color, var(--secondary-text-color, light-dark(#737373, #bcbcbc)));
        color: var(--paper-dropdown-menu-color, var(--primary-text-color, light-dark(#212121, #fff)));
        width: 100%;
        box-sizing: border-box;
        padding: 12px 20px 0 0;
        outline: none;
      }

      /* El placeholder, como en paper-input. */
      #input.empty {
        color: var(--paper-dropdown-menu-color, var(--secondary-text-color, light-dark(#737373, #bcbcbc)));
      }

      #input:dir(rtl) {
        padding-right: 0;
        padding-left: 20px;
      }

      :host(:disabled) #input {
        border-bottom: 1px dashed var(--paper-dropdown-menu-color, var(--secondary-text-color, light-dark(#737373, #bcbcbc)));
      }

      :host([invalid]) #input {
        border-bottom: 2px solid var(--paper-dropdown-error-color, var(--error-color, light-dark(#dd2c00, #ff8a65)));
        /* La línea más gruesa no baja lo demás. */
        margin-bottom: -1px;
      }

      :host([no-label-float]) #input {
        padding-top: 0;
      }

      label {
        ${paperFontSubhead}
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        display: block;
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        top: 28px;
        box-sizing: border-box;
        width: 100%;
        padding-right: 20px;
        text-align: left;
        cursor: pointer;
        transition-duration: 0.2s;
        transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
        color: var(--paper-dropdown-menu-color, var(--secondary-text-color, light-dark(#737373, #bcbcbc)));
      }

      label:dir(rtl) {
        padding-right: 0;
        padding-left: 20px;
        text-align: right;
      }

      :host([no-label-float]) label {
        top: 8px;
        transition-duration: 0s;
      }

      label.label-is-floating {
        font-size: 12px;
        top: 8px;
      }

      label.label-is-hidden {
        visibility: hidden;
      }

      :host([focused]) label.label-is-floating {
        color: var(--paper-dropdown-menu-focus-color, var(--primary-color, light-dark(#3f51b5, #9fa8da)));
      }

      :host([invalid]) label.label-is-floating {
        color: var(--paper-dropdown-error-color, var(--error-color, light-dark(#dd2c00, #ff8a65)));
      }

      /* La línea del foco: crece desde el centro. */
      label::after {
        background-color: var(--paper-dropdown-menu-focus-color, var(--primary-color, light-dark(#3f51b5, #9fa8da)));
        bottom: 7px;
        content: '';
        height: 2px;
        left: 45%;
        position: absolute;
        transition-duration: 0.2s;
        transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
        visibility: hidden;
        width: 8px;
        z-index: 10;
      }

      :host([invalid]) label::after {
        background-color: var(--paper-dropdown-error-color, var(--error-color, light-dark(#dd2c00, #ff8a65)));
      }

      :host([focused]:not(:disabled)) label::after {
        left: 0;
        visibility: visible;
        width: 100%;
      }

      iron-icon {
        position: absolute;
        right: 0;
        bottom: 8px;
        line-height: 24px;
      }

      iron-icon:dir(rtl) {
        left: 0;
        right: auto;
      }

      paper-ripple {
        inset: 12px 0 8px;
      }

      :host([no-label-float]) paper-ripple {
        top: 8px;
      }

      /* Como el de paper-input: abre su sitio al salir, justo bajo la línea. */
      .error {
        ${paperFontCaption}
        display: grid;
        grid-template-rows: 0fr;
        margin: -8px 0 8px;
        visibility: hidden;
        color: var(--paper-dropdown-error-color, var(--error-color, light-dark(#dd2c00, #ff8a65)));
        transition: grid-template-rows 0.2s ease-in-out;
      }

      .error > span {
        min-height: 0;
        overflow: hidden;
        overflow-wrap: anywhere;
        white-space: normal;
      }

      :host([invalid]) .error {
        grid-template-rows: 1fr;
        visibility: visible;
      }

      @media (prefers-reduced-motion: reduce) {
        .error,
        label,
        label::after {
          transition: none;
        }
      }

      @media (forced-colors: active) {
        label::after {
          background-color: Highlight;
        }
      }
    `,
  ];

  /** Hay algo elegido. */
  get hasContent(): boolean {
    return this._hasContent;
  }

  protected override get _focusControl(): HTMLElement | null {
    return this._trigger;
  }

  protected override _applyExpanded(): void {
    // `aria-expanded` ya lo pone `paper-menu-button`: el disparador tiene `role`.
    const trigger = this._trigger as (HTMLElement & { ariaControlsElements?: Element[] | null }) | null;
    if (trigger && 'ariaControlsElements' in trigger) trigger.ariaControlsElements = this.contentElement ? [this.contentElement] : null;
  }

  protected override _renderTrigger() {
    const written = this.hasContent || Boolean(this.placeholder);
    const floating = !this.noLabelFloat && (written || this.alwaysFloatLabel);
    const labelClass = this.noLabelFloat && written ? 'label-is-hidden' : floating ? 'label-is-floating' : '';
    return html`
      <div
        id="dropdown-trigger"
        part="trigger"
        class="dropdown-trigger"
        slot="dropdown-trigger"
        role="combobox"
        tabindex=${this._isDisabled ? '-1' : '0'}
        aria-label=${this._pageName || nothing}
        aria-labelledby=${this.label && !this._pageName ? 'label' : nothing}
        aria-describedby=${this.invalid && this._errorText ? 'error' : nothing}
        aria-haspopup="listbox"
        aria-required=${this.required ? 'true' : nothing}
        aria-disabled=${this._isDisabled ? 'true' : nothing}
        aria-invalid=${this.invalid ? 'true' : nothing}
      >
        <!-- Lo que se lee aquí es su valor: el rótulo y el error los da él. -->
        <label id="label" part="label" class=${labelClass} aria-hidden="true">${this.label}</label>
        <!-- El espacio duro mantiene el alto sin valor. -->
        <div id="input" part="input" class=${this.hasContent ? '' : 'empty'} tabindex="-1">${this.value || this.placeholder || '\u00a0'}</div>
        <iron-icon part="icon" icon="paper-dropdown-menu:arrow-drop-down"></iron-icon>
      </div>
    `;
  }

  protected override _renderError() {
    return html`<div id="error" class="error" part="error" aria-hidden="true"><span>${this._errorText}</span></div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-dropdown-menu-light': PaperDropdownMenuLight;
  }
}

if (!customElements.get('paper-dropdown-menu-light')) customElements.define('paper-dropdown-menu-light', PaperDropdownMenuLight);
