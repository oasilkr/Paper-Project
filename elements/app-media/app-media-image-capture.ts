/**
 * `app-media-image-capture` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/app-media` 3.x.
 * Valores originales: Copyright (c) 2017 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { ElementLink, notify } from '../iron-behaviors/element-link.js';

/** Lo mínimo de la API Image Capture que se usa (aún no está en TypeScript). */
interface ImageCaptureLike {
  takePhoto(settings?: Record<string, unknown>): Promise<Blob>;
  grabFrame(): Promise<ImageBitmap>;
  getPhotoCapabilities(): Promise<Record<string, unknown>>;
}
type ImageCaptureConstructor = new (track: MediaStreamTrack) => ImageCaptureLike;

const NativeImageCapture = (globalThis as unknown as { ImageCapture?: ImageCaptureConstructor }).ImageCapture;

/** `true` si el navegador tiene la API Image Capture. Sin ella se copia el fotograma del vídeo. */
export const imageCaptureSupported = !!NativeImageCapture;

const TRACK_CONSTRAINT_NAMES = [
  'whiteBalanceMode',
  'colorTemperature',
  'exposureMode',
  'exposureCompensation',
  'iso',
  'focusMode',
  'pointsOfInterest',
  'brightness',
  'contrast',
  'saturation',
  'sharpness',
  'zoom',
  'torch',
] as const;
const PHOTO_SETTING_NAMES = ['fillLightMode', 'imageHeight', 'imageWidth'] as const;

/** Sin la API: copia el fotograma actual de la pista con un `<video>` oculto. */
class FrameCapture implements ImageCaptureLike {
  private readonly _video = document.createElement('video');
  private readonly _ready: Promise<void>;

  constructor(track: MediaStreamTrack) {
    this._video.muted = true;
    this._video.playsInline = true;
    this._video.srcObject = new MediaStream([track]);
    this._ready = new Promise((resolve) => {
      this._video.addEventListener('loadeddata', () => resolve(), { once: true });
      void this._video.play().catch(() => resolve());
    });
  }

  private async _canvas(): Promise<HTMLCanvasElement> {
    await this._ready;
    const canvas = document.createElement('canvas');
    canvas.width = this._video.videoWidth;
    canvas.height = this._video.videoHeight;
    canvas.getContext('2d')?.drawImage(this._video, 0, 0);
    return canvas;
  }

  async takePhoto(): Promise<Blob> {
    const canvas = await this._canvas();
    return new Promise((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No se pudo copiar el fotograma.'))), 'image/png'),
    );
  }

  async grabFrame(): Promise<ImageBitmap> {
    return createImageBitmap(await this._canvas());
  }

  async getPhotoCapabilities(): Promise<Record<string, unknown>> {
    return {};
  }
}

/**
 * Hace fotos de la pista de vídeo de un `MediaStream`. `takePhoto()` devuelve
 * un `Blob` a plena resolución (`lastPhoto`); `grabFrame()`, un `ImageBitmap`
 * del fotograma actual (`lastFrame`).
 *
 *     <app-media-stream id="flujo" video active></app-media-stream>
 *     <app-media-image-capture id="camara" from="flujo" for="foto"></app-media-image-capture>
 *     <iron-image id="foto" sizing="contain"></iron-image>
 *
 * Ajustes de la foto, si la cámara los admite: `fill-light-mode`,
 * `image-height`, `image-width`, `red-eye-reduction` (en `photoSettings`).
 * De la pista: `white-balance-mode`, `color-temperature`, `exposure-mode`,
 * `exposure-compensation`, `iso`, `focus-mode`, `points-of-interest`,
 * `brightness`, `contrast`, `saturation`, `sharpness`, `zoom`, `torch`; se
 * ajustan a lo que la cámara admite y quedan en `trackConstraints`.
 * `track-index` elige la pista de vídeo.
 *
 * Añadidos propios: `from="id"` toma `stream` de un `app-media-stream`;
 * `for="id"` pone cada foto en el `src` de una imagen (`iron-image`,
 * `<img>`). Sin la API Image Capture (Firefox, Safari), o si la cámara no
 * hace fotos, copia el fotograma del vídeo; el original no hacía nada.
 *
 * No se ve.
 *
 * Eventos: `last-photo-changed` (hay otra foto; no burbujea), `last-frame-changed`
 * (hay otro fotograma; no burbujea), `video-track-changed` (otra pista; no
 * burbujea), `image-capture-changed` (otra cámara lista; no burbujea),
 * `photo-capabilities-changed` (ya se sabe qué admite en una foto; no burbujea),
 * `track-capabilities-changed` (ya se sabe qué admite en la pista; no burbujea),
 * `photo-settings-changed` (otros ajustes de la foto; no burbujea),
 * `track-constraints-changed` (otros ajustes de la pista; no burbujea),
 * `image-capture-capabilities-error` (no se pudo leer qué admite; no burbujea).
 */
export class AppMediaImageCapture extends LitElement {
  static override styles = css`
    :host {
      display: none !important;
    }
  `;

