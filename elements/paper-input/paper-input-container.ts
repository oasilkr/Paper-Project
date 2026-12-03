/**
 * `paper-input-container` sobre Lit.
 *
 * Aspecto y comportamiento tomados de `@polymer/paper-input` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html } from 'lit';
import { paperFontCaption, paperFontSubhead, paperInputSharedInputStyle } from '../paper-styles/typography.js';
import type { PaperInputAddon, PaperInputState } from './paper-input-addon.js';

const INPUT_SELECTOR = 'input, iron-input, textarea, .paper-input-input';

type Control = HTMLElement & {
  value?: unknown;
  type?: string;
  invalid?: boolean;
  validate?: (value?: unknown) => boolean;
  checkValidity?: () => boolean;
};

/**
 * Etiqueta flotante, subrayado y añadidos alrededor de un control.
 *
 * Slots: `prefix`, `label`, `input`, `suffix`, `add-on`.
 * Atributos: `no-label-float`, `always-float-label`, `attr-for-value`,
 * `auto-validate`, `invalid`, `inline`, `disabled`; reflejado, `focused`.
 * Eventos: `focused-changed`.
 *
 * Estilo: `--paper-input-container-color`, `-focus-color`, `-invalid-color`,
 * `-input-color`, `-input-align`; partes `input-wrapper`, `unfocused-line`,
 * `focused-line` y `add-on`.
 */
export class PaperInputContainer extends LitElement {
  static override styles = css`
    :host {
      display: block;
      padding: 8px 0;
    }

    :host([inline]) {
      display: inline-block;
    }

    :host([disabled]) {
      pointer-events: none;
      opacity: 0.33;
    }

    :host([hidden]),
    [hidden] {
      display: none !important;
    }

    .floated-label-placeholder {
      ${paperFontCaption}
    }

    .underline {
      height: 2px;
      position: relative;
    }

    .focused-line {
      position: absolute;
      inset: 0;
      border-bottom: 2px solid var(--paper-input-container-focus-color, var(--primary-color, #3f51b5));
      transform-origin: center center;
      transform: scale3d(0, 1, 1);
    }

    .underline.is-highlighted .focused-line {
      transform: none;
      transition: transform 0.25s;
    }

    .underline.is-invalid .focused-line {
      border-color: var(--paper-input-container-invalid-color, var(--error-color, #dd2c00));
      transform: none;
      transition: transform 0.25s;
    }

    .unfocused-line {
      position: absolute;
      inset: 0;
      border-bottom: 1px solid var(--paper-input-container-color, var(--secondary-text-color, #737373));
    }

    :host([disabled]) .unfocused-line {
      border-bottom: 1px dashed;
      border-color: var(--paper-input-container-color, var(--secondary-text-color, #737373));
    }

    .input-wrapper {
      display: flex;
      align-items: center;
      position: relative;
    }

    .input-content {
      flex: 1 1 auto;
      position: relative;
      max-width: 100%;
    }

    .input-content ::slotted(label),
    .input-content ::slotted(.paper-input-label) {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      color: var(--paper-input-container-color, var(--secondary-text-color, #737373));
      transition: transform 0.25s, width 0.25s;
      transform-origin: left top;
      min-height: 1px;
      ${paperFontSubhead}
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .input-content.label-is-floating ::slotted(label),
    .input-content.label-is-floating ::slotted(.paper-input-label) {
      transform: translateY(-75%) scale(0.75);
      /* Al escalar a 75/100 queda disponible 100/75 del ancho. */
      width: 133%;
    }

    :host(:dir(rtl)) .input-content.label-is-floating ::slotted(label),
    :host(:dir(rtl)) .input-content.label-is-floating ::slotted(.paper-input-label) {
      right: 0;
      left: auto;
      transform-origin: right top;
    }

    .input-content.label-is-highlighted ::slotted(label),
    .input-content.label-is-highlighted ::slotted(.paper-input-label) {
      color: var(--paper-input-container-focus-color, var(--primary-color, #3f51b5));
    }

    .input-content.is-invalid ::slotted(label),
    .input-content.is-invalid ::slotted(.paper-input-label) {
      color: var(--paper-input-container-invalid-color, var(--error-color, #dd2c00));
    }

    .input-content.label-is-hidden ::slotted(label),
    .input-content.label-is-hidden ::slotted(.paper-input-label) {
      visibility: hidden;
    }

    .input-content ::slotted(input),
    .input-content ::slotted(iron-input),
    .input-content ::slotted(textarea),
    .input-content ::slotted(iron-autogrow-textarea),
    .input-content ::slotted(.paper-input-input) {
      ${paperInputSharedInputStyle}
    }

    .prefix ::slotted(*),
    .suffix ::slotted(*) {
      display: inline-block;
      flex: none;
      ${paperFontSubhead}
    }

    .input-content ::slotted(input) {
      min-width: 0;
    }

    .input-content ::slotted(textarea) {
      resize: none;
    }

    .add-on-content {
      position: relative;
    }

    .add-on-content.is-invalid ::slotted(*) {
      color: var(--paper-input-container-invalid-color, var(--error-color, #dd2c00));
    }

    .add-on-content.is-highlighted ::slotted(*) {
      color: var(--paper-input-container-focus-color, var(--primary-color, #3f51b5));
    }
  `;

