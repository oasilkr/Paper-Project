/**
 * `paper-tooltip`: rótulo que aparece al pasar el puntero por un elemento o al
 * darle el foco.
 *
 * Comportamiento, estilos y animaciones tomados de `@polymer/paper-tooltip` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, html, LitElement, type PropertyDeclarations, type PropertyValues } from 'lit';
import { IdWatch } from '../iron-behaviors/element-link.js';
import { forcedEdge } from '../paper-styles/forced-colors.js';
import { paperFontCommonBase } from '../paper-styles/typography.js';

export type PaperTooltipPosition = 'top' | 'bottom' | 'left' | 'right';

/** Nombres del atributo `animation` y las clases de entrada y salida de cada uno. */
const EFFECTS: Readonly<Record<string, readonly [string, string]>> = {
  fade: ['fade-in-animation', 'fade-out-animation'],
  scale: ['scale-up-animation', 'scale-down-animation'],
  'slide-down': ['slide-down-animation', 'slide-down-animation-out'],
  none: ['no-animation', ''],
};

let tooltipIds = 0;

/** Lo que se puede pulsar sin que se entere el destino que contiene al rótulo. */
const PRESSES = ['pointerdown', 'mousedown', 'touchstart', 'click'] as const;

export const paperTooltipEffectNames: readonly string[] = Object.keys(EFFECTS);

const OPPOSITE: Readonly<Record<PaperTooltipPosition, PaperTooltipPosition>> = {
  top: 'bottom',
  bottom: 'top',
  left: 'right',
  right: 'left',
};

/**
 * `<paper-tooltip for="id">Texto</paper-tooltip>`; sin `for`, acompaña a su
 * elemento padre.
 *
 * `animation` es propio de Paper: en el original había que saberse las clases de
 * entrada y de salida.
 *
 * Accesibilidad (añadido propio): describe a su destino (`aria-describedby`,
 * además de lo que ya tuviera), salvo que repita su nombre. A la vista, Escape
 * lo quita y el puntero puede pasar sobre él sin que se vaya; con
 * `manual-mode`, las dos cosas son de la página.
 *
 * Variables: `--paper-tooltip-background` (el fondo),
 * `--paper-tooltip-text-color` (el color del texto), `--paper-tooltip-opacity`
 * (la opacidad una vez a la vista), `--paper-tooltip-delay-in` (la espera antes
 * de entrar), `--paper-tooltip-delay-out` (la espera antes de irse; 500ms con
 * `scale` y `slide-down`), `--paper-tooltip-duration-in` (lo que tarda en entrar)
 * y `--paper-tooltip-duration-out` (lo que tarda en irse).
 *
 * Partes: `tooltip` (la etiqueta, con su fondo).
 *
 * @slot - El texto.
 */
