/**
 * `paper-color-picker`: un selector de color con degradado o rueda, tono,
 * transparencia y campo hexadecimal.
 *
 * Propio de Paper (Polymer no tiene selector de color). `paper-swatch-picker`
 * elige entre colores ya hechos y monta este para elegir cualquiera. El
 * funcionamiento es el de los selectores de color corrientes (saturación y
 * brillo en un área y tono en una franja, o tono y saturación en una rueda); el
 * aspecto es el de Paper.
 */
import { css, html, LitElement, nothing, type PropertyDeclarations, type PropertyValues, type TemplateResult } from 'lit';
import { followPointer, holdPointer } from '../iron-behaviors/composition.js';
import { IronControlState } from '../iron-behaviors/iron-control-state.js';
import { IronFormFieldMixin, type IronFormField } from '../iron-behaviors/iron-form-field.js';
import '../paper-input/paper-input.js';
import type { PaperInput } from '../paper-input/paper-input.js';
import '../paper-slider/paper-slider.js';
import type { PaperSlider } from '../paper-slider/paper-slider.js';
import { paperFontCommonBase } from '../paper-styles/typography.js';
import { colorToHex, hsvToRgb, parseColorHex, parseHsva, rgbToHsv, type Hsva } from './color-utils.js';

export { colorToHex, parseColorHex, type Hsva } from './color-utils.js';

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

const stop = (event: Event) => event.stopPropagation();

/** Lo que se usa de un `paper-swatch-picker` puesto dentro. */
type Palette = HTMLElement & { color?: string | null };
const PALETTE = 'paper-swatch-picker';

/**
 * `next`, con lo que su color no dice tomado de `last`: un gris no tiene tono y
 * un negro, además, tampoco saturación.
 */
const recall = (next: Hsva, last: Hsva): Hsva => ({
  ...next,
  h: next.s && next.v ? next.h : last.h,
  s: next.v ? next.s : last.s,
});

/**
 * ```html
 * <paper-color-picker value="#3f51b5" alpha></paper-color-picker>
 * ```
 *
 * - `value`: el color, `#rrggbb` (con `alpha`, y si no es opaco, `#rrggbbaa`).
 *   Acepta cualquier color CSS. Lo que no sea un color se ignora.
 * - `alpha`: añade la transparencia.
 * - `color-wheel`: en lugar del área y las franjas, la rueda de tono y
 *   saturación, y un canal con su número para el rojo, el verde, el azul, el
 *   brillo y, con `alpha`, la opacidad.
 * - `no-hex`: sin la muestra ni el campo hexadecimal, para quien ya los tenga.
 * - `name`: el nombre con el que envía el color en un `<form>`, donde vuelve al
 *   inicial al restablecer.
 * - `disabled`: deshabilita todos los controles, y lo de dentro.
 * - Teclado en el área: las flechas mueven la saturación y el brillo de uno en
 *   uno por ciento (con Mayúsculas, de diez en diez). En la rueda, las laterales
 *   mueven el tono de cinco en cinco grados, y las otras dos, la saturación de
 *   cinco en cinco por ciento.
 * - Un `paper-swatch-picker` dentro es su paleta: elegir en ella cambia el color,
 *   y ella marca el de aquí.
 * - Los nombres de cada control, para otro idioma, son atributos acabados en
 *   `-label`.
 *
 * Eventos: `value-changed` (cambió el color, también mientras se arrastra) y
 * `change` (el usuario dejó otro color: al soltar, con una tecla o al escribir
 * el hexadecimal).
 *
 * Variables: `--paper-color-picker-area-height` (el alto del área y de la rueda)
 * y `--paper-color-picker-width` (el ancho del selector).
 *
 * Partes: `area` (la saturación y el brillo), `wheel` (la rueda), `thumb` (el
 * punto elegido en el área o en la rueda), `hue` (la franja del tono), `alpha`
 * (la franja de la transparencia), `channel` (el deslizador de cada canal), `hex`
 * (el campo hexadecimal) y `preview` (la muestra del color).
 *
 * @slot - Va debajo de los controles; por ejemplo, un `paper-swatch-picker`.
 */
export class PaperColorPicker extends IronFormFieldMixin(LitElement) implements IronFormField {
  /** Arrastrar dentro de él es suyo. */
  static readonly keepsOwnDrag: boolean = true;
  static readonly keepsOwnChoices: boolean = true;

