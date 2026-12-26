/**
 * `app-media-recorder` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/app-media` 3.x.
 * Valores originales: Copyright (c) 2017 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { ElementLink, notify } from '../iron-behaviors/element-link.js';

/** `true` si el navegador tiene `MediaRecorder`. */
export const mediaRecorderSupported = typeof MediaRecorder !== 'undefined';

/**
 * Graba un `MediaStream`. `recording` (o `start()` y `stop()`) graba y para;
 * al parar, `data` es un `Blob` con todo lo grabado.
 *
 *     <app-media-stream id="flujo" video audio active></app-media-stream>
 *     <app-media-recorder id="grabadora" from="flujo" duration="5000"></app-media-recorder>
 *     <app-media-video from="grabadora" loop></app-media-video>
 *
 * `duration` (ms) para solo al llegar; `timeslice` (ms, 10) es cada cuánto
 * llega un trozo (`app-media-recorder-chunk`, con el `Blob` en `detail`).
 * `disable-blob-cache` no junta los trozos (para enviarlos según llegan).
 * Formato: `video/webm` o `audio/webm` según el flujo, `video/mpeg` con
 * `mpeg`, más `codecs`; calidad con `audio-bits-per-second`,
 * `video-bits-per-second` o `bits-per-second`. `pause()` y `resume()`.
 *
 * Añadido propio: `from="id"` toma `stream` de un `app-media-stream`.
 *
 * No se ve.
 *
 * Eventos: `recording-changed` (empieza o para; no burbujea), `elapsed-changed`
 * (pasa el tiempo; no burbujea), `data-changed` (ya hay grabación; no burbujea),
 * `app-media-recorder-chunk` (llega un trozo, el `Blob` de `detail`; no burbujea),
 * `app-media-recorder-stopped` (ha parado; no burbujea), `recorder-changed` (otro
 * `MediaRecorder`; no burbujea), `mime-type-changed` (otro formato; no burbujea).
 */
export class AppMediaRecorder extends LitElement {
  static override styles = css`
    :host {
      display: none !important;
    }
  `;

  static override properties: PropertyDeclarations = {
    stream: { attribute: false },
    timeslice: { type: Number },
    duration: { type: Number },
    mpeg: { type: Boolean },
    codecs: { type: String },
    recording: { type: Boolean, reflect: true },
    disableBlobCache: { type: Boolean, attribute: 'disable-blob-cache' },
    audioBitsPerSecond: { type: Number, attribute: 'audio-bits-per-second' },
    videoBitsPerSecond: { type: Number, attribute: 'video-bits-per-second' },
    bitsPerSecond: { type: Number, attribute: 'bits-per-second' },
    from: { type: String },
  };

  /** Lo que se graba. */
  declare stream: MediaStream | null;
  /** Cada cuántos milisegundos llega un trozo. */
  declare timeslice: number;
  /** Para solo a los tantos milisegundos. Con 0 no para. */
  declare duration: number;
  /** Graba en `video/mpeg`, si el navegador sabe. */
  declare mpeg: boolean;
  /** Los códecs, como `vp9,opus`. */
  declare codecs: string | null;
  /** Está grabando. Al cambiarlo, empieza o para. */
  declare recording: boolean;
  /** No junta los trozos: `data` se queda como estaba. */
  declare disableBlobCache: boolean;
  /** Calidad del sonido. */
  declare audioBitsPerSecond: number | null;
  /** Calidad de la imagen. */
  declare videoBitsPerSecond: number | null;
  /** Calidad de los dos juntos. */
  declare bitsPerSecond: number | null;
  /** El `id` del `app-media-stream` del que toma `stream`. */
  declare from: string | null | undefined;

  private _recorder: MediaRecorder | undefined;
  private _mimeType: string | undefined;
  private _elapsed = 0;
  private _data: Blob | undefined;
  private readonly _link = new ElementLink(this, (value) => (this.stream = (value as MediaStream) ?? null));

  constructor() {
    super();
    this.stream = null;
    this.timeslice = 10;
    this.duration = 0;
    this.mpeg = false;
    this.codecs = null;
    this.recording = false;
    this.disableBlobCache = false;
    this.audioBitsPerSecond = null;
    this.videoBitsPerSecond = null;
    this.bitsPerSecond = null;
  }

  /** El `MediaRecorder` de dentro. */
  get recorder(): MediaRecorder | undefined {
    return this._recorder;
  }

  /** El formato, como `video/webm`. */
  get mimeType(): string | undefined {
    return this._mimeType;
  }

  /** Los milisegundos que lleva. */
  get elapsed(): number {
    return this._elapsed;
  }

