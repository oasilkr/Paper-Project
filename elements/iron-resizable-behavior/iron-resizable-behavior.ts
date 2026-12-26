/**
 * `iron-resizable-behavior` sobre Lit: reparte el aviso `iron-resize` entre
 * quienes cambian de tamaño y quienes necesitan volver a medirse.
 *
 * Comportamiento tomado de `@polymer/iron-resizable-behavior` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement } from 'lit';

/** Lo que ofrece quien usa el comportamiento. */
export interface IronResizable {
  /** Avisa a los descendientes que lo usan y después emite `iron-resize`. */
  notifyResize(): void;
  /** Lo llama el antecesor que atiende su petición de avisos. */
  assignParentResizable(parent: IronResizable | null): void;
  /** Deja de avisar a un descendiente. */
  stopResizeNotificationsFor(target: IronResizable): void;
  /** Se redefine para no avisar a todos: una página oculta, por ejemplo. */
  resizerShouldNotify(element: HTMLElement): boolean;
  /** Se redefine con `false` mientras los cambios propios no deban avisar. */
  observesOwnResize(): boolean;
}

export type ResizableElement = HTMLElement & IronResizable;

type Lifecycle = HTMLElement & { connectedCallback?(): void; disconnectedCallback?(): void };

// Las mezclas de TypeScript exigen este constructor. Abstracto: también valen
// las bases abstractas, como la de las listas con selección.
type Constructor<T> = abstract new (...args: any[]) => T;

/* Los que están en la página sin antecesor que los avise. */
const orphans = new Set<{ findParentResizable(): void }>();

/**
 * Añade el comportamiento a cualquier elemento. Quien necesite medirse escucha
 * el aviso en sí mismo. Llega:
 *
 * - al conectarse;
 * - cuando cambia su propio tamaño o pasa a verse (un diálogo, un desplegable,
 *   alguien que arrastra su borde). En el original esto no era automático;
 * - cuando un antecesor llama a `notifyResize()`;
 * - al cambiar el tamaño de la ventana.
 *
 * El elemento debe tener caja (`display: block`, `inline-block`…): el navegador
 * no mide los elementos en línea.
 *
 * Eventos: `iron-resize` (toca volver a medirse; no burbujea).
 * Evento interno: `iron-request-resize-notifications` (con él se da a conocer a
 * quien lo contiene).
 */
export function IronResizableMixin<T extends Constructor<HTMLElement>>(Base: T): T & Constructor<IronResizable> {
  const Parent = Base as unknown as new (...args: any[]) => Lifecycle;

  class Resizable extends Parent implements IronResizable {
    _resizeParent: IronResizable | null = null;
    readonly _resizeChildren = new Set<ResizableElement>();
    /** Tamaño del último aviso; vacío mientras no se ve. */
    _resizeSize = '';
    _resizeFrame = 0;
    _resizeObserver: ResizeObserver | undefined;

    constructor(...args: any[]) {
      super(...args);
      this.addEventListener('iron-request-resize-notifications', this._onResizeRequest);
    }

    override connectedCallback(): void {
      super.connectedCallback?.();
      if (document.readyState === 'loading') {
        document.addEventListener('readystatechange', () => this.isConnected && this._attachResizable(), { once: true });
      } else this._attachResizable();
    }

    override disconnectedCallback(): void {
      super.disconnectedCallback?.();
      this._resizeObserver?.disconnect();
      cancelAnimationFrame(this._resizeFrame);
      this._resizeParent?.stopResizeNotificationsFor(this);
      this._resizeParent = null;
      orphans.delete(this);
      window.removeEventListener('resize', this._onWindowResize);
      this._resizeSize = '';
    }

    notifyResize(): void {
      if (!this.isConnected) return;
      for (const child of this._resizeChildren) {
        if (this.resizerShouldNotify(child)) child.notifyResize();
      }
      this._resizeSize = this._measureResize();
      this.dispatchEvent(new CustomEvent('iron-resize'));
    }

    assignParentResizable(parent: IronResizable | null): void {
      this._resizeParent?.stopResizeNotificationsFor(this);
      this._resizeParent = parent;
      if (parent) (parent as unknown as Resizable)._resizeChildren.add(this);
    }

    stopResizeNotificationsFor(target: IronResizable): void {
      this._resizeChildren.delete(target as ResizableElement);
    }

    resizerShouldNotify(_element: HTMLElement): boolean {
      return true;
    }

    observesOwnResize(): boolean {
      return true;
    }

    /** Pide avisos al antecesor más cercano que use el comportamiento. */
    findParentResizable(): void {
      this.assignParentResizable(null);
      this.dispatchEvent(
        new CustomEvent('iron-request-resize-notifications', { bubbles: true, composed: true, cancelable: true }),
      );
      if (this._resizeParent) {
        orphans.delete(this);
        window.removeEventListener('resize', this._onWindowResize);
      } else {
        orphans.add(this);
        window.addEventListener('resize', this._onWindowResize);
      }
    }

    _attachResizable(): void {
      this.findParentResizable();
      // Los que llegaron antes pueden pertenecer a este.
      const earlier = this._resizeParent ? (this._resizeParent as unknown as Resizable)._resizeChildren : orphans;
      for (const one of [...earlier]) {
        if (one !== this) (one as unknown as Resizable).findParentResizable();
      }
      // El primer aviso, cuando ya esté dibujado.
      void Promise.resolve((this as unknown as { updateComplete?: Promise<unknown> }).updateComplete).then(() => {
        if (!this.isConnected) return;
        this.notifyResize();
        this._resizeObserver ??= new ResizeObserver(() => this._onOwnResize());
        this._resizeObserver.observe(this, { box: 'border-box' });
      });
    }

    _measureResize(): string {
      const { offsetWidth: width, offsetHeight: height } = this;
      return width || height ? `${width}x${height}` : '';
    }

    /* Un cuadro después: cambiar de tamaño al atender el aviso no hace bucle. */
    _onOwnResize(): void {
      cancelAnimationFrame(this._resizeFrame);
      this._resizeFrame = requestAnimationFrame(() => {
        const size = this._measureResize();
        // Al ocultarse no se avisa; al volver a verse, sí.
        if (!size) this._resizeSize = '';
        else if (size !== this._resizeSize && this.observesOwnResize()) this.notifyResize();
      });
    }

    readonly _onWindowResize = (): void => this.notifyResize();

    readonly _onResizeRequest = (event: Event): void => {
      const target = event.composedPath()[0] as ResizableElement;
      if (target === (this as HTMLElement)) return;
      target.assignParentResizable(this);
      event.stopPropagation();
    };
  }

  return Resizable as unknown as T & Constructor<IronResizable>;
}

/** Base lista para usar. Sus subclases necesitan `display` de bloque. */
export class IronResizableElement extends IronResizableMixin(LitElement) {}
