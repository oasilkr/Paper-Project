/**
 * `PaperRippleBehavior` como clase base sobre Lit.
 *
 * Comportamiento tomado de `@polymer/paper-behaviors` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import type { PropertyDeclarations } from 'lit';
import { IronButtonStateElement } from '../iron-behaviors/iron-button-state.js';
import '../paper-ripple/paper-ripple.js';
import type { PaperRipple, RipplePoint } from '../paper-ripple/paper-ripple.js';

/**
 * La base de lo que se pulsa y hace una onda. La onda se crea la primera vez que
 * hace falta (al enfocar o pulsar) y la maneja el propio elemento. Atributo:
 * `noink`.
 */
export abstract class PaperRippleBehavior extends IronButtonStateElement {
  static override properties: PropertyDeclarations = {
    noink: { type: Boolean, noAccessor: true },
  };

  private _noink = false;
  private _ripple: PaperRipple | undefined;

  constructor() {
    super();
    this.addEventListener('focused-changed', () => {
      if (this.focused) this.ensureRipple();
    });
  }

  /** Sin onda al pulsar. */
  get noink(): boolean {
    return this._noink;
  }

  set noink(value: boolean) {
    const old = this._noink;
    this._noink = value;
    if (this._ripple) this._ripple.noink = value;
    this.requestUpdate('noink', old);
  }

  /** Si la onda ya se ha creado. */
  hasRipple(): boolean {
    return Boolean(this._ripple);
  }

  /** La onda, que se crea si falta. */
  getRipple(): PaperRipple {
    this.ensureRipple();
    return this._ripple!;
  }

  /** Crea la onda si falta; con `point`, la inicia ahí. */
  ensureRipple(point?: RipplePoint): void {
    if (this._ripple) return;
    const container = this._rippleContainer;
    if (!container) return;
    const ripple = this._createRipple();
    ripple.target = null;
    ripple.noink = this.noink;
    ripple.setAttribute('aria-hidden', 'true');
    container.append(ripple);
    this._ripple = ripple;
    if (point) ripple.uiDownAction(point);
  }

  /** Dónde se añade la onda. */
  protected get _rippleContainer(): ParentNode | null {
    return this.shadowRoot;
  }

  /** Crea la onda. Para darle otra forma, se cambia lo que devuelve. */
  protected _createRipple(): PaperRipple {
    return document.createElement('paper-ripple');
  }

  /** Empieza la onda, donde se pulsa o en el centro. Al cambiarlo, llame a `super`. */
  protected override _pressStart(event?: PointerEvent): void {
    this.ensureRipple();
    this._ripple?.uiDownAction(event);
  }

  /** La suelta. Al cambiarlo, llame a `super`. */
  protected override _pressEnd(): void {
    this._ripple?.upAction();
  }
}
