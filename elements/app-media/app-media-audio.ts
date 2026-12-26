/**
 * `app-media-audio` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/app-media` 3.x.
 * Valores originales: Copyright (c) 2017 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { ElementLink, notify } from '../iron-behaviors/element-link.js';

/**
 * Pasa el sonido de un `MediaStream` (un micrófono) o de un `<audio>`/`<video>`
 * por un `AnalyserNode` (`analyser`, `fftSize` 2048), para dibujarlo con
 * `app-media-waveform`.
 *
 *     <app-media-stream id="micro" audio active></app-media-stream>
 *     <app-media-audio id="sonido" from="micro"></app-media-audio>
 *     <app-media-waveform from="sonido" active></app-media-waveform>
 *
 * Añadido propio: `from="id"` toma `source` del `stream` de un
 * `app-media-stream`. El `AudioContext` se crea con la primera fuente (el
 * original lo creaba siempre), es el mismo para toda la página y se reanuda al
 * cambiarla. Un `<audio>` se sigue oyendo. No se ve.
 *
 * Eventos: `context-changed` (ya hay contexto; no burbujea), `analyser-changed`
 * (ya hay analizador; no burbujea), `source-node-changed` (otra fuente; no
 * burbujea).
 */
export class AppMediaAudio extends LitElement {
  static override styles = css`
    :host {
      display: none !important;
    }
  `;

  static override properties: PropertyDeclarations = {
    source: { attribute: false },
    from: { type: String },
  };

  /** Lo que se escucha: un `MediaStream`, un `<audio>` o un `<video>`. */
  declare source: MediaStream | HTMLMediaElement | null;
  /** El `id` del `app-media-stream` del que toma `source`. */
  declare from: string | null | undefined;

  private _context: AudioContext | undefined;
  private _analyser: AnalyserNode | undefined;
  private _sourceNode: AudioNode | undefined;
  private readonly _link = new ElementLink(this, (value) => (this.source = (value as MediaStream) ?? null));
  /** Uno para toda la página: un `<audio>` no puede sonar en dos. */
  private static _shared: AudioContext | undefined;
  /** Un `<audio>`/`<video>` solo admite un nodo en toda su vida. */
  private static readonly _elementNodes = new WeakMap<HTMLMediaElement, MediaElementAudioSourceNode>();

  constructor() {
    super();
    this.source = null;
  }

  /** El `AudioContext`, uno para toda la página, o `undefined` si aún no hubo fuente. */
  get context(): AudioContext | undefined {
    return this._context;
  }

  /** El `AnalyserNode` por el que pasa el sonido. */
  get analyser(): AnalyserNode | undefined {
    return this._analyser;
  }

  /** El nodo de la fuente de ahora. */
  get sourceNode(): AudioNode | undefined {
    return this._sourceNode;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._connectLink();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._link.disconnect();
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('from')) this._connectLink();
    if (changed.has('source')) this._sourceChanged();
  }

  override render() {
    return nothing;
  }

  private _connectLink(): void {
    if (this._link.connect(this.from, null, () => 'stream')) this.source = (this._link.value as MediaStream) ?? null;
  }

  private _ensureContext(): void {
    if (this._context) return;
    this._context = AppMediaAudio._shared ??= new AudioContext();
    notify(this, 'context-changed', this._context);
    this._analyser = this._context.createAnalyser();
    this._analyser.fftSize = 2048;
    notify(this, 'analyser-changed', this._analyser);
  }

  /** Al darle un nodo, el `<audio>` deja de sonar solo: hay que llevarlo a los altavoces (el original lo dejaba mudo). */
  private static _nodeOf(source: HTMLMediaElement, context: AudioContext): MediaElementAudioSourceNode {
    let node = AppMediaAudio._elementNodes.get(source);
    if (!node) {
      node = context.createMediaElementSource(source);
      node.connect(context.destination);
      AppMediaAudio._elementNodes.set(source, node);
      // El navegador no deja sonar hasta que la persona hace algo, como darle a reproducir.
      source.addEventListener('play', () => void context.resume().catch(() => {}));
    }
    return node;
  }

  private _sourceChanged(): void {
    const source = this.source;
    if (source) this._ensureContext();
    const context = this._context;
    const analyser = this._analyser;
    let node: AudioNode | undefined;
    if (context && analyser && source) {
      if (source instanceof MediaStream) {
        if (!source.getAudioTracks().length) console.warn('app-media-audio: el flujo no tiene sonido.');
        else node = context.createMediaStreamSource(source);
      } else {
        node = AppMediaAudio._nodeOf(source, context);
      }
      void context.resume().catch(() => {});
    }
    if (node === this._sourceNode) return;
    if (this._sourceNode && analyser) this._sourceNode.disconnect(analyser);
    this._sourceNode = node;
    if (node && analyser) node.connect(analyser);
    notify(this, 'source-node-changed', node);
  }
}

customElements.define('app-media-audio', AppMediaAudio);

declare global {
  interface HTMLElementTagNameMap {
    'app-media-audio': AppMediaAudio;
  }
}
