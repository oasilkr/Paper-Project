/**
 * `app-media-stream` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/app-media` 3.x.
 * Valores originales: Copyright (c) 2017 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { ElementLink, notify } from '../iron-behaviors/element-link.js';

/**
 * Pide la imagen de una cámara y el sonido de un micrófono
 * (`getUserMedia`). Con `active` y algo que pedir, `stream` es el flujo; sin
 * `active`, se apaga (el original no paraba las pistas y la cámara seguía
 * encendida).
 *
 *     <app-media-devices id="camaras" kind="videoinput"></app-media-devices>
 *     <app-media-stream id="flujo" from="camaras" audio active></app-media-stream>
 *     <app-media-video from="flujo" autoplay muted></app-media-video>
 *
 * Qué pedir: `video-device` y `audio-device` (aparatos de
 * `app-media-devices`), `video-constraints` y `audio-constraints` (JSON,
 * restricciones de `getUserMedia`). Añadidos propios: `video` y `audio` piden
 * cualquiera, y `from="id id"` toma el aparato elegido en cada
 * `app-media-devices` (por su tipo).
 *
 * No se ve.
 *
 * Eventos: `stream-changed` (hay otro flujo, o ninguno; no burbujea),
 * `active-changed` (se enciende o se apaga; no burbujea), `media-stream-error`
 * (se negó el permiso o no hay aparato, con el error en `detail`).
 */
export class AppMediaStream extends LitElement {
  static override styles = css`
    :host {
      display: none !important;
    }
  `;

  static override properties: PropertyDeclarations = {
    audioDevice: { attribute: false },
    videoDevice: { attribute: false },
    audioConstraints: { type: Object, attribute: 'audio-constraints' },
    videoConstraints: { type: Object, attribute: 'video-constraints' },
    audio: { type: Boolean },
    video: { type: Boolean },
    active: { type: Boolean, reflect: true },
    from: { type: String },
  };

  /** El micrófono que se pide. */
  declare audioDevice: MediaDeviceInfo | null;
  /** La cámara que se pide. */
  declare videoDevice: MediaDeviceInfo | null;
  /** Lo que se exige al sonido, como lo quiere `getUserMedia`. */
  declare audioConstraints: MediaTrackConstraints | null;
  /** Lo que se exige a la imagen, como lo quiere `getUserMedia`. */
  declare videoConstraints: MediaTrackConstraints | null;
  /** Pide un micrófono, el que sea. */
  declare audio: boolean;
  /** Pide una cámara, la que sea. */
  declare video: boolean;
  /** Encendido. El navegador pide permiso la primera vez. */
  declare active: boolean;
  /** Los `id` de los `app-media-devices` de los que toma la cámara y el micrófono. */
  declare from: string | null | undefined;

  private _stream: MediaStream | null = null;
  private _constraints: MediaStreamConstraints | null = null;
  private _request = 0;
  private _links: ElementLink[] = [];

  constructor() {
    super();
    this.audioDevice = null;
    this.videoDevice = null;
    this.audioConstraints = null;
    this.videoConstraints = null;
    this.audio = false;
    this.video = false;
    this.active = false;
  }

  /** El flujo, o `null`. Solo lectura. */
  get stream(): MediaStream | null {
    return this._stream;
  }

  /** Lo que se pide a `getUserMedia`, o `null`. Solo lectura. */
  get constraints(): MediaStreamConstraints | null {
    return this._constraints;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._connectLinks();
    if (this.hasUpdated) this._updateStream();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    for (const link of this._links) link.disconnect();
    this._stopStream();
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('from')) this._connectLinks();
    const keys = ['audioDevice', 'videoDevice', 'audioConstraints', 'videoConstraints', 'audio', 'video'] as const;
    const constraintsChanged = keys.some((key) => changed.has(key)) && this._updateConstraints();
    if (constraintsChanged || changed.has('active')) this._updateStream();
    if (changed.has('active') && changed.get('active') !== undefined) notify(this, 'active-changed', this.active);
  }

  override render() {
    return nothing;
  }

  private _combine(constraints: MediaTrackConstraints | null, device: MediaDeviceInfo | null, any: boolean): MediaTrackConstraints | false {
    if (!constraints && !device && !any) return false;
    const combined: MediaTrackConstraints = { ...constraints };
    if (device) combined.deviceId = { exact: device.deviceId };
    return combined;
  }

  /** `true` si cambió lo que se pide. */
  private _updateConstraints(): boolean {
    const audio = this._combine(this.audioConstraints, this.audioDevice, this.audio);
    const video = this._combine(this.videoConstraints, this.videoDevice, this.video);
    const next = audio || video ? { audio, video } : null;
    if (JSON.stringify(next) === JSON.stringify(this._constraints)) return false;
    this._constraints = next;
    return true;
  }

  private _updateStream(): void {
    const request = ++this._request;
    if (!this.active || !this._constraints || !this.isConnected) {
      this._stopStream();
      return;
    }
    this._stopTracks();
    const constraints = this._constraints;
    void (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        if (request !== this._request || !this.active) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        this._setStream(stream);
      } catch (error) {
        if (request !== this._request) return;
        this._setStream(null);
        this.dispatchEvent(new CustomEvent('media-stream-error', { detail: error, bubbles: true, composed: true }));
      }
    })();
  }

  private _stopTracks(): void {
    this._stream?.getTracks().forEach((track) => track.stop());
  }

  private _stopStream(): void {
    this._stopTracks();
    this._setStream(null);
  }

  private _setStream(stream: MediaStream | null): void {
    if (stream === this._stream) return;
    this._stream = stream;
    notify(this, 'stream-changed', stream);
  }

  // `from`: el aparato elegido en cada `app-media-devices`.

  private _connectLinks(): void {
    for (const link of this._links) link.disconnect();
    this._links = [];
    for (const id of (this.from ?? '').split(/\s+/).filter(Boolean)) {
      const link = new ElementLink(this, () => this._fromDevices());
      link.connect(id, 'selectedDevice');
      this._links.push(link);
    }
    this._fromDevices();
  }

  private _fromDevices(): void {
    for (const link of this._links) {
      const device = link.value as MediaDeviceInfo | undefined;
      if (!device) continue;
      if (device.kind === 'videoinput') this.videoDevice = device;
      else if (device.kind === 'audioinput') this.audioDevice = device;
    }
  }
}

customElements.define('app-media-stream', AppMediaStream);

declare global {
  interface HTMLElementTagNameMap {
    'app-media-stream': AppMediaStream;
  }
}
