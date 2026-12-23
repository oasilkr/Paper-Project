/**
 * `paper-input` sobre Lit.
 *
 * Aspecto y comportamiento tomados de `@polymer/paper-input` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, html, nothing } from 'lit';
import '../iron-input/iron-input.js';
import { PaperInputBase, opt } from './paper-input-base.js';
import { paperInputSharedInputStyle } from '../paper-styles/typography.js';
import type { IronInput } from '../iron-input/iron-input.js';
import { helperSlot, helperSlotStyles } from '../iron-behaviors/helper-slot.js';

export type { PaperInputChangedEvent } from './paper-input-base.js';

/** Tipos con texto propio en el campo: la etiqueta se queda siempre arriba. */
const TYPES_WITH_TEXT = ['date', 'datetime', 'datetime-local', 'month', 'time', 'week', 'file'];

/**
 * Campo de texto Material de una línea, asociado a formularios.
 *
 * Atributos propios: `label`, `value`, `error-message`, `char-counter`,
 * `auto-validate`, `no-label-float`, `always-float-label`, `allowed-pattern`,
 * `disabled`, `invalid`, `input-role`, `input-aria-haspopup` y `outlined`
 * (borde en vez de subrayado; no está en el original). Se pasan al
 * `<input>`: `type`, `pattern`, `required`, `readonly`, `placeholder`, `name`,
 * `autocomplete`, `autocapitalize`, `autocorrect`, `inputmode`, `minlength`,
 * `maxlength`, `min`, `max`, `step`, `size`, `list`, `title`, `autosave`,
 * `results`, `accept`, `multiple`. Propiedad `validator`.
 *
 * Eventos: `value-changed`, `invalid-changed`, `disabled-changed` y
 * `focused-changed` (`detail.value`, síncronos, no burbujean) y `change`
 * (`detail.sourceEvent`).
 * El `input` nativo sale del elemento con `value` ya actualizado.
 *
 * En un `<form>` envía su valor con `name`, participa en la validación y en el
 * reinicio, y Enter envía el formulario. Si al enviar no vale, se marca y recibe
 * el foco, sin el globo del navegador: el motivo se escribe en `error-message`.
 *
 * Variables: las de `paper-input-container`. Partes: `container`, `label`,
 * `input`, `error`, `char-counter`, `input-wrapper`, `unfocused-line`,
 * `focused-line`, `outline`, `add-on`.
 *
 * @slot prefix - Contenido antes del campo.
 * @slot suffix - Contenido después del campo.
 */
export class PaperInput extends PaperInputBase {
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

      iron-input > input {
        ${paperInputSharedInputStyle}
        /* Firefox pone un ancho mínimo que rompe la disposición. */
        min-width: 0;
        font-family: inherit;
        font-weight: inherit;
        font-size: inherit;
        letter-spacing: inherit;
        word-spacing: inherit;
        line-height: inherit;
        text-shadow: inherit;
        color: inherit;
        cursor: inherit;
      }

