/**
 * `xenon-assemble`: una pantalla que se arma pieza por pieza.
 *
 * Propio de Paper: Polymer no lo tiene. En revisión: todavía sin pruebas
 * propias ni página de documentación.
 */
import { LitElement, css, html, type PropertyDeclarations, type PropertyValues } from 'lit';

const LEAVE = 0.28;
const SOFT = 'cubic-bezier(0.4, 0, 0.2, 1)';

/**
 * Varias vistas en el mismo sitio. Al cambiar, las piezas de una se retiran, lo
 * que comparten viaja de un sitio al otro y las de la nueva llegan por turno.
 *
 * Un botón con `assemble-to` lleva a la vista de ese número, contando desde 0.
 * Dos elementos con el mismo `shared`, uno en cada vista, son la misma pieza.
 * Con `enter` se dice cómo llega una: `left` o `right` (entra por ese lado y se
 * estira), `up` (sube desde abajo) o `fade` (aparece, que es lo de serie).
 *
 * Eventos: `selected-changed` (al cambiar de vista, con `detail.value`).
 *
 * Ranuras: la de serie (las vistas, una por hijo).
 */
export class XenonAssembleElement extends LitElement {
  static override properties: PropertyDeclarations = {
    /** El número de la vista que se ve, contando desde 0. */
    selected: { type: Number, reflect: true },
    /** Lo que dura el movimiento, en milisegundos. */
    duration: { type: Number },
  };

  static override styles = css`
    :host { display: grid; position: relative; overflow: clip; }
    ::slotted(*) { grid-area: 1 / 1; min-width: 0; }
    ::slotted([inert]:not([leaving])) { visibility: hidden; }
  `;

  declare selected: number;
  declare duration: number;

  #running: Animation[] = [];

  constructor() {
    super();
    this.selected = 0;
    this.duration = 1000;
    this.addEventListener('click', this.#click);
  }

  protected override render() {
    return html`<slot @slotchange=${this.#show}></slot>`;
  }

  #click = (event: MouseEvent): void => {
    const button = event.composedPath().find((node): node is Element => node instanceof Element && node.hasAttribute('assemble-to'));
    if (button?.closest('xenon-assemble') === this) this.selected = Number(button.getAttribute('assemble-to'));
  };

