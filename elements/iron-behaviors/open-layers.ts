/**
 * Lleva la cuenta de lo que hay abierto por encima dentro de un contenedor: un
 * menú, un diálogo, una hoja. Quien encierra sus capas (una tabla con partes
 * fijas, una página con barra) deja de hacerlo mientras tanto, o lo abierto
 * quedaría por debajo de lo que rodea al contenedor. Añadido propio.
 */
import { isAside } from './composition.js';

/** En captura: el de `paper-menu` no burbujea, y muchas piezas paran los de su panel. */
const EVENTS = ['opened-changed', 'iron-overlay-opened', 'iron-overlay-closed'];

export class OpenLayers {
  private readonly _open = new Set<Element>();

  /** `changed` recibe si hay algo abierto. `counts` descarta lo que está en otra parte del contenedor. */
  constructor(
    host: HTMLElement,
    private readonly _changed: (any: boolean) => void,
    counts: (path: EventTarget[]) => boolean = () => true,
  ) {
    const listen = (event: Event): void => {
      const path = event.composedPath();
      const layer = path[0] as Element & { opened?: boolean };
      if (layer.opened && isAside(layer) && counts(path)) this._open.add(layer);
      // Lo que se cierra con animación avisa al terminar.
      else if (event.type === 'iron-overlay-closed' || !('closingReason' in layer)) this._open.delete(layer);
      this.sync();
    };
    for (const type of EVENTS) host.addEventListener(type, listen, true);
  }

  /** Olvida lo que se ha quitado de la página y vuelve a decir si queda algo. */
  sync(): void {
    for (const layer of this._open) if (!layer.isConnected) this._open.delete(layer);
    this._changed(this._open.size > 0);
  }

  /** Cuántas capas hay abiertas. */
  get size(): number {
    return this._open.size;
  }
}
