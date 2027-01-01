/**
 * `xenon-send`: el avión de papel sale del botón, da la vuelta y vuelve.
 *
 * Propio de Paper: Polymer no lo tiene.
 */
import { LitElement, css, html, type PropertyDeclarations, type PropertyValues } from 'lit';
import './xenon-send-icons.js';

/**
 * Al pulsar el botón, el avión despega y cruza lo que haya encima mientras el
 * botón espera con tres puntos; al volver, el botón enseña el visto.
 *
 * De serie da una vuelta y termina. Si la página llama a `preventDefault()` en
 * `send`, sigue volando hasta que se ponga `sent`.
 *
 * Eventos: `send` (al pulsar el botón) y `sent-changed` (al terminar, con
 * `detail.value`).
 *
 * Ranuras: `trigger` (el botón).
 *
 * Partes: `plane` (el avión) y `done` (el círculo del visto).
 *
 * Variables: `--xenon-send-trigger-top` (la altura a la que está el botón) y
 * `--xenon-send-trigger-right` (lo que se separa del borde derecho).
 *
 * @slot - El contenido, sobre el que vuela el avión.
 */
export class XenonSendElement extends LitElement {
  static override properties: PropertyDeclarations = {
    sending: { type: Boolean, reflect: true },
    sent: { type: Boolean, reflect: true },
    sentLabel: { type: String, attribute: 'sent-label' },
    duration: { type: Number },
  };

  static override styles = css`
    :host { display: block; position: relative; overflow: clip; }
    ::slotted([slot='trigger']) {
      position: absolute;
      z-index: 1;
      top: var(--xenon-send-trigger-top, 0);
      right: var(--xenon-send-trigger-right, 16px);
    }
    :host([sending]) ::slotted([slot='trigger']), :host([sent]) ::slotted([slot='trigger']) { color: transparent !important; }
    #plane, #over { position: absolute; z-index: 2; left: 0; top: 0; pointer-events: none; }
    #plane { color: #fff; visibility: hidden; filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.3)); }
    #over { display: grid; place-items: center; }
    #dots { grid-area: 1 / 1; display: flex; gap: 4px; visibility: hidden; }
    :host([sending]) #dots { visibility: visible; }
    #dots i { width: 6px; height: 6px; border-radius: 50%; background: currentColor; animation: dot calc(var(--_time) * 0.35) infinite ease-in-out both; }
    #dots i:nth-child(2) { animation-delay: calc(var(--_time) * 0.06); }
    #dots i:nth-child(3) { animation-delay: calc(var(--_time) * 0.12); }
    @keyframes dot { 0%, 70%, 100% { transform: scale(0.35); } 35% { transform: scale(1); } }
    #done { grid-area: 1 / 1; display: grid; place-items: center; width: 100%; height: 100%; border-radius: 50%; background: light-dark(#fff, #424242); box-shadow: 0 2px 4px rgba(0, 0, 0, 0.3); transform: scale(0); }
    #done iron-icon { color: light-dark(#00897b, #80cbc4); clip-path: inset(0 100% 0 0); }
    :host([sent]) #done { transform: none; transition: transform calc(var(--_time) * 0.135) cubic-bezier(0.34, 1.56, 0.64, 1); }
    :host([sent]) #done iron-icon { clip-path: inset(0); transition: clip-path calc(var(--_time) * 0.1) calc(var(--_time) * 0.08) ease-out; }
    #said { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    @media (prefers-reduced-motion: reduce) {
      #dots i { animation: none; }
      :host([sent]) #done, :host([sent]) #done iron-icon { transition: none; }
    }
  `;

  /** Si se está enviando. */
  declare sending: boolean;
  /** Si ya se ha enviado. */
  declare sent: boolean;
  /** Lo que se anuncia al terminar. */
  declare sentLabel: string;
  /** Lo que dura una vuelta, en milisegundos; los puntos y el visto van a su compás. */
  declare duration: number;

  #flight: Animation[] = [];

  constructor() {
    super();
    this.sending = false;
    this.sent = false;
    this.sentLabel = 'Enviado';
    this.duration = 2600;
  }

