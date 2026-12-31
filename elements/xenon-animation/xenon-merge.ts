/**
 * `xenon-merge`: varias tarjetas se funden en una.
 *
 * Propio de Paper: Polymer no lo tiene. En revisión: todavía sin pruebas
 * propias ni página de documentación.
 */
import { LitElement, css, html, unsafeCSS, type PropertyDeclarations, type PropertyValues } from 'lit';

const SOFT = 'cubic-bezier(0.4, 0, 0.2, 1)';
const LOW = '0 2px 2px 0 rgba(0, 0, 0, 0.14), 0 1px 5px 0 rgba(0, 0, 0, 0.12), 0 3px 1px -2px rgba(0, 0, 0, 0.2)';
const HIGH = '0 16px 24px 2px rgba(0, 0, 0, 0.14), 0 6px 30px 5px rgba(0, 0, 0, 0.12), 0 8px 10px -5px rgba(0, 0, 0, 0.4)';

/**
 * La última tarjeta pasa por encima de las demás, se juntan todas en una hoja y
 * dos ondas desde el centro descubren lo que hay en ella. Al separarlas, lo
 * mismo al revés.
 *
 * Un elemento con `merge-toggle`, en una tarjeta o en la hoja, las junta o las
 * separa. Escape las separa (con `no-escape`, no hace nada).
 *
 * Eventos: `merged-changed` (al juntarse o separarse, con `detail.value`).
 *
 * Ranuras: la de serie (las tarjetas, una por hijo) y `result` (la hoja).
 *
 * Partes: `wave` (la primera onda).
 *
 * Variables: `--xenon-merge-gap` (el hueco entre tarjetas),
 * `--xenon-merge-background` (el color de la hoja) y `--xenon-merge-wave` (el de
 * la primera onda).
 */
export class XenonMergeElement extends LitElement {
  static override properties: PropertyDeclarations = {
    /** Si están juntas. */
    merged: { type: Boolean, reflect: true },
    /** Lo que dura el movimiento, en milisegundos. */
    duration: { type: Number },
    /** Escape no hace nada. */
    noEscape: { type: Boolean, attribute: 'no-escape' },
  };

  static override styles = css`
    :host { display: grid; }
    #cards, #result { grid-area: 1 / 1; min-width: 0; }
    #cards { display: flex; flex-direction: column; justify-content: center; gap: var(--xenon-merge-gap, 12px); }
    #result { position: relative; display: grid; }
    #cards[inert], #result[inert] { visibility: hidden; }
    :host([moving]) #cards, :host([moving]) #result { visibility: visible; }
    #sheet, #hold { position: absolute; inset: 0; border-radius: 2px; visibility: hidden; }
    #sheet { background: var(--xenon-merge-background, light-dark(#fff, #303030)); box-shadow: ${unsafeCSS(LOW)}; }
    #hold { overflow: clip; }
    #wave { position: absolute; inset: 0; background: var(--xenon-merge-wave, light-dark(#e0e0e0, #424242)); }
    :host([moving]) #sheet, :host([moving]) #hold { visibility: visible; }
    ::slotted([slot='result']) { position: relative; min-width: 0; outline: none; }
  `;

  declare merged: boolean;
  declare duration: number;
  declare noEscape: boolean;

  #running: Animation[] = [];
  #pressed: HTMLElement | undefined;

  constructor() {
    super();
    this.merged = false;
    this.duration = 1500;
    this.noEscape = false;
    this.addEventListener('click', this.#click);
    this.addEventListener('keydown', this.#key);
  }

  protected override render() {
    return html`
      <div id="cards" ?inert=${this.merged}><slot></slot></div>
      <div id="result" ?inert=${!this.merged}>
        <div id="sheet"></div>
        <div id="hold"><div id="wave" part="wave"></div></div>
        <slot name="result"></slot>
      </div>
    `;
  }

  #click = (event: MouseEvent): void => {
    const toggle = event.composedPath().find((node): node is HTMLElement => node instanceof HTMLElement && node.hasAttribute('merge-toggle'));
    if (toggle?.closest('xenon-merge') !== this) return;
    if (!this.merged) this.#pressed = toggle;
    this.merged = !this.merged;
  };

  #key = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || event.defaultPrevented || this.noEscape || !this.merged) return;
    event.preventDefault();
    this.merged = false;
  };

  #focused = false;

  protected override willUpdate(changed: PropertyValues): void {
    // Antes de pintar: al volverse inerte, lo que tenga el foco lo pierde.
    if (changed.has('merged')) this.#focused = this.matches(':focus-within');
  }