  #show = (): void => {
    const focused = this.matches(':focus-within');
    const views = [...this.children] as HTMLElement[];
    views.forEach((view, i) => view.toggleAttribute('inert', i !== this.selected));
    const view = views[this.selected];
    if (!focused || !view || view.matches(':focus-within')) return;
    if (!view.hasAttribute('tabindex')) view.tabIndex = -1;
    view.style.outline = 'none';
    view.focus({ preventScroll: true });
  };

  protected override updated(changed: PropertyValues): void {
    const before = changed.get('selected') as number | undefined;
    if (!changed.has('selected') || before === undefined) return;
    this.dispatchEvent(new CustomEvent('selected-changed', { detail: { value: this.selected } }));
    void this.#assemble(this.children[before] as HTMLElement | undefined, this.children[this.selected] as HTMLElement | undefined);
  }

  /** Lo que se mueve por su cuenta en una vista, en el orden en que está escrito. */
  #pieces(view: HTMLElement): HTMLElement[] {
    return [...view.querySelectorAll<HTMLElement>('*')].filter((one) =>
      one.hasAttribute('enter') || (one.parentElement === view && !one.hasAttribute('shared') && !one.querySelector('[enter], [shared]')));
  }

  async #assemble(old: HTMLElement | undefined, view: HTMLElement | undefined): Promise<void> {
    for (const animation of this.#running) animation.cancel();
    this.#running = [];
    for (const one of this.children) one.removeAttribute('leaving');
    this.#show();
    if (!old || !view || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    old.setAttribute('leaving', '');

    const timing: KeyframeAnimationOptions = { duration: this.duration, fill: 'both' };
    const host = this.getBoundingClientRect();
    const run: Animation[] = [];

    for (const one of this.#pieces(old)) {
      const away = one.getAttribute('enter') === 'up' ? `0 ${host.bottom - one.getBoundingClientRect().top}px` : '0 0';
      run.push(one.animate([{ opacity: 1, translate: '0 0', easing: SOFT }, { opacity: away === '0 0' ? 0 : 1, translate: away, offset: LEAVE }, { opacity: 0, translate: away }], timing));
    }

    for (const one of view.querySelectorAll<HTMLElement>('[shared]')) {
      const twin = old.querySelector<HTMLElement>(`[shared="${CSS.escape(one.getAttribute('shared')!)}"]`);
      if (!twin) continue;
      const to = one.getBoundingClientRect();
      const from = twin.getBoundingClientRect();
      const x = from.left + from.width / 2 - to.left - to.width / 2;
      const y = from.top + from.height / 2 - to.top - to.height / 2;
      run.push(
        twin.animate([{ opacity: 0 }, { opacity: 0 }], timing),
        one.animate([{ transform: `translate(${x}px, ${y}px) scale(${from.width / to.width})`, easing: SOFT }, { transform: 'none', offset: 0.45 }, { transform: 'none' }], timing),
      );
    }

    const pieces = this.#pieces(view);
    pieces.forEach((one, i) => {
      const start = LEAVE + 0.32 * (i / Math.max(1, pieces.length - 1));
      const way = one.getAttribute('enter');
      const box = one.getBoundingClientRect();
      if (way === 'up') {
        const below = `0 ${host.bottom - box.top}px`;
        run.push(one.animate([{ translate: below }, { translate: below, offset: start, easing: SOFT }, { translate: '0 0', offset: start + 0.35 }, { translate: '0 0' }], timing));
      } else if (way === 'left' || way === 'right') {
        const left = way === 'left';
        const outside = left ? host.left - box.left - box.height : host.right - box.right + box.height;
        const rest = box.width - box.height;
        const round = getComputedStyle(one).borderTopLeftRadius;
        const drop = `inset(0 ${left ? rest : 0}px 0 ${left ? 0 : rest}px round ${box.height / 2}px)`;
        // El margen negativo del final deja ver la sombra.
        const full = `inset(0 round ${round})`;
        const whole = `inset(-8px -8px -8px -8px round ${round})`;
        const { color } = getComputedStyle(one);
        run.push(
          one.animate([{ translate: `${outside}px 0` }, { translate: `${outside}px 0`, offset: start, easing: 'ease-out' }, { translate: '0 0', offset: start + 0.16 }, { translate: '0 0' }], timing),
          one.animate([{ clipPath: drop }, { clipPath: drop, offset: start + 0.1, easing: SOFT }, { clipPath: full, offset: start + 0.34 }, { clipPath: whole, offset: start + 0.36 }, { clipPath: whole }], timing),
          one.animate([{ color: 'transparent' }, { color: 'transparent', offset: start + 0.24 }, { color, offset: start + 0.4 }, { color }], timing),
        );
      } else {
        run.push(one.animate([{ opacity: 0, translate: '0 12px' }, { opacity: 0, translate: '0 12px', offset: start, easing: 'ease-out' }, { opacity: 1, translate: '0 0', offset: start + 0.3 }, { opacity: 1, translate: '0 0' }], timing));
      }
    });

    this.#running = run;
    try { await Promise.all(run.map((animation) => animation.finished)); } catch { return; }
    if (this.#running !== run) return;
    old.removeAttribute('leaving');
    for (const animation of run) animation.cancel();
    this.#running = [];
  }
}

if (!customElements.get('xenon-assemble')) customElements.define('xenon-assemble', XenonAssembleElement);

declare global {
  interface HTMLElementTagNameMap {
    'xenon-assemble': XenonAssembleElement;
  }
}
