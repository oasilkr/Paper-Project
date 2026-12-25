/**
 * `iron-label` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/iron-label` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html, type PropertyDeclarations, type PropertyValues } from 'lit';

let labelNumber = 0;

/**
 * Un `<label>` que también sirve para nuestros elementos: su texto nombra al
 * destino para los lectores de pantalla (`aria-labelledby`) y pulsarlo lo
 * enfoca y lo pulsa.
 *
 * El destino es, por orden: el elemento con el id de `for` (en el mismo
 * documento o raíz de sombra), el hijo con `iron-label-target`, o el primer
 * hijo.
 *
 *     <iron-label>Avisarme <paper-toggle-button></paper-toggle-button></iron-label>
 *     <iron-label for="nombre">Nombre</iron-label> … <paper-input id="nombre"></paper-input>
 *
 * Si no tiene id, se le pone uno (`iron-label-N`).
 *
 * @slot - El texto y, si lo lleva dentro, el destino.
 */
export class IronLabel extends LitElement {
  static override styles = css`
    :host {
      display: inline;
      cursor: default;
    }

    :host([hidden]) {
      display: none !important;
    }
  `;

  static override properties: PropertyDeclarations = {
    for: { type: String, reflect: true },
  };

  /** El `id` del destino, si no va dentro. Puede llegar después, o cambiarse por otro. */
  declare for: string;

  private _forElement: HTMLElement | null = null;
  /** El destino puede llegar después, o cambiarse por otro. */
  private readonly _observer = new MutationObserver(() => this._setTarget(this._findTarget()));

  constructor() {
    super();
    this.for = '';
    this.addEventListener('click', this._onClick);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.id) this.id = `iron-label-${labelNumber++}`;
    this._forChanged();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._observer.disconnect();
    this._setTarget(null);
  }

  /** El elemento que nombra ahora. */
  get target(): HTMLElement | null {
    return this._forElement;
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('for')) this._forChanged();
  }

  protected override render() {
    return html`<slot></slot>`;
  }

  private _findTarget(): HTMLElement | null {
    if (this.for) {
      const root = this.getRootNode() as Document | ShadowRoot;
      return (root.getElementById?.(this.for) as HTMLElement | null) ?? null;
    }
    return (this.querySelector('[iron-label-target]') ?? this.firstElementChild) as HTMLElement | null;
  }

  private _forChanged(): void {
    if (!this.isConnected) return;
    this._observer.disconnect();
    if (this.for) this._observer.observe(this.getRootNode(), { childList: true, subtree: true, attributes: true, attributeFilter: ['id'] });
    else this._observer.observe(this, { childList: true });
    this._setTarget(this._findTarget());
  }

  private _setTarget(target: HTMLElement | null): void {
    if (target === this._forElement) return;
    if (this._forElement?.getAttribute('aria-labelledby') === this.id) this._forElement.removeAttribute('aria-labelledby');
    this._forElement = target;
    if (target && this.id) target.setAttribute('aria-labelledby', this.id);
  }

  private readonly _onClick = (event: MouseEvent): void => {
    const target = this._forElement;
    if (!target) return;
    // Lo que pasa dentro del propio destino ya lo atiende él.
    if (event.composedPath().includes(target)) return;
    target.focus();
    target.click();
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'iron-label': IronLabel;
  }
}

if (!customElements.get('iron-label')) customElements.define('iron-label', IronLabel);
