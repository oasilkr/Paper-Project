/**
 * `paper-cell` sobre Lit: una celda de `paper-row`.
 *
 * No está en los originales de Polymer; el aspecto es el de las tablas de
 * Material Design con las piezas de Paper.
 */
import { LitElement, css, html, type PropertyDeclarations } from 'lit';
import { isControl } from '../iron-behaviors/row-action.js';

/** `true` si `element` puede dibujar fuera de su caja: un control que no sea un enlace, o una insignia. */
const drawsOutside = (element: Element): boolean =>
  element.localName === 'paper-badge' || (isControl(element) && !element.matches('a, [role="link"]'));

/**
 * Una celda. Su texto va centrado en vertical y recortado con puntos si no
 * cabe; dentro caben un `paper-item-body` de dos líneas, pastillas, botones…
 * Con un campo, una casilla, un botón o una insignia no se recorta: se ven
 * enteros su error, su onda o su sombra.
 *
 *     <paper-row><paper-cell>#2391</paper-cell><paper-cell align="end">25,000.00</paper-cell></paper-row>
 *
 * La tabla le pone lo que diga su `paper-column`, salvo lo que la celda traiga.
 *
 * Variables: `--paper-cell-padding` (el margen de dentro, 4px 16px; puesta en la
 * tabla, la cabecera, el pie y las casillas lo siguen a lo ancho) y
 * `--paper-cell-icon-color` (el color del icono; sin ella, el del texto).
 *
 * Partes: `content` (el contenido, sin el icono).
 *
 * @slot - El contenido.
 * @slot icon - Un icono delante.
 */
export class PaperCell extends LitElement {
  static override styles = css`
    :host {
      display: flex;
      align-items: center;
      justify-content: flex-start;
      gap: 8px;
      box-sizing: border-box;
      padding: var(--paper-cell-padding, 4px 16px);
      text-align: start;
      line-height: 18px;
      overflow-wrap: break-word;
      /* Un paper-item-body de dos líneas cabe en la fila. */
      --paper-item-body-two-line-min-height: 0;
      --paper-item-body-three-line-min-height: 0;
      --paper-item-body-secondary-font-size: 12px;
      --paper-item-body-secondary-line-height: 16px;
    }

    :host([hidden]) {
      display: none !important;
    }

    :host([align='end']) {
      justify-content: flex-end;
      text-align: end;
      font-variant-numeric: tabular-nums;
    }

    :host([align='center']) {
      justify-content: center;
      text-align: center;
    }

    :host([strong]) {
      font-weight: 500;
    }

    :host([nowrap]) {
      white-space: nowrap;
    }

    :host([mono]) {
      font-family: ui-monospace, 'Roboto Mono', Menlo, Consolas, monospace;
      font-size: 13px;
      color: var(--secondary-text-color, light-dark(#737373, #bcbcbc));
    }

    :host([sticky]) {
      position: sticky;
      z-index: 1;
      background: linear-gradient(var(--_paper-row-fill, transparent), var(--_paper-row-fill, transparent)),
        var(--paper-table-background, var(--primary-background-color, light-dark(#fff, #303030)));
    }

    .content {
      flex: 0 1 auto;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    :host([align='end']) .content,
    :host([align='center']) .content {
      flex-shrink: 1;
    }

    /* Lo que un control dibuja fuera de su caja (el error de un campo, una onda, una sombra) se ve entero. */
    .content.whole {
      overflow: visible;
    }

    ::slotted([slot='icon']) {
      flex: none;
      --iron-icon-width: 18px;
      --iron-icon-height: 18px;
      color: var(--paper-cell-icon-color, currentColor);
    }

    ::slotted(paper-item-body) {
      min-width: 0;
    }
  `;

  static override properties: PropertyDeclarations = {
    align: { type: String, reflect: true },
    value: { type: String },
    strong: { type: Boolean, reflect: true },
    mono: { type: Boolean, reflect: true },
    nowrap: { type: Boolean, reflect: true },
    column: { type: String, reflect: true },
    _whole: { state: true },
  };

  /** A qué lado va: `start`, `center` o `end`. */
  declare align: string | null | undefined;
  /** El valor para ordenar y sumar, si el texto no lo dice bien: `2026-12-16` para «16/12/2026». */
  declare value: string | null | undefined;
  /** La letra, media. */
  declare strong: boolean;
  /** La letra, de ancho fijo y gris: para códigos. */
  declare mono: boolean;
  /** El texto no se parte en líneas. */
  declare nowrap: boolean;
  /** El nombre de su columna, para el CSS de la página. Lo pone la tabla. */
  declare column: string | null | undefined;
  /** Lleva algo que dibuja fuera de su caja: no se recorta. */
  declare private _whole: boolean;

  constructor() {
    super();
    this.strong = false;
    this.mono = false;
    this.nowrap = false;
    this._whole = false;
  }

  /** El texto de la celda, sin espacios de más. */
  get text(): string {
    return (this.textContent ?? '').replace(/\s+/g, ' ').trim();
  }

  override render() {
    return html`<slot name="icon"></slot>
      <div class=${this._whole ? 'content whole' : 'content'} part="content"><slot @slotchange=${this._onSlotChange}></slot></div>`;
  }

  private _onSlotChange(event: Event): void {
    this._whole = (event.target as HTMLSlotElement)
      .assignedElements({ flatten: true })
      .some((node) => [node, ...node.querySelectorAll('*')].some(drawsOutside));
  }
}

if (!customElements.get('paper-cell')) customElements.define('paper-cell', PaperCell);

declare global {
  interface HTMLElementTagNameMap {
    'paper-cell': PaperCell;
  }
}
