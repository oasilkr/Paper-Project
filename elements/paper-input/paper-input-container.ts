/**
 * `paper-input-container` sobre Lit.
 *
 * Aspecto y comportamiento tomados de `@polymer/paper-input` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html, nothing, type PropertyValues } from 'lit';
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
 * El marco de un campo: la etiqueta que sube, la línea o el borde, y lo que va
 * debajo. Lo llevan dentro `paper-input` y `paper-textarea`, y sirve para
 * vestir igual un `<input>` propio.
 *
 *     <paper-input-container>
 *       <label slot="label">Clave</label>
 *       <input slot="input">
 *     </paper-input-container>
 *
 * Además, `inline` lo pone en la línea del texto y `disabled` lo atenúa.
 *
 * Eventos: `focused-changed` (entró o salió el foco; `detail.value`, no
 * burbujea).
 *
 * Variables: `--paper-input-container-color` (la etiqueta y la línea en reposo),
 * `--paper-input-container-focus-color` (con el foco),
 * `--paper-input-container-invalid-color` (cuando no es válido),
 * `--paper-input-container-input-color` (lo escrito) y
 * `--paper-input-container-input-align` (el `vertical-align` de lo escrito).
 * Partes: `input-wrapper` (el renglón de lo escrito, con lo de antes y lo de
 * después), `unfocused-line` (la línea en reposo), `focused-line` (la línea con el
 * foco), `outline` (el borde, con `outlined`) y `add-on` (lo que va debajo).
 *
 * @slot prefix - Antes de lo escrito.
 * @slot label - La etiqueta: un `<label>`.
 * @slot input - El control: un `<input>`, un `<textarea>` o un `iron-input`.
 * @slot suffix - Después de lo escrito.
 * @slot add-on - Debajo: `paper-input-error` y `paper-input-char-counter`.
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
      border-bottom: 2px solid var(--paper-input-container-focus-color, var(--primary-color, light-dark(#3f51b5, #9fa8da)));
      transform-origin: center center;
      transform: scale3d(0, 1, 1);
    }

    .underline.is-highlighted .focused-line {
      transform: none;
      transition: transform 0.25s;
    }

    .underline.is-invalid .focused-line {
      border-color: var(--paper-input-container-invalid-color, var(--error-color, light-dark(#dd2c00, #ff8a65)));
      transform: none;
      transition: transform 0.25s;
    }

    .unfocused-line {
      position: absolute;
      inset: 0;
      border-bottom: 1px solid var(--paper-input-container-color, var(--secondary-text-color, light-dark(#737373, #bcbcbc)));
    }

    :host([disabled]) .unfocused-line {
      border-bottom: 1px dashed;
      border-color: var(--paper-input-container-color, var(--secondary-text-color, light-dark(#737373, #bcbcbc)));
    }

    .input-wrapper {
      display: flex;
      align-items: center;
      position: relative;
    }

    /* La etiqueta hereda su color: puesto en ella por clase, Chromium no siempre lo
       cambia mientras la etiqueta se mueve, y se queda con el del foco. */
    .input-content {
      flex: 1 1 auto;
      position: relative;
      max-width: 100%;
      --_label: var(--paper-input-container-color, var(--secondary-text-color, light-dark(#737373, #bcbcbc)));
    }

    .input-content.label-is-highlighted {
      --_label: var(--paper-input-container-focus-color, var(--primary-color, light-dark(#3f51b5, #9fa8da)));
    }

    .input-content.is-invalid {
      --_label: var(--paper-input-container-invalid-color, var(--error-color, light-dark(#dd2c00, #ff8a65)));
    }

    .input-content ::slotted(label),
    .input-content ::slotted(.paper-input-label) {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      color: var(--_label);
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

    /* Si son varios y el campo es estrecho, ninguno baja a otro renglón. */
    .prefix,
    .suffix {
      white-space: nowrap;
    }

    .prefix ::slotted(*),
    .suffix ::slotted(*) {
      display: inline-block;
      white-space: normal;
      flex: none;
      ${paperFontSubhead}
    }

    /* Lo que sobra de un botón de icono, que es su zona de pulsación, no hace más
       alto el campo: sale por igual por arriba y por debajo del renglón. */
    .prefix ::slotted(paper-icon-button),
    .suffix ::slotted(paper-icon-button),
    .prefix ::slotted(paper-swatch-picker),
    .suffix ::slotted(paper-swatch-picker) {
      margin-block: -8px;
    }

    .prefix ::slotted(paper-menu-button),
    .suffix ::slotted(paper-menu-button) {
      margin-block: -16px;
    }

    .input-content ::slotted(input) {
      min-width: 0;
    }

    .input-content ::slotted(textarea) {
      resize: none;
    }

    .add-on-content {
      display: flex;
      position: relative;
    }

    .add-on-content.is-invalid ::slotted(*) {
      color: var(--paper-input-container-invalid-color, var(--error-color, light-dark(#dd2c00, #ff8a65)));
    }

    .add-on-content.is-highlighted ::slotted(*) {
      color: var(--paper-input-container-focus-color, var(--primary-color, light-dark(#3f51b5, #9fa8da)));
    }

    /*
     * Con borde: el texto queda a la misma altura que con subrayado. Arriba
     * quedan 16px para la etiqueta flotante (nada sin ella) y el campo mide
     * 48px (40px sin etiqueta flotante); prefijo y sufijo dan los márgenes,
     * para que sin ellos el texto quede a 12px del borde.
     */
    :host([outlined]) {
      padding-top: 0;
    }

    :host([outlined]) .floated-label-placeholder {
      height: 16px;
    }

    :host([outlined]) .underline {
      display: none;
    }

    :host([outlined]) .input-content {
      margin-block: 12px;
    }

    :host([outlined]) .no-label-float > .input-content {
      margin-block: 8px;
    }

    :host([outlined]) .prefix {
      padding-inline-start: 12px;
    }

    :host([outlined]) .suffix {
      padding-inline: 4px 8px;
    }

    :host([outlined]) .input-content.label-is-floating ::slotted(label),
    :host([outlined]) .input-content.label-is-floating ::slotted(.paper-input-label) {
      top: 12px;
      left: 12px;
      width: calc((100% - 24px) * 4 / 3);
      transform: translateY(-21px) scale(0.75);
    }

    :host([outlined]:dir(rtl)) .input-content.label-is-floating ::slotted(label),
    :host([outlined]:dir(rtl)) .input-content.label-is-floating ::slotted(.paper-input-label) {
      right: 12px;
      left: auto;
    }

    :host([outlined]) .add-on-content {
      margin-inline: 12px;
    }

    /* El borde pasa por la mitad de la leyenda, que le abre el hueco a la etiqueta. */
    .outline {
      position: absolute;
      inset: -9px 0 0;
      min-width: 0;
      margin: 0;
      padding: 0 7px;
      border: 1px solid var(--paper-input-container-color, var(--secondary-text-color, light-dark(#737373, #bcbcbc)));
      border-radius: 4px;
      text-align: inherit;
      pointer-events: none;
    }

    /* Sin leyenda no hay hueco que abrir ni nada que sobresalga. */
    .outline.bare {
      top: 0;
    }

    .outline legend {
      max-width: 100%;
      padding: 0;
      overflow: hidden;
      visibility: hidden;
      ${paperFontSubhead}
      font-size: 12px;
      line-height: 18px;
      white-space: nowrap;
      transition: max-width 0.1s;
    }

    .outline legend span {
      padding: 0 4px;
    }

    .input-wrapper:not(.floating) .outline legend {
      max-width: 0.01px;
    }

    .input-wrapper.is-highlighted .outline {
      padding: 0 6px;
      border-width: 2px;
      border-color: var(--paper-input-container-focus-color, var(--primary-color, light-dark(#3f51b5, #9fa8da)));
    }

    .input-wrapper.is-invalid .outline {
      border-color: var(--paper-input-container-invalid-color, var(--error-color, light-dark(#dd2c00, #ff8a65)));
    }

    @media (prefers-reduced-motion: reduce) {
      .underline .focused-line,
      .underline.is-highlighted .focused-line,
      .underline.is-invalid .focused-line,
      .input-content ::slotted(label),
      .input-content ::slotted(.paper-input-label),
      .outline legend {
        transition: none;
      }
    }
  `;

  static override properties = {
    noLabelFloat: { type: Boolean, attribute: 'no-label-float' },
    alwaysFloatLabel: { type: Boolean, attribute: 'always-float-label' },
    attrForValue: { type: String, attribute: 'attr-for-value' },
    autoValidate: { type: Boolean, attribute: 'auto-validate' },
    invalid: { type: Boolean },
    outlined: { type: Boolean, reflect: true },
    _focused: { state: true },
    _hasContent: { state: true },
    _labelText: { state: true },
  };

  /** La etiqueta no sube al escribir: desaparece. */
  declare noLabelFloat: boolean;
  /** La etiqueta va siempre arriba. */
  declare alwaysFloatLabel: boolean;
  /** En qué atributo del control está lo escrito. Solo para controles propios. */
  declare attrForValue: string;
  /** Valida el control al escribir y al salir de él. */
  declare autoValidate: boolean;
  /** Con borde alrededor, en vez de la línea de abajo. */
  declare outlined: boolean;
  private declare _focused: boolean;
  private declare _hasContent: boolean;
  /** Texto de la etiqueta, que da la medida del hueco del borde. */
  private declare _labelText: string;

  private _invalid = false;
  private _sawFirstValue = false;
  private readonly _addons = new Set<PaperInputAddon>();
  private _label: HTMLElement | null = null;
  private _labelObserver: MutationObserver | undefined;

  constructor() {
    super();
    this.noLabelFloat = false;
    this.alwaysFloatLabel = false;
    this.attrForValue = 'bind-value';
    this.autoValidate = false;
    this.outlined = false;
    this._focused = false;
    this._hasContent = false;
    this._labelText = '';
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

  /** El control no vale: todo en rojo, y se ve el error. */
  get invalid(): boolean {
    return this._invalid;
  }

  set invalid(value: boolean) {
    if (value === this._invalid) return;
    this._invalid = value;
    this._updateAddons({ invalid: value });
  }

  /** El control tiene el foco. */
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
    const wrapper = [
      'input-wrapper',
      floating ? 'floating' : '',
      this.noLabelFloat ? 'no-label-float' : '',
      this.outlined ? state : '',
    ].join(' ');

    return html`
      <div class="floated-label-placeholder" aria-hidden="true" ?hidden=${this.noLabelFloat}>&nbsp;</div>
      <div class=${wrapper} part="input-wrapper">
        ${this.outlined ? this._renderOutline() : nothing}
        <span class="prefix"><slot name="prefix"></slot></span>
        <div class=${content} style=${floating ? 'position: static' : ''}>
          <slot name="label" @slotchange=${this._onLabelSlot}></slot>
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

  protected override willUpdate(changed: PropertyValues): void {
    if (changed.has('outlined')) this._watchLabel();
  }

  /** El borde, con una leyenda invisible del ancho de la etiqueta flotante. */
  private _renderOutline() {
    const notched = Boolean(this._labelText) && !this.noLabelFloat;
    return html`<fieldset class=${notched ? 'outline' : 'outline bare'} part="outline" aria-hidden="true">
      ${notched ? html`<legend><span>${this._labelText}</span></legend>` : nothing}
    </fieldset>`;
  }

  private _onLabelSlot(): void {
    if (this.outlined) this._watchLabel();
  }

  /** La etiqueta, también si la pasa el slot de quien lo envuelve. Se busca aquí: aún puede no estar dibujado. */
  private get _labelElement(): HTMLElement | null {
    const given = [...this.children].filter((one) => one.slot === 'label');
    const [first] = given.flatMap((one) => (one instanceof HTMLSlotElement ? one.assignedElements({ flatten: true }) : [one]));
    return (first as HTMLElement | undefined) ?? null;
  }

  /** Sigue el texto de la etiqueta mientras haya borde. */
  private _watchLabel(): void {
    const label = this.outlined ? this._labelElement : null;
    if (label !== this._label) {
      this._labelObserver?.disconnect();
      this._label = label;
      if (label) {
        this._labelObserver ??= new MutationObserver(() => this._readLabel());
        this._labelObserver.observe(label, {
          childList: true,
          characterData: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['hidden'],
        });
      }
    }
    this._readLabel();
  }

  private _readLabel(): void {
    const label = this._label;
    this._labelText = label && !label.hidden ? (label.textContent ?? '').trim() : '';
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
    // El `<input>` de dentro no es de aquí: el aspecto se lo pasa su envoltorio.
    if (control.localName === 'iron-input') control.toggleAttribute('plain', true);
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
