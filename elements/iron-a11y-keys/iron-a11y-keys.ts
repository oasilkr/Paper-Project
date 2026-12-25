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
import { IdWatch } from '../iron-behaviors/element-link.js';

/* Con su tipo escrito, la declaración nombra el constructor en vez del índice de la colección. */
const IronA11yKeysBase: typeof LitElement & IronA11yKeysConstructor = IronA11yKeysMixin(LitElement);

/**
 * Avisa con `keys-pressed` cuando se pulsa una combinación de teclas sobre su
 * destino.
 *
 * `<iron-a11y-keys for="campo" keys="enter ctrl+s"></iron-a11y-keys>`
 *
 * Cada combinación tiene la forma `[modificador+]*tecla[:evento]`:
 * modificadores `shift`, `ctrl`, `alt` y `meta`; teclas `a-z`, `0-9`, `*`,
 * `f1`-`f12`, `pageup`, `pagedown`, `left`, `right`, `up`, `down`, `home`,
 * `end`, `esc`, `space`, `tab` y `enter`. Tras los dos puntos van `keydown`,
 * `keyup` o `keypress`; sin ellos, `keydown`.
 *
 * Dónde escucha: en lo que diga `target`; si no, en el de `for` (añadido propio,
 * como en `paper-tooltip`); y sin ninguno de los dos, en su padre.
 *
 * Eventos: `keys-pressed` (se ha pulsado una de las combinaciones;
 * `detail.combo` dice cuál y `detail.keyboardEvent` es el evento del teclado).
 */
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

  /** Las combinaciones, separadas por espacios: `enter ctrl+s`. */
  declare keys: string | undefined;
  /** El `id` de dónde se escucha. Puede llegar después, o cambiarse por otro. */
  declare for: string | undefined;
  /** Dónde se escucha, si no basta con un `id`: `document`, por ejemplo. */
  declare target: EventTarget | null | undefined;

  private readonly _named = new IdWatch(this, () => this._findTarget());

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
    this._named.stop();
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
    const [named] = this._named.watch([this.for]);
    // Con un `for` que aún no está, a nadie: el padre oiría teclas que no son suyas.
    this.keyEventTarget = this.target ?? (this.for ? (named ?? null) : this.parentNode);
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
