/**
 * `xenon-morph`: lo que se pulsa crece hasta convertirse en lo que abre.
 *
 * Propio de Paper: Polymer no lo tiene. En revisión: todavía sin pruebas
 * propias ni página de documentación.
 */
import { LitElement, css, html, type PropertyDeclarations, type PropertyValues } from 'lit';

interface Box { x: number; y: number; w: number; h: number }
interface Layer { view: HTMLElement; source: HTMLElement | undefined }

const STEPS = 40;
const mix = (from: number, to: number, p: number) => from + (to - from) * p;
/** La curva de siempre: arranca pronto y se posa despacio. */
const ease = (t: number) => (t < 0.3 ? (t / 0.3) ** 2 * 0.3 : 1 - (1 - (t - 0.3) / 0.7) ** 3 * 0.7);

const boxOf = (element: Element): Box => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left, y: top, w: width, h: height };
};

const radiusOf = (element: Element, width: number): number => {
  const value = getComputedStyle(element).borderTopLeftRadius;
  return value.endsWith('%') ? (parseFloat(value) / 100) * width : parseFloat(value) || 0;
};

/**
 * Una pantalla y las que se abren desde ella. Cualquier elemento con
 * `morph-to` abre la vista de ese `id`; uno con `morph-dismiss`, o la tecla
 * Escape, vuelve por el mismo camino (con `no-escape`, la tecla no hace nada).
 * Desde una vista se puede abrir otra.
 *
 * La vista llena el elemento; con su propio `inset` ocupa solo una parte, y
 * pulsar fuera de ella también vuelve (se quita con
 * `no-cancel-on-outside-click`).
 *
 * Eventos: `selected-changed` (al abrir o volver, con `detail.value`).
 *
 * Ranuras: la de serie (la pantalla de partida) y `view` (las vistas, cada una
 * con su `id`).
 *
 * Partes: `scrim` (el velo sobre lo que queda detrás).
 *
 * Variables: `--xenon-morph-scrim` (el color del velo).
 */
export class XenonMorphElement extends LitElement {
  static override properties: PropertyDeclarations = {
    /** El `id` de la vista abierta; vacío, la pantalla de partida. */
    selected: { type: String, reflect: true },
    /** Lo que dura el movimiento, en milisegundos. */
    duration: { type: Number },
    /** Escape no hace nada. */
    noEscape: { type: Boolean, attribute: 'no-escape' },
    /** Pulsar fuera de la vista no hace nada. */
    noCancelOnOutsideClick: { type: Boolean, attribute: 'no-cancel-on-outside-click' },
  };

  static override styles = css`
    :host { display: grid; position: relative; overflow: clip; }
    #base { min-width: 0; }
    #scrim {
      position: absolute;
      inset: 0;
      background: var(--xenon-morph-scrim, light-dark(rgba(0, 0, 0, 0.32), rgba(0, 0, 0, 0.6)));
      opacity: 0;
      visibility: hidden;
    }
    :host([open]) #scrim { opacity: 1; visibility: visible; }
    #views { position: absolute; inset: 0; pointer-events: none; }
    :host([moving]) #views { filter: drop-shadow(0 3px 5px rgba(0, 0, 0, 0.35)); }
    ::slotted([slot='view']) {
      position: absolute;
      inset: 0;
      box-sizing: border-box;
      overflow: auto;
      visibility: hidden;
      outline: none;
      pointer-events: auto;
      background: var(--primary-background-color, light-dark(#fff, #212121));
    }
    ::slotted([slot='view'][showing]) { visibility: visible; }
  `;

  declare selected: string;
  declare duration: number;
  declare noEscape: boolean;
  declare noCancelOnOutsideClick: boolean;

  #layers: Layer[] = [];
  #pressed: HTMLElement | undefined;
  #running: { view: HTMLElement; animations: Animation[] } | undefined;

  constructor() {
    super();
    this.selected = '';
    this.duration = 380;
    this.noEscape = false;
    this.noCancelOnOutsideClick = false;
    this.addEventListener('click', this.#click);
    this.addEventListener('keydown', this.#key);
  }

  protected override render() {
    return html`<div id="base"><slot></slot></div><div id="scrim" part="scrim" @mousedown=${this.#keep} @click=${this.#outside}></div><div id="views"><slot name="view"></slot></div>`;
  }

  /** Vuelve a la vista anterior o, si no la hay, a la pantalla de partida. */
  back(): void {
    this.selected = this.#layers.at(-2)?.view.id ?? '';
  }

  #click = (event: MouseEvent): void => {
    for (const node of event.composedPath()) {
      if (node === this) return;
      if (!(node instanceof HTMLElement) || node.closest('xenon-morph') !== this) continue;
      if (node.hasAttribute('morph-dismiss')) return this.back();
      const to = node.getAttribute('morph-to');
      if (to !== null) {
        this.#pressed = node;
        this.selected = to;
        return;
      }
    }
  };

  /** El foco se queda en la vista: si no, Escape dejaría de llegar. */
  #keep = (event: MouseEvent): void => event.preventDefault();

  #outside = (): void => {
    if (!this.noCancelOnOutsideClick) this.back();
  };