  static override properties: PropertyDeclarations = {
    stream: { attribute: false },
    trackIndex: { type: Number, attribute: 'track-index' },
    fillLightMode: { type: String, attribute: 'fill-light-mode' },
    imageHeight: { type: Number, attribute: 'image-height' },
    imageWidth: { type: Number, attribute: 'image-width' },
    redEyeReduction: { type: Boolean, attribute: 'red-eye-reduction' },
    whiteBalanceMode: { type: String, attribute: 'white-balance-mode' },
    colorTemperature: { type: Number, attribute: 'color-temperature' },
    exposureMode: { type: String, attribute: 'exposure-mode' },
    exposureCompensation: { type: Number, attribute: 'exposure-compensation' },
    iso: { type: Number },
    focusMode: { type: String, attribute: 'focus-mode' },
    pointsOfInterest: { type: Array, attribute: 'points-of-interest' },
    brightness: { type: Number },
    contrast: { type: Number },
    saturation: { type: Number },
    sharpness: { type: Number },
    zoom: { type: Number },
    torch: { type: Boolean },
    from: { type: String },
    for: { type: String },
  };

  /** El flujo del que se hacen las fotos. */
  declare stream: MediaStream | null;
  /** Cuál de sus pistas de vídeo. */
  declare trackIndex: number;
  /** El flash: `auto`, `off` o `flash`. */
  declare fillLightMode: string | null;
  /** Alto de la foto, en píxeles. */
  declare imageHeight: number | null;
  /** Ancho de la foto, en píxeles. */
  declare imageWidth: number | null;
  /** Quita los ojos rojos. */
  declare redEyeReduction: boolean | null;
  /** El balance de blancos: `none`, `manual`, `single-shot` o `continuous`. */
  declare whiteBalanceMode: string | null;
  /** La temperatura del color, en kelvin. */
  declare colorTemperature: number | null;
  /** La exposición: `none`, `manual`, `single-shot` o `continuous`. */
  declare exposureMode: string | null;
  /** Más o menos luz que la medida. */
  declare exposureCompensation: number | null;
  /** La sensibilidad. */
  declare iso: number | null;
  /** El enfoque: `none`, `manual`, `single-shot` o `continuous`. */
  declare focusMode: string | null;
  /** Dónde enfoca y mide la luz: puntos `{ x, y }` de 0 a 1. */
  declare pointsOfInterest: unknown[] | null;
  /** El brillo. */
  declare brightness: number | null;
  /** El contraste. */
  declare contrast: number | null;
  /** La saturación. */
  declare saturation: number | null;
  /** La nitidez. */
  declare sharpness: number | null;
  /** El aumento. */
  declare zoom: number | null;
  /** La linterna, encendida. */
  declare torch: boolean | null;
  /** El `id` del `app-media-stream` del que toma `stream`. */
  declare from: string | null | undefined;
  /** El `id` de la imagen donde se pone cada foto. */
  declare for: string | null | undefined;

