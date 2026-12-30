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
 * Un campo de texto de varias líneas, que crece al escribir.
 *
 *     <paper-textarea label="Notas" max-rows="6"></paper-textarea>
 *
 * Lo demás, como en `paper-input`, salvo que no tiene sitio antes ni después de
 * lo escrito.
 *
 * Eventos: los de `paper-input`. Variables: las de `paper-input-container`.
 * Partes: `container` (el campo entero), `label` (la etiqueta), `input` (el
 * `iron-autogrow-textarea`), `textarea` (el `<textarea>`), `error` (el mensaje),
 * `char-counter` (el contador), `input-wrapper` (el sitio de lo escrito),
 * `unfocused-line` (la línea en reposo), `focused-line` (la línea con el foco),
 * `outline` (el borde, con `outlined`) y `add-on` (lo que va debajo: el error y el
 * contador).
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
        color: var(--paper-input-container-color, var(--secondary-text-color, light-dark(#737373, #bcbcbc)));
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

  /** Cuántas líneas mide, como poco. */
  declare rows: number;
  /** Hasta cuántas líneas crece; después se desplaza. Con `0`, sin límite. */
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

  /** El `<textarea>` real. */
  override get nativeInput(): HTMLTextAreaElement | null {
    return this.inputElement?.textarea ?? null;
  }

  /** Dónde empieza lo seleccionado, o el cursor. */
  get selectionStart(): number {
    return this.inputElement?.selectionStart ?? 0;
  }

  set selectionStart(value: number) {
    if (this.inputElement) this.inputElement.selectionStart = value;
  }

  /** Dónde acaba lo seleccionado, o el cursor. */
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
