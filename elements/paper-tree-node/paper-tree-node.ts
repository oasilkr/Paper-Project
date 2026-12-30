/**
 * `paper-tree-node`: un nodo de `paper-tree`, que puede llevar más nodos dentro.
 *
 * Propio de Paper (Polymer no tiene árboles). El funcionamiento sigue el patrón
 * de árbol de WAI-ARIA; el aspecto es el de Paper.
 */
import { css, html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { LitElement } from 'lit';
import '../iron-collapse/iron-collapse.js';
import '../iron-icon/iron-icon.js';
import { paperFontCommonBase } from '../paper-styles/typography.js';
import './paper-tree-icons.js';

/**
 * ```html
 * <paper-tree-node label="src" icon="folder" expanded value="src">
 *   <paper-tree-node label="index.ts" icon="description" value="index"></paper-tree-node>
 * </paper-tree-node>
 * ```
 *
 * Los `paper-tree-node` de dentro son sus hijos, y con hijos lleva una flecha.
 *
 * Eventos: `tree-expand` (se va a abrir; `detail.node`. Si se cancela, no se
 * abre) y `expanded-changed` (se ha abierto o cerrado; `detail.value`).
 *
 * Variables: `--paper-tree-node-selected-background` (el fondo del elegido),
 * `--paper-tree-node-selected-color` (su texto), `--paper-tree-node-indent` (lo
 * que se mete cada nivel), `--paper-tree-node-height` (el alto de la fila) y
 * `--paper-tree-node-icon-color` (el icono).
 *
 * Partes: `row` (la fila), `toggle` (el hueco de la flecha), `icon` (el icono) y
 * `label` (el rótulo).
 *
 * @slot - Los nodos que lleva dentro.
 * @slot label - El rótulo, si no basta con un texto.
 */
export class PaperTreeNode extends LitElement {
  static override styles = [
    paperFontCommonBase,
    css`
      :host {
        display: block;
        outline: none;
        color: var(--primary-text-color, light-dark(#212121, #fff));
      }

      :host([hidden]) {
        display: none !important;
      }

      #row {
        display: flex;
        align-items: center;
        gap: 4px;
        box-sizing: border-box;
        min-height: var(--paper-tree-node-height, 36px);
        padding-inline-start: calc(var(--_level, 0) * var(--paper-tree-node-indent, 24px) + 4px);
        padding-inline-end: 12px;
        font-size: 14px;
        line-height: 20px;
        cursor: pointer;
        user-select: none;
        border-radius: 4px;
      }

      #row:hover {
        background: light-dark(rgba(0, 0, 0, 0.05), rgba(255, 255, 255, 0.08));
      }

      :host(:focus-visible) > #row {
        box-shadow: inset 0 0 0 2px var(--primary-color, light-dark(#3f51b5, #9fa8da));
      }

      :host([selected]) > #row {
        background: var(
          --paper-tree-node-selected-background,
          light-dark(color-mix(in srgb, currentColor 14%, transparent), color-mix(in srgb, currentColor 10%, transparent))
        );
        color: var(--paper-tree-node-selected-color, var(--primary-color, light-dark(#3f51b5, #9fa8da)));
      }

      :host([disabled]) > #row {
        cursor: auto;
        opacity: 0.38;
        pointer-events: none;
      }

      .toggle {
        display: inline-flex;
        flex: none;
        width: 24px;
        height: 24px;
        align-items: center;
        justify-content: center;
        border-radius: 50%;
      }

      .toggle iron-icon {
        --iron-icon-width: 20px;
        --iron-icon-height: 20px;
        transition: transform 0.15s;
      }

      :host([expanded]) > #row .toggle iron-icon {
        transform: rotate(90deg);
      }

      :host(:dir(rtl)) .toggle iron-icon {
        transform: scaleX(-1);
      }

      :host(:dir(rtl)[expanded]) > #row .toggle iron-icon {
        transform: scaleX(-1) rotate(90deg);
      }

      .toggle:hover {
        background: light-dark(rgba(0, 0, 0, 0.08), rgba(255, 255, 255, 0.12));
      }

      .icon {
        flex: none;
        --iron-icon-width: 20px;
        --iron-icon-height: 20px;
        color: var(--paper-tree-node-icon-color, light-dark(#757575, #bdbdbd));
      }

      :host([selected]) .icon {
        color: inherit;
      }

      #label {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      @media (prefers-reduced-motion: reduce) {
        .toggle iron-icon {
          transition: none;
        }
      }

      @media (forced-colors: active) {
        :host([selected]) > #row {
          forced-color-adjust: none;
          background: Highlight;
          color: HighlightText;
        }

        :host(:focus-visible) > #row {
          outline: 2px solid Highlight;
          outline-offset: -2px;
        }

        :host([selected]:focus-visible) > #row {
          outline: 2px solid HighlightText;
          outline-offset: -4px;
        }
      }
    `,
  ];

  static override properties: PropertyDeclarations = {
    label: { type: String },
    icon: { type: String },
    expandedIcon: { type: String, attribute: 'expanded-icon' },
    value: { type: String, reflect: true },
    expanded: { type: Boolean, reflect: true },
    selected: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    branch: { type: Boolean, reflect: true },
    _children: { state: true },
  };

  /** Su rótulo. */
  declare label: string | null | undefined;
  /** Su icono, como `conjunto:nombre`. */
  declare icon: string | null | undefined;
  /** Otro icono para cuando está abierto. */
  declare expandedIcon: string | null | undefined;
  /** Lo que lo identifica. Sin él, el rótulo. */
  declare value: string | null | undefined;
  /** Si está abierto. */
  declare expanded: boolean;
  /** Si es el elegido. Lo pone `paper-tree`. */
  declare selected: boolean;
  /** No se puede elegir ni abrir. */
  declare disabled: boolean;
  /** Lleva flecha aunque todavía no tenga hijos: se cargan al abrirlo. */
  declare branch: boolean;
  declare _children: number;

  constructor() {
    super();
    this.expanded = false;
    this.selected = false;
    this.disabled = false;
    this.branch = false;
    this._children = 0;
  }

  /** Los nodos que lleva dentro, uno a uno. */
  get childNodesList(): PaperTreeNode[] {
    return [...this.children].filter((child): child is PaperTreeNode => child instanceof PaperTreeNode);
  }

  /** Tiene hijos, o `branch` dice que los tendrá. */
  get isBranch(): boolean {
    return this.branch || this._children > 0;
  }

  /** Con lo que se identifica: `value` o, sin él, el rótulo. */
  get key(): string {
    return this.value ?? this.label ?? this._ownLabel;
  }

  /** Lo escrito en `slot="label"`. */
  private get _ownLabel(): string {
    return [...this.children].filter((child) => child.slot === 'label').map((child) => child.textContent).join(' ').trim();
  }

  /** El nodo de arriba, si lo hay. */
  get parentItem(): PaperTreeNode | null {
    return (this.parentElement?.closest('paper-tree-node') as PaperTreeNode | null) ?? null;
  }

  /** A qué altura está: 1 en los de arriba. */
  get level(): number {
    let level = 1;
    for (let node = this.parentItem; node; node = node.parentItem) level++;
    return level;
  }

  /** Lo abre. Devuelve `false` si no se puede o si se canceló. */
  expand(): boolean {
    if (this.expanded || this.disabled || !this.isBranch) return false;
    const proceed = this.dispatchEvent(
      new CustomEvent('tree-expand', { detail: { node: this }, bubbles: true, composed: true, cancelable: true }),
    );
    if (proceed) this.expanded = true;
    return proceed;
  }

  /** Lo cierra. */
  collapse(): void {
    this.expanded = false;
  }

  /** Lo abre si está cerrado, y al revés. */
  toggle(): void {
    if (this.expanded) this.collapse();
    else this.expand();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) this.setAttribute('role', 'treeitem');
    this._children = this.childNodesList.length;
    this._syncLevel();
  }

  protected override updated(changed: PropertyValues<this>): void {
    this._syncLevel();
    if (changed.has('expanded') || changed.has('_children') || changed.has('branch')) {
      if (this.isBranch) this.setAttribute('aria-expanded', String(this.expanded));
      else this.removeAttribute('aria-expanded');
      if (changed.get('expanded') !== undefined || (changed.has('expanded') && this.expanded)) {
        this.dispatchEvent(new CustomEvent('expanded-changed', { detail: { value: this.expanded }, bubbles: true, composed: true }));
      }
    }
    if (changed.has('selected')) this.setAttribute('aria-selected', String(this.selected));
    if (changed.has('disabled')) {
      if (this.disabled) this.setAttribute('aria-disabled', 'true');
      else this.removeAttribute('aria-disabled');
    }
  }

  private _syncLevel(): void {
    const level = this.level;
    this.style.setProperty('--_level', String(level - 1));
    this.setAttribute('aria-level', String(level));
  }

  override render() {
    const shown = this.expanded && this.expandedIcon ? this.expandedIcon : this.icon;
    return html`<div id="row" part="row">
        <span class="toggle" part="toggle" aria-hidden="true"
          >${this.isBranch ? html`<iron-icon icon="paper-tree:chevron-right"></iron-icon>` : nothing}</span
        >${shown ? html`<iron-icon class="icon" part="icon" icon=${shown}></iron-icon>` : nothing}<span id="label" part="label"
          ><slot name="label">${this.label}</slot></span
        >
      </div>
      <iron-collapse ?opened=${this.expanded} role="group"><slot @slotchange=${this._onSlot}></slot></iron-collapse>`;
  }

  private _onSlot(): void {
    this._children = this.childNodesList.length;
  }
}

if (!customElements.get('paper-tree-node')) customElements.define('paper-tree-node', PaperTreeNode);

declare global {
  interface HTMLElementTagNameMap {
    'paper-tree-node': PaperTreeNode;
  }
}
