/**
 * `app-network-status-behavior` sobre Lit: si hay conexión.
 *
 * Comportamiento tomado de `@polymer/app-storage` 3.x.
 * Valores originales: Copyright (c) 2016 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { notify } from '../iron-behaviors/element-link.js';

/** Lo que ofrece quien usa el comportamiento. */
export interface AppNetworkStatus {
  /** `navigator.onLine`, al día. Solo lectura; evento `online-changed`. */
  readonly online: boolean;
  /** Vuelve a leer `navigator.onLine`. */
  refreshNetworkStatus(): void;
  /** Se llama tras cambiar `online`; lo redefine quien lo usa. */
  _onlineChanged(): void;
}

type Constructor<T> = abstract new (...args: any[]) => T;
type Lifecycle = HTMLElement & { connectedCallback?(): void; disconnectedCallback?(): void };

const subscribers = new Set<AppNetworkStatus>();
const refreshAll = () => subscribers.forEach((subscriber) => subscriber.refreshNetworkStatus());
if (typeof window !== 'undefined') {
  window.addEventListener('online', refreshAll);
  window.addEventListener('offline', refreshAll);
}

/** Añade `online` a cualquier elemento. */
export function AppNetworkStatusMixin<T extends Constructor<HTMLElement>>(Base: T): T & Constructor<AppNetworkStatus> {
  const Parent = Base as unknown as new (...args: any[]) => Lifecycle;
  class NetworkStatus extends Parent implements AppNetworkStatus {
    _online = navigator.onLine;

    get online(): boolean {
      return this._online;
    }

    override connectedCallback(): void {
      super.connectedCallback?.();
      subscribers.add(this);
      this.refreshNetworkStatus();
    }

    override disconnectedCallback(): void {
      super.disconnectedCallback?.();
      subscribers.delete(this);
    }

    refreshNetworkStatus(): void {
      if (navigator.onLine === this._online) return;
      this._online = navigator.onLine;
      notify(this, 'online-changed', this._online);
      this._onlineChanged();
    }

    _onlineChanged(): void {}
  }
  return NetworkStatus as unknown as T & Constructor<AppNetworkStatus>;
}
