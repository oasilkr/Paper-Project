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
 * estira), `up` (sube desde abajo), `pop` (brota de un punto), `slide-left` o
 * `slide-right` (entra y sale entera por ese lado), `drop` (un telón: se va
 * cayendo, con una hoja detrás, y vuelve subiendo), `fold` (al irse se pliega
 * hasta quedar en el `shared` que lleva dentro, y al volver se despliega desde
 * él; si la otra vista no tiene ese `shared`, hace lo que `up`), `unroll` (se desenrolla desde su borde izquierdo) o `fade` (aparece, que
 * es lo de serie).
 *
 * Eventos: `selected-changed` (al cambiar de vista, con `detail.value`).
 *
 * Ranuras: la de serie (las vistas, una por hijo).
 *
 * Variables: `--xenon-assemble-sheet` (el color de la hoja que sigue al telón).
 */
export class XenonAssembleElement extends LitElement {
  static override properties: PropertyDeclarations = {
    /** El número de la vista que se ve, contando desde 0. */
    selected: { type: Number, reflect: true },
    /** Lo que dura el movimiento, en milisegundos. */
    duration: { type: Number },
  };

  static override styles = css`
    :host { display: grid; position: relative; overflow: clip; --_sheet: var(--xenon-assemble-sheet, light-dark(#e0e0e0, #616161)); }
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

    const curtain = (one: HTMLElement, leaving: boolean): void => {
      const { height } = one.getBoundingClientRect();
      const frames: Keyframe[] = [];
      for (let i = 0; i <= 20; i++) {
        const t = i / 20;
        const at = (late: number) => { const p = Math.min(1, Math.max(0, (t - late) / 0.75)); return p * p * (3 - 2 * p); };
        // La hoja es la sombra del telón: lo mismo, un poco más tarde.
        const fall = at(0) * 1.6 * height;
        frames.push({ transform: `translateY(${fall}px)`, boxShadow: `0 ${at(0.25) * 1.6 * height - fall}px 0 0 var(--_sheet)`, offset: t * 0.6 });
      }
      frames.push({ ...frames.at(-1), offset: 1 });
      run.push(one.animate(leaving ? frames : frames.map((frame) => ({ ...frame, offset: 1 - (frame.offset as number) })).reverse(), timing));
    };
    const outside = (one: HTMLElement): string | undefined => {
      const box = one.getBoundingClientRect();
      const way = one.getAttribute('enter');
      if (way === 'slide-left') return `${host.left - box.right - 8}px 0`;
      if (way === 'slide-right') return `${host.right - box.left + 8}px 0`;
      return undefined;
    };

    /** Una tarjeta plegada: entera, en una tira a la altura de su `shared`, y solo él. */
    const folds = (one: HTMLElement): string[] | undefined => {
      if (one.getAttribute('enter') !== 'fold') return undefined;
      const other = old.contains(one) ? view : old;
      const core = [...one.querySelectorAll('[shared]')].find((it) => other.querySelector(`[shared="${CSS.escape(it.getAttribute('shared')!)}"]`))?.getBoundingClientRect();
      if (!core) return undefined;
      const box = one.getBoundingClientRect();
      const [top, right, bottom, left] = [core.top - box.top, box.right - core.right, box.bottom - core.bottom, core.left - box.left];
      return [
        `inset(-8px -8px -8px -8px round ${getComputedStyle(one).borderTopLeftRadius})`,
        `inset(${Math.max(0, top - 8)}px 0px ${Math.max(0, bottom - 8)}px 0px round 2px)`,
        `inset(${top}px ${right}px ${bottom}px ${left}px round ${core.height / 2}px)`,
      ];
    };
    const folding = (one: Element | null | undefined): boolean => one?.closest('[enter="fold"]') != null;
    // Con algo que plegar, lo demás espera a que acabe.
    const leaves = this.#pieces(old).some((one) => folds(one));
    const fly = leaves ? 0.3 : 0;
    const land = leaves ? 0.62 : 0.45;
    const lead = leaves ? 0.44 : LEAVE;

    for (const one of this.#pieces(old)) {
      const way = one.getAttribute('enter');
      const fold = folds(one);
      if (fold) {
        const [whole, strip, core] = fold;
        run.push(one.animate([
          { clipPath: whole, opacity: 1, easing: SOFT }, { clipPath: strip, opacity: 1, offset: fly * 0.55, easing: SOFT },
          { clipPath: core, opacity: 1, offset: fly }, { clipPath: core, opacity: 0, offset: fly }, { clipPath: core, opacity: 0 },
        ], timing));
        continue;
      }
      if (way === 'unroll') { run.push(one.animate([{ clipPath: 'inset(0 0 0 0)', easing: SOFT }, { clipPath: 'inset(0 100% 0 0)', offset: LEAVE / 2 }, { clipPath: 'inset(0 100% 0 0)' }], timing)); continue; }
      if (way === 'drop') { curtain(one, true); continue; }
      if (way === 'pop') { run.push(one.animate([{ scale: 1, easing: SOFT }, { scale: 0, offset: LEAVE }, { scale: 0 }], timing)); continue; }
      const gone = outside(one);
      if (gone) { run.push(one.animate([{ translate: '0 0', easing: SOFT }, { translate: gone, offset: 0.4 }, { translate: gone }], timing)); continue; }
      const away = way === 'up' || way === 'fold' ? `0 ${host.bottom - one.getBoundingClientRect().top}px` : '0 0';
      run.push(one.animate([{ opacity: 1, translate: '0 0', easing: SOFT }, { opacity: away === '0 0' ? 0 : 1, translate: away, offset: LEAVE }, { opacity: 0, translate: away }], timing));
    }

    for (const one of view.querySelectorAll<HTMLElement>('[shared]')) {
      const twin = old.querySelector<HTMLElement>(`[shared="${CSS.escape(one.getAttribute('shared')!)}"]`);
      if (!twin) continue;
      const to = one.getBoundingClientRect();
      const from = twin.getBoundingClientRect();
      const x = from.left + from.width / 2 - to.left - to.width / 2;
      const y = from.top + from.height / 2 - to.top - to.height / 2;
      // Dentro de una tarjeta plegada no se vería volar: entonces viaja la otra.
      const inside = folding(one);
      const hidden = { opacity: 0 };
      const shown = { opacity: 1 };
      if (inside) {
        run.push(
          one.animate([hidden, { ...hidden, offset: land }, { ...shown, offset: land }, shown], timing),
          twin.animate([{ transform: 'none', offset: 0 }, { transform: 'none', offset: fly, easing: SOFT }, { transform: `translate(${-x}px, ${-y}px) scale(${to.width / from.width})`, offset: land }, { transform: `translate(${-x}px, ${-y}px) scale(${to.width / from.width})` }], timing),
          twin.animate([shown, { ...shown, offset: land }, { ...hidden, offset: land }, hidden], timing),
        );
      } else {
        const there = `translate(${x}px, ${y}px) scale(${from.width / to.width})`;
        run.push(
          twin.animate([{ opacity: fly ? 1 : 0 }, { opacity: fly ? 1 : 0, offset: fly }, { ...hidden, offset: fly }, hidden], timing),
          one.animate([{ opacity: fly ? 0 : 1 }, { opacity: fly ? 0 : 1, offset: fly }, { ...shown, offset: fly }, shown], timing),
          one.animate([{ transform: there }, { transform: there, offset: fly, easing: SOFT }, { transform: 'none', offset: land }, { transform: 'none' }], timing),
        );
      }
    }

    const pieces = this.#pieces(view);
    pieces.forEach((one, i) => {
      const start = lead + (0.6 - lead) * (i / Math.max(1, pieces.length - 1));
      const way = one.getAttribute('enter');
      const box = one.getBoundingClientRect();
      const gone = outside(one);
      const fold = folds(one);
      if (fold) {
        const [whole, strip, core] = fold;
        run.push(one.animate([
          { clipPath: core, opacity: 0 }, { clipPath: core, opacity: 0, offset: land }, { clipPath: core, opacity: 1, offset: land, easing: SOFT },
          { clipPath: strip, opacity: 1, offset: land + 0.16, easing: SOFT }, { clipPath: whole, opacity: 1, offset: land + 0.34 }, { clipPath: whole, opacity: 1 },
        ], timing));
      } else if (way === 'unroll') {
        run.push(one.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 100% 0 0)', offset: start, easing: SOFT }, { clipPath: 'inset(0 0 0 0)', offset: start + 0.3 }, { clipPath: 'inset(0 0 0 0)' }], timing));
      } else if (way === 'drop') {
        curtain(one, false);
      } else if (gone) {
        run.push(one.animate([{ translate: gone }, { translate: gone, offset: 0.35, easing: SOFT }, { translate: '0 0', offset: 0.85 }, { translate: '0 0' }], timing));
      } else if (way === 'pop') {
        run.push(one.animate([{ scale: 0 }, { scale: 0, offset: start, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1.2)' }, { scale: 1, offset: start + 0.3 }, { scale: 1 }], timing));
      } else if (way === 'up' || way === 'fold') {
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
