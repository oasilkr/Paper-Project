/**
 * `paper-button` sobre Lit.
 *
 * Aspecto y comportamiento tomados de `@polymer/paper-button` 3.0.1 y de
 * `PaperButtonBehavior`.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, html, type PropertyDeclarations, type PropertyValues } from 'lit';
import '../paper-ripple/paper-ripple.js';
import { IronButtonStateElement } from '../iron-behaviors/iron-button-state.js';
import { buttonForm } from '../iron-behaviors/implicit-submit.js';
import { forcedFocus } from '../paper-styles/forced-colors.js';
import { paperMaterialElevation } from '../paper-styles/paper-material-styles.js';
import type { PaperRipple, RipplePoint } from '../paper-ripple/paper-ripple.js';

/** Evento de `active-changed`, `disabled-changed` y `focused-changed`. */
export type PaperButtonChangedEvent = CustomEvent<{ value: boolean }>;

/**
 * Botón Material, plano o elevado, con efecto de onda. La onda es un
 * `paper-ripple` que se crea en el shadow root la primera vez que hace falta.
 *
 * Atributos: `raised`, `disabled`, `toggles`, `active`, `noink`,
 * `aria-active-attribute` y `type`. De solo lectura, reflejados: `elevation`,
 * `pressed` y `focused`. Con `type="submit"`, `name` y `value` se envían con el
 * formulario, y son los del `submitter` del evento.
 *
 * Los eventos `active-changed`, `disabled-changed` y `focused-changed` son
 * síncronos: el atributo reflejado se actualiza después. Del `paper-ripple` de
 * dentro llega también `ripple-end`, que burbujea, al desvanecerse la última
 * onda; no llega si no la hubo (`noink`, `click()` por código).
 *
 * Teclado: Enter y Espacio activan el botón, también con Shift. Se ignoran con
 * Ctrl, Alt o Meta, y si otro código ya llamó a `preventDefault()` (desde un
 * listener de captura en el botón o en un ancestro).
 *
 * Estilo: se aplica desde fuera sobre `paper-button`, `paper-button[disabled]`
 * o `paper-button:focus-visible`. Variables: `--paper-button-ink-color` (el
 * color de la onda), `--paper-material-elevation-1` (la sombra de un botón
 * elevado, en reposo), `--paper-material-elevation-3` (su sombra con el foco del
 * teclado), `--paper-material-elevation-4` (su sombra pulsado o activo) y
 * `--shadow-elevation-{2,6,8}dp` (las sombras del tema: de ellas salen esas tres).
 *
 * @slot - Contenido del botón.
 */
export class PaperButton extends IronButtonStateElement {
  static override styles = [paperMaterialElevation, css`
    :host {
      display: inline-flex;
      /* En línea con texto, casillas e interruptores va centrado como ellos. */
      vertical-align: middle;
      align-items: center;
      justify-content: center;
      position: relative;
      box-sizing: border-box;
      min-width: 5.14em;
      margin: 0 0.29em;
      padding: 0.7em 0.57em;
      background: transparent;
      border-radius: 3px;
      font: inherit;
      font-family: 'Roboto', 'Noto', sans-serif;
      -webkit-font-smoothing: antialiased;
      text-transform: uppercase;
      outline: none;
      -webkit-tap-highlight-color: transparent;
      -webkit-user-select: none;
      user-select: none;
      cursor: pointer;
      z-index: 0;
      transition: box-shadow 0.28s cubic-bezier(0.4, 0, 0.2, 1);
    }

    :host(:focus-visible) {
      font-weight: bold;
    }

    /* Plano no tiene sombra que diga que está activo o con el foco: lo dice un velo. */
    :host::before {
      content: '';
      position: absolute;
      inset: 0;
      z-index: -1;
      border-radius: inherit;
      background: currentColor;
      opacity: 0;
      pointer-events: none;
    }

    :host([toggles][active]:not([raised]))::before,
    :host(:focus-visible:not([raised]))::before {
      opacity: 0.12;
    }

    :host([disabled]) {
      background: none;
      color: light-dark(#a8a8a8, #8a8a8a);
      cursor: auto;
      pointer-events: none;
    }

    :host([disabled][raised]) {
      background: light-dark(#eaeaea, #424242);
    }

    :host([hidden]) {
      display: none !important;
    }

    paper-ripple {
      color: var(--paper-button-ink-color, currentColor);
    }

  @media (forced-colors: active) {
    :host::before {
      content: none;
    }

    :host([disabled]) {
      color: GrayText;
    }

    :host([disabled][raised]) {
      outline: 1px solid GrayText;
      outline-offset: -1px;
    }

    :host([toggles][active]:not([disabled])) {
      forced-color-adjust: none;
      background: Highlight;
      color: HighlightText;
      box-shadow: none;
    }

    :host([toggles][active]:not([disabled]):focus-visible) {
      outline: 2px solid HighlightText;
      outline-offset: -4px;
    }
  }

  ${forcedFocus}
  `];