  /** La última grabación. */
  get data(): Blob | undefined {
    return this._data;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._connectLink();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._link.disconnect();
    this.stop();
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('from')) this._connectLink();
    const options = ['stream', 'mpeg', 'codecs', 'audioBitsPerSecond', 'videoBitsPerSecond', 'bitsPerSecond'] as const;
    if (options.some((name) => changed.has(name))) this._updateRecorder();
    if (changed.has('recording') && changed.get('recording') !== undefined) {
      notify(this, 'recording-changed', this.recording);
      this._recordingChanged();
    }
  }

  override render() {
    return nothing;
  }

  /** Empieza a grabar. Si ya grababa, empieza de nuevo. */
  start(): void {
    const recorder = this._recorder;
    if (!mediaRecorderSupported || !recorder) return;
    this.stop();
    const chunks: Blob[] = [];
    const begin = performance.now();
    let finished = false;
    const onData = (event: BlobEvent) => {
      let elapsed = performance.now() - begin;
      if (event.data && event.data.size > 0) {
        this.dispatchEvent(new CustomEvent('app-media-recorder-chunk', { detail: event.data }));
        if (!this.disableBlobCache) chunks.push(event.data);
      }
      if (this.duration > 0 && this.duration < elapsed && !finished) {
        elapsed = this.duration;
        finished = true;
        this.stop();
      }
      this._setElapsed(elapsed);
    };
    const onStop = () => {
      recorder.removeEventListener('dataavailable', onData);
      recorder.removeEventListener('stop', onStop);
      this.dispatchEvent(new CustomEvent('app-media-recorder-stopped'));
      if (this.disableBlobCache) return;
      this._data = new Blob(chunks, { type: this._mimeType ?? '' });
      notify(this, 'data-changed', this._data);
    };
    // Desde que empieza esta: si había otra, su último trozo y su final llegan antes (en el original cortaban la nueva).
    recorder.addEventListener(
      'start',
      () => {
        recorder.addEventListener('dataavailable', onData);
        recorder.addEventListener('stop', onStop);
      },
      { once: true },
    );
    recorder.start(this.timeslice);
    this.recording = true;
  }

  /** Para, y deja la grabación en `data`. */
  stop(): void {
    if (!mediaRecorderSupported) return;
    this._setElapsed(0);
    if (this._recorder && this._recorder.state !== 'inactive') {
      this._recorder.stop();
      this.recording = false;
    }
  }

  /** Descansa sin acabar la grabación. */
  pause(): void {
    if (this._recorder?.state === 'recording') this._recorder.pause();
  }

  /** Sigue tras `pause()`. */
  resume(): void {
    if (this._recorder?.state === 'paused') this._recorder.resume();
  }

  private _connectLink(): void {
    if (this._link.connect(this.from, null, () => 'stream')) this.stream = (this._link.value as MediaStream) ?? null;
  }

  private _setElapsed(value: number): void {
    if (value === this._elapsed) return;
    this._elapsed = value;
    notify(this, 'elapsed-changed', value);
  }

  private _updateRecorder(): void {
    if (!mediaRecorderSupported) return;
    const stream = this.stream;
    let mimeType: string | undefined;
    if (stream) {
      mimeType = this.mpeg ? 'video/mpeg' : stream.getVideoTracks().length ? 'video/webm' : 'audio/webm';
      if (this.codecs) mimeType += `;codecs=${this.codecs}`;
      if (!MediaRecorder.isTypeSupported(mimeType)) console.warn('app-media-recorder: el navegador no admite', mimeType);
    }
    if (mimeType !== this._mimeType) {
      this._mimeType = mimeType;
      notify(this, 'mime-type-changed', mimeType);
    }
    if (!stream || !mimeType) return;
    // Un grabador nuevo: el anterior se para.
    if (this._recorder && this._recorder.state !== 'inactive') this.stop();
    const options: MediaRecorderOptions = { mimeType };
    if (this.audioBitsPerSecond !== null) options.audioBitsPerSecond = this.audioBitsPerSecond;
    if (this.videoBitsPerSecond !== null) options.videoBitsPerSecond = this.videoBitsPerSecond;
    if (this.bitsPerSecond !== null) options.bitsPerSecond = this.bitsPerSecond;
    try {
      this._recorder = new MediaRecorder(stream, options);
    } catch (error) {
      console.warn('app-media-recorder: no se pudo crear el grabador.', error);
      this._recorder = new MediaRecorder(stream);
    }
    notify(this, 'recorder-changed', this._recorder);
    if (this.recording && this._recorder.state === 'inactive') this.start();
  }

  private _recordingChanged(): void {
    const recorder = this._recorder;
    if (!recorder || !mediaRecorderSupported) return;
    if (this.recording && recorder.state === 'inactive') this.start();
    else if (!this.recording && recorder.state !== 'inactive') this.stop();
  }
}

customElements.define('app-media-recorder', AppMediaRecorder);

declare global {
  interface HTMLElementTagNameMap {
    'app-media-recorder': AppMediaRecorder;
  }
}
