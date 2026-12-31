/**
 * `xenon-settle`: las piezas se asientan según van apareciendo al desplazarse.
 *
 * Propio de Paper: Polymer no lo tiene. En revisión: todavía sin pruebas
 * propias ni página de documentación.
 */
import { LitElement, css, html, type PropertyDeclarations } from 'lit';

/**
 * Cada hijo espera sin verse hasta que se llega a él; entonces sube desde
 * abajo, girado y corrido hacia su lado, y se endereza en su sitio. Las de la
 * mitad izquierda vienen de la izquierda y las demás, de la derecha.
 *
 * Eventos: `settle` (cuando una se asienta, con `detail.item`).
 *
 * Ranuras: la de serie (las piezas, una por hijo).
 */
export class XenonSettleElement extends LitElement {
  static override properties: PropertyDeclarations = {
    /** Lo que tarda cada pieza en asentarse, en milisegundos. */
    duration: { type: Number },
    /** Los grados que llega girada. */
    angle: { type: Number },
    /** Se repite cada vez que se vuelve a bajar hasta ella. */
    repeat: { type: Boolean },
  };

  static override styles = css`
    :host { display: block; overflow-x: clip; }
    ::slotted(:not([settled])) { opacity: 0; }
  `;

  declare duration: number;
  declare angle: number;
  declare repeat: boolean;

  #watch: IntersectionObserver | undefined;

  constructor() {
    super();
    this.duration = 600;
    this.angle = 8;
    this.repeat = false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#watch = new IntersectionObserver(this.#seen, { threshold: [0, 0.2] });
    this.#look();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#watch?.disconnect();
  }

  protected override render() {
    return html`<slot @slotchange=${this.#look}></slot>`;
  }

  #look = (): void => {
    for (const one of this.children) if (this.repeat || !one.hasAttribute('settled')) this.#watch?.observe(one);
  };

  #seen = (entries: IntersectionObserverEntry[]): void => {
    let turn = 0;
    for (const { target, isIntersecting, intersectionRatio, intersectionRect, boundingClientRect, rootBounds } of entries) {
      const item = target as HTMLElement;
      // Una pieza más alta que la ventana nunca llega al 20 %.
      const enough = intersectionRatio >= 0.2 || (rootBounds !== null && intersectionRect.height > rootBounds.height * 0.3);
      if (isIntersecting && enough && !item.hasAttribute('settled')) {
        item.setAttribute('settled', '');
        if (!this.repeat) this.#watch?.unobserve(item);
        void this.#settle(item, turn++);
      } else if (this.repeat && !isIntersecting && !item.getAnimations().length && boundingClientRect.top > (rootBounds?.top ?? 0)) {
        // Solo si se ha ido por abajo: al subir, las de arriba siguen puestas.
        item.removeAttribute('settled');
      }
    }
  };

  async #settle(item: HTMLElement, turn: number): Promise<void> {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const host = this.getBoundingClientRect();
      const box = item.getBoundingClientRect();
      const side = box.left + box.width / 2 < host.left + host.width / 2 - 1 ? -1 : 1;
      const animation = item.animate(
        [
          { opacity: 0, transform: `translate(${side * 48}px, 56px) rotate(${this.angle}deg)` },
          { opacity: 1, offset: 0.7 },
          { opacity: 1, transform: 'none' },
        ],
        { duration: this.duration, delay: turn * this.duration * 0.15, fill: 'backwards', easing: 'cubic-bezier(0.2, 0.6, 0.3, 1)' },
      );
      try { await animation.finished; } catch { return; }
    }
    this.dispatchEvent(new CustomEvent('settle', { detail: { item } }));
  }
}

if (!customElements.get('xenon-settle')) customElements.define('xenon-settle', XenonSettleElement);

declare global {
  interface HTMLElementTagNameMap {
    'xenon-settle': XenonSettleElement;
  }
}
