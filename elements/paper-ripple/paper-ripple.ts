/**
 * `paper-ripple` sobre Lit.
 *
 * Comportamiento y curvas tomados de `@polymer/paper-ripple` 3.0.2,
 * reimplementados con Web Animations API.
 * Valores originales: Copyright (c) 2014 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, type PropertyValues } from 'lit';
import { fromRowAction } from '../iron-behaviors/row-action.js';
import { reducedMotion } from '../iron-behaviors/reduced-motion.js';

const MAX_RADIUS = 300;
const OUTER_OPACITY_PER_SECOND = 0.3;
const EXPANSION_BASE = 80;
const EXPANSION_STEPS = 20;

export interface RipplePoint {
  clientX: number;
  clientY: number;
}

interface Wave {
  node: HTMLElement;
  released: boolean;
}

/**
 * Onda Material que nace en el punto de contacto. Cubre a su elemento padre
 * (o al host del shadow root que lo contiene), que debe estar posicionado, y
 * reacciona a su puntero y a las teclas Enter y Espacio.
 *
 * Atributos: `initial-opacity`, `opacity-decay-velocity`, `recenters`,
 * `center`, `hold-down`, `noink` y `animating`.
 *
 * `wave-speed` multiplica la velocidad con que crece la onda: `1` es la del
 * original, `0.8` la hace un 20 % más lenta y `2` el doble de rápida. Sin él
 * (o con un valor que no sea mayor que 0) se usa la del original. Propio de
 * Paper.
 *
 * `color` da el color de la onda (`#43559d`, `red`…). Sin él, como en el
 * original, la onda toma el `color` CSS heredado. Propio de Paper.
 * La clase `circle` recorta la onda en círculo. El color es el `color` CSS.
 *
 * Evento: `ripple-end` (terminó de desvanecerse la última onda).
 *
 * En el original se llamaba `transitionend`.
 */
export class PaperRipple extends LitElement {
  static override styles = css`
    :host {
      display: block;
      position: absolute;
      inset: 0;
      overflow: hidden;
      border-radius: inherit;
      pointer-events: none;
    }

    /* Recorte correcto con esquinas redondeadas mientras se anima. */
    :host([animating]) {
      transform: translate3d(0, 0, 0);
    }

    :host(.circle) {
      border-radius: 50%;
    }

    :host([hidden]) {
      display: none !important;
    }

    .background,
    .wave {
      position: absolute;
      pointer-events: none;
      background: var(--paper-ripple-own-color, currentColor);
    }

    .background {
      inset: 0;
      opacity: 0;
    }

    .wave {
      border-radius: 50%;
    }
  `;

  static override properties = {
    initialOpacity: { type: Number, attribute: 'initial-opacity' },
    opacityDecayVelocity: { type: Number, attribute: 'opacity-decay-velocity' },
    waveSpeed: { type: Number, attribute: 'wave-speed' },
    color: { type: String },
    recenters: { type: Boolean },
    center: { type: Boolean },
    noink: { type: Boolean },
    holdDown: { type: Boolean, attribute: 'hold-down' },
  };

  /** La opacidad con la que nace. */
  declare initialOpacity: number;
  /** Lo rápido que se desvanece al soltar: cuánta opacidad pierde por segundo. */
  declare opacityDecayVelocity: number;
  /** Multiplica la velocidad de crecimiento de la onda; sin él, la original. */
  declare waveSpeed: number | undefined;
  /** Color de la onda; sin él, el `color` CSS heredado. */
  declare color: string | undefined;
  /** La onda se va hacia el centro mientras crece. */
  declare recenters: boolean;
  /** La onda nace en el centro, se pulse donde se pulse. */
  declare center: boolean;
  /** No responde al puntero ni al teclado; sus métodos sí funcionan. */
  declare noink: boolean;

  private _holdDown = false;
  private readonly _waves = new Set<Wave>();
  /** Fondo común a todas las ondas, como en el original: varias no oscurecen más. */
  private _background: HTMLElement | null = null;
  /** `undefined`: automático (padre o host). `null`: sin escucha. */
  private _explicitTarget: EventTarget | null | undefined;
  private _boundTarget: EventTarget | null = null;