  static override properties = {
    noLabelFloat: { type: Boolean, attribute: 'no-label-float' },
    alwaysFloatLabel: { type: Boolean, attribute: 'always-float-label' },
    attrForValue: { type: String, attribute: 'attr-for-value' },
    autoValidate: { type: Boolean, attribute: 'auto-validate' },
    invalid: { type: Boolean },
    _focused: { state: true },
    _hasContent: { state: true },
  };

  declare noLabelFloat: boolean;
  declare alwaysFloatLabel: boolean;
  declare attrForValue: string;
  declare autoValidate: boolean;
  private declare _focused: boolean;
  private declare _hasContent: boolean;

  private _invalid = false;
  private _sawFirstValue = false;
  private readonly _addons = new Set<PaperInputAddon>();

  constructor() {
    super();
    this.noLabelFloat = false;
    this.alwaysFloatLabel = false;
    this.attrForValue = 'bind-value';
    this.autoValidate = false;
    this._focused = false;
    this._hasContent = false;
    this.addEventListener('focusin', () => this._setFocused(true));
    this.addEventListener('focusout', () => {
      this._setFocused(false);
      this._check();
    });
    // También el `input` de un control envuelto: un número a medio escribir
    // no cambia `bindValue`.
    this.addEventListener('input', (event) => {
      if (this._control?.contains(event.target as Node)) this._check();
    });
    this.addEventListener('addon-attached', (event) => this._register(event.composedPath()[0] as Element));
    this.addEventListener('iron-input-validate', () => {
      const control = this._control;
      if (control) this.invalid = Boolean(control.invalid);
    });
  }

  get invalid(): boolean {
    return this._invalid;
  }

  set invalid(value: boolean) {
    if (value === this._invalid) return;
    this._invalid = value;
    this._updateAddons({ invalid: value });
  }

  get focused(): boolean {
    return this._focused;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener(`${this.attrForValue}-changed`, this._onValueChanged);
    this.addEventListener('iron-input-ready', this._onInputReady);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener(`${this.attrForValue}-changed`, this._onValueChanged);
    this.removeEventListener('iron-input-ready', this._onInputReady);
  }

