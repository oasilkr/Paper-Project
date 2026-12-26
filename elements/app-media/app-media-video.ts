/**
 * `app-media-video` sobre Lit.
 *
 * Comportamiento y valores visuales tomados de `@polymer/app-media` 3.x.
 * Valores originales: Copyright (c) 2017 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { ElementLink, notify } from '../iron-behaviors/element-link.js';
import { IronResizableMixin, type IronResizable } from '../iron-resizable-behavior/iron-resizable-behavior.js';

/** Lo que se puede ver: una cámara, una grabación o una dirección. */
export type MediaSource = MediaStream | Blob | string | null;

/** Un recuadro, en píxeles. */
export interface MediaRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

/**
 * Muestra un vídeo que llena el elemento, recortando lo que sobra (o entero,
 * con `contain`). `source` es un `MediaStream` (una cámara), un `Blob` (una
 * grabación) o una dirección.
 *
 *     <app-media-stream id="flujo" video active></app-media-stream>
 *     <app-media-video from="flujo" autoplay muted mirror></app-media-video>
 *
 * `mirror` lo voltea en horizontal (para verse en la cámara frontal).
 * `muted`, `autoplay` y `loop` son los del vídeo. `play()` y `pause()`.
 *
 * Añadido propio: `from="id"` toma `source` del `stream` de un
 * `app-media-stream` o del `data` de un `app-media-recorder`.
 *
 * Eventos: `source-changed` (otra fuente; no burbujea), `source-rect-changed`
 * (se ve otra parte del vídeo; no burbujea), `viewport-rect-changed` (el elemento
 * cambió de medida; no burbujea).
 * Variables: `--app-media-video-background` (el fondo, negro).
 * Partes: `video` (el vídeo).
 */
export class AppMediaVideo extends IronResizableMixin(LitElement) implements IronResizable {
  static override styles = css`
    :host {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-wrap: nowrap;
      width: 100%;
      height: 100%;
      background: var(--app-media-video-background, #000);
      overflow: hidden;
      /* El ancho natural del vídeo no ensancha la caja que lo contiene (no estaba en el original). */
      contain: inline-size;
    }

    video {
      flex: 0 0 auto;
      transform-origin: center center;
      position: relative;
      will-change: transform;
    }
  `;

  static override properties: PropertyDeclarations = {
    source: { attribute: false, noAccessor: true },
    contain: { type: Boolean },
    mirror: { type: Boolean },
    muted: { type: Boolean },
    autoplay: { type: Boolean },
    loop: { type: Boolean },
    from: { type: String },
  };

  /** Se ve entero, con franjas a los lados si hacen falta. */
  declare contain: boolean;
  /** Volteado, como en un espejo. */
  declare mirror: boolean;
  /** Sin sonido. */
  declare muted: boolean;
  /** Empieza solo. Con sonido, el navegador puede impedirlo. */
  declare autoplay: boolean;
  /** Al acabar, vuelve a empezar. */
  declare loop: boolean;
  /** El `id` de un `app-media-stream` o de un `app-media-recorder`. */
  declare from: string | null | undefined;

  private _source: MediaSource = null;
  private _sourceRect: MediaRect = { top: 0, left: 0, width: 0, height: 0 };
  private _viewportRect: DOMRect | undefined;
  private _metricsFrame = 0;
  private readonly _video = document.createElement('video');
  private readonly _link = new ElementLink(this, (value) => (this.source = (value as MediaSource) ?? null));

  constructor() {
    super();
    this.contain = false;
    this.mirror = false;
    this.muted = false;
    this.autoplay = false;
    this.loop = false;
    this._video.id = 'videoElement';
    this._video.part.add('video');
    this._video.setAttribute('playsinline', '');
    this._video.setAttribute('webkit-playsinline', '');
    this._video.addEventListener('loadedmetadata', () => this._updateMetrics());
    this.addEventListener('iron-resize', () => this._updateMetrics());
  }

  /** Lo que se ve: un `MediaStream`, un `Blob` o una dirección. */
  get source(): MediaSource {
    return this._source;
  }

