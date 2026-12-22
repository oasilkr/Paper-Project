/**
 * `paper-textarea` sobre Lit.
 *
 * Aspecto y comportamiento tomados de `@polymer/paper-input` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, html } from 'lit';
import '../iron-autogrow-textarea/iron-autogrow-textarea.js';
import { PaperInputBase } from './paper-input-base.js';
import type { IronAutogrowTextarea } from '../iron-autogrow-textarea/iron-autogrow-textarea.js';
import { helperSlot, helperSlotStyles } from '../iron-behaviors/helper-slot.js';

/**
 * Campo de texto Material de varias líneas, que crece al escribir y está
 * asociado a formularios.
 *
 * Comparte con `paper-input`: `label`, `value`, `error-message`,
 * `char-counter`, `auto-validate`, `no-label-float`, `always-float-label`,
 * `outlined`, `disabled`, `invalid`, `required`, `readonly`, `placeholder`, `name`,
 * `autocomplete`, `autocapitalize`, `inputmode`, `minlength`, `maxlength`,
 * `validator`, los eventos y el uso en formularios. Propios: `rows`,
 * `max-rows`.
 *
 * Eventos: los de `paper-input`. Variables: las de `paper-input-container`.
 * Partes: `container`, `label`, `input`, `textarea`, `error`, `char-counter`,
 * `input-wrapper`, `unfocused-line`, `focused-line`, `outline`, `add-on`.
 */
export class PaperTextarea extends PaperInputBase {
  static override styles = [
    helperSlotStyles,
    css`
      :host {
        display: block;
      }

      :host([focused]) {
        outline: none;
      }

      :host([hidden]),
      [hidden] {
        display: none !important;
      }

      iron-autogrow-textarea::part(textarea)::placeholder {
        color: var(--paper-input-container-color, var(--secondary-text-color, #737373));
      }

      label {
        pointer-events: none;
      }
    `,
  ];

  static override properties = {
    rows: { type: Number },
    maxRows: { type: Number, attribute: 'max-rows' },
  };

  /** Alto mínimo, en líneas. */
  declare rows: number;
  /** Alto máximo, en líneas; a partir de ahí se desplaza. 0, sin límite. */
  declare maxRows: number;

  constructor() {
    super();
    this.rows = 1;
    this.maxRows = 0;
  }

  /** El `iron-autogrow-textarea` interno, como en el original. */
  override get inputElement(): IronAutogrowTextarea | null {
    return this.renderRoot?.querySelector('iron-autogrow-textarea') ?? null;
  }

  override get nativeInput(): HTMLTextAreaElement | null {
    return this.inputElement?.textarea ?? null;
  }

  get selectionStart(): number {
    return this.inputElement?.selectionStart ?? 0;
  }

  set selectionStart(value: number) {
    if (this.inputElement) this.inputElement.selectionStart = value;
  }

  get selectionEnd(): number {
    return this.inputElement?.selectionEnd ?? 0;
  }

  set selectionEnd(value: number) {
    if (this.inputElement) this.inputElement.selectionEnd = value;
  }

  override render() {
    const disabled = this._isDisabled;

    return html`
      <paper-input-container
        part="container"
        exportparts="input-wrapper, unfocused-line, focused-line, outline, add-on"
        .outlined=${this.outlined}
        .noLabelFloat=${this.noLabelFloat}
        .alwaysFloatLabel=${this._floatLabel}
        .autoValidate=${this.autoValidate}
        ?disabled=${disabled}
        .invalid=${this.invalid}
      >
        ${this._renderLabel()}

        <iron-autogrow-textarea
          id="input"
          part="input"
          exportparts="textarea"
          slot="input"
          class="paper-input-input"
          .label=${this._pageName || this.label}
          .description=${this.invalid ? this._errorText : undefined}
          .rows=${this.rows}
          .maxRows=${this.maxRows}
          .name=${this.name}
          .placeholder=${this.placeholder}
          .autocomplete=${this.autocomplete}
          .inputAutocapitalize=${this.inputAutocapitalize}
          .inputmode=${this.inputmode}
          .minlength=${this.minlength}
          .maxlength=${this.maxlength}
          .required=${this.required}
          .readonly=${this.readonly}
          .disabled=${disabled}
          .validator=${this.validator}
          .bindValue=${this.value}
          .invalid=${this.invalid}
          @bind-value-changed=${this._onBindValue}
          @invalid-changed=${this._onInvalid}
          @iron-input-ready=${this._onReady}
          @change=${this._onChange}
        ></iron-autogrow-textarea>

        ${this._renderAddons()}
      </paper-input-container>
      ${helperSlot}
    `;
  }

  override _syncForm(): void {
    this.inputElement?.flush?.();
    super._syncForm();
  }

  /** El `<textarea>` existe un ciclo después que este elemento. */
  private _onReady(): void {
    this._syncForm();
    this._takeAutofocus();
  }

  /** `iron-autogrow-textarea` ya emite `change` hacia fuera: solo se sincroniza. */
  private _onChange(): void {
    this._syncForm();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-textarea': PaperTextarea;
  }
}

if (!customElements.get('paper-textarea')) customElements.define('paper-textarea', PaperTextarea);
