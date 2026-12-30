/**
 * `paper-search`: la barra de búsqueda con sugerencias y resultados.
 *
 * Propio de Paper. El funcionamiento se adapta de la búsqueda de Material
 * Design 3: una barra con un icono delante, el texto de ayuda, acciones detrás,
 * y una búsqueda con foco que muestra sugerencias o resultados en una lista
 * debajo (acoplada, con una capa que tapa el resto) o a pantalla completa en
 * ventanas pequeñas. El aspecto es el de Paper, y todo el trabajo de escribir,
 * filtrar y elegir es el de `paper-autocomplete`, del que es una variante.
 */
import { css, html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { forcedEdge } from '../paper-styles/forced-colors.js';
import '../iron-icon/iron-icon.js';
import '../paper-icon-button/paper-icon-button.js';
import { PaperAutocomplete } from '../paper-autocomplete/paper-autocomplete.js';
import './paper-search-icons.js';

/**
 * ```html
 * <paper-search placeholder="Buscar en el correo" fullscreen-below="600">
 *   <paper-icon-button slot="prefix" icon="menu" aria-label="Menú"></paper-icon-button>
 *   <paper-item>Facturas de enero</paper-item>
 *   <paper-item>Reunión de equipo</paper-item>
 * </paper-search>
 * ```
 *
 * Es un `paper-autocomplete` con otra presentación: las sugerencias y los
 * resultados son sus hijos (`paper-item`, `paper-icon-item`, divisores y
 * títulos de grupo), se filtran al escribir, y `value`, `no-filter`,
 * `iron-ajax` hijo, `query-param`, `min-length`, eventos y teclado son los
 * suyos.
 *
 * - Delante lleva un icono de lupa que no hace nada; con un hijo
 *   `slot="prefix"` (un `paper-icon-button` de menú o de volver) ocupa su
 *   lugar. Detrás, un botón para borrar lo escrito (`clear-label`), y lo que
 *   lleve `slot="suffix"` (voz, un avatar, un menú), como mucho dos cosas.
 * - `placeholder`: la ayuda («Buscar» por defecto); empieza por «Buscar».
 * - Con foco y sugerencias abiertas, la lista queda unida a la barra (mismo
 *   color, sin hueco) y una capa transparente cubre el contenido, de modo que
 *   pulsar fuera cierra (`no-scrim` la quita; `--paper-search-scrim-background`
 *   le da color). Escape las cierra, y con el campo vacío, suelta el foco.
 * - `fullscreen-below="600"`: en ventanas más estrechas que esos píxeles, la
 *   búsqueda con foco ocupa toda la pantalla, con un botón de volver delante
 *   que la cierra (`back-label`); vale 0 para no hacerlo nunca.
 * - La barra mantiene su forma con y sin foco (salvo las esquinas de abajo con la
 *   lista abierta); el icono de lupa y los
 *   márgenes los pone el contenedor.
 *
 * Eventos, además de los de `paper-autocomplete`: `search-back` (al pulsar
 * volver, a pantalla completa).
 *
 * Variables: `--paper-search-background-color` (el fondo de la barra y de su
 * lista; si no, el secundario del tema), `--paper-search-height` (lo
 * que mide la barra a lo alto, 56px), `--paper-search-scrim-background` (el
 * color de la capa, transparente), `--paper-search-divider-color` (la línea
 * entre la barra y la lista), `--paper-search-list-shadow` (la sombra de la
 * lista), `--paper-search-z-index` (la altura de la capa sobre la página, 100;
 * la barra va una por encima).
 *
 * Partes: `scrim` (la capa de debajo de la lista).
 */
export class PaperSearch extends PaperAutocomplete {
  static override styles = css`
    ${PaperAutocomplete.styles}

      :host {
        position: relative;
        box-sizing: border-box;
      }

      .field {
        box-sizing: border-box;
        min-height: var(--paper-search-height, 56px);
        padding: 0 8px 0 16px;
        /* Las de paper-card y las demás listas. */
        border-radius: 2px;
        background: var(--paper-search-background-color, var(--secondary-background-color, light-dark(#f2f2f2, #424242)));
        --paper-input-container-focus-color: var(--primary-text-color, light-dark(#212121, #fff));
        /* El campo mide menos que la barra: va a media altura. */
        align-content: center;
      }

      /* Su margen es para el subrayado, que aquí no hay. */
      .field::part(container) {
        padding-block: 0;
      }

      /* Sobre el gris de la barra, el del campo (#737373) se queda en 4,24 a 1. */
      .field::part(input)::placeholder {
        color: var(--paper-input-container-color, var(--secondary-text-color, light-dark(#6b6b6b, #bcbcbc)));
      }

      .field::part(outline) {
        border: none;
        background: transparent;
      }

      #scrim {
        position: fixed;
        inset: 0;
        z-index: var(--paper-search-z-index, 100);
        background: var(--paper-search-scrim-background, transparent);
      }

      /*
       * Con la lista abierta, la barra y la lista son una sola pieza: mismo
       * color, sin hueco y sin esquinas donde se unen, separadas por una línea
       * fina.
       */
      :host([list-open]) .field {
        border-end-start-radius: 0;
        border-end-end-radius: 0;
      }

      .popup {
        box-sizing: border-box;
        background: var(--paper-search-background-color, var(--secondary-background-color, light-dark(#f2f2f2, #424242)));
        border-radius: 0 0 2px 2px;
        border-top: 1px solid var(--paper-search-divider-color, light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.16)));
        box-shadow: var(--paper-search-list-shadow, 0 6px 8px -2px rgba(0, 0, 0, 0.2));
      }

      /* Con la capa puesta, la barra queda por encima: si no, el clic que le da el foco acaba en la capa. */
      :host([scrimmed]) paper-input {
        position: relative;
        z-index: calc(var(--paper-search-z-index, 100) + 1);
      }

      :host([fullscreen-active]) {
        position: fixed;
        inset: 0;
        z-index: calc(var(--paper-search-z-index, 100) + 1);
        padding: 8px;
        background: var(--primary-background-color, light-dark(#fff, #303030));
      }

      :host([fullscreen-active]) .field {
        background: var(--paper-search-background-color, var(--secondary-background-color, light-dark(#f2f2f2, #424242)));
      }

      ::slotted(paper-icon-button) {
        padding: 8px;
        font-size: 16px;
      }

      [data-search-clear][hidden] {
        display: none !important;
      }

      @media (forced-colors: active) {
        .popup {
          ${forcedEdge}
        }
      }
  `;

  static override properties: PropertyDeclarations = {
    fullscreenBelow: { type: Number, attribute: 'fullscreen-below' },
    noScrim: { type: Boolean, attribute: 'no-scrim' },
    clearLabel: { type: String, attribute: 'clear-label' },
    backLabel: { type: String, attribute: 'back-label' },
    _scrim: { state: true },
  };

  declare fullscreenBelow: number;
  declare noScrim: boolean;
  declare clearLabel: string;
  declare backLabel: string;
  declare private _scrim: boolean;

  private _leading: HTMLElement | null = null;
  private _clear: HTMLElement | null = null;

  constructor() {
    super();
    this.placeholder = 'Buscar';
    this.noLabelFloat = true;
    this.outlined = true;
    this.fullscreenBelow = 600;
    this.noScrim = false;
    this.clearLabel = 'Borrar';
    this.backLabel = 'Volver';
    this._scrim = false;
    this.addEventListener('opened-changed', this._onOpened);
    this.addEventListener('input', this._onTyped);
    this.addEventListener('focusin', this._onFocusIn);
    this.addEventListener('focusout', this._onFocusOut);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._ensureParts();
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this._ensureParts();
    if (this._clear) {
      this._clear.hidden = !this._written;
      this._clear.setAttribute('aria-label', this.clearLabel);
    }
  }

  override render() {
    return html`${this._scrim && !this.noScrim ? html`<div id="scrim" part="scrim" @click=${this._dismiss}></div>` : ''}${super.render()}`;
  }

  /** El icono de delante y el botón de borrar, si quien lo usa no los ha puesto. */
  private _ensureParts(): void {
    const own = [...this.children].filter((child) => child.slot === 'prefix' && !child.hasAttribute('data-search-lead'));
    if (!own.length && !this._leading) {
      const icon = document.createElement('iron-icon');
      icon.setAttribute('slot', 'prefix');
      icon.setAttribute('icon', 'paper-search:search');
      icon.setAttribute('data-search-lead', '');
      icon.style.color = 'var(--secondary-text-color, light-dark(#737373, #bcbcbc))';
      this._leading = icon;
      this.prepend(icon);
    } else if (own.length && this._leading) {
      this._leading.remove();
      this._leading = null;
    }
    if (!this._clear) {
      const button = document.createElement('paper-icon-button');
      button.setAttribute('slot', 'suffix');
      button.setAttribute('icon', 'paper-search:close');
      button.setAttribute('data-search-clear', '');
      button.hidden = true;
      button.addEventListener('click', (event) => {
        event.stopPropagation();
        this._clearText();
      });
      this._clear = button;
      this.append(button);
    }
  }

  private _clearText(): void {
    this.value = '';
    const field = this.shadowRoot?.querySelector<HTMLElement & { value: string }>('paper-input');
    if (field) field.value = '';
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.focus();
  }

  private readonly _onTyped = (): void => this.requestUpdate();

  private readonly _onOpened = (event: Event): void => {
    this._scrim = Boolean((event as CustomEvent<{ value: boolean }>).detail?.value);
    this.toggleAttribute('scrimmed', this._scrim && !this.noScrim);
    this.toggleAttribute('list-open', this._scrim);
  };

  private get _narrow(): boolean {
    return this.fullscreenBelow > 0 && window.innerWidth < this.fullscreenBelow;
  }

  private readonly _onFocusIn = (): void => {
    if (!this._narrow || this.hasAttribute('fullscreen-active')) return;
    this.setAttribute('fullscreen-active', '');
    if (this._leading) {
      this._leading.setAttribute('icon', 'paper-search:arrow-back');
      this._leading.setAttribute('role', 'button');
      this._leading.setAttribute('aria-label', this.backLabel);
      this._leading.style.cursor = 'pointer';
      this._leading.tabIndex = 0;
      this._leading.addEventListener('click', this._onBack);
      this._leading.addEventListener('keydown', this._onBackKey);
    }
  };

  private readonly _onFocusOut = (event: FocusEvent): void => {
    if (!this.hasAttribute('fullscreen-active')) return;
    const next = event.relatedTarget as Node | null;
    if (next && this.contains(next)) return;
    queueMicrotask(() => {
      if (this.matches(':focus-within')) return;
      this._leaveFullscreen();
    });
  };

  private _leaveFullscreen(): void {
    this.removeAttribute('fullscreen-active');
    if (this._leading) {
      this._leading.setAttribute('icon', 'paper-search:search');
      this._leading.removeAttribute('role');
      this._leading.removeAttribute('aria-label');
      this._leading.style.cursor = '';
      this._leading.removeAttribute('tabindex');
      this._leading.removeEventListener('click', this._onBack);
      this._leading.removeEventListener('keydown', this._onBackKey);
    }
  }

  private readonly _onBackKey = (event: KeyboardEvent): void => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    this._onBack();
  };

  private readonly _onBack = (): void => {
    this.dispatchEvent(new CustomEvent('search-back', { bubbles: true, composed: true }));
    this._dismiss();
  };

  /** Suelta el foco y cierra las sugerencias. */
  private _dismiss = (): void => {
    this._scrim = false;
    this.removeAttribute('scrimmed');
    this.removeAttribute('list-open');
    (this.shadowRoot?.activeElement as HTMLElement | null)?.blur?.();
    (document.activeElement as HTMLElement | null)?.blur?.();
    this._leaveFullscreen();
  };
}

if (!customElements.get('paper-search')) customElements.define('paper-search', PaperSearch);

declare global {
  interface HTMLElementTagNameMap {
    'paper-search': PaperSearch;
  }
}