  protected override render() {
    return html`
      <slot></slot>
      <slot name="trigger" @click=${this.#press}></slot>
      <div id="over" style="--_time: ${this.duration}ms">
        <div id="dots"><i></i><i></i><i></i></div>
        <div id="done" part="done"><iron-icon icon="xenon-send:check"></iron-icon></div>
      </div>
      <iron-icon id="plane" part="plane" icon="xenon-send:send"></iron-icon>
      <div id="said" role="status">${this.sent ? this.sentLabel : ''}</div>
    `;
  }

  #press = (): void => {
    if (this.sending) return;
    // Los puntos son del color de su icono; hay que mirarlo antes de esconderlo.
    const trigger = this.querySelector(':scope > [slot=trigger]');
    if (trigger && !this.sent) this.renderRoot.querySelector<HTMLElement>('#dots')!.style.color = getComputedStyle(trigger).color;
    this.sent = false;
    this.sending = true;
    const free = this.dispatchEvent(new CustomEvent('send', { bubbles: true, composed: true, cancelable: true }));
    void this.updateComplete.then(() => this.#fly(free));
  };

  protected override updated(changed: PropertyValues): void {
    if (!changed.has('sent')) return;
    if (this.sent) this.#place();
    if (changed.get('sent') === undefined) return;
    this.dispatchEvent(new CustomEvent('sent-changed', { detail: { value: this.sent } }));
    if (this.sent) this.sending = false;
  }

  /** Pone los puntos y el visto sobre el botón, y dice dónde está su centro. */
  #place(): { x: number; y: number; w: number } | undefined {
    const trigger = this.querySelector<HTMLElement>(':scope > [slot=trigger]');
    if (!trigger) return undefined;
    const host = this.getBoundingClientRect();
    const box = trigger.getBoundingClientRect();
    const [left, top] = [box.left - host.left, box.top - host.top];
    Object.assign(this.renderRoot.querySelector<HTMLElement>('#over')!.style, { width: `${box.width}px`, height: `${box.height}px`, transform: `translate(${left}px, ${top}px)` });
    return { x: left + box.width / 2, y: top + box.height / 2, w: host.width };
  }

  async #fly(once: boolean): Promise<void> {
    const at = this.#place();
    if (!at) return;
    const { x, y, w } = at;
    const plane = this.renderRoot.querySelector<HTMLElement>('#plane')!;

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (once) this.sent = true;
      return;
    }
    const high = y * 0.3;
    const low = y * 0.84;
    // Sale por la derecha, cruza el cielo hacia la izquierda y vuelve por abajo.
    plane.style.offsetPath = `path("M ${x} ${y} C ${x + 30} ${y - 20} ${w + 70} ${y - 50} ${w + 60} ${high + 30} C ${w + 50} ${high - 10} ${w * 0.9} ${high - 8} ${w * 0.75} ${high} C ${w * 0.5} ${high + 14} ${w * 0.2} ${high + 34} ${-40} ${high + 50} C ${-130} ${high + 74} ${-110} ${low - 14} ${-30} ${low - 6} C ${w * 0.3} ${low + 6} ${w * 0.6} ${y - 6} ${x} ${y}")`;
    const timing: KeyframeAnimationOptions = { duration: this.duration };
    const laps = async (): Promise<boolean> => {
      this.#flight = [
        plane.animate([{ offsetDistance: '0%', easing: 'cubic-bezier(0.5, 0, 0.7, 0.7)' }, { offsetDistance: '30%', offset: 0.28, easing: 'cubic-bezier(0.3, 0.3, 0.7, 0.8)' }, { offsetDistance: '100%' }], timing),
        plane.animate([{ visibility: 'visible', scale: '1' }, { visibility: 'visible', scale: '0.75', offset: 0.3 }, { visibility: 'visible', scale: '0.75', offset: 0.92 }, { visibility: 'visible', scale: '0.3' }], timing),
      ];
      try { await Promise.all(this.#flight.map((animation) => animation.finished)); } catch { return false; }
      return this.isConnected && this.sending;
    };
    while (await laps()) {
      if (!once) continue;
      this.sent = true;
      return;
    }
  }
}

if (!customElements.get('xenon-send')) customElements.define('xenon-send', XenonSendElement);

declare global {
  interface HTMLElementTagNameMap {
    'xenon-send': XenonSendElement;
  }
}