  set source(value: MediaSource) {
    if (value === this._source) return;
    this._source = value ?? null;
    notify(this, 'source-changed', this._source);
    this._sourceChanged();
  }

  /** El `<video>` de dentro. */
  get videoElement(): HTMLVideoElement {
    return this._video;
  }

  /** La parte del vídeo que se ve, en píxeles del vídeo. */
  get sourceRect(): MediaRect {
    return this._sourceRect;
  }

  /** El sitio que ocupa el elemento en la ventana. */
  get viewportRect(): DOMRect | undefined {
    return this._viewportRect;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._connectLink();
    this._updateMetrics();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._link.disconnect();
    cancelAnimationFrame(this._metricsFrame);
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('from')) this._connectLink();
    // Propiedades: el atributo `muted` solo vale al crear el vídeo.
    this._video.muted = this.muted;
    this._video.defaultMuted = this.muted;
    this._video.autoplay = this.autoplay;
    this._video.loop = this.loop;
    if (changed.has('contain') || changed.has('mirror')) this._updateMetrics();
  }

  override render() {
    return html`${this._video}`;
  }

  /** Reproduce. La promesa falla si el navegador no lo deja. */
  play(): Promise<void> {
    return this._video.play();
  }

  /** Lo detiene donde está. */
  pause(): void {
    this._video.pause();
  }

  private _connectLink(): void {
    const guess = (element: HTMLElement) => (element.localName === 'app-media-recorder' ? 'data' : 'stream');
    if (this._link.connect(this.from, null, guess)) this.source = (this._link.value as MediaSource) ?? null;
  }

  private _sourceChanged(): void {
    const video = this._video;
    const oldSrc = video.src;
    const wasPlaying = !video.paused;
    const source = this._source;
    if (typeof source === 'string') {
      video.srcObject = null;
      video.src = source;
    } else if (source instanceof Blob) {
      video.srcObject = null;
      video.src = URL.createObjectURL(source);
    } else {
      video.removeAttribute('src');
      video.srcObject = source;
    }
    if (oldSrc.startsWith('blob:')) URL.revokeObjectURL(oldSrc);
    if (!source) video.load();
    if (wasPlaying && video.paused && source) void this.play().catch(() => {});
  }

  private _updateMetrics(): void {
    cancelAnimationFrame(this._metricsFrame);
    this._metricsFrame = requestAnimationFrame(() => {
      const video = this._video;
      const { videoWidth, videoHeight } = video;
      if (!videoWidth || !videoHeight) {
        video.style.visibility = 'hidden';
        return;
      }
      video.style.visibility = '';
      video.style.transform = '';
      const videoRect = video.getBoundingClientRect();
      const selfRect = this.getBoundingClientRect();
      if (!videoRect.width || !selfRect.width || !selfRect.height) return;
      const selfRatio = selfRect.width / selfRect.height;
      const videoRatio = videoWidth / videoHeight;
      const scaleByHeight = this.contain ? videoRatio < selfRatio : videoRatio > selfRatio;
      const sourceScale = videoWidth / videoRect.width;
      const videoScale = scaleByHeight ? selfRect.height / videoRect.height : selfRect.width / videoRect.width;
      this._viewportRect = selfRect;
      notify(this, 'viewport-rect-changed', selfRect);
      const width = selfRect.width / videoScale;
      const height = selfRect.height / videoScale;
      this._sourceRect = {
        left: ((videoRect.width - width) * sourceScale) / 2,
        top: ((videoRect.height - height) * sourceScale) / 2,
        width: width * sourceScale,
        height: height * sourceScale,
      };
      notify(this, 'source-rect-changed', this._sourceRect);
      video.style.transform = `scale(${this.mirror ? -videoScale : videoScale}, ${videoScale})`;
    });
  }
}

customElements.define('app-media-video', AppMediaVideo);

declare global {
  interface HTMLElementTagNameMap {
    'app-media-video': AppMediaVideo;
  }
}
