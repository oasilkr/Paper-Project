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
import { submitOnEnter } from '../iron-behaviors/implicit-submit.js';

export type { PaperInputChangedEvent } from './paper-input-base.js';

/** Tipos con texto propio en el campo: la etiqueta se queda siempre arriba. */
const TYPES_WITH_TEXT = ['date', 'datetime', 'datetime-local', 'month', 'time', 'week', 'file'];

/**
 * Un campo de texto de una línea.
 *
 *     <paper-input label="Nombre"></paper-input>
 *
 * Se maneja como un `<input>`: `type`, `pattern`, `min`, `maxlength`,
 * `autocomplete`… se le pasan a uno que lleva dentro.
 *
 * En un `<form>` envía `value` con `name`, participa en la validación y en el
 * reinicio, e Intro envía el formulario.
 *
 * Eventos: `input` (con cada letra, con `value` ya puesto al día), `change` (al
 * salir del campo tras cambiarlo y, si es de una línea, con Intro;
 * `detail.sourceEvent` es el del navegador), `value-changed` (cambió `value`,
 * también por código; `detail.value`, no burbujea), `focused-changed` (entró o
 * salió el foco; `detail.value`, no burbujea) y `disabled-changed` (cambió
 * `disabled`; `detail.value`, no burbujea).
 *
 * Variables: las de `paper-input-container`. Partes: `container` (el campo
 * entero), `label` (la etiqueta), `input` (el `<input>`), `error` (el mensaje),
 * `char-counter` (el contador), `input-wrapper` (el renglón de lo escrito, con lo
 * de antes y lo de después), `unfocused-line` (la línea en reposo), `focused-line`
 * (la línea con el foco), `outline` (el borde, con `outlined`) y `add-on` (lo que
 * va debajo: el error y el contador).
 *
 * @slot prefix - Antes de lo escrito: un icono, un símbolo.
 * @slot suffix - Después de lo escrito: una unidad, un botón.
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
        color: var(--paper-input-container-color, var(--secondary-text-color, light-dark(#737373, #bcbcbc)));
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

  /** Qué caracteres se pueden escribir, como expresión regular: `[0-9]`. Los demás no entran. */
  declare allowedPattern: string | undefined;
  /** Qué se escribe, como en un `<input>`: `text`, `email`, `password`, `number`, `tel`, `url`, `file`… */
  declare type: string | undefined;
  /** La forma que tiene que tener todo lo escrito, como expresión regular. */
  declare pattern: string | undefined;
  /** El mínimo, con `type="number"` o una fecha. */
  declare min: string | undefined;
  /** El máximo, con `type="number"` o una fecha. */
  declare max: string | undefined;
  /** De cuánto en cuánto, con `type="number"`; `any` admite cualquier decimal. */
  declare step: string | undefined;
  /** Lo que mide el `<input>` de dentro, en letras. */
  declare size: number | undefined;
  /** El `id` de un `<datalist>`. No encuentra los de la página: para sugerir, `paper-autocomplete`. */
  declare list: string | undefined;
  /** De Safari, con `type="search"`: con qué nombre guarda lo buscado. */
  declare autosave: string | undefined;
  /** De Safari, con `type="search"`: cuántas búsquedas recuerda. */
  declare results: number | undefined;
  /** Qué archivos admite, con `type="file"`. */
  declare accept: string | undefined;
  /** Admite varios archivos o varios correos. */
  declare multiple: boolean;
  /** Lo que se lee al dejar el ratón encima. */
  declare inputTitle: string | undefined;
  /** Si el móvil corrige lo escrito: `on` u `off`. */
  declare inputAutocorrect: string;
  /** El `role` del `<input>` de dentro. */
  declare inputRole: string | undefined;
  /** El `aria-haspopup` del `<input>` de dentro, si el campo abre algo. */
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

  private _onKeyDown(event: KeyboardEvent): void {
    if (this.type !== 'file') submitOnEnter(this, event);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-input': PaperInput;
  }
}

if (!customElements.get('paper-input')) customElements.define('paper-input', PaperInput);
