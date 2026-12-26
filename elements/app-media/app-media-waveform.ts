/**
 * `app-media-waveform` sobre Lit.
 *
 * Comportamiento y valores visuales tomados de `@polymer/app-media` 3.x.
 * Valores originales: Copyright (c) 2017 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { ElementLink } from '../iron-behaviors/element-link.js';
import { IronResizableMixin, type IronResizable } from '../iron-resizable-behavior/iron-resizable-behavior.js';

/**
 * Dibuja la onda del sonido que pasa por un `AnalyserNode`, en cada fotograma
 * mientras está `active`.
 *
 *     <app-media-waveform from="sonido" active></app-media-waveform>
 *
 * Añadido propio: `from="id"` toma `analyser` de un `app-media-audio`.
 *
 * Alto mínimo 32px.
 *
 * Variables: `--app-media-waveform-background-color` (el fondo, #EF2D5E),
 * `--app-media-waveform-foreground-color` (la onda, blanca),
 * `--app-media-waveform-stroke-width` (su grosor, 2px).
 * Partes: `path` (la onda).
 */
export class AppMediaWaveform extends IronResizableMixin(LitElement) implements IronResizable {
  static override styles = css`
    :host {
      display: block;
      position: relative;
      min-height: 32px;
      background-color: var(--app-media-waveform-background-color, #ef2d5e);
    }

    svg {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
    }

    path {
      stroke-width: var(--app-media-waveform-stroke-width, 2px);
      stroke: var(--app-media-waveform-foreground-color, rgba(255, 255, 255, 0.85));
      fill: transparent;
    }
  `;

  static override properties: PropertyDeclarations = {
    active: { type: Boolean, reflect: true },
    analyser: { attribute: false },
    from: { type: String },
  };

  /** Se mueve con el sonido. Sin él, se queda como está. */
  declare active: boolean;
  /** De dónde toma el sonido. */
  declare analyser: AnalyserNode | null;
  /** El `id` del `app-media-audio` del que toma `analyser`. */
  declare from: string | null | undefined;

  private _data = new Uint8Array(0);
  private _frame = 0;
  private _rect: DOMRect | undefined;
  private readonly _link = new ElementLink(this, (value) => (this.analyser = (value as AnalyserNode) ?? null));

  constructor() {
    super();
    this.active = false;
    this.analyser = null;
    this.addEventListener('iron-resize', () => (this._rect = this.getBoundingClientRect()));
  }

  /** Tamaño del búfer: `frequencyBinCount` del analizador. */
  get bufferLength(): number {
    return this.analyser?.frequencyBinCount ?? 0;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._connectLink();
    this._rect = this.getBoundingClientRect();
    if (this.hasUpdated && this.active) this.draw();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._link.disconnect();
    cancelAnimationFrame(this._frame);
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('from')) this._connectLink();
    if (changed.has('analyser')) this._data = new Uint8Array(this.bufferLength);
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('active')) {
      cancelAnimationFrame(this._frame);
      if (this.active) this.draw();
    }
  }

  override render() {
    return html`<svg id="svg"><path id="path" part="path"></path></svg>`;
  }

  /** Dibuja un fotograma y pide el siguiente, mientras está activo. */
  draw(): void {
    if (!this.active || !this.isConnected) return;
    const path = this.renderRoot.querySelector('path');
    const rect = this._rect;
    if (path && rect && this.analyser && rect.width) {
      const length = this.bufferLength;
      const middle = rect.height / 2;
      this.analyser.getByteTimeDomainData(this._data);
      const points = [`M0,${middle}`];
      for (let i = 0; i < length; i++) {
        points.push(`L${Math.round((i / length) * rect.width)},${Math.round((this._data[i]! / 128) * middle)}`);
      }
      path.setAttribute('d', points.join(' '));
    }
    this._frame = requestAnimationFrame(() => this.draw());
  }

  private _connectLink(): void {
    if (this._link.connect(this.from, null, () => 'analyser')) this.analyser = (this._link.value as AnalyserNode) ?? null;
  }
}

customElements.define('app-media-waveform', AppMediaWaveform);

declare global {
  interface HTMLElementTagNameMap {
    'app-media-waveform': AppMediaWaveform;
  }
}
