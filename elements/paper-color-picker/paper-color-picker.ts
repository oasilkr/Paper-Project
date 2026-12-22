/**
 * `paper-color-picker`: un selector de color con degradado, tono, transparencia
 * y campo hexadecimal.
 *
 * Propio de Paper (Polymer no tiene selector de color). `paper-swatch-picker`
 * elige entre colores ya hechos; este deja elegir cualquiera. El
 * funcionamiento es el de los selectores de color corrientes (saturación y
 * brillo en un área, tono en una franja); el aspecto es el de Paper.
 */
import { css, html, LitElement, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { IronControlState } from '../iron-behaviors/iron-control-state.js';
import { IronFormFieldMixin } from '../iron-behaviors/iron-form-field.js';
import '../paper-input/paper-input.js';
import type { PaperInput } from '../paper-input/paper-input.js';
import '../paper-slider/paper-slider.js';
import type { PaperSlider } from '../paper-slider/paper-slider.js';
import { paperFontCommonBase } from '../paper-styles/typography.js';

export interface Hsva {
  /** 0 a 360 */
  h: number;
  /** 0 a 1 */
  s: number;
  v: number;
  a: number;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const hex2 = (n: number) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0');

/** Lee `#rgb`, `#rrggbb` o `#rrggbbaa` (con o sin `#`); `null` si no es un color. */
export function parseColorHex(text: string | null | undefined): Hsva | null {
  let hex = (text ?? '').trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{3,4}$/.test(hex)) hex = [...hex].map((c) => c + c).join('');
  if (!/^([0-9a-f]{6}|[0-9a-f]{8})$/.test(hex)) return null;
  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;
  const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
  const max = Math.max(r, g, b);
  const delta = max - Math.min(r, g, b);
  let h = 0;
  if (delta) {
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
    h = (h * 60 + 360) % 360;
  }
  return { h, s: max === 0 ? 0 : delta / max, v: max, a };
}

/** El color como `#rrggbb`, o `#rrggbbaa` si no es del todo opaco. */
export function colorToHex({ h, s, v, a }: Hsva): string {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  const base = `#${hex2(f(5) * 255)}${hex2(f(3) * 255)}${hex2(f(1) * 255)}`;
  return a < 1 ? base + hex2(a * 255) : base;
}

/**
 * ```html
 * <paper-color-picker value="#3f51b5" alpha></paper-color-picker>
 * ```
 *
 * - `value`: el color, `#rrggbb` (con `alpha`, y si no es opaco, `#rrggbbaa`).
 *   También acepta `#rgb`. Uno que no sea un color se ignora.
 * - `alpha`: añade la franja de transparencia.
 * - `disabled` y `name`: en un `<form>` envía el color y vuelve al inicial al
 *   restablecer.
 * - Avisos: `value-changed` mientras se arrastra y `change` al soltar o al
 *   escribir el hexadecimal.
 * - Teclado en el área: las flechas mueven la saturación y el brillo de uno en
 *   uno por ciento (con Mayúsculas, de diez en diez).
 * - `area-label`, `hue-label`, `alpha-label`, `hex-label`: los nombres, para
 *   otro idioma.
 * - El contenido propio (por ejemplo un `paper-swatch-picker`) va debajo.
 *
 * Variables: `--paper-color-picker-area-height` (150px),
 * `--paper-color-picker-width` (280px). Partes: `area`, `thumb`, `hue`,
 * `alpha`, `hex`, `preview`.
 */
export class PaperColorPicker extends IronFormFieldMixin(LitElement) {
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
        color: var(--primary-text-color, #212121);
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

      #area:focus-visible {
        box-shadow: 0 0 0 2px var(--primary-color, #3f51b5);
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

      paper-slider {
        width: 100%;
        margin: 4px 0 0;
        --paper-slider-height: 12px;
        --paper-slider-container-color: transparent;
        --paper-slider-active-color: transparent;
      }

      paper-slider#hue {
        --paper-slider-knob-color: hsl(var(--_hue, 0), 100%, 50%);
      }

      paper-slider#hue::part(bar) {
        background-image: linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00);
        background-clip: content-box;
        border-radius: 6px;
      }

      paper-slider#alpha::part(bar) {
        background-image:
          linear-gradient(to right, transparent, var(--_opaque, #000)),
          conic-gradient(#ccc 25%, #fff 0 50%, #ccc 0 75%, #fff 0);
        background-size:
          100% 100%,
          12px 12px;
        background-clip: content-box;
        border-radius: 6px;
      }

      :host(:disabled) :is(#area, #preview),
      :host(:disabled) paper-slider::part(bar) {
        opacity: 0.33;
      }

      :host(:disabled) paper-slider {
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
        #preview,
        paper-slider::part(bar) {
          forced-color-adjust: none;
        }

        #area:focus-visible {
          outline: 2px solid Highlight;
          outline-offset: 2px;
        }

        paper-slider {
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
    areaLabel: { type: String, attribute: 'area-label' },
    hueLabel: { type: String, attribute: 'hue-label' },
    alphaLabel: { type: String, attribute: 'alpha-label' },
    hexLabel: { type: String, attribute: 'hex-label' },
    _hsva: { state: true },
  };

  declare alpha: boolean;
  declare disabled: boolean;
  declare name: string | undefined;
  declare areaLabel: string;
  declare hueLabel: string;
  declare alphaLabel: string;
  declare hexLabel: string;
  declare _hsva: Hsva;

  private _value = '#3f51b5';
  private _default: string | undefined;
  private _dragging = false;
  private readonly _control = new IronControlState(this);

  constructor() {
    super();
    this.alpha = false;
    this.disabled = false;
    this.areaLabel = 'Saturación y brillo';
    this.hueLabel = 'Tono';
    this.alphaLabel = 'Transparencia';
    this.hexLabel = 'Hexadecimal';
    this._hsva = parseColorHex(this._value)!;
  }

  get value(): string {
    return this._value;
  }

  set value(value: string) {
    const old = this._value;
    this._value = value;
    this._syncForm();
    this.requestUpdate('value', old);
  }

  /** El color como `#rrggbb`/`#rrggbbaa`, redondeado. */
  get hex(): string {
    return colorToHex(this.alpha ? this._hsva : { ...this._hsva, a: 1 });
  }

  override focus(options?: FocusOptions): void {
    this._area?.focus(options);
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

  /** Envía el color; uno que no lo sea se va a ignorar, así que envía el de ahora. */
  override _syncForm(): void {
    const { a, ...solid } = parseColorHex(this.value) ?? this._hsva;
    this._internals.setFormValue(colorToHex({ ...solid, a: this.alpha ? a : 1 }));
    this._setValidity(null, '', this._area);
  }

  private get _area(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('#area') ?? null;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('value')) {
      const parsed = parseColorHex(this.value);
      if (!parsed) {
        // Lo que no es un color se ignora: se vuelve al anterior.
        this.value = colorToHex(this._hsva);
      } else if (colorToHex(this._hsva) !== colorToHex(parsed)) {
        // Sin perder el tono de un gris o un negro.
        this._hsva = parsed.s === 0 || parsed.v === 0 ? { ...parsed, h: this._hsva.h } : parsed;
      }
    }
  }

  protected override updated(changed: PropertyValues): void {
    if (changed.has('disabled') || changed.has('_formDisabled')) {
      this._control.applyDisabled(this._isDisabled);
      if (this._isDisabled) this._dragging = false;
    }
    this._syncForm();
  }

  override render() {
    const { h, s, v, a } = this._hsva;
    const hex = this.hex;
    const opaque = colorToHex({ h, s, v, a: 1 });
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
        @pointermove=${this._onAreaMove}
        @pointerup=${this._onAreaUp}
        @pointercancel=${this._onAreaUp}
        @keydown=${this._onAreaKey}
      >
        <div id="thumb" part="thumb" style="left: ${s * 100}%; top: ${(1 - v) * 100}%"></div>
      </div>
      <paper-slider
        id="hue"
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
            part="alpha"
            style="--_opaque: ${opaque}"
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
        : nothing}
      <div class="row">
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
      </div>
      <div ?inert=${this._isDisabled}><slot></slot></div>`;
  }

  /* ---------- cambios ---------- */

  private _set(next: Partial<Hsva>, final = false): void {
    this._hsva = { ...this._hsva, ...next };
    const hex = this.hex;
    if (this.value !== hex) {
      this.value = hex;
      this.dispatchEvent(new CustomEvent('value-changed', { detail: { value: hex }, bubbles: true, composed: true }));
    }
    if (final) this._commit();
  }

  private readonly _commit = (): void => {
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
    event.stopPropagation();
    const field = event.currentTarget as PaperInput;
    const parsed = parseColorHex(String(field.value));
    if (!parsed) {
      field.value = this.hex;
      return;
    }
    this._hsva = parsed.s === 0 || parsed.v === 0 ? { ...parsed, h: this._hsva.h } : parsed;
    if (!this.alpha) this._hsva = { ...this._hsva, a: 1 };
    this._set({}, true);
  }

  /* ---------- el área ---------- */

  private _fromPointer(event: PointerEvent): void {
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this._set({
      s: clamp((event.clientX - box.left) / box.width, 0, 1),
      v: 1 - clamp((event.clientY - box.top) / box.height, 0, 1),
    });
  }

  private _onAreaDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    this._dragging = true;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    (event.currentTarget as HTMLElement).focus();
    this._fromPointer(event);
    event.preventDefault();
  }

  private _onAreaMove(event: PointerEvent): void {
    if (this._dragging) this._fromPointer(event);
  }

  private _onAreaUp(): void {
    if (!this._dragging) return;
    this._dragging = false;
    this._commit();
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
