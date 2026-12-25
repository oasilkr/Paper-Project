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
 * Variables: `--paper-dropdown-menu-color`, `--paper-dropdown-menu-focus-color`,
 * `--paper-dropdown-menu-disabled-opacity`, `--paper-dropdown-error-color`.
 * Partes: `trigger`, `label`, `input`, `icon`, `error`.
 *
 * @slot dropdown-content - El menú.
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
        border-bottom: 1px solid var(--paper-dropdown-menu-color, var(--secondary-text-color, #737373));
        color: var(--paper-dropdown-menu-color, var(--primary-text-color, #212121));
        width: 100%;
        box-sizing: border-box;
        padding: 12px 20px 0 0;
        outline: none;
      }

      #input:dir(rtl) {
        padding-right: 0;
        padding-left: 20px;
      }

      :host(:disabled) #input {
        border-bottom: 1px dashed var(--paper-dropdown-menu-color, var(--secondary-text-color, #737373));
      }

      :host([invalid]) #input {
        border-bottom: 2px solid var(--paper-dropdown-error-color, var(--error-color, #dd2c00));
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
        color: var(--paper-dropdown-menu-color, var(--secondary-text-color, #737373));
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
        color: var(--paper-dropdown-menu-focus-color, var(--primary-color, #3f51b5));
      }

      :host([invalid]) label.label-is-floating {
        color: var(--paper-dropdown-error-color, var(--error-color, #dd2c00));
      }

      /* La línea del foco: crece desde el centro. */
      label::after {
        background-color: var(--paper-dropdown-menu-focus-color, var(--primary-color, #3f51b5));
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
        background-color: var(--paper-dropdown-error-color, var(--error-color, #dd2c00));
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
        color: var(--paper-dropdown-error-color, var(--error-color, #dd2c00));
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

  /** `true` si hay valor. */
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
    const floating = !this.noLabelFloat && (this.hasContent || this.alwaysFloatLabel);
    const labelClass = this.noLabelFloat && this.hasContent ? 'label-is-hidden' : floating ? 'label-is-floating' : '';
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
        <div id="input" part="input" tabindex="-1">${this.value || '\u00a0'}</div>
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