  override render() {
    const floating = !this.noLabelFloat && (this.alwaysFloatLabel || this._hasContent);
    const content = [
      'input-content',
      floating ? 'label-is-floating' : '',
      this.noLabelFloat && this._hasContent ? 'label-is-hidden' : '',
      this.invalid ? 'is-invalid' : floating && this._focused ? 'label-is-highlighted' : '',
      this._focused ? 'focused' : '',
    ].join(' ');
    const state = this.invalid ? 'is-invalid' : this._focused ? 'is-highlighted' : '';

    return html`
      <div class="floated-label-placeholder" aria-hidden="true" ?hidden=${this.noLabelFloat}>&nbsp;</div>
      <div class="input-wrapper" part="input-wrapper">
        <span class="prefix"><slot name="prefix"></slot></span>
        <div class=${content} style=${floating ? 'position: static' : ''}>
          <slot name="label"></slot>
          <slot name="input" @slotchange=${this._onInputReady}></slot>
        </div>
        <span class="suffix"><slot name="suffix"></slot></span>
      </div>
      <div class="underline ${state}">
        <div class="unfocused-line" part="unfocused-line"></div>
        <div class="focused-line" part="focused-line"></div>
      </div>
      <div class="add-on-content ${state}" part="add-on">
        <slot name="add-on" @slotchange=${this._onAddonSlot}></slot>
      </div>
    `;
  }

  private get _control(): Control | null {
    return this.querySelector<Control>(INPUT_SELECTOR);
  }

  private _value(control: Control): unknown {
    const property = this.attrForValue.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
    return (control as unknown as Record<string, unknown>)[property] || control.value;
  }

  private readonly _onInputReady = (): void => {
    const control = this._control;
    if (!control) return;
    const value = this._value(control);
    if (value !== undefined && value !== '') this._check();
    else this._handleValue(control);
  };

  private readonly _onValueChanged = (event: Event): void => {
    if (event.target !== this._control) return;
    const value = (event as CustomEvent<{ value?: unknown }>).detail?.value;
    // El primer aviso con el campo vacío no debe marcarlo como no válido.
    if (!this._sawFirstValue) {
      this._sawFirstValue = true;
      if (value === undefined || value === '') return;
    }
    this._check();
  };

  /** El `<input>` o `<textarea>` real, también si `control` es un envoltorio. */
  private _native(control: Control): HTMLElement {
    return (control as { inputElement?: HTMLElement | null }).inputElement ?? control;
  }

  /** Valida si procede y actualiza etiqueta y añadidos. */
  private _check(): void {
    const control = this._control;
    if (!control) return;
    if (this.autoValidate) {
      const valid = control.validate ? control.validate(this._value(control)) : (control.checkValidity?.() ?? true);
      this.invalid = !valid;
    }
    this._handleValue(control);
  }

  private _handleValue(control: Control): void {
    const value = this._value(control);
    const native = this._native(control) as HTMLInputElement;
    this._hasContent = Boolean(value) || value === 0 || (native.type === 'number' && native.validity.badInput);
    this._updateAddons({ inputElement: native, value, invalid: this.invalid });
  }

  private _register(element: Element): void {
    const addon = element as PaperInputAddon;
    if (typeof addon.updateAddon !== 'function') return;
    this._addons.add(addon);
    const control = this._control;
    if (!control) return;
    addon.updateAddon({ inputElement: this._native(control), value: this._value(control), invalid: this.invalid });
  }

  private _onAddonSlot(event: Event): void {
    for (const element of (event.target as HTMLSlotElement).assignedElements({ flatten: true })) {
      this._register(element);
    }
  }

  private _updateAddons(state: PaperInputState): void {
    for (const addon of this._addons) {
      if (addon.isConnected) addon.updateAddon(state);
      else this._addons.delete(addon);
    }
  }

  private _setFocused(value: boolean): void {
    if (value === this._focused) return;
    this._focused = value;
    this.toggleAttribute('focused', value);
    this.dispatchEvent(new CustomEvent('focused-changed', { detail: { value } }));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-input-container': PaperInputContainer;
  }
}

if (!customElements.get('paper-input-container')) {
  customElements.define('paper-input-container', PaperInputContainer);
}