  static override styles = [
    paperFontCommonBase,
    css`
      :host {
        display: block;
        box-sizing: border-box;
        width: var(--paper-color-picker-width, 280px);
        max-width: 100%;
        color: var(--primary-text-color, light-dark(#212121, #fff));
      }

      :host([hidden]) {
        display: none !important;
      }

      #area {
        position: relative;
        height: var(--paper-color-picker-area-height, 150px);
        border-radius: 4px;
        direction: ltr;
        touch-action: none;
        cursor: crosshair;
        background: hsl(var(--_hue, 0), 100%, 50%);
        outline: none;
      }

      #area::before,
      #area::after {
        content: '';
        position: absolute;
        inset: 0;
        border-radius: inherit;
      }

      #area::before {
        background: linear-gradient(to right, #fff, rgba(255, 255, 255, 0));
      }

      #area::after {
        background: linear-gradient(to top, #000, rgba(0, 0, 0, 0));
      }

      #wheel {
        position: relative;
        width: var(--paper-color-picker-area-height, 150px);
        max-width: 100%;
        aspect-ratio: 1;
        margin: 0 auto 8px;
        border-radius: 50%;
        touch-action: none;
        cursor: crosshair;
        background:
          radial-gradient(closest-side, #fff, rgba(255, 255, 255, 0)),
          conic-gradient(red, #ff0, #0f0, #0ff, #00f, #f0f, red);
        outline: none;
      }

      #area:focus-visible,
      #wheel:focus-visible {
        box-shadow: 0 0 0 2px var(--primary-color, light-dark(#3f51b5, #9fa8da));
      }

      #thumb {
        position: absolute;
        z-index: 1;
        width: 16px;
        height: 16px;
        margin: -8px 0 0 -8px;
        box-sizing: border-box;
        border: 2px solid #fff;
        border-radius: 50%;
        box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.4);
        pointer-events: none;
      }

      #wheel > #thumb {
        width: 12px;
        height: 12px;
        margin: -6px 0 0 -6px;
        border-color: #212121;
        box-shadow: 0 0 0 1px #fff;
      }

      /* El campo del deslizador es más alto que su fila: se aprietan. */
      .channel {
        display: flex;
        align-items: center;
        gap: 4px;
        height: 40px;
        font-size: 13px;
      }

      .channel > span {
        flex: none;
        width: 12px;
        color: var(--secondary-text-color, light-dark(#737373, #bcbcbc));
      }

      :host(:disabled) .channel > span {
        color: var(--disabled-text-color, light-dark(#9b9b9b, #8a8a8a));
      }

      .channel > paper-slider {
        flex: 1 1 auto;
        width: auto;
        min-width: 0;
      }

      .strip {
        width: 100%;
        margin: 4px 0 0;
        --paper-slider-height: 12px;
        --paper-slider-container-color: transparent;
        --paper-slider-active-color: transparent;
      }

      #hue {
        --paper-slider-knob-color: hsl(var(--_hue, 0), 100%, 50%);
      }

      #hue::part(bar) {
        background-image: linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00);
        background-clip: content-box;
        border-radius: 6px;
      }

      #alpha::part(bar) {
        background-image:
          linear-gradient(to right, transparent, var(--_opaque, #000)),
          conic-gradient(#ccc 25%, #fff 0 50%, #ccc 0 75%, #fff 0);
        background-size:
          100% 100%,
          12px 12px;
        background-clip: content-box;
        border-radius: 6px;
      }

      :host(:disabled) :is(#area, #wheel, #preview),
      :host(:disabled) .strip::part(bar) {
        opacity: 0.33;
      }

      :host(:disabled) .strip {
        --paper-slider-disabled-active-color: transparent;
      }

      .row {
        display: flex;
        align-items: flex-end;
        gap: 12px;
        margin-top: 4px;
      }

      #preview {
        flex: none;
        width: 40px;
        height: 40px;
        margin-bottom: 8px;
        border-radius: 50%;
        box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.2);
        background:
          linear-gradient(var(--_color, #000), var(--_color, #000)),
          conic-gradient(#ccc 25%, #fff 0 50%, #ccc 0 75%, #fff 0);
        background-size:
          100% 100%,
          10px 10px;
      }

      paper-input {
        flex: 1;
        min-width: 0;
      }

      ::slotted(*) {
        margin-top: 12px;
      }

      @media (forced-colors: active) {
        /* Aquí el color es lo que se enseña. */
        #area,
        #wheel,
        #preview,
        .strip::part(bar) {
          forced-color-adjust: none;
        }

        #area:focus-visible,
        #wheel:focus-visible {
          outline: 2px solid Highlight;
          outline-offset: 2px;
        }

        .strip {
          --_forced-track: transparent;
          --_forced-done: transparent;
        }
      }
    `,
  ];