  constructor() {
    super();
    this.initialOpacity = 0.25;
    this.opacityDecayVelocity = 0.8;
    this.recenters = false;
    this.center = false;
    this.noink = false;
  }

  /** Mientras es `true`, la onda se queda pulsada. */
  get holdDown(): boolean {
    return this._holdDown;
  }

  set holdDown(value: boolean) {
    if (value === this._holdDown) return;
    this._holdDown = value;
    if (!this.isConnected) return;
    if (value) this._holdWave();
    else this.upAction();
  }

  /**
   * Elemento cuyos eventos disparan la onda. Por defecto, el padre o el host.
   * Con `null` no escucha nada y se maneja solo con sus métodos.
   */
  get target(): EventTarget | null {
    if (this._explicitTarget !== undefined) return this._explicitTarget;
    const parent = this.parentNode;
    if (parent instanceof ShadowRoot) return parent.host;
    return parent;
  }

  set target(value: EventTarget | null) {
    this._explicitTarget = value;
    if (this.isConnected) this._listen();
  }

  /** Ondas activas. */
  get ripples(): readonly HTMLElement[] {
    return [...this._waves].map((wave) => wave.node);
  }

  /** `true` mientras haya alguna onda. */
  get animating(): boolean {
    return this._waves.size > 0;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('color')) {
      if (this.color) this.style.setProperty('--paper-ripple-own-color', this.color);
      else this.style.removeProperty('--paper-ripple-own-color');
    }
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._listen();
    if (this._holdDown) this._holdWave();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._unlisten();
    for (const wave of this._waves) this._remove(wave);
  }

  /** Baja por interacción: respeta `noink`. */
  uiDownAction(point?: RipplePoint): void {
    if (!this.noink) this.downAction(point);
  }

  /** Suelta por interacción: respeta `noink`. */
  uiUpAction(): void {
    if (!this.noink) this.upAction();
  }

  /** Inicia una onda, aunque haya `noink`. Sin `point`, nace en el centro. */
  downAction(point?: RipplePoint): void {
    const root = this.shadowRoot;
    if (!root || !this.isConnected || (this._holdDown && this._waves.size > 0)) return;

    const box = this.getBoundingClientRect();
    const middle = { x: box.width / 2, y: box.height / 2 };
    const start =
      point && !this.center ? { x: point.clientX - box.left, y: point.clientY - box.top } : middle;
    const radius = Math.min(Math.hypot(box.width, box.height), MAX_RADIUS) * 1.1 + 5;
    const speed = this.waveSpeed && this.waveSpeed > 0 ? this.waveSpeed : 1;
    const seconds = (1.1 - 0.2 * (radius / MAX_RADIUS)) / speed;
    const size = Math.max(box.width, box.height);

    // El fondo sigue a la onda más nueva: mientras esté pulsada, no se ve.
    if (!this._background) {
      this._background = document.createElement('div');
      this._background.className = 'background';
      root.append(this._background);
    }
    for (const animation of this._background.getAnimations()) animation.cancel();

    const node = document.createElement('div');
    node.className = 'wave';
    node.style.left = `${start.x - radius}px`;
    node.style.top = `${start.y - radius}px`;
    node.style.width = node.style.height = `${radius * 2}px`;
    node.style.opacity = String(this.initialOpacity);

    root.append(node);
    this._waves.add({ node, released: false });
    this.toggleAttribute('animating', true);

    const frames: Keyframe[] = [];
    for (let step = 0; step <= EXPANSION_STEPS; step++) {
      const t = step / EXPANSION_STEPS;
      const scale = step === EXPANSION_STEPS ? 1 : 1 - Math.pow(EXPANSION_BASE, -t);
      // Con `recenters` la onda se desplaza hacia el centro mientras crece.
      const pull = this.recenters && size > 0 ? Math.min(1, ((radius * scale) / size) * Math.SQRT2) : 0;
      const dx = pull * (middle.x - start.x);
      const dy = pull * (middle.y - start.y);
      frames.push({ transform: `translate(${dx}px, ${dy}px) scale(${scale})`, offset: t });
    }
    // Con menos movimiento no crece: tiñe todo de una vez y luego se desvanece.
    if (!reducedMotion()) node.animate(frames, { duration: seconds * 1000, fill: 'forwards' });
  }

  /** Suelta las ondas activas: se desvanecen y se eliminan. */
  upAction(): void {
    if (this._holdDown) return;
    const decay = this.opacityDecayVelocity;
    const opacity = this.initialOpacity;
    if (!(decay > 0)) return;
    const duration = (opacity / decay) * 1000;

    const newest = [...this._waves].at(-1);
    if (newest && !newest.released) {
      // El fondo sube mientras la onda baja y se cruzan en `peak` segundos.
      const peak = opacity / (OUTER_OPACITY_PER_SECOND + decay);
      this._background?.animate(
        [
          { opacity: 0 },
          { opacity: peak * OUTER_OPACITY_PER_SECOND, offset: decay / (OUTER_OPACITY_PER_SECOND + decay) },
          { opacity: 0 },
        ],
        { duration, fill: 'forwards' },
      );
    }

    for (const wave of this._waves) {
      if (wave.released) continue;
      wave.released = true;

      const fade = wave.node.animate([{ opacity }, { opacity: 0 }], { duration, fill: 'forwards' });
      fade.finished.then(
        () => {
          // Si el elemento se desconectó, la onda ya se retiró y no hay aviso.
          if (!this._waves.has(wave)) return;
          this._remove(wave);
          if (this._waves.size === 0) {
            this.dispatchEvent(new Event('ripple-end', { bubbles: true, composed: true }));
          }
        },
        () => this._remove(wave),
      );
    }
  }

  /** Una onda completa desde el centro. */
  simulatedRipple(): void {
    this.downAction();
    this.upAction();
  }

  private _holdWave(): void {
    if (this._waves.size === 0) this.downAction();
  }

  private _remove(wave: Wave): void {
    wave.node.remove();
    this._waves.delete(wave);
    if (this._waves.size === 0) {
      this._background?.remove();
      this._background = null;
    }
    this.toggleAttribute('animating', this._waves.size > 0);
  }

  private _listen(): void {
    this._unlisten();
    const target = this.target;
    if (!target) return;
    target.addEventListener('pointerdown', this._onPointerDown);
    target.addEventListener('keydown', this._onKeyDown);
    target.addEventListener('keyup', this._onKeyUp);
    this._boundTarget = target;
  }

  private _unlisten(): void {
    this._endPointer();
    this._boundTarget?.removeEventListener('pointerdown', this._onPointerDown);
    this._boundTarget?.removeEventListener('keydown', this._onKeyDown);
    this._boundTarget?.removeEventListener('keyup', this._onKeyUp);
    this._boundTarget = null;
  }

  private readonly _onPointerDown = (event: Event): void => {
    const pointer = event as PointerEvent;
    if (pointer.button !== 0 || this._isFromAction(pointer)) return;
    this.uiDownAction(pointer);
    window.addEventListener('pointerup', this._onPointerEnd);
    window.addEventListener('pointercancel', this._onPointerEnd);
  };

  private readonly _onPointerEnd = (): void => {
    this._endPointer();
    this.uiUpAction();
  };

  private _endPointer(): void {
    window.removeEventListener('pointerup', this._onPointerEnd);
    window.removeEventListener('pointercancel', this._onPointerEnd);
  }

  private _isFromAction(event: Event): boolean {
    return this._boundTarget !== null && fromRowAction(event, this._boundTarget);
  }

  private _isActivationKey(event: KeyboardEvent): boolean {
    return !(event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey);
  }

  private readonly _onKeyDown = (event: Event): void => {
    const key = event as KeyboardEvent;
    if (!this._isActivationKey(key) || this._isFromAction(key)) return;
    if (key.key === 'Enter') {
      this.uiDownAction();
      this.uiUpAction();
    } else if (key.key === ' ' && !key.repeat) {
      this.uiDownAction();
    }
  };

  private readonly _onKeyUp = (event: Event): void => {
    if ((event as KeyboardEvent).key === ' ') this.uiUpAction();
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-ripple': PaperRipple;
  }
}

if (!customElements.get('paper-ripple')) customElements.define('paper-ripple', PaperRipple);
