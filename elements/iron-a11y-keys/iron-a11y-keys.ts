/**
 * `iron-a11y-keys` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/iron-a11y-keys` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, type PropertyDeclarations, type PropertyValues } from 'lit';
import {
  IronA11yKeysMixin,
  type IronA11yKeys,
  type IronA11yKeysConstructor,
  type KeyComboDetail,
} from '../iron-a11y-keys-behavior/iron-a11y-keys-behavior.js';

/**
 * Avisa con `keys-pressed` cuando se pulsa una combinación de teclas sobre su
 * destino.
 *
 * `<iron-a11y-keys for="campo" keys="enter ctrl+s"></iron-a11y-keys>`
 *
 * Atributos: `keys`, combinaciones separadas por espacios con la forma
 * `[modificador+]*tecla[:evento]` (`shift`, `ctrl`, `alt`, `meta`; teclas
 * `a-z`, `0-9`, `*`, `f1`-`f12`, `pageup`, `pagedown`, `left`, `right`, `up`,
 * `down`, `home`, `end`, `esc`, `space`, `tab`, `enter`; eventos `keydown`, el
 * de serie, `keyup` o `keypress`).
 *
 * El destino es la propiedad `target`; sin ella, `for="id"` (añadido propio,
 * como en `paper-tooltip`), y si no, el padre.
 *
 * Evento `keys-pressed` (burbujea), con `detail.combo`, `key`, `event` y
 * `keyboardEvent`.
 */
/* Con su tipo escrito, la declaración nombra el constructor en vez del índice de la colección. */
const IronA11yKeysBase: typeof LitElement & IronA11yKeysConstructor = IronA11yKeysMixin(LitElement);

export class IronA11yKeysElement extends IronA11yKeysBase implements IronA11yKeys {
  static override styles = css`
    :host {
      display: none !important;
    }
  `;

  static override properties: PropertyDeclarations = {
    keys: { type: String, reflect: true },
    for: { type: String },
    target: { attribute: false },
  };

  declare keys: string | undefined;
  declare for: string | undefined;
  declare target: EventTarget | null | undefined;

  constructor() {
    super();
    this.keyEventTarget = null;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._findTarget();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.keyEventTarget = null;
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('keys')) {
      this.removeOwnKeyBindings();
      if (this.keys) this.addOwnKeyBinding(this.keys, this._fireKeysPressed);
    }
    if (changed.has('target') || changed.has('for')) this._findTarget();
  }

  private _findTarget(): void {
    if (!this.isConnected) return;
    const root = this.getRootNode() as Document | ShadowRoot;
    const byId = this.for ? root.getElementById?.(this.for) : null;
    // El destino puede venir después en el marcado.
    if (this.for && !byId && !this.target && document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this._findTarget(), { once: true });
    }
    this.keyEventTarget = this.target ?? byId ?? this.parentNode;
  }

  private _fireKeysPressed(event: CustomEvent<KeyComboDetail>): void {
    this.dispatchEvent(new CustomEvent('keys-pressed', { detail: event.detail, bubbles: true, composed: true }));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'iron-a11y-keys': IronA11yKeysElement;
  }
}

if (!customElements.get('iron-a11y-keys')) customElements.define('iron-a11y-keys', IronA11yKeysElement);