export class PaperTooltip extends LitElement {
  static override styles = css`
    :host {
      display: block;
      position: absolute;
      width: max-content;
      max-width: 320px;
      outline: none;
      z-index: 1002;
      -webkit-user-select: none;
      user-select: none;
      cursor: default;
      /* Dentro de un botón o de una fila elegida, no toma sus mayúsculas ni su negrita. */
      text-transform: none;
      font-weight: normal;
    }

    :host([hidden]) {
      display: none !important;
    }

    #tooltip {
      display: block;
      position: relative;
      outline: none;
      ${paperFontCommonBase}
      font-size: 10px;
      line-height: 1;
      background-color: var(--paper-tooltip-background, #616161);
      color: var(--paper-tooltip-text-color, white);
      padding: 8px;
      border-radius: 2px;
    }

    /* El hueco hasta el destino, para llegar con el puntero sin perder el rótulo. */
    #tooltip::before {
      content: '';
      position: absolute;
      inset: var(--_bridge, 0);
      z-index: -1;
    }

    @keyframes keyFrameScaleUp {
      from { transform: scale(0); }
      to { transform: scale(1); }
    }

    @keyframes keyFrameScaleDown {
      from { transform: scale(1); }
      to { transform: scale(0); }
    }

    @keyframes keyFrameFadeInOpacity {
      from { opacity: 0; }
      to { opacity: var(--paper-tooltip-opacity, 0.9); }
    }

    @keyframes keyFrameFadeOutOpacity {
      from { opacity: var(--paper-tooltip-opacity, 0.9); }
      to { opacity: 0; }
    }

    @keyframes keyFrameSlideDownIn {
      0% { transform: translateY(-2000px); opacity: 0; }
      10% { opacity: 0.2; }
      100% { transform: translateY(0); opacity: var(--paper-tooltip-opacity, 0.9); }
    }

    @keyframes keyFrameSlideDownOut {
      0% { transform: translateY(0); opacity: var(--paper-tooltip-opacity, 0.9); }
      10% { opacity: 0.2; }
      100% { transform: translateY(-2000px); opacity: 0; }
    }

    .fade-in-animation,
    .scale-up-animation,
    .slide-down-animation,
    .no-animation {
      animation-delay: var(--paper-tooltip-delay-in, 500ms);
      animation-duration: var(--paper-tooltip-duration-in, 500ms);
      animation-iteration-count: 1;
      animation-fill-mode: forwards;
    }

    .fade-out-animation,
    .scale-down-animation,
    .slide-down-animation-out {
      animation-duration: var(--paper-tooltip-duration-out, 500ms);
      animation-iteration-count: 1;
      animation-fill-mode: forwards;
    }

    .fade-in-animation {
      opacity: 0;
      animation-name: keyFrameFadeInOpacity;
      animation-timing-function: ease-in;
    }

    .fade-out-animation {
      opacity: var(--paper-tooltip-opacity, 0.9);
      animation-delay: var(--paper-tooltip-delay-out, 0ms);
      animation-name: keyFrameFadeOutOpacity;
      animation-timing-function: ease-in;
    }

    .scale-up-animation {
      transform: scale(0);
      opacity: var(--paper-tooltip-opacity, 0.9);
      animation-name: keyFrameScaleUp;
      animation-timing-function: ease-in;
    }

    .scale-down-animation {
      transform: scale(1);
      opacity: var(--paper-tooltip-opacity, 0.9);
      animation-delay: var(--paper-tooltip-delay-out, 500ms);
      animation-name: keyFrameScaleDown;
      animation-timing-function: ease-in;
    }

    .slide-down-animation {
      transform: translateY(-2000px);
      opacity: 0;
      animation-name: keyFrameSlideDownIn;
      animation-timing-function: cubic-bezier(0, 0, 0.2, 1);
    }

    .slide-down-animation-out {
      transform: translateY(0);
      opacity: var(--paper-tooltip-opacity, 0.9);
      animation-delay: var(--paper-tooltip-delay-out, 500ms);
      animation-name: keyFrameSlideDownOut;
      animation-timing-function: cubic-bezier(0.4, 0, 1, 1);
    }

    .no-animation {
      opacity: 0;
      animation-name: keyFrameFadeInOpacity;
      animation-duration: 1ms;
    }

    .cancel-animation {
      animation-delay: -30s !important;
    }

    .hidden {
      display: none !important;
    }

    @media (prefers-reduced-motion: reduce) {
      .scale-up-animation,
      .slide-down-animation {
        transform: none;
        opacity: 0;
        animation-name: keyFrameFadeInOpacity;
      }

      .scale-down-animation,
      .slide-down-animation-out {
        animation-name: keyFrameFadeOutOpacity;
      }
    }

    @media (forced-colors: active) {
      #tooltip {
        ${forcedEdge}
      }
    }
  `;

  static override properties: PropertyDeclarations = {
    for: { type: String },
    manualMode: { type: Boolean, attribute: 'manual-mode' },
    position: { type: String },
    fitToVisibleBounds: { type: Boolean, attribute: 'fit-to-visible-bounds' },
    offset: { type: Number },
    animationDelay: { type: Number, attribute: 'animation-delay' },
    animation: { type: String },
    animationEntry: { type: String, attribute: 'animation-entry' },
    animationExit: { type: String, attribute: 'animation-exit' },
  };

