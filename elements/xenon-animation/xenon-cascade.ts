/**
 * `xenon-cascade`: las filas caen una tras otra hasta su sitio.
 *
 * Propio de Paper: Polymer no lo tiene. En revisión: todavía sin pruebas
 * propias ni página de documentación.
 */
import { LitElement, css, html, type PropertyDeclarations } from 'lit';

/**
 * Cada fila llega desde abajo, más cerca de quien mira y en perspectiva, y se
 * posa detrás de la anterior. Empieza sola la primera vez que se ve.
 *
 * Si dentro hay una sola lista, se mueven sus filas.
 *
 * Eventos: `cascade-end` (cuando se posa la última).
 *
 * Ranuras: la de serie (las filas, o la lista que las tiene).
 */
export class XenonCascadeElement extends LitElement {
  static override properties: PropertyDeclarations = {
    /** Lo que tarda cada fila en llegar, en milisegundos. */
    duration: { type: Number },
    /** Lo que espera cada fila a la anterior, en milisegundos; si no se pone, va al compás de `duration`. */
    delay: { type: Number },
  };

  static override styles = css`
    :host { display: block; overflow: clip; }
    :host(:not([seen])) ::slotted(*) { opacity: 0; }
  `;

  declare duration: number;
  declare delay: number | undefined;

  #watch: IntersectionObserver | undefined;
  #running: Animation[] = [];

  constructor() {
    super();
    this.duration = 520;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasAttribute('seen')) return;
    this.#watch = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) this.play();
    }, { threshold: 0.3 });
    this.#watch.observe(this);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#watch?.disconnect();
  }

  protected override render() {
    return html`<slot></slot>`;
  }

  /** Repite la caída desde el principio. */
  play(): void {
    this.#watch?.disconnect();
    this.setAttribute('seen', '');
    for (const animation of this.#running) animation.cancel();
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rows = this.children.length === 1 && this.children[0]!.children.length ? [...this.children[0]!.children] : [...this.children];
    const drop = Math.max(160, this.clientHeight * 0.6);
    const delay = this.delay ?? this.duration * 0.135;
    this.#running = still ? [] : rows.map((row, i) =>
      row.animate(
        [
          { transform: `perspective(600px) translateY(${drop}px) translateZ(160px) rotateX(-50deg)`, opacity: 0, easing: 'cubic-bezier(0.2, 0.6, 0.3, 1)' },
          { opacity: 1, offset: 0.35 },
          { transform: 'perspective(600px) translateY(0) translateZ(0) rotateX(0deg)', opacity: 1 },
        ],
        { duration: this.duration, delay: i * delay, fill: 'backwards' },
      ),
    );
    const mine = this.#running;
    Promise.all(mine.map((animation) => animation.finished)).then(
      () => mine === this.#running && this.dispatchEvent(new CustomEvent('cascade-end')),
      () => {},
    );
  }
}

if (!customElements.get('xenon-cascade')) customElements.define('xenon-cascade', XenonCascadeElement);

declare global {
  interface HTMLElementTagNameMap {
    'xenon-cascade': XenonCascadeElement;
  }
}