  static override properties: PropertyDeclarations = {
    value: { type: String, reflect: true, noAccessor: true },
    alpha: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    name: { type: String, reflect: true },
    colorWheel: { type: Boolean, attribute: 'color-wheel', reflect: true },
    noHex: { type: Boolean, attribute: 'no-hex', reflect: true },
    areaLabel: { type: String, attribute: 'area-label' },
    hueLabel: { type: String, attribute: 'hue-label' },
    alphaLabel: { type: String, attribute: 'alpha-label' },
    hexLabel: { type: String, attribute: 'hex-label' },
    wheelLabel: { type: String, attribute: 'wheel-label' },
    wheelText: { type: String, attribute: 'wheel-text' },
    redLabel: { type: String, attribute: 'red-label' },
    greenLabel: { type: String, attribute: 'green-label' },
    blueLabel: { type: String, attribute: 'blue-label' },
    brightnessLabel: { type: String, attribute: 'brightness-label' },
    _hsva: { state: true },
  };

  declare alpha: boolean;
  declare disabled: boolean;
  declare name: string | undefined;
  declare colorWheel: boolean;
  declare noHex: boolean;
  /** El nombre del área. */
  declare areaLabel: string;
  /** El nombre de la franja del tono. */
  declare hueLabel: string;
  /** El nombre de la franja, o del canal, de la opacidad. */
  declare alphaLabel: string;
  /** El rótulo del campo hexadecimal. */
  declare hexLabel: string;
  /** El nombre de la rueda. */
  declare wheelLabel: string;
  /** Lo que se lee en la rueda, con `{hue}` y `{saturation}`. */
  declare wheelText: string;
  /** El nombre del canal rojo. */
  declare redLabel: string;
  /** El nombre del canal verde. */
  declare greenLabel: string;
  /** El nombre del canal azul. */
  declare blueLabel: string;
  /** El nombre del canal del brillo. */
  declare brightnessLabel: string;
  declare _hsva: Hsva;

  private _value = '#3f51b5';
  /** El color del último `change`, o el que puso la página. */
  private _settled = this._value;
  private _default: string | undefined;
  private _stopDrag: (() => void) | undefined;
  private readonly _control = new IronControlState(this);

  constructor() {
    super();
    this.alpha = false;
    this.disabled = false;
    this.colorWheel = false;
    this.noHex = false;
    this.areaLabel = 'Saturación y brillo';
    this.hueLabel = 'Tono';
    this.alphaLabel = 'Opacidad';
    this.hexLabel = 'Hexadecimal';
    this.wheelLabel = 'Tono y saturación';
    this.wheelText = 'Tono {hue}°, saturación {saturation} %';
    this.redLabel = 'Rojo';
    this.greenLabel = 'Verde';
    this.blueLabel = 'Azul';
    this.brightnessLabel = 'Brillo';
    this._hsva = parseColorHex(this._value)!;
    // Al pulsar su `<label>`.
    this.addEventListener('click', (event) => {
      if (event.composedPath()[0] === this) this.focus();
    });
  }

  get value(): string {
    return this._value;
  }

  set value(value: string) {
    const old = this._value;
    this._value = value;
    this._settled = value;
    this._syncForm();
    this.requestUpdate('value', old);
  }

  /** El color, siempre como `#rrggbb` (o `#rrggbbaa`), aunque `value` se escribiera de otra forma. */
  get hex(): string {
    return colorToHex(this.alpha ? this._hsva : { ...this._hsva, a: 1 });
  }

  override focus(options?: FocusOptions): void {
    this._area?.focus(options);
  }

  override _saveDefault(): void {
    this._default = this.value;
  }

  formResetCallback(): void {
    this.value = this._default!;
  }