  /** El `id` del elemento al que acompaña. Sin él, es su padre. */
  declare for: string | null | undefined;
  /** No sale ni se va solo: la página usa `show()` y `hide()`. */
  declare manualMode: boolean;
  /** De qué lado sale. */
  declare position: PaperTooltipPosition;
  /** Si no cabe en la ventana, cambia de lado o se corre hasta que quepa. */
  declare fitToVisibleBounds: boolean;
  /** Los píxeles que lo separan de su elemento. */
  declare offset: number;
  /** Los milisegundos de espera antes de salir. Sin él, manda la variable. */
  declare animationDelay: number | null | undefined;
  /** Cómo entra y se va: `fade`, `scale`, `slide-down` o `none`. */
  declare animation: string | null | undefined;
  /** La clase de su animación de entrada; manda sobre `animation`. */
  declare animationEntry: string | null | undefined;
  /** La clase de su animación de salida; manda sobre `animation`. */
  declare animationExit: string | null | undefined;

  private _showing = false;
  private _playing = false;
  private _anchor: Element | null = null;
  private _listening: Element | null = null;
  /** El destino puede llegar después, o cambiarse por otro. */
  private readonly _targetWatch = new IdWatch(this, () => this._findTarget());
  /** Lo que tiene puesta la descripción, y con qué atributo. */
  private _described: { target: Element; attribute: 'aria-describedby' | 'aria-description' } | null = null;

  constructor() {
    super();
    this.manualMode = false;
    this.position = 'bottom';
    this.fitToVisibleBounds = false;
    this.offset = 14;
    // Mientras no se ve, no debe retener al puntero que pasa de largo.
    this.addEventListener('mouseenter', () => {
      if (!this.manualMode && !this._visible) this.hide();
    });
    this.addEventListener('mouseleave', (event) => {
      if (!this.manualMode) this._leave(event);
    });
    for (const type of PRESSES) this.addEventListener(type, this._onPress, { passive: type === 'touchstart' });
  }