  private _videoTrack: MediaStreamTrack | undefined;
  private _imageCapture: ImageCaptureLike | undefined;
  private _lastPhoto: Blob | undefined;
  private _lastFrame: ImageBitmap | undefined;
  private _photoCapabilities: Record<string, unknown> | undefined;
  private _trackCapabilities: Record<string, unknown> | undefined;
  private _photoSettings: Record<string, unknown> | undefined;
  private _trackConstraints: Record<string, unknown> | undefined;
  private _photoUrl = '';
  /** Copia del fotograma si la cámara no hace fotos. */
  private _fallback: FrameCapture | undefined;
  private readonly _source = new ElementLink(this, (value) => (this.stream = (value as MediaStream) ?? null));
  private readonly _target = new ElementLink(this, () => {}, () => this._toTarget());

  constructor() {
    super();
    this.stream = null;
    this.trackIndex = 0;
    for (const name of [...PHOTO_SETTING_NAMES, 'redEyeReduction', ...TRACK_CONSTRAINT_NAMES] as const) {
      (this as unknown as Record<string, unknown>)[name] = null;
    }
  }

  /** La pista de la que se hacen las fotos. */
  get videoTrack(): MediaStreamTrack | undefined {
    return this._videoTrack;
  }
  /** Lo que hace las fotos: un `ImageCapture`, o el sustituto si el navegador no lo tiene. */
  get imageCapture(): ImageCaptureLike | undefined {
    return this._imageCapture;
  }
  /** La última foto. */
  get lastPhoto(): Blob | undefined {
    return this._lastPhoto;
  }
  /** El último fotograma. */
  get lastFrame(): ImageBitmap | undefined {
    return this._lastFrame;
  }
  /** Lo que la cámara admite en una foto. */
  get photoCapabilities(): Record<string, unknown> | undefined {
    return this._photoCapabilities;
  }
  /** Lo que la cámara admite en la pista. */
  get trackCapabilities(): Record<string, unknown> | undefined {
    return this._trackCapabilities;
  }
  /** Los ajustes con los que se hace la foto. */
  get photoSettings(): Record<string, unknown> | undefined {
    return this._photoSettings;
  }
  /** Los ajustes de la pista que la cámara admite. */
  get trackConstraints(): Record<string, unknown> | undefined {
    return this._trackConstraints;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._connectLinks();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._source.disconnect();
    this._target.disconnect();
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('from') || changed.has('for')) this._connectLinks();
    if (changed.has('stream') || changed.has('trackIndex')) this._updateTrack();
    const has = (name: string) => changed.has(name as keyof AppMediaImageCapture);
    if ([...PHOTO_SETTING_NAMES, 'redEyeReduction'].some(has)) this._updatePhotoSettings();
    if (TRACK_CONSTRAINT_NAMES.some(has)) this._updateTrackConstraints();
  }

  override render() {
    return nothing;
  }

  /** Foto a plena resolución con los ajustes de `photoSettings`. */
  async takePhoto(): Promise<Blob> {
    const capture = this._imageCapture;
    if (!capture || !this._videoTrack) throw new Error('app-media-image-capture: aún no hay cámara.');
    let photo: Blob;
    try {
      photo = await capture.takePhoto(this._photoSettings);
    } catch (error) {
      // Algunas cámaras (y las pistas de un canvas) no hacen fotos: se copia el fotograma.
      if (capture instanceof FrameCapture) throw error;
      this._fallback ??= new FrameCapture(this._videoTrack);
      photo = await this._fallback.takePhoto();
    }
    this._lastPhoto = photo;
    notify(this, 'last-photo-changed', photo);
    this._toTarget();
    return photo;
  }

