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
 * Solo lectura: `recorder`, `mimeType`, `elapsed` (ms), `data`. Eventos
 * (`detail.value`, no burbujean): `recorder-changed`, `mime-type-changed`,
 * `elapsed-changed`, `data-changed`, `recording-changed`. Eventos
 * `app-media-recorder-chunk`, con cada trozo, y `app-media-recorder-stopped`, al
 * parar. No se ve.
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

  declare stream: MediaStream | null;
  declare timeslice: number;
  declare duration: number;
  declare mpeg: boolean;
  declare codecs: string | null;
  declare recording: boolean;
  declare disableBlobCache: boolean;
  declare audioBitsPerSecond: number | null;
  declare videoBitsPerSecond: number | null;
  declare bitsPerSecond: number | null;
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

  get recorder(): MediaRecorder | undefined {
    return this._recorder;
  }

  get mimeType(): string | undefined {
    return this._mimeType;
  }

  get elapsed(): number {
    return this._elapsed;
  }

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
    recorder.addEventListener('dataavailable', onData);
    recorder.addEventListener('stop', onStop);
    recorder.start(this.timeslice);
    this.recording = true;
  }

  stop(): void {
    if (!mediaRecorderSupported) return;
    this._setElapsed(0);
    if (this._recorder && this._recorder.state !== 'inactive') {
      this._recorder.stop();
      this.recording = false;
    }
  }

  pause(): void {
    if (this._recorder?.state === 'recording') this._recorder.pause();
  }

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
    if (this.recording) this.start();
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