  override connectedCallback(): void {
    if (!this.hasAttribute('role')) this.setAttribute('role', 'group');
    super.connectedCallback();
    this._default ??= this.value;
    this._syncForm();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._stopDrag?.();
  }

  /** Envía el color; uno que no lo sea se va a ignorar, así que envía el de ahora. */
  override _syncForm(): void {
    this._internals.setFormValue(this._hexOf(this.value));
    this._setValidity(null, '', this._area);
  }

  private _hexOf(value: string): string {
    const { a, ...solid } = parseHsva(value) ?? this._hsva;
    return colorToHex({ ...solid, a: this.alpha ? a : 1 });
  }

  /** El área o la rueda. */
  private get _area(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('#area, #wheel') ?? null;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('value')) {
      const parsed = parseHsva(this.value);
      if (!parsed) {
        // Lo que no es un color se ignora: se vuelve al anterior.
        this.value = colorToHex(this._hsva);
      } else if (colorToHex(this._hsva) !== colorToHex(parsed)) {
        // Recién creado no hay saturación que recordar: la que hay es la del color de serie.
        this._hsva = recall(parsed, this.hasUpdated ? this._hsva : { ...this._hsva, s: 0 });
      }
    }
  }

  protected override updated(changed: PropertyValues): void {
    if (changed.has('disabled') || changed.has('_formDisabled')) {
      this._control.applyDisabled(this._isDisabled);
      if (this._isDisabled) this._stopDrag?.();
    }
    this._syncForm();
    this._syncPalettes();
  }

  override render() {
    const hex = this.hex;
    return html`<div @change=${stop} @input=${stop} @value-change=${stop} @immediate-value-change=${stop}>
        ${this.colorWheel ? this._renderWheel() : this._renderArea()}
        ${this.noHex
          ? nothing
          : html`<div class="row">
              <div id="preview" part="preview" style="--_color: ${hex}"></div>
              <paper-input
                id="hexfield"
                part="hex"
                label=${this.hexLabel}
                allowed-pattern="[#0-9a-fA-F]"
                maxlength="9"
                .disabled=${this._isDisabled}
                .value=${hex}
                @change=${this._onHexChange}
              ></paper-input>
            </div>`}
      </div>
      <div ?inert=${this._isDisabled} @color-picker-selected=${this._onPalette} @change=${this._onPaletteChange}>
        <slot @slotchange=${this._syncPalettes}></slot>
      </div>`;
  }

  /** Saturación y brillo en el área; tono y transparencia, en franjas. */
  private _renderArea(): TemplateResult {
    const { h, s, v, a } = this._hsva;
    return html`<div
        id="area"
        part="area"
        style="--_hue: ${h}"
        tabindex=${this._isDisabled ? nothing : 0}
        role="slider"
        aria-disabled=${this._isDisabled ? 'true' : nothing}
        aria-label=${this.areaLabel}
        aria-valuemin="0"
        aria-valuemax="100"
        aria-valuenow=${Math.round(s * 100)}
        aria-valuetext="${Math.round(s * 100)} %, ${Math.round(v * 100)} %"
        @pointerdown=${this._onAreaDown}
        @keydown=${this._onAreaKey}
      >
        <div id="thumb" part="thumb" style="left: ${s * 100}%; top: ${(1 - v) * 100}%"></div>
      </div>
      <paper-slider
        id="hue"
        class="strip"
        part="hue"
        style="--_hue: ${h}"
        aria-label=${this.hueLabel}
        .disabled=${this._isDisabled}
        min="0"
        max="360"
        step="1"
        .value=${Math.round(h)}
        @immediate-value-change=${this._onHue}
        @value-change=${this._onHue}
        @change=${this._commit}
      ></paper-slider>
      ${this.alpha
        ? html`<paper-slider
            id="alpha"
            class="strip"
            part="alpha"
            style="--_opaque: ${colorToHex({ h, s, v, a: 1 })}"
            aria-label=${this.alphaLabel}
            .disabled=${this._isDisabled}
            min="0"
            max="100"
            step="1"
            .value=${Math.round(a * 100)}
            @immediate-value-change=${this._onAlpha}
            @value-change=${this._onAlpha}
            @change=${this._commit}
          ></paper-slider>`
        : nothing}`;
  }

  /** Tono y saturación en la rueda; lo demás, en canales con su número. */
  private _renderWheel(): TemplateResult {
    const { h, s, v, a } = this._hsva;
    const { r, g, b } = hsvToRgb(this._hsva);
    const angle = (h * Math.PI) / 180;
    const channels: Array<[id: string, label: string, value: number, max: number]> = [
      ['r', this.redLabel, r, 255],
      ['g', this.greenLabel, g, 255],
      ['b', this.blueLabel, b, 255],
      ['v', this.brightnessLabel, Math.round(v * 100), 100],
    ];
    if (this.alpha) channels.push(['a', this.alphaLabel, Math.round(a * 100), 100]);
    return html`<div
        id="wheel"
        part="wheel"
        tabindex=${this._isDisabled ? nothing : 0}
        role="slider"
        aria-disabled=${this._isDisabled ? 'true' : nothing}
        aria-label=${this.wheelLabel}
        aria-valuemin="0"
        aria-valuemax="360"
        aria-valuenow=${Math.round(h)}
        aria-valuetext=${this.wheelText.replace('{hue}', String(Math.round(h))).replace('{saturation}', String(Math.round(s * 100)))}
        @pointerdown=${this._onWheelDown}
        @keydown=${this._onWheelKey}
      >
        <div id="thumb" part="thumb" style="left: ${50 + Math.sin(angle) * s * 50}%; top: ${50 - Math.cos(angle) * s * 50}%"></div>
      </div>
      ${channels.map(
        ([id, label, value, max]) => html`<div class="channel">
          <span aria-hidden="true">${id.toUpperCase()}</span>
          <paper-slider
            editable
            part="channel"
            data-channel=${id}
            aria-label=${label}
            max=${max}
            .disabled=${this._isDisabled}
            .value=${value}
            @immediate-value-change=${this._onChannelMove}
            @change=${this._onChannelChange}
          ></paper-slider>
        </div>`,
      )}`;
  }

  /* ---------- cambios ---------- */

  private _set(next: Partial<Hsva>, final = false): void {
    this._hsva = { ...this._hsva, ...next };
    const hex = this.hex;
    if (this.value !== hex) {
      const settled = this._settled;
      this.value = hex;
      this._settled = settled;
      this.dispatchEvent(new CustomEvent('value-changed', { detail: { value: hex }, bubbles: true, composed: true }));
    }
    if (final) this._commit();
  }

  /** Avisa con `change`, si el color es otro. */
  private readonly _commit = (): void => {
    if (this._hexOf(this._settled) === this.hex) return;
    this._settled = this.value;
    this.dispatchEvent(new CustomEvent('change', { detail: { value: this.value }, bubbles: true, composed: true }));
  };

  /** El valor que lleva la franja: el de arrastre mientras se arrastra, si no el fijado. */
  private _sliderValue(event: Event): number | null {
    const slider = event.currentTarget as PaperSlider;
    const value = event.type === 'immediate-value-change' ? slider.immediateValue : slider.value;
    return typeof value === 'number' ? value : null;
  }

  private _onHue(event: Event): void {
    const value = this._sliderValue(event);
    // Si ya es lo que muestra (cambio hecho por código), no hay nada que hacer.
    if (value !== null && value !== Math.round(this._hsva.h)) this._set({ h: clamp(value, 0, 360) });
  }

  private _onAlpha(event: Event): void {
    const value = this._sliderValue(event);
    if (value !== null && value !== Math.round(this._hsva.a * 100)) this._set({ a: clamp(value, 0, 100) / 100 });
  }

  private _onHexChange(event: Event): void {
    const field = event.currentTarget as PaperInput;
    const parsed = parseColorHex(String(field.value));
    if (parsed) this._set(recall({ ...parsed, a: this.alpha ? parsed.a : 1 }, this._hsva), true);
    // Lo que no es un color, o está escrito de otra forma (`#f00`), se cambia por el de ahora.
    field.value = this.hex;
  }

  private _setChannel(slider: PaperSlider, value: number): void {
    const id = slider.dataset['channel']!;
    if (id === 'v' || id === 'a') this._set({ [id]: value / 100 });
    else {
      const color = { ...hsvToRgb(this._hsva), [id]: value };
      this._set(recall({ ...rgbToHsv(color), a: this._hsva.a }, this._hsva));
    }
  }

  private _onChannelMove(event: Event): void {
    const slider = event.currentTarget as PaperSlider;
    if (slider.dragging) this._setChannel(slider, slider.immediateValue);
  }

  private _onChannelChange(event: Event): void {
    const slider = event.currentTarget as PaperSlider;
    this._setChannel(slider, slider.value);
    this._commit();
  }

  /* ---------- la paleta de dentro ---------- */

  /** Las paletas de dentro marcan este color. Van sin transparencia: sus colores no la tienen. */
  private readonly _syncPalettes = (): void => {
    const solid = colorToHex({ ...this._hsva, a: 1 });
    for (const palette of this.querySelectorAll<Palette>(PALETTE)) {
      if (!customElements.get(PALETTE)) {
        void customElements.whenDefined(PALETTE).then(this._syncPalettes);
        return;
      }
      const own = parseHsva(palette.color);
      if (!own || colorToHex({ ...own, a: 1 }) !== solid) palette.color = solid;
    }
  };

  private _onPalette(event: Event): void {
    const color = (event.target as Element).localName === PALETTE && parseHsva((event.target as Palette).color);
    if (color) this._set(recall({ ...color, a: this.alpha ? color.a : 1 }, this._hsva), true);
  }

  /** El `change` es uno, el de este elemento. */
  private _onPaletteChange(event: Event): void {
    if ((event.target as Element).localName === PALETTE) event.stopPropagation();
  }

  /* ---------- el área y la rueda ---------- */

  /** Elige con `pick` desde que se pulsa hasta que se suelta; le da el punto, de 0 a 1. */
  private _drag(event: PointerEvent, pick: (x: number, y: number) => Partial<Hsva>): void {
    if (event.button !== 0 || this._isDisabled) return;
    const target = event.currentTarget as HTMLElement;
    const at = (one: PointerEvent) => {
      const box = target.getBoundingClientRect();
      this._set(pick((one.clientX - box.left) / box.width, (one.clientY - box.top) / box.height));
    };
    event.preventDefault();
    holdPointer(target, event.pointerId);
    target.focus();
    at(event);
    this._stopDrag?.();
    this._stopDrag = followPointer(event, at, this._commit);
  }

  private _onAreaDown(event: PointerEvent): void {
    this._drag(event, (x, y) => ({ s: clamp(x, 0, 1), v: 1 - clamp(y, 0, 1) }));
  }

  private _onWheelDown(event: PointerEvent): void {
    this._drag(event, (x, y) => ({
      h: ((Math.atan2(x - 0.5, 0.5 - y) * 180) / Math.PI + 360) % 360,
      s: Math.min(1, Math.hypot(x - 0.5, y - 0.5) * 2),
      // Con brillo cero todo es negro: elegir en la rueda lo repone.
      v: this._hsva.v || 1,
    }));
  }

  private _onWheelKey(event: KeyboardEvent): void {
    const moves: Record<string, [hue: number, saturation: number]> = {
      ArrowLeft: [-5, 0],
      ArrowRight: [5, 0],
      ArrowDown: [0, -0.05],
      ArrowUp: [0, 0.05],
    };
    const move = moves[event.key];
    if (!move || this._isDisabled) return;
    event.preventDefault();
    event.stopPropagation();
    const { h, s, v } = this._hsva;
    this._set({ h: (h + move[0] + 360) % 360, s: clamp(s + move[1], 0, 1), v: v || 1 }, true);
  }

  private _onAreaKey(event: KeyboardEvent): void {
    if (this._isDisabled) return;
    const step = event.shiftKey ? 0.1 : 0.01;
    const { s, v } = this._hsva;
    switch (event.key) {
      case 'ArrowLeft':
        this._set({ s: clamp(s - step, 0, 1) }, true);
        break;
      case 'ArrowRight':
        this._set({ s: clamp(s + step, 0, 1) }, true);
        break;
      case 'ArrowUp':
        this._set({ v: clamp(v + step, 0, 1) }, true);
        break;
      case 'ArrowDown':
        this._set({ v: clamp(v - step, 0, 1) }, true);
        break;
      default:
        return;
    }
    event.preventDefault();
    event.stopPropagation();
  }
}

if (!customElements.get('paper-color-picker')) customElements.define('paper-color-picker', PaperColorPicker);

declare global {
  interface HTMLElementTagNameMap {
    'paper-color-picker': PaperColorPicker;
  }
}
