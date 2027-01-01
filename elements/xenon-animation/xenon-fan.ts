/**
 * `xenon-fan`: un botón que suelta otros en abanico, como gotas.
 *
 * Propio de Paper: Polymer no lo tiene.
 */
import { LitElement, css, html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { onEscape } from './xenon-escape.js';

/**
 * Los botones salen de detrás del principal, estirándose hasta soltarse, y
 * vuelven a él al cerrar: pulsando otra vez, eligiendo uno, fuera o con Escape
 * (esto último se quita con `no-escape`).
 *
 * Eventos: `opened-changed` (al abrirse o cerrarse, con `detail.value`).
 *
 * Ranuras: `trigger` (el botón principal).
 *
 * @slot - Los botones que salen.
 */
export class XenonFanElement extends LitElement {
  static override properties: PropertyDeclarations = {
    opened: { type: Boolean, reflect: true },
    distance: { type: Number },
    from: { type: Number },
    to: { type: Number },
    closeIcon: { type: String, attribute: 'close-icon' },
    duration: { type: Number },
    noEscape: { type: Boolean, attribute: 'no-escape' },
  };

  static override styles = css`
    :host { display: inline-block; position: relative; vertical-align: middle; }
    #drops, svg { position: absolute; inset: 0; pointer-events: none; }
    svg { width: 0; height: 0; }
    #drops { filter: url(#goo); visibility: hidden; }
    :host([moving]) #drops { visibility: visible; }
    #drops div { position: absolute; border-radius: 50%; }
    slot[name='trigger'] { display: flex; }
    ::slotted(:not([slot])) { position: absolute; margin: 0; translate: -50% -50%; }
    :host(:not([opened]):not([moving])) ::slotted(:not([slot])) { visibility: hidden; }
    ::slotted([slot='trigger']) { position: relative; z-index: 1; }
  `;

  /** Si se ven los botones. */
  declare opened: boolean;
  /** Lo que se alejan del principal, en píxeles, de centro a centro. */
  declare distance: number;
  /** El ángulo del primero, en grados: 0 es a la derecha y 90, arriba. */
  declare from: number;
  /** El ángulo del último, en grados. */
  declare to: number;
  /** El icono del botón principal mientras está abierto. */
  declare closeIcon: string;
  /** Lo que dura el movimiento, en milisegundos. */
  declare duration: number;
  /** Escape no hace nada. */
  declare noEscape: boolean;

  #running: Animation[] = [];
  #icon: string | null = null;

  constructor() {
    super();
    this.opened = false;
    this.distance = 68;
    this.from = 90;
    this.to = 180;
    this.closeIcon = 'close';
    this.duration = 420;
    this.noEscape = false;
    onEscape(this, () => {
      if (this.noEscape || !this.opened) return false;
      this.close();
      return true;
    });
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated && this.opened) document.addEventListener('click', this.#outside, true);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    document.removeEventListener('click', this.#outside, true);
  }

  protected override render() {
    return html`
      <svg aria-hidden="true"><filter id="goo" x="-300%" y="-300%" width="700%" height="700%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="5"></feGaussianBlur><feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9"></feColorMatrix></filter></svg>
      <div id="drops"></div>
      <slot @click=${this.close} ?inert=${!this.opened}></slot>
      <slot name="trigger" @click=${this.toggle}></slot>
    `;
  }

  /** Suelta los botones. */
  open(): void {
    this.opened = true;
  }

  /** Los recoge. */
  close(): void {
    this.opened = false;
  }

  /** Los suelta o los recoge. */
  toggle(): void {
    this.opened = !this.opened;
  }

  #outside = (event: Event): void => {
    if (!event.composedPath().includes(this)) this.close();
  };

  get #trigger(): HTMLElement | null {
    return this.querySelector<HTMLElement>(':scope > [slot=trigger]');
  }

  protected override updated(changed: PropertyValues): void {
    const trigger = this.#trigger;
    if (!changed.has('opened') || !trigger) return;
    trigger.setAttribute('aria-expanded', String(this.opened));
    for (const one of this.querySelectorAll(':scope > :not([slot])')) one.toggleAttribute('inert', !this.opened);
    // Nace como esté: sin moverse ni avisar.
    const born = changed.get('opened') === undefined;
    if (born && !this.opened) return;
    document[this.opened ? 'addEventListener' : 'removeEventListener']('click', this.#outside, true);
    this.#turn(trigger, born);
    if (born) return void this.#spread();
    this.dispatchEvent(new CustomEvent('opened-changed', { detail: { value: this.opened } }));
    if (!this.opened && this.querySelector(':scope > :not([slot]):focus-within')) trigger.focus({ preventScroll: true });
    void this.#play(trigger);
  }

  async #play(trigger: HTMLElement): Promise<void> {
    if (this.#running.length) {
      for (const animation of this.#running) animation.reverse();
    } else {
      this.toggleAttribute('moving', true);
      this.#running = this.#build(trigger);
      if (!this.opened) for (const animation of this.#running) { animation.currentTime = animation.effect!.getTiming().duration as number; animation.reverse(); }
    }
    const wanted = this.opened;
    try { await Promise.all(this.#running.map((animation) => animation.finished)); } catch { return; }
    if (wanted !== this.opened || !this.#running.length) return;
    this.toggleAttribute('moving', false);
    for (const animation of this.#running) animation.cancel();
    this.#running = [];
  }

  /** El icono cambia a media vuelta, cuando está de canto. */
  #turn(trigger: HTMLElement, now: boolean): void {
    if (!this.closeIcon || !('icon' in trigger)) return;
    this.#icon ??= trigger.getAttribute('icon');
    const icon = this.opened ? this.closeIcon : this.#icon;
    setTimeout(() => {
      if (icon === (this.opened ? this.closeIcon : this.#icon) && icon) trigger.setAttribute('icon', icon);
    }, now || matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : this.duration * 0.25);
  }

  /** Pone cada botón en su ángulo, y dice dónde: lo que se aparta del centro. */
  #spread(): Array<{ one: HTMLElement; x: number; y: number }> {
    return [...this.querySelectorAll<HTMLElement>(':scope > :not([slot])')].map((one, i, { length }) => {
      const angle = ((this.from + (this.to - this.from) * (length < 2 ? 0 : i / (length - 1))) * Math.PI) / 180;
      const x = Math.cos(angle) * this.distance;
      const y = -Math.sin(angle) * this.distance;
      one.style.left = `calc(50% + ${x}px)`;
      one.style.top = `calc(50% + ${y}px)`;
      return { one, x, y };
    });
  }

  #build(trigger: HTMLElement): Animation[] {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timing: KeyframeAnimationOptions = { duration: still ? 0 : this.duration, fill: 'both' };
    const drops = this.renderRoot.querySelector<HTMLElement>('#drops')!;
    const host = this.getBoundingClientRect();
    const box = trigger.getBoundingClientRect();
    const centre = { x: box.left - host.left + box.width / 2, y: box.top - host.top + box.height / 2 };
    const color = getComputedStyle(trigger).backgroundColor;
    const drop = (size: number) => {
      const one = document.createElement('div');
      Object.assign(one.style, { width: `${size}px`, height: `${size}px`, left: `${centre.x - size / 2}px`, top: `${centre.y - size / 2}px`, background: color });
      return one;
    };
    const ones = this.#spread();
    const shadows = ones.map(({ one }) => drop(one.offsetWidth));
    drops.replaceChildren(drop(box.width - 2), ...shadows);

    return ones.flatMap(({ one, x, y }, i) => {
      // Los de más lejos en la fila salen un poco después, y todos se pasan un poco antes de posarse.
      const start = 0.3 * ((ones.length - 1 - i) / ones.length);
      const landed = start + 0.7;
      const travel = (dx: number, dy: number) => [
        { transform: `translate(${-dx}px, ${-dy}px) scale(0.6)`, easing: 'linear' },
        { transform: `translate(${-dx}px, ${-dy}px) scale(0.6)`, offset: start, easing: 'cubic-bezier(0.3, 0, 0.3, 1)' },
        { transform: `translate(${dx * 0.1}px, ${dy * 0.1}px) scale(1)`, offset: start + 0.45, easing: 'ease-in-out' },
        { transform: 'none', offset: landed },
        { transform: 'none' },
      ];
      const shadow = shadows[i]!;
      const away = `${x}px ${y}px`;
      shadow.style.translate = away;
      return [
        one.animate(travel(x, y), timing),
        shadow.animate(travel(x, y), timing),
        one.animate([{ opacity: 0 }, { opacity: 0, offset: start + 0.32 }, { opacity: 1, offset: start + 0.5 }, { opacity: 1 }], timing),
      ];
    }).concat(trigger.animate([{ rotate: '0deg' }, { rotate: '90deg', offset: 0.25, easing: 'step-end' }, { rotate: '-90deg', offset: 0.2501 }, { rotate: '0deg', offset: 0.6 }, { rotate: '0deg' }], timing));
  }
}

if (!customElements.get('xenon-fan')) customElements.define('xenon-fan', XenonFanElement);

declare global {
  interface HTMLElementTagNameMap {
    'xenon-fan': XenonFanElement;
  }
}