  static override properties: PropertyDeclarations = {
    raised: { type: Boolean, reflect: true },
    noink: { type: Boolean },
    type: { type: String },
  };

  /** Elevado, con sombra. Sin él, plano. */
  declare raised: boolean;
  /** Sin onda al pulsar. */
  declare noink: boolean;
  /**
   * `submit` o `reset` envían o restablecen el formulario que lo contiene, o el de
   * `form="id"`. Lo evita `preventDefault()` en el clic.
   */
  declare type: 'button' | 'submit' | 'reset' | undefined;

  private _ripple: PaperRipple | undefined;

  constructor() {
    super();
    this.raised = false;
    this.noink = false;
    this.addEventListener('click', this._onFormClick);
  }

  /** Profundidad de la sombra, de 0 a 4. Siempre 0 si no es `raised`. */
  get elevation(): number {
    if (!this.raised || this.disabled) return 0;
    if (this.active || this._pressed) return 4;
    if (this._focusVisible) return 3;
    return 1;
  }

  private readonly _onFormClick = (event: Event): void => {
    const type = this.type;
    if (this.disabled || (type !== 'submit' && type !== 'reset')) return;
    const form = buttonForm(this);
    if (!form) return;
    // Después de los demás listeners, para que puedan cancelar el clic.
    setTimeout(() => {
      if (event.defaultPrevented || this.matches('fieldset:disabled *')) return;
      if (type === 'submit') this._submit(form);
      else form.reset();
    });
  };

  /** Un botón nativo hace de `submitter`, que ha de ser uno: así llegan `name` y `value`. */
  private _submit(form: HTMLFormElement): void {
    const button = document.createElement('button');
    button.hidden = true;
    for (const name of ['name', 'value']) if (this.hasAttribute(name)) button.setAttribute(name, this.getAttribute(name)!);
    form.append(button);
    try {
      form.requestSubmit(button);
    } finally {
      button.remove();
    }
  }

  override render() {
    return html`<slot></slot>`;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.setAttribute('elevation', String(this.elevation));
  }

  protected override _pressStart(event?: PointerEvent): void {
    if (!this.noink) this._rippleDown(event);
  }

  protected override _pressEnd(): void {
    this._ripple?.upAction();
  }

  /**
   * Como en el original, la onda se crea al necesitarla. El botón la maneja
   * él mismo, así que no escucha eventos por su cuenta.
   */
  private _rippleDown(point?: RipplePoint): void {
    if (!this._ripple) {
      const ripple = document.createElement('paper-ripple');
      ripple.target = null;
      ripple.setAttribute('aria-hidden', 'true');
      this.shadowRoot?.append(ripple);
      this._ripple = ripple;
    }
    this._ripple.downAction(point);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-button': PaperButton;
  }
}

if (!customElements.get('paper-button')) customElements.define('paper-button', PaperButton);