  #key = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || event.defaultPrevented || this.noEscape || !this.#layers.length) return;
    event.preventDefault();
    this.back();
  };

  protected override updated(changed: PropertyValues): void {
    if (!changed.has('selected') || (changed.get('selected') === undefined && !this.selected)) return;
    this.dispatchEvent(new CustomEvent('selected-changed', { detail: { value: this.selected } }));
    const source = this.#pressed;
    this.#pressed = undefined;
    const depth = this.selected ? this.#layers.findIndex((layer) => layer.view.id === this.selected) : -1;
    const top = this.#layers.at(-1);

    if (this.selected && depth < 0) {
      this.#settle();
      const view = [...this.querySelectorAll<HTMLElement>(':scope > [slot=view]')].find((one) => one.id === this.selected);
      if (!view) return;
      const layer = { view, source: source ?? this.querySelector<HTMLElement>(`[morph-to="${CSS.escape(this.selected)}"]`) ?? undefined };
      this.#layers.push(layer);
      view.style.zIndex = String(this.#layers.length);
      void this.#play(layer, true);
    } else if (top && top.view.id !== this.selected) {
      const turned = this.#running?.view === top.view;
      if (!turned) this.#settle();
      for (const layer of this.#layers.splice(depth + 1)) if (layer !== top) layer.view.removeAttribute('showing');
      void this.#play(top, false, turned);
    }
  }

  /** Da por acabado lo que se esté moviendo. */
  #settle(): void {
    for (const animation of this.#running?.animations ?? []) animation.cancel();
    this.#running = undefined;
    for (const view of this.querySelectorAll(':scope > [slot=view]')) view.toggleAttribute('showing', this.#layers.some((layer) => layer.view === view));
    this.#frame(false);
  }

  #frame(moving: boolean): void {
    const base = this.renderRoot.querySelector('#base')!;
    this.toggleAttribute('moving', moving);
    this.toggleAttribute('open', this.#layers.length > 0);
    base.toggleAttribute('inert', this.#layers.length > 0);
    this.#layers.forEach(({ view }, i) => view.toggleAttribute('inert', i !== this.#layers.length - 1));
  }

  async #play(layer: Layer, opening: boolean, turned = false): Promise<void> {
    const { view, source } = layer;
    view.setAttribute('showing', '');
    let run = this.#running;
    if (turned && run) {
      for (const animation of run.animations) animation.reverse();
    } else {
      const animations = this.#build(layer);
      if (!opening) for (const animation of animations) { animation.currentTime = animation.effect!.getTiming().duration as number; animation.reverse(); }
      run = this.#running = { view, animations };
    }
    this.#frame(true);
    if (opening) {
      view.tabIndex = -1;
      view.focus({ preventScroll: true });
    }
    try { await Promise.all(run.animations.map((animation) => animation.finished)); } catch { return; }
    if (this.#running !== run || run.animations.some((animation) => animation.playState !== 'finished')) return;
    this.#settle();
    if (!opening) source?.focus({ preventScroll: true });
  }

  #build({ view, source }: Layer): Animation[] {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timing: KeyframeAnimationOptions = { duration: still ? 1 : this.duration, fill: 'both' };
    const end = boxOf(view);
    // Sin un origen a la vista, sale del centro.
    const start = source ? boxOf(source) : { x: end.x + end.w * 0.4, y: end.y + end.h * 0.4, w: end.w * 0.2, h: end.h * 0.2 };
    const from = source ? radiusOf(source, start.w) : 0;
    const to = radiusOf(view, end.w);
    const grow: Keyframe[] = [];
    for (let i = 0; i <= STEPS; i++) {
      const p = ease(i / STEPS);
      const scale = mix(start.w, end.w, p) / end.w;
      const height = Math.min(end.h, mix(start.h, end.h, p) / scale);
      grow.push({
        transform: `translate(${mix(start.x, end.x, p) - end.x}px, ${mix(start.y, end.y, p) - end.y}px) scale(${scale})`,
        clipPath: `inset(0 0 ${end.h - height}px 0 round ${Math.min(mix(from, to, p) / scale, height / 2)}px)`,
        transformOrigin: '0 0',
      });
    }
    const scrim = this.renderRoot.querySelector('#scrim')!;
    return [
      view.animate(grow, timing),
      view.animate([{ opacity: 0 }, { opacity: 1, offset: 0.16 }, { opacity: 1 }], timing),
      ...[...view.children].map((child) => child.animate([{ opacity: 0 }, { opacity: 0, offset: 0.22 }, { opacity: 1, offset: 0.75 }, { opacity: 1 }], timing)),
      ...(this.#layers.length > 1 ? [] : [scrim.animate([{ opacity: 0, visibility: 'visible' }, { opacity: 1, visibility: 'visible', offset: 0.5 }, { opacity: 1, visibility: 'visible' }], timing)]),
    ];
  }
}

if (!customElements.get('xenon-morph')) customElements.define('xenon-morph', XenonMorphElement);

declare global {
  interface HTMLElementTagNameMap {
    'xenon-morph': XenonMorphElement;
  }
}
