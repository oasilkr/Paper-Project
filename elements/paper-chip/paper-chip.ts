/**
 * `paper-chip` sobre Lit: una pastilla con texto.
 *
 * No está en los originales de Polymer. El funcionamiento sigue a `mat-chip` de
 * Angular Material (MIT); el aspecto es el de las pastillas de Material Design
 * con las piezas de Paper.
 */
import { LitElement, css, html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import '../iron-icon/iron-icon.js';
import '../paper-icon-button/paper-icon-button.js';
import { forcedEdge, forcedFocus } from '../paper-styles/forced-colors.js';
import { paperFontCommonBase } from '../paper-styles/typography.js';
import './paper-chip-icons.js';

/** Sin tildes ni mayúsculas, para comparar el texto con `colors`. */
const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

/**
 * Lee `colors`: `Pendiente: indigo, Vencido: #e53935, Otro: rgb(0, 0, 0)`.
 * Cada entrada es `texto: color`; las comas de dentro de un color no separan.
 */
export function parseChipColors(text: string | null | undefined): Map<string, string> {
  const colors = new Map<string, string>();
  for (const entry of (text ?? '').split(/,(?![^(]*\))/)) {
    const colon = entry.lastIndexOf(':');
    if (colon < 0) continue;
    const label = fold(entry.slice(0, colon));
    const color = entry.slice(colon + 1).trim();
    if (label && color) colors.set(label, color);
  }
  return colors;
}

/**
 * Una pastilla: un estado, una etiqueta, un filtro elegido. El texto va dentro.
 *
 *     <paper-chip color="#3f51b5" mini>Pendiente</paper-chip>
 *     <paper-chip removable icon="label">Costa Rica</paper-chip>
 *
 * - `color`: cualquier color CSS. El texto va en ese color, más oscuro, y el
 *   fondo es un tinte suave del mismo. Sin él, gris.
 * - `colors`: el color según su propio texto, sin script, para estados que
 *   cambian (en una plantilla de `paper-table`, por ejemplo):
 *   `colors="Pendiente: #3f51b5, Vencido: #e53935, Pagado: #43a047"`. Sin
 *   mayúsculas ni tildes; si no coincide, vale `color`.
 * - `mini`: pequeña (20px), para estados en tablas y listas. Sin él, 32px.
 * - `icon`: un icono al inicio; `slot="avatar"`, una imagen o un icono propio.
 * - `removable`: un botón al final para quitarla; también Supr o Retroceso con
 *   el botón enfocado. Avisa antes y, si nadie lo impide, la pastilla sale de
 *   la página; el foco pasa a la de al lado. `remove-label` es el nombre del
 *   botón para los lectores de pantalla (`Quitar`).
 * - `selected`, o la clase `iron-selected` que pone un `iron-selector` que la
 *   contenga: se ve elegida, con una marca.
 * - `disabled`.
 *
 * Evento: `chip-remove` (se va a quitar).
 *
 * Variables: `--paper-chip-background` (el fondo), `--paper-chip-color` (el color
 * del texto) y `--paper-chip-selected-background` (el fondo de una elegida).
 *
 * Partes: `icon` (el icono del inicio), `label` (el texto) y `remove` (el botón
 * de quitarla).
 *
 * @slot - El texto.
 * @slot avatar - Una imagen, un `paper-avatar` o un icono propio, al inicio.
 */
export class PaperChip extends LitElement {
  static override styles = css`
    :host {
      display: inline-flex;
      align-items: center;
      box-sizing: border-box;
      max-width: 100%;
      height: 32px;
      padding: 0 12px;
      border-radius: 16px;
      vertical-align: middle;
      white-space: nowrap;
      ${paperFontCommonBase}
      font-size: 13px;
      line-height: 1;
      background: var(--paper-chip-background, light-dark(#e0e0e0, #616161));
      color: var(--paper-chip-color, var(--primary-text-color, light-dark(#212121, #fff)));
      transition: background-color 140ms;
    }

    :host(:state(tinted)) {
      background: var(--paper-chip-background, color-mix(in srgb, var(--paper-chip-own-color) 13%, transparent));
      color: var(--paper-chip-color, light-dark(oklch(from color-mix(in srgb, var(--paper-chip-own-color) 80%, black) min(l, 0.5) c h), oklch(from var(--paper-chip-own-color) max(l, 0.8) c h)));
    }

    :host([selected]),
    :host(.iron-selected) {
      background: var(--paper-chip-selected-background, light-dark(#bdbdbd, #757575));
    }

    :host(:state(tinted)[selected]),
    :host(:state(tinted).iron-selected) {
      background: var(--paper-chip-selected-background, color-mix(in srgb, var(--paper-chip-own-color) 28%, transparent));
      color: var(--paper-chip-color, light-dark(oklch(from color-mix(in srgb, var(--paper-chip-own-color) 80%, black) min(l, 0.44) c h), oklch(from var(--paper-chip-own-color) max(l, 0.92) c h)));
    }

    :host([mini]) {
      height: 20px;
      padding: 0 8px;
      border-radius: 10px;
      font-size: 12px;
      font-weight: 500;
    }

    :host([hidden]) {
      display: none !important;
    }

    :host([disabled]) {
      opacity: 0.5;
      pointer-events: none;
    }

    .label {
      overflow: hidden;
      text-overflow: ellipsis;
      line-height: normal;
    }

    iron-icon {
      flex: none;
      --iron-icon-width: 18px;
      --iron-icon-height: 18px;
      margin: 0 6px 0 -4px;
    }

    :host([mini]) iron-icon {
      --iron-icon-width: 14px;
      --iron-icon-height: 14px;
      margin: 0 4px 0 -2px;
    }

    .check,
    :host([selected]) .icon,
    :host(.iron-selected) .icon {
      display: none;
    }

    :host([selected]) .check,
    :host(.iron-selected) .check {
      display: inline-flex;
    }

    ::slotted([slot='avatar']) {
      flex: none;
      width: 32px;
      height: 32px;
      margin: 0 8px 0 -12px;
      border-radius: 50%;
      overflow: hidden;
      object-fit: cover;
    }

    :host([mini]) ::slotted([slot='avatar']) {
      width: 20px;
      height: 20px;
      margin: 0 4px 0 -8px;
    }

    paper-icon-button {
      flex: none;
      width: 24px;
      height: 24px;
      padding: 3px;
      margin: 0 -8px 0 4px;
      color: inherit;
      opacity: 0.6;
    }

    paper-icon-button:hover,
    paper-icon-button:focus {
      opacity: 1;
    }

    :host([mini]) paper-icon-button {
      width: 18px;
      height: 18px;
      padding: 2px;
      margin: 0 -5px 0 2px;
    }

    @media (forced-colors: active) {
      :host {
        ${forcedEdge}
      }

      :host([selected]),
      :host(.iron-selected) {
        forced-color-adjust: none;
        background: Highlight !important;
        color: HighlightText !important;
        box-shadow: none;
      }

      :host([selected]:focus-visible),
      :host(.iron-selected:focus-visible) {
        outline: 2px solid HighlightText;
        outline-offset: -4px;
      }
    }

    ${forcedFocus}
  `;

  static override properties: PropertyDeclarations = {
    color: { type: String, reflect: true },
    colors: { type: String },
    icon: { type: String },
    mini: { type: Boolean, reflect: true },
    removable: { type: Boolean, reflect: true },
    removeLabel: { type: String, attribute: 'remove-label' },
    selected: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
  };

  /** Cualquier color CSS. El texto va en ese color, más oscuro, y el fondo es un tinte suave. */
  declare color: string | null | undefined;
  /** El color según su propio texto: `Pendiente: #3f51b5, Vencido: #e53935`. */
  declare colors: string | null | undefined;
  /** Un icono al inicio. */
  declare icon: string | null | undefined;
  /** Pequeña, de 20 px. */
  declare mini: boolean;
  /** Con un botón al final para quitarla. */
  declare removable: boolean;
  /** El nombre del botón de quitarla, para los lectores de pantalla; detrás va el texto. */
  declare removeLabel: string;
  /** Se ve elegida, con una marca. */
  declare selected: boolean;
  /** Más tenue; no se puede pulsar ni quitar. */
  declare disabled: boolean;

  private readonly _internals = this.attachInternals();
  private _palette = new Map<string, string>();
  /** El texto cambia (una plantilla lo rellena): vuelve a buscar su color. */
  private readonly _text = new MutationObserver(() => {
    // El nombre del botón lleva el texto: se rehace con él.
    if (this.removable) this.requestUpdate();
    this._applyColor();
  });

  constructor() {
    super();
    this.mini = false;
    this.removable = false;
    this.removeLabel = 'Quitar';
    this.selected = false;
    this.disabled = false;
  }

  /** El texto de la pastilla, sin el del avatar. */
  get label(): string {
    return [...this.childNodes]
      .filter((node) => !(node instanceof Element && node.getAttribute('slot') === 'avatar'))
      .map((node) => node.textContent ?? '')
      .join('')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /** El color que lleva ahora: el de `colors` para su texto o, si no, `color`. */
  get effectiveColor(): string {
    return this._palette.get(fold(this.label)) ?? (this.color || '');
  }

  /** La quita como el botón: emite `chip-remove` y, si nadie lo impide, sale de la página. */
  removeChip(): boolean {
    if (this.disabled) return false;
    const proceed = this.dispatchEvent(
      new CustomEvent('chip-remove', { detail: { chip: this, label: this.label }, bubbles: true, composed: true, cancelable: true }),
    );
    if (proceed) {
      const next = this.matches(':focus-within') ? this._neighbour() : null;
      this.remove();
      next?.focus();
    }
    return proceed;
  }

  /** El botón de la pastilla siguiente o, si no hay, de la anterior: ahí sigue el foco. */
  private _neighbour(): HTMLElement | null {
    for (const step of ['nextElementSibling', 'previousElementSibling'] as const) {
      for (let one = this[step]; one; one = one[step]) {
        if (one instanceof PaperChip && one.removable && !one.disabled) return one.shadowRoot!.querySelector<HTMLElement>('[part="remove"]');
      }
    }
    return null;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._text.observe(this, { childList: true, characterData: true, subtree: true });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._text.disconnect();
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('colors')) this._palette = parseChipColors(this.colors);
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('color') || changed.has('colors')) this._applyColor();
  }

  override render() {
    const label = `${this.removeLabel} ${this.label}`.trim();
    return html`<slot name="avatar"></slot>${this.icon
        ? html`<iron-icon class="icon" part="icon" icon=${this.icon}></iron-icon>`
        : nothing}<iron-icon class="check" icon="paper-chip:check"></iron-icon
      ><span class="label" part="label"><slot @slotchange=${this._applyColor}></slot></span>${this.removable
        ? html`<paper-icon-button
            part="remove"
            icon="paper-chip:cancel"
            aria-label=${label}
            ?disabled=${this.disabled}
            @click=${this._onRemoveClick}
            @keydown=${this._onRemoveKey}
          ></paper-icon-button>`
        : nothing}`;
  }

  private readonly _applyColor = (): void => {
    const color = this.effectiveColor;
    if (color) {
      this.style.setProperty('--paper-chip-own-color', color);
      this._internals.states.add('tinted');
    } else {
      this.style.removeProperty('--paper-chip-own-color');
      this._internals.states.delete('tinted');
    }
  };

  /** El botón es solo de la pastilla: una fila o una lista que la contenga no lo toman como suyo. */
  private _onRemoveClick(event: Event): void {
    event.stopPropagation();
    this.removeChip();
  }

  private _onRemoveKey(event: KeyboardEvent): void {
    if (event.key !== 'Delete' && event.key !== 'Backspace') return;
    event.preventDefault();
    event.stopPropagation();
    this.removeChip();
  }
}

if (!customElements.get('paper-chip')) customElements.define('paper-chip', PaperChip);

declare global {
  interface HTMLElementTagNameMap {
    'paper-chip': PaperChip;
  }
}
