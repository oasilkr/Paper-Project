/**
 * `xenon-reveal`: un botón que se convierte en el panel que abre.
 *
 * Propio de Paper: Polymer no lo tiene.
 */
import { LitElement, css, html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { onEscape } from './xenon-escape.js';

const STEPS = 48;
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const inOut = (n: number) => (n < 0.5 ? 4 * n ** 3 : 1 - (-2 * n + 2) ** 3 / 2);

/**
 * Un botón que viaja en curva hasta el centro, crece como un círculo y se convierte en el panel.
 * Al cerrar, el mismo camino al revés; y si se cierra a medias, vuelve desde donde esté.
 *
 * Si en el panel hay un botón con `reveal-icon`, el círculo viaja hasta él y el
 * icono llega entero, ya con el dibujo de ese botón.
 *
 * Eventos: `opened-changed` (al abrirse o cerrarse, con `detail.value`).
 *
 * Ranuras: `trigger` (el botón) y `panel` (lo que se ve abierto; un botón con
 * `reveal-dismiss` lo cierra).
 *
 * Partes: `stage` (la zona que se llena) y `panel` (el fondo del panel).
 *
 * Variables: `--xenon-reveal-trigger-top` (lo que baja el botón desde el borde
 * de arriba) y `--xenon-reveal-trigger-right` (lo que se separa del derecho).
 *
 * @slot - Lo que se ve cerrado.
 */
export class XenonRevealElement extends LitElement {
  static override properties: PropertyDeclarations = {
    opened: { type: Boolean, reflect: true },
    duration: { type: Number },
    noEscape: { type: Boolean, attribute: 'no-escape' },
  };

  static override styles = css`
    :host { display: block; position: relative; }
    #stage { display: grid; overflow: clip; }
    #closed, #shade { grid-area: 1 / 1; min-width: 0; }
    #shade { display: grid; }
    #panel { min-width: 0; outline: none; }
    :host(:not([opened]):not([moving])) #shade,
    :host([opened]:not([moving])) #closed,
    :host([opened]:not([moving])) ::slotted([slot='trigger']) { visibility: hidden; }
    :host([moving]) #shade { filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.35)); }
    ::slotted([slot='trigger']) {
      position: absolute;
      z-index: 1;
      top: var(--xenon-reveal-trigger-top, -28px);
      right: var(--xenon-reveal-trigger-right, 16px);
    }
  `;

  /** Si se ve el panel. */
  declare opened: boolean;
  /** Lo que dura el movimiento, en milisegundos. */
  declare duration: number;
  /** Escape no hace nada. */
  declare noEscape: boolean;

  #running: Animation[] = [];
  #icon: string | null = null;

  constructor() {
    super();
    this.opened = false;
    this.duration = 520;
    this.noEscape = false;
    onEscape(this, () => {
      if (this.noEscape || !this.opened) return false;
      this.close();
      return true;
    });
  }

  protected override render() {
    return html`
      <div id="stage" part="stage">
        <div id="closed" ?inert=${this.opened}><slot></slot></div>
        <div id="shade"><div id="panel" part="panel" tabindex="-1" ?inert=${!this.opened} @click=${this.#dismiss}><slot name="panel"></slot></div></div>
      </div>
      <slot name="trigger" @click=${this.open}></slot>
    `;
  }

  get #trigger(): HTMLElement | undefined {
    return this.renderRoot.querySelector<HTMLSlotElement>('slot[name=trigger]')!.assignedElements()[0] as HTMLElement | undefined;
  }

  /** Abre el panel. */
  open(): void {
    this.opened = true;
  }

  /** Lo cierra, por el mismo camino. */
  close(): void {
    this.opened = false;
  }

  #dismiss(event: MouseEvent) {
    if (event.composedPath().some((node) => node instanceof Element && node.hasAttribute('reveal-dismiss'))) this.close();
  }

  protected override updated(changed: PropertyValues): void {
    const trigger = this.#trigger;
    if (!changed.has('opened') || !trigger) return;
    trigger.setAttribute('aria-expanded', String(this.opened));
    // Nace como esté: sin moverse ni avisar.
    if (changed.get('opened') === undefined) {
      if (this.opened) void Promise.resolve((trigger as Partial<LitElement>).updateComplete).then(() => this.#tint(trigger));
      return;
    }
    this.dispatchEvent(new CustomEvent('opened-changed', { detail: { value: this.opened } }));
    this.#play();
  }

  get #landing(): HTMLElement | null {
    return this.querySelector<HTMLElement>(':scope > [slot=panel] [reveal-icon], :scope > [slot=panel][reveal-icon]');
  }

  async #play(): Promise<void> {
    const trigger = this.#trigger;
    const icon = this.#landing?.getAttribute('icon');
    if (trigger && icon) {
      this.#icon ??= trigger.getAttribute('icon');
      trigger.setAttribute('icon', this.opened ? icon : this.#icon ?? icon);
    }
    if (this.#running.length) {
      for (const animation of this.#running) animation.reverse();
    } else {
      this.toggleAttribute('moving', true);
      this.#running = this.#build();
      if (!this.opened) for (const animation of this.#running) { animation.currentTime = animation.effect!.getTiming().duration as number; animation.reverse(); }
    }
    const wanted = this.opened;
    try { await Promise.all(this.#running.map((animation) => animation.finished)); } catch { return; }
    if (wanted !== this.opened || !this.#running.length) return;
    this.toggleAttribute('moving', false);
    for (const animation of this.#running) animation.cancel();
    this.#running = [];
    if (this.opened) this.renderRoot.querySelector<HTMLElement>('#panel')!.focus({ preventScroll: true });
    else this.#trigger?.focus({ preventScroll: true });
  }

  /** El panel toma los colores del botón en reposo, no los que tiene con el foco del teclado. */
  #tint(trigger: HTMLElement): { backgroundColor: string; color: string; boxShadow: string } {
    const focused = trigger.classList.contains('keyboard-focus');
    trigger.classList.remove('keyboard-focus');
    const { backgroundColor, color, boxShadow } = getComputedStyle(trigger);
    trigger.classList.toggle('keyboard-focus', focused);
    const { style } = this.renderRoot.querySelector<HTMLElement>('#panel')!;
    style.background = backgroundColor;
    style.color = color;
    return { backgroundColor, color, boxShadow };
  }

  #build(): Animation[] {
    const trigger = this.#trigger!;
    const find = <T extends HTMLElement>(id: string) => this.renderRoot.querySelector<T>(id)!;
    const panel = find('#panel');
    const { backgroundColor, color, boxShadow } = this.#tint(trigger);

    const stage = find('#stage').getBoundingClientRect();
    const box = trigger.getBoundingClientRect();
    const radius = box.width / 2;
    const from = { x: box.left + radius - stage.left, y: box.top + radius - stage.top };
    const landing = this.#landing;
    const spot = landing?.getBoundingClientRect();
    const to = spot
      ? { x: spot.left + spot.width / 2 - stage.left, y: spot.top + spot.height / 2 - stage.top }
      : { x: stage.width / 2, y: stage.height / 2 };
    const whole = Math.hypot(Math.max(to.x, stage.width - to.x), Math.max(to.y, stage.height - to.y)) + 2;

    // Primero baja y luego se mete hacia el centro: el punto de control está justo debajo del botón.
    const where = (t: number) => {
      const p = inOut(clamp(t / 0.72));
      return { x: (1 - p * p) * from.x + p * p * to.x, y: (1 - p) ** 2 * from.y + (1 - (1 - p) ** 2) * to.y };
    };
    const size = (t: number) => radius * (whole / radius) ** (clamp((t - 0.36) / 0.6) ** 1.35);

    const travel: Keyframe[] = [];
    const grow: Keyframe[] = [];
    for (let i = 0; i <= STEPS; i++) {
      const t = i / STEPS;
      const { x, y } = where(t);
      travel.push({ transform: `translate(${x - from.x}px, ${y - from.y}px)` });
      grow.push({ clipPath: `circle(${t < 0.36 ? radius - 1 : size(t)}px at ${x}px ${y}px)` });
    }

    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timing: KeyframeAnimationOptions = { duration: still ? 0 : this.duration, fill: 'both' };
    const inside = find<HTMLSlotElement>('slot[name=panel]').assignedElements();
    const pieces = inside.length === 1 ? [...inside[0]!.children] : inside;
    return [
      trigger.animate(travel, timing),
      ...(landing
        ? [
            // El botón sigue encima, sin sombra y del color del panel: solo se ve su icono.
            trigger.animate([{ boxShadow }, { boxShadow, offset: 0.36 }, { boxShadow: 'none', offset: 0.44 }, { boxShadow: 'none' }], timing),
            landing.animate([{ opacity: 0 }, { opacity: 0 }], timing),
          ]
        : [
            trigger.animate([{ color }, { color, offset: 0.1 }, { color: 'transparent', offset: 0.34 }, { color: 'transparent' }], timing),
            trigger.animate([{ opacity: 1 }, { opacity: 1, offset: 0.36 }, { opacity: 0, offset: 0.44 }, { opacity: 0 }], timing),
          ]),
      trigger.animate([{ backgroundColor }, { backgroundColor }], timing),
      panel.animate(grow, timing),
      find('#closed').animate([{ opacity: 1, transform: 'none' }, { opacity: 1, transform: 'none', offset: 0.25 }, { opacity: 0, transform: 'translateX(-56px)', offset: 0.6 }, { opacity: 0, transform: 'translateX(-56px)' }], timing),
      ...pieces.map((piece, i) => {
        const start = 0.6 + 0.16 * (i / Math.max(1, pieces.length - 1));
        return piece.animate([{ opacity: 0 }, { opacity: 0, offset: start }, { opacity: 1, offset: start + 0.24 }, { opacity: 1 }], timing);
      }),
    ];
  }
}

if (!customElements.get('xenon-reveal')) customElements.define('xenon-reveal', XenonRevealElement);

declare global {
  interface HTMLElementTagNameMap {
    'xenon-reveal': XenonRevealElement;
  }
}