  /** El fotograma actual, sin cambiar los ajustes de la cámara. */
  async grabFrame(): Promise<ImageBitmap> {
    const capture = this._imageCapture;
    if (!capture || !this._videoTrack) throw new Error('app-media-image-capture: aún no hay cámara.');
    let frame: ImageBitmap;
    try {
      frame = await capture.grabFrame();
    } catch (error) {
      if (capture instanceof FrameCapture) throw error;
      this._fallback ??= new FrameCapture(this._videoTrack);
      frame = await this._fallback.grabFrame();
    }
    this._lastFrame = frame;
    notify(this, 'last-frame-changed', frame);
    return frame;
  }

  private _connectLinks(): void {
    if (this._source.connect(this.from, null, () => 'stream')) this.stream = (this._source.value as MediaStream) ?? null;
    if (this._target.connect(this.for, null, () => 'src')) this._toTarget();
  }

  private _toTarget(): void {
    if (!this._target.element || !this._lastPhoto) return;
    if (this._photoUrl) URL.revokeObjectURL(this._photoUrl);
    this._photoUrl = URL.createObjectURL(this._lastPhoto);
    this._target.value = this._photoUrl;
  }

  private _updateTrack(): void {
    const track = this.stream?.getVideoTracks()[this.trackIndex];
    if (track === this._videoTrack) return;
    this._videoTrack = track;
    this._fallback = undefined;
    notify(this, 'video-track-changed', track);
    this._imageCapture = track ? (NativeImageCapture ? new NativeImageCapture(track) : new FrameCapture(track)) : undefined;
    notify(this, 'image-capture-changed', this._imageCapture);
    this._trackCapabilities = track?.getCapabilities?.() as Record<string, unknown> | undefined;
    notify(this, 'track-capabilities-changed', this._trackCapabilities);
    this._updateTrackConstraints();
    const capture = this._imageCapture;
    if (!capture) return;
    capture
      .getPhotoCapabilities()
      .then((capabilities) => {
        if (capture !== this._imageCapture) return;
        this._photoCapabilities = capabilities;
        notify(this, 'photo-capabilities-changed', capabilities);
        this._updatePhotoSettings();
      })
      .catch((error: unknown) => this.dispatchEvent(new CustomEvent('image-capture-capabilities-error', { detail: error })));
  }

  private _updatePhotoSettings(): void {
    if (!this._photoCapabilities) return;
    const settings = this._configuration(this._photoCapabilities, PHOTO_SETTING_NAMES);
    if (this.redEyeReduction !== null && this._photoCapabilities['redEyeReduction'] === 'controllable') {
      settings['redEyeReduction'] = this.redEyeReduction;
    }
    this._photoSettings = settings;
    notify(this, 'photo-settings-changed', settings);
  }

  private _updateTrackConstraints(): void {
    this._trackConstraints = this._configuration(this._trackCapabilities, TRACK_CONSTRAINT_NAMES);
    notify(this, 'track-constraints-changed', this._trackConstraints);
  }

  /** Los valores pedidos que la cámara admite, ajustados a su intervalo. */
  private _configuration(capabilities: Record<string, unknown> | undefined, names: readonly string[]): Record<string, unknown> {
    const result: Record<string, unknown> = {};
    if (!capabilities) return result;
    for (const name of names) {
      let value = (this as unknown as Record<string, unknown>)[name];
      const capability = capabilities[name];
      const isArray = Array.isArray(capability);
      if (value === null || value === undefined || capability === null || capability === undefined || capability === false) continue;
      if (isArray && !capability.includes(value)) continue;
      if (!isArray && typeof capability === 'object') {
        const { min, max } = capability as { min?: number; max?: number };
        if (typeof value === 'number' && min !== undefined && min >= value) value = min;
        else if (typeof value === 'number' && max !== undefined && max <= value) value = max;
      }
      result[name] = value;
    }
    return result;
  }
}

customElements.define('app-media-image-capture', AppMediaImageCapture);

declare global {
  interface HTMLElementTagNameMap {
    'app-media-image-capture': AppMediaImageCapture;
  }
}
