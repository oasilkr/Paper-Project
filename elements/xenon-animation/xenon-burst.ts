/**
 * `xenon-burst`: una onda que estalla donde se pulsa y descubre otra vista.
 *
 * Propio de Paper: Polymer no lo tiene. En revisión: todavía sin pruebas
 * propias ni página de documentación.
 */
import { LitElement, css, html, type PropertyDeclarations, type PropertyValues } from 'lit';

/**
 * Varias vistas en el mismo sitio. Al cambiar de una a otra, una onda sale del
 * punto pulsado, lo tapa todo y se desvanece sobre la vista nueva.
 *
 * Un botón con `burst-to` lleva a la vista de ese número, contando desde 0. Si
 * la vista tiene un elemento con `burst-focus`, el foco va a él; si no, a ella.
 *
 * Escape vuelve a la vista desde la que se abrió, y la onda sale del botón que
 * la abrió; antes, lo que haya dentro cierra lo suyo (una lista, por ejemplo).
 * Con `no-escape` no hace nada.
 *
 * Eventos: `selected-changed` (al cambiar de vista, con `detail.value`).
 *
 * Ranuras: la de serie (las vistas, una por hijo).
 *
 * Partes: `wave` (la onda).
 *
 * Variables: `--xenon-burst-color` (el color de la onda).
 */
export class XenonBurstElement extends LitElement {
  static override properties: PropertyDeclarations = {
    /** El número de la vista que se ve, contando desde 0. */
    selected: { type: Number, reflect: true },
    /** Lo que dura la onda, en milisegundos: cuantos menos, más rápido estalla. */
    duration: { type: Number },
    /** Escape no vuelve a la vista anterior. */
    noEscape: { type: Boolean, attribute: 'no-escape' },
  };

  static override styles = css`
    :host { display: grid; position: relative; overflow: clip; }
    ::slotted(*) { grid-area: 1 / 1; min-width: 0; }
    ::slotted([inert]) { visibility: hidden; }
    #wave {
      position: absolute;
      inset: 0;
      z-index: 1;
      visibility: hidden;
      background: var(--xenon-burst-color, light-dark(#fff, #303030));
    }
  `;

  declare selected: number;
  declare duration: number;
  declare noEscape: boolean;

  #origin: { x: number; y: number } | undefined;
  #running: Animation | undefined;
  #covered = false;
  /** Por dónde se llegó a la vista actual. */
  #opener: { button: HTMLElement; view: number } | undefined;
  #escaped = false;

  constructor() {
    super();
    this.selected = 0;
    this.duration = 700;
    this.noEscape = false;
    this.addEventListener('click', this.#click);
    this.addEventListener('keydown', this.#key);
  }

  protected override render() {
    return html`<slot @slotchange=${this.#show}></slot><div id="wave" part="wave"></div>`;
  }

  #click = (event: MouseEvent): void => {
    const button = event.composedPath().find((node): node is HTMLElement => node instanceof HTMLElement && node.hasAttribute('burst-to'));
    if (!button || button.closest('xenon-burst') !== this) return;
    // Con el teclado no hay punto pulsado: sale del centro del botón.
    const box = button.getBoundingClientRect();
    const pointed = event.detail > 0;
    this.#origin = { x: pointed ? event.clientX : box.left + box.width / 2, y: pointed ? event.clientY : box.top + box.height / 2 };
    const to = Number(button.getAttribute('burst-to'));
    if (to !== this.selected && to !== this.#opener?.view) this.#opener = { button, view: this.selected };
    this.selected = to;
  };

  #key = (event: KeyboardEvent): void => {
    const opener = this.#opener;
    if (event.key !== 'Escape' || event.defaultPrevented || this.noEscape || !opener || opener.view === this.selected) return;
    event.preventDefault();
    const box = opener.button.getBoundingClientRect();
    this.#origin = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    this.#escaped = true;
    this.selected = opener.view;
  };

  #show = (): void => {
    // Un campo puede soltar el foco con el mismo Escape.
    const focused = this.#escaped || this.matches(':focus-within');
    this.#escaped = false;
    const views = [...this.children] as HTMLElement[];
    views.forEach((view, i) => view.toggleAttribute('inert', i !== this.selected));
    const view = views[this.selected];
    if (!focused || !view || view.matches(':focus-within')) return;
    if (this.#opener?.view === this.selected && view.contains(this.#opener.button)) return this.#opener.button.focus({ preventScroll: true });
    const target = view.matches('[burst-focus]') ? view : view.querySelector<HTMLElement>('[burst-focus]');
    if (target) return target.focus({ preventScroll: true });
    if (!view.hasAttribute('tabindex')) view.tabIndex = -1;
    view.style.outline = 'none';
    view.focus({ preventScroll: true });
  };

  protected override updated(changed: PropertyValues): void {
    if (!changed.has('selected') || changed.get('selected') === undefined) return;
    this.dispatchEvent(new CustomEvent('selected-changed', { detail: { value: this.selected } }));
    // Si la onda aún no lo ha tapado todo, basta con que descubra la vista nueva.
    if (!this.#running || this.#covered) void this.#burst();
  }

  async #burst(): Promise<void> {
    this.#running?.cancel();
    this.#covered = false;
    const origin = this.#origin;
    this.#origin = undefined;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return this.#show();

    const wave = this.renderRoot.querySelector<HTMLElement>('#wave')!;
    const box = this.getBoundingClientRect();
    const x = origin ? origin.x - box.left : box.width / 2;
    const y = origin ? origin.y - box.top : box.height / 2;
    const whole = Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y)) + 2;
    const circle = (radius: number) => `circle(${radius}px at ${x}px ${y}px)`;
    const grow = wave.animate(
      [
        { visibility: 'visible', opacity: 0.6, clipPath: circle(0), easing: 'cubic-bezier(0.4, 0, 0.6, 1)' },
        { visibility: 'visible', opacity: 1, clipPath: circle(whole * 0.6), offset: 0.6 },
        { visibility: 'visible', opacity: 1, clipPath: circle(whole) },
      ],
      { duration: this.duration * 0.5, fill: 'both' },
    );
    this.#running = grow;
    try {
      await grow.finished;
      this.#covered = true;
      this.#show();
      const fade = wave.animate([{ visibility: 'visible', opacity: 1 }, { visibility: 'visible', opacity: 0 }], { duration: this.duration * 0.4, delay: this.duration * 0.1, fill: 'both', easing: 'ease-out' });
      this.#running = fade;
      grow.cancel();
      await fade.finished;
      fade.cancel();
      this.#running = undefined;
    } catch {
      // Cancelada: ya ha salido otra onda.
    }
  }
}

if (!customElements.get('xenon-burst')) customElements.define('xenon-burst', XenonBurstElement);

declare global {
  interface HTMLElementTagNameMap {
    'xenon-burst': XenonBurstElement;
  }
}