      input::placeholder {
        color: var(--paper-input-container-color, var(--secondary-text-color, #737373));
      }

      label {
        pointer-events: none;
      }
    `,
  ];

  static override properties = {
    allowedPattern: { type: String, attribute: 'allowed-pattern' },
    type: { type: String },
    pattern: { type: String },
    min: { type: String },
    max: { type: String },
    step: { type: String },
    size: { type: Number },
    list: { type: String },
    autosave: { type: String },
    results: { type: Number },
    accept: { type: String },
    multiple: { type: Boolean },
    // Estos atributos ya tienen propiedad propia en `HTMLElement`.
    inputTitle: { type: String, attribute: 'title' },
    inputAutocorrect: { type: String, attribute: 'autocorrect' },
    inputRole: { type: String, attribute: 'input-role' },
    inputAriaHaspopup: { type: String, attribute: 'input-aria-haspopup' },
  };

  declare allowedPattern: string | undefined;
  declare type: string | undefined;
  declare pattern: string | undefined;
  declare min: string | undefined;
  declare max: string | undefined;
  declare step: string | undefined;
  declare size: number | undefined;
  declare list: string | undefined;
  declare autosave: string | undefined;
  declare results: number | undefined;
  declare accept: string | undefined;
  declare multiple: boolean;
  declare inputTitle: string | undefined;
  declare inputAutocorrect: string;
  declare inputRole: string | undefined;
  declare inputAriaHaspopup: string | undefined;

  constructor() {
    super();
    this.multiple = false;
    this.inputAutocorrect = 'off';
  }

  /** El `iron-input` interno, como en el original. */
  override get inputElement(): IronInput | null {
    return this.renderRoot?.querySelector('iron-input') ?? null;
  }

  /** El `<input>` real. */
  override get nativeInput(): HTMLInputElement | null {
    return this.renderRoot?.querySelector('input') ?? null;
  }

  protected override get _floatLabel(): boolean {
    return super._floatLabel || TYPES_WITH_TEXT.includes(this.type ?? '');
  }

  override render() {
    const disabled = this._isDisabled;
    const describedBy = [
      this._errorText && this.invalid ? 'error' : '',
      this.charCounter ? 'char-counter' : '',
    ].filter(Boolean).join(' ');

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
        <slot name="prefix" slot="prefix"></slot>

        ${this._renderLabel()}

        <iron-input
          slot="input"
          class="input-element"
          .allowedPattern=${this.allowedPattern}
          .validator=${this.validator}
          .bindValue=${this.value}
          .invalid=${this.invalid}
          @bind-value-changed=${this._onBindValue}
          @invalid-changed=${this._onInvalid}
        >
          <input
            id="input"
            part="input"
            type=${opt(this.type)}
            aria-label=${this._pageName || nothing}
            aria-labelledby=${this.label && !this._pageName ? 'label' : nothing}
            aria-describedby=${opt(describedBy)}
            aria-invalid=${this.invalid ? 'true' : nothing}
            aria-haspopup=${opt(this.inputAriaHaspopup)}
            role=${opt(this.inputRole)}
            title=${opt(this.inputTitle)}
            pattern=${opt(this.pattern)}
            autocomplete=${opt(this.autocomplete)}
            autocapitalize=${opt(this.inputAutocapitalize)}
            autocorrect=${opt(this.inputAutocorrect)}
            inputmode=${opt(this.inputmode)}
            minlength=${opt(this.minlength)}
            maxlength=${opt(this.maxlength)}
            min=${opt(this.min)}
            max=${opt(this.max)}
            step=${opt(this.step)}
            name=${opt(this.name)}
            placeholder=${opt(this.placeholder)}
            list=${opt(this.list)}
            size=${opt(this.size)}
            autosave=${opt(this.autosave)}
            results=${opt(this.results)}
            accept=${opt(this.accept)}
            ?multiple=${this.multiple}
            ?required=${this.required}
            ?readonly=${this.readonly}
            ?disabled=${disabled}
            @change=${this._onChange}
            @keydown=${this._onKeyDown}
          />
        </iron-input>

        <slot name="suffix" slot="suffix"></slot>

        ${this._renderAddons()}
      </paper-input-container>
      ${helperSlot}
    `;
  }

  /** El `change` nativo no sale del shadow root: se vuelve a emitir. */
  private _onChange(event: Event): void {
    this._syncForm();
    this.dispatchEvent(new CustomEvent('change', { detail: { sourceEvent: event }, bubbles: true, composed: true }));
  }

  /** Envío implícito, que el navegador no hace a través del shadow root. */
  private _onKeyDown(event: KeyboardEvent): void {
    if (event.key !== 'Enter' || event.isComposing || this.type === 'file') return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    // Se espera a que terminen los demás listeners, por si cancelan la tecla.
    setTimeout(() => {
      const form = this.form;
      if (!form || event.defaultPrevented) return;
      const button = [...form.elements].find(
        (element): element is HTMLButtonElement | HTMLInputElement =>
          (element instanceof HTMLButtonElement && element.type === 'submit') ||
          (element instanceof HTMLInputElement && (element.type === 'submit' || element.type === 'image')),
      );
      if (button) button.click();
      else form.requestSubmit();
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-input': PaperInput;
  }
}

if (!customElements.get('paper-input')) customElements.define('paper-input', PaperInput);