  protected override updated(changed: PropertyValues): void {
    if (!changed.has('merged') || changed.get('merged') === undefined) return;
    this.dispatchEvent(new CustomEvent('merged-changed', { detail: { value: this.merged } }));
    void this.#play();
    if (!this.#focused) return;
    const sheet = this.querySelector<HTMLElement>(':scope > [slot=result]');
    if (this.merged && sheet && !sheet.hasAttribute('tabindex')) sheet.tabIndex = -1;
    (this.merged ? sheet : this.#pressed)?.focus({ preventScroll: true });
  }

  async #play(): Promise<void> {
    if (this.#running.length) {
      for (const animation of this.#running) animation.reverse();
    } else {
      this.#running = this.#build();
      if (!this.merged) for (const animation of this.#running) { animation.currentTime = animation.effect!.getTiming().duration as number; animation.reverse(); }
    }
    this.toggleAttribute('moving', true);
    const wanted = this.merged;
    try { await Promise.all(this.#running.map((animation) => animation.finished)); } catch { return; }
    if (wanted !== this.merged || !this.#running.length) return;
    this.toggleAttribute('moving', false);
    for (const animation of this.#running) animation.cancel();
    this.#running = [];
  }

  #build(): Animation[] {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timing: KeyframeAnimationOptions = { duration: still ? 1 : this.duration, fill: 'both' };
    const part = (id: string) => this.renderRoot.querySelector<HTMLElement>(id)!;
    const sheet = part('#sheet').getBoundingClientRect();
    const cards = [...this.children].filter((one): one is HTMLElement => one instanceof HTMLElement && !one.slot);
    const boxes = cards.map((card) => card.getBoundingClientRect());
    const last = cards.length - 1;
    const gap = last > 0 ? boxes[1]!.top - boxes[0]!.bottom : 0;
    // La última pasa al segundo puesto, y las demás bajan uno.
    const order = cards.map((_, i) => i);
    if (last > 1) order.splice(1, 0, order.pop()!);
    let top = boxes[0]?.top ?? 0;
    const tops: number[] = [];
    for (const i of order) { tops[i] = top; top += boxes[i]!.height + gap; }

    const run = cards.flatMap((card, i) => {
      const box = boxes[i]!;
      const lifted = i === last && last > 1;
      const swap = `translate(0, ${tops[i]! - box.top}px)`;
      const tall = sheet.height / cards.length;
      const join = `translate(${sheet.left - box.left}px, ${sheet.top + order.indexOf(i) * tall - box.top}px) scale(${sheet.width / box.width}, ${tall / box.height})`;
      return [
        card.animate([{ transform: 'none', easing: SOFT }, { transform: swap, offset: 0.3 }, { transform: swap, offset: 0.34, easing: SOFT }, { transform: join, offset: 0.46 }, { transform: join }], { ...timing }),
        card.animate([{ transformOrigin: '0 0', position: 'relative', zIndex: lifted ? 1 : 0 }, { transformOrigin: '0 0', position: 'relative', zIndex: lifted ? 1 : 0 }], timing),
        card.animate([{ opacity: 1 }, { opacity: 1, offset: 0.46 }, { opacity: 0, offset: 0.47 }, { opacity: 0 }], timing),
        ...(lifted ? [card.animate([{ boxShadow: LOW }, { boxShadow: HIGH, offset: 0.1 }, { boxShadow: HIGH, offset: 0.2 }, { boxShadow: LOW, offset: 0.32 }, { boxShadow: LOW }], timing)] : []),
        ...[...card.children].map((child) => child.animate([{ opacity: 1 }, { opacity: 1, offset: 0.28 }, { opacity: 0, offset: 0.36 }, { opacity: 0 }], timing)),
      ];
    });

    const whole = Math.hypot(sheet.width, sheet.height) / 2 + 2;
    const wave = (from: number, to: number): Keyframe[] => [
      { clipPath: 'circle(0px at 50% 50%)' },
      { clipPath: 'circle(0px at 50% 50%)', offset: from, easing: 'ease-in-out' },
      { clipPath: `circle(${whole}px at 50% 50%)`, offset: to },
      ...(to < 1 ? [{ clipPath: `circle(${whole}px at 50% 50%)` }] : []),
    ];
    run.push(part('#sheet').animate([{ opacity: 0 }, { opacity: 0, offset: 0.45 }, { opacity: 1, offset: 0.46 }, { opacity: 1 }], timing), part('#wave').animate(wave(0.5, 0.72), timing));
    for (const one of this.querySelectorAll(':scope > [slot=result]')) run.push(one.animate(wave(0.75, 1), timing));
    return run;
  }
}

if (!customElements.get('xenon-merge')) customElements.define('xenon-merge', XenonMergeElement);

declare global {
  interface HTMLElementTagNameMap {
    'xenon-merge': XenonMergeElement;
  }
}