  /** El elemento al que acompaña: el de `for` o, sin él, el padre. */
  get target(): Element | null {
    const parent = this.parentNode;
    if (this.for) {
      const root = this.getRootNode() as Document | ShadowRoot | Element;
      return root.querySelector(`#${CSS.escape(this.for)}`);
    }
    if (parent instanceof ShadowRoot) return parent.host;
    return parent instanceof Element ? parent : null;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) this.setAttribute('role', 'tooltip');
    if (!this.hasAttribute('tabindex')) this.setAttribute('tabindex', '-1');
    // Oculto a medias, su texto no llega a la descripción de su destino; y a la
    // vista, se sumaría al nombre del que lo contiene.
    if (!this.hasAttribute('aria-hidden')) this.setAttribute('aria-hidden', 'true');
    this.id ||= `paper-tooltip-${++tooltipIds}`;
    this._targetWatch.watch([this.for]);
    this._findTarget();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._targetWatch.stop();
    this._unlisten();
    this._undescribe();
    this._reset();
  }

  protected override updated(changed: PropertyValues): void {
    const has = (name: string) => changed.has(name as keyof PaperTooltip);
    if (has('for')) this._targetWatch.watch([this.for]);
    if (has('for') || has('manualMode')) this._findTarget();
    if (this._showing && (has('position') || has('offset') || has('fitToVisibleBounds'))) this.updatePosition();
  }

  override render() {
    const delay = this.animationDelay;
    return html`<div
      id="tooltip"
      part="tooltip"
      class="hidden"
      style=${typeof delay === 'number' ? `--paper-tooltip-delay-in: ${delay}ms` : ''}
      @animationend=${this._onAnimationEnd}
    >
      <slot @slotchange=${this._describe}></slot>
    </div>`;
  }

  /** Muestra el rótulo, si tiene algo que decir. */
  show(): void {
    if (this._showing || !this.isConnected) return;
    if (!this.hasUpdated) this.performUpdate();
    this._describe();
    if (!this._hasText()) return;
    const tooltip = this._tooltip!;
    this._showing = true;
    window.addEventListener('keydown', this._onKeydown, true);
    tooltip.className = '';
    this.updatePosition();
    this._play(this._animationName(0));
  }

  /** Oculta el rótulo; si aún estaba entrando, lo quita sin animación de salida. */
  hide(): void {
    if (!this._showing) return;
    if (this._playing) {
      this._reset();
      return;
    }
    this._showing = false;
    window.removeEventListener('keydown', this._onKeydown, true);
    this._tooltip!.className = '';
    this._play(this._animationName(1));
  }

  /** Lo mismo que `show()` con `'entry'` y que `hide()` con `'exit'`. */
  playAnimation(type: 'entry' | 'exit'): void {
    if (type === 'entry') this.show();
    else if (type === 'exit') this.hide();
  }

  /** Salta al final de la animación en curso. */
  cancelAnimation(): void {
    this._tooltip?.classList.add('cancel-animation');
  }

  /** Coloca el rótulo junto a su destino. */
  updatePosition(): void {
    const anchor = this._anchor;
    if (!anchor || !this.getClientRects().length) return;
    // Desde (0, 0) se mide el origen real, sea cual sea el bloque contenedor.
    Object.assign(this.style, { left: '0px', top: '0px', right: 'auto', bottom: 'auto' });
    const origin = this.getBoundingClientRect();
    const target = anchor.getBoundingClientRect();
    const place = (position: PaperTooltipPosition): [number, number] => {
      const centerX = target.left + (target.width - origin.width) / 2;
      const centerY = target.top + (target.height - origin.height) / 2;
      switch (position) {
        case 'top':
          return [centerX, target.top - origin.height - this.offset];
        case 'left':
          return [target.left - origin.width - this.offset, centerY];
        case 'right':
          return [target.right + this.offset, centerY];
        default:
          return [centerX, target.bottom + this.offset];
      }
    };
    let position = this.position in OPPOSITE ? this.position : 'bottom';
    let [x, y] = place(position);
    if (this.fitToVisibleBounds) {
      const width = document.documentElement.clientWidth;
      const height = document.documentElement.clientHeight;
      const vertical = position === 'top' || position === 'bottom';
      const fits = ([left, top]: [number, number]) =>
        vertical ? top >= 0 && top + origin.height <= height : left >= 0 && left + origin.width <= width;
      // Si no cabe en su lado y sí en el contrario, se cambia; después se acota.
      const other = place(OPPOSITE[position]);
      if (!fits([x, y]) && fits(other)) {
        [x, y] = other;
        position = OPPOSITE[position];
      }
      x = Math.max(0, Math.min(x, width - origin.width));
      y = Math.max(0, Math.min(y, height - origin.height));
    }
    this.style.left = `${x - origin.left}px`;
    this.style.top = `${y - origin.top}px`;
    const gap = `${-Math.max(0, this.offset)}px`;
    const sides = (['bottom', 'left', 'top', 'right'] as const).map((side) => (side === position ? gap : '0px'));
    this.style.setProperty('--_bridge', sides.join(' '));
  }

  private get _tooltip(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('#tooltip') ?? null;
  }

  private get _text(): string {
    const slot = this.renderRoot?.querySelector('slot');
    const nodes = slot?.assignedNodes({ flatten: true }) ?? [this];
    return nodes.map((node) => node.textContent ?? '').join('').trim().replace(/\s+/g, ' ');
  }

  private _hasText(): boolean {
    return this._text !== '';
  }

  /** Pasada la espera, aunque siga entrando. */
  private get _visible(): boolean {
    if (!this._showing) return false;
    return this._tooltip!.getAnimations().every((one) => one.effect?.getComputedTiming().progress != null);
  }

  /** Enlaza el rótulo con su destino, para quien no lo ve. */
  private readonly _describe = (): void => {
    this._undescribe();
    const target = this._anchor;
    const text = this._text;
    if (!target || !this.isConnected || !text || text === this._nameOf(target)) return;
    if (target.shadowRoot && this.getRootNode() === target.shadowRoot) {
      // Desde fuera no se alcanza un `id` de dentro: va el texto.
      if (target.hasAttribute('aria-description')) return;
      target.setAttribute('aria-description', text);
      this._described = { target, attribute: 'aria-description' };
      return;
    }
    const ids = (target.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
    if (ids.includes(this.id)) return;
    target.setAttribute('aria-describedby', [...ids, this.id].join(' '));
    this._described = { target, attribute: 'aria-describedby' };
  };

  private _undescribe(): void {
    const described = this._described;
    if (!described) return;
    this._described = null;
    const { target, attribute } = described;
    const rest =
      attribute === 'aria-description'
        ? []
        : (target.getAttribute(attribute) ?? '').split(/\s+/).filter((id) => id && id !== this.id);
    if (rest.length) target.setAttribute(attribute, rest.join(' '));
    else target.removeAttribute(attribute);
  }

  /** El nombre a la vista del destino: su `aria-label` o su texto, sin el del rótulo. */
  private _nameOf(target: Element): string {
    const label = target.getAttribute('aria-label') ?? target.getAttribute('alt');
    const own = () => [...target.childNodes].filter((node) => !(node instanceof PaperTooltip)).map((node) => node.textContent ?? '').join('');
    return (label ?? own()).trim().replace(/\s+/g, ' ');
  }

  /** Clase de entrada (0) o de salida (1). */
  private _animationName(index: 0 | 1): string {
    const own = index === 0 ? this.animationEntry : this.animationExit;
    return own || (EFFECTS[this.animation ?? ''] ?? EFFECTS['fade']!)[index];
  }

  private _play(name: string): void {
    const tooltip = this._tooltip!;
    this._playing = true;
    if (name) tooltip.classList.add(...name.split(/\s+/));
    // Sin animación (nombre desconocido o anulada con CSS) no llegará `animationend`.
    if (!tooltip.getAnimations().length) this._finish();
  }

  private readonly _onAnimationEnd = (event: AnimationEvent): void => {
    // El contenido puede traer sus propias animaciones.
    if (event.target === event.currentTarget) this._finish();
  };

  private _finish(): void {
    this._playing = false;
    if (!this._showing) this._reset();
  }

  private _reset(): void {
    this._showing = false;
    window.removeEventListener('keydown', this._onKeydown, true);
    this._playing = false;
    const tooltip = this._tooltip;
    if (tooltip) tooltip.className = 'hidden';
  }

  private _findTarget(): void {
    this._unlisten();
    if (!this.isConnected) return;
    this._anchor = this.target;
    this._describe();
    const anchor = this._anchor;
    if (!anchor || this.manualMode) return;
    anchor.addEventListener('mouseenter', this._show);
    anchor.addEventListener('focus', this._show);
    anchor.addEventListener('mouseleave', this._leave as EventListener);
    anchor.addEventListener('blur', this._hide);
    anchor.addEventListener('click', this._hide);
    this._listening = anchor;
  }

  private _unlisten(): void {
    const anchor = this._listening;
    if (!anchor) return;
    anchor.removeEventListener('mouseenter', this._show);
    anchor.removeEventListener('focus', this._show);
    anchor.removeEventListener('mouseleave', this._leave as EventListener);
    anchor.removeEventListener('blur', this._hide);
    anchor.removeEventListener('click', this._hide);
    this._listening = null;
  }

  private readonly _show = (): void => this.show();

  private readonly _hide = (): void => this.hide();

  /** Pasar del destino al rótulo que ya se ve, o volver, no es salir. */
  private readonly _leave = (event: MouseEvent): void => {
    const next = event.relatedTarget;
    if (this._visible && next instanceof Node && (this.contains(next) || this._anchor?.contains(next))) return;
    this.hide();
  };

  private readonly _onPress = (event: Event): void => {
    event.stopPropagation();
    // El rótulo admite el foco: al pulsarlo se lo quitaría al destino.
    if (event.type === 'mousedown') event.preventDefault();
  };

  private readonly _onKeydown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || this.manualMode) return;
    // Es lo que está encima: lo de debajo se cierra con la siguiente.
    if (this._visible) {
      event.preventDefault();
      event.stopPropagation();
    }
    this.hide();
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-tooltip': PaperTooltip;
  }
}

if (!customElements.get('paper-tooltip')) customElements.define('paper-tooltip', PaperTooltip);
