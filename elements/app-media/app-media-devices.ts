/**
 * `app-media-devices` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/app-media` 3.x.
 * Valores originales: Copyright (c) 2017 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { notify } from '../iron-behaviors/element-link.js';

/**
 * Las cámaras, micrófonos o altavoces del equipo. `kind` filtra por tipo
 * (`videoinput`, `audioinput`, `audiooutput`; es una expresión regular, vacía
 * vale todo). Elige el primero; `selectNextDevice()`,
 * `selectPreviousDevice()` y `selectDevice(d)` cambian la elección.
 *
 *     <app-media-devices id="camaras" kind="videoinput"></app-media-devices>
 *     <app-media-stream from="camaras" active></app-media-stream>
 *
 * Los nombres (`label`) solo aparecen tras dar permiso a la página. La lista
 * se rehace sola al conectar o quitar un aparato (no estaba en el original).
 *
 * No se ve.
 *
 * Eventos: `devices-changed` (otra lista; no burbujea), `selected-device-changed`
 * (otro aparato elegido; no burbujea), `selected-device-index-changed` (otro
 * puesto en la lista; no burbujea).
 */
export class AppMediaDevices extends LitElement {
  static override styles = css`
    :host {
      display: none !important;
    }
  `;

  static override properties: PropertyDeclarations = {
    kind: { type: String },
  };

  /** Qué aparatos: `videoinput`, `audioinput` o `audiooutput`. Es una expresión regular; vacía, todos. */
  declare kind: string;

  private _devices: MediaDeviceInfo[] = [];
  private _selectedDevice: MediaDeviceInfo | undefined;
  private _selectedDeviceIndex = 0;
  private _request = 0;

  constructor() {
    super();
    this.kind = '';
  }

  /** Los aparatos del tipo pedido. */
  get devices(): MediaDeviceInfo[] {
    return this._devices;
  }

  /** El elegido. */
  get selectedDevice(): MediaDeviceInfo | undefined {
    return this._selectedDevice;
  }

  /** Su puesto en `devices`. */
  get selectedDeviceIndex(): number {
    return this._selectedDeviceIndex;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    navigator.mediaDevices?.addEventListener('devicechange', this._onDeviceChange);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    navigator.mediaDevices?.removeEventListener('devicechange', this._onDeviceChange);
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('kind')) void this._updateDevices(true);
  }

  override render() {
    return nothing;
  }

  /** Elige el siguiente; del último pasa al primero. */
  selectNextDevice(): void {
    const next = this._selectedDeviceIndex + 1;
    this._setIndex(next < this._devices.length ? next : 0);
  }

  /** Elige el anterior; del primero pasa al último. */
  selectPreviousDevice(): void {
    const previous = this._selectedDeviceIndex - 1;
    this._setIndex(previous > -1 ? previous : Math.max(this._devices.length - 1, 0));
  }

  /** Elige uno de `devices`. Si no está en la lista, da un error. */
  selectDevice(device: MediaDeviceInfo): void {
    const index = this._devices.indexOf(device);
    if (index === -1) throw new Error('app-media-devices: no es un aparato conocido.');
    this._setIndex(index);
  }

  /** Vuelve a pedir la lista; la devuelve. */
  async refresh(): Promise<MediaDeviceInfo[]> {
    await this._updateDevices(false);
    return this._devices;
  }

  private readonly _onDeviceChange = (): void => void this._updateDevices(false);

  private async _updateDevices(reset: boolean): Promise<void> {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    const request = ++this._request;
    let all: MediaDeviceInfo[];
    try {
      all = await navigator.mediaDevices.enumerateDevices();
    } catch (error) {
      console.error('app-media-devices: no se pudo leer la lista de aparatos.', error);
      return;
    }
    if (request !== this._request) return;
    let pattern: RegExp;
    try {
      pattern = new RegExp(this.kind ?? '', 'i');
    } catch {
      pattern = /(?:)/;
    }
    const devices = all.filter((device) => pattern.test(device.kind));
    // Al cambiar de tipo, el primero; si solo cambió la lista, el mismo si sigue.
    const kept = reset ? -1 : devices.findIndex((device) => device.deviceId === this._selectedDevice?.deviceId);
    this._devices = devices;
    notify(this, 'devices-changed', devices);
    this._setIndex(kept === -1 ? 0 : kept, true);
  }

  private _setIndex(index: number, force = false): void {
    if (index !== this._selectedDeviceIndex) {
      this._selectedDeviceIndex = index;
      notify(this, 'selected-device-index-changed', index);
    } else if (!force) return;
    const device = this._devices[index];
    if (device === this._selectedDevice) return;
    this._selectedDevice = device;
    notify(this, 'selected-device-changed', device);
  }
}

customElements.define('app-media-devices', AppMediaDevices);

declare global {
  interface HTMLElementTagNameMap {
    'app-media-devices': AppMediaDevices;
  }
}
