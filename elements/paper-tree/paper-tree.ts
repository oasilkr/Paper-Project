/**
 * `paper-tree`: un árbol de nodos que se despliegan, con un nodo elegido.
 *
 * Propio de Paper (Polymer no tiene árboles). El funcionamiento sigue el patrón
 * de árbol de WAI-ARIA; el aspecto es el de Paper.
 */
import { css, html, LitElement, type PropertyDeclarations, type PropertyValues } from 'lit';
import { PaperTreeNode } from '../paper-tree-node/paper-tree-node.js';

/**
 * ```html
 * <paper-tree selected="index">
 *   <paper-tree-node label="src" icon="folder" expanded>
 *     <paper-tree-node label="index.ts" value="index"></paper-tree-node>
 *   </paper-tree-node>
 * </paper-tree>
 * ```
 *
 * - Pulsar un nodo, o Intro y Espacio con el foco en él, lo elige.
 * - La flecha de un nodo (o pulsarlo dos veces) lo despliega.
 * - Teclado (un solo punto de tabulación): flechas arriba y abajo recorren los
 *   nodos que se ven; flecha derecha abre o entra en el primer hijo; la
 *   izquierda cierra o sube al padre; Inicio y Fin; escribir busca por el
 *   rótulo; `*` abre los hermanos.
 *
 * Eventos: `selected-changed` (ha cambiado el elegido; `detail.value`) y
 * `tree-select` (se ha elegido un nodo; `detail.node` y `detail.value`).
 *
 * @slot - Los nodos, `paper-tree-node`.
 */
export class PaperTree extends LitElement {
  /** El foco y la elección de lo que contiene son suyos. */
  static readonly keepsOwnFocus: boolean = true;
  static readonly keepsOwnChoices: boolean = true;

  static override styles = css`
    :host {
      display: block;
      outline: none;
    }

    :host([hidden]) {
      display: none !important;
    }
  `;

  static override properties: PropertyDeclarations = {
    selected: { type: String, reflect: true },
  };

  /** El `value` del nodo elegido o, si no tiene, su rótulo. */
  declare selected: string | null | undefined;

  private _current: PaperTreeNode | null = null;
  private _search = '';
  private _searchTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly _watch = new MutationObserver(() => this._sync());

  constructor() {
    super();
    this.addEventListener('click', this._onClick);
    this.addEventListener('dblclick', this._onDoubleClick);
    this.addEventListener('keydown', this._onKeyDown);
    this.addEventListener('focusin', this._onFocusIn);
    this.addEventListener('expanded-changed', () => this._syncTabindex());
  }

  /** Todos los nodos, también los que no se ven. */
  get nodes(): PaperTreeNode[] {
    return [...this.querySelectorAll('paper-tree-node')] as PaperTreeNode[];
  }

  /** Los nodos que se ven: los que no están dentro de uno cerrado. */
  get visibleNodes(): PaperTreeNode[] {
    return this.nodes.filter((node) => {
      for (let parent = node.parentItem; parent; parent = parent.parentItem) if (!parent.expanded) return false;
      return true;
    });
  }

  /** El nodo elegido. */
  get selectedItem(): PaperTreeNode | null {
    return this.nodes.find((node) => node.selected) ?? null;
  }

  /** Abre todos los nodos que tienen hijos. */
  expandAll(): void {
    for (const node of this.nodes) if (node.isBranch) node.expand();
  }

  /** Cierra todos los nodos. */
  collapseAll(): void {
    for (const node of this.nodes) node.collapse();
  }

  /** Elige un nodo, o ninguno con `null`. */
  select(node: PaperTreeNode | null): void {
    this.selected = node ? node.key : null;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) this.setAttribute('role', 'tree');
    this._watch.observe(this, { childList: true, subtree: true, attributeFilter: ['value', 'disabled'] });
    this._sync();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._watch.disconnect();
    clearTimeout(this._searchTimer);
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('selected')) {
      this._applySelected();
      if (changed.get('selected') !== undefined || this.selected) {
        const node = this.selectedItem;
        this.dispatchEvent(new CustomEvent('selected-changed', { detail: { value: this.selected ?? null }, bubbles: true, composed: true }));
        if (node) this.dispatchEvent(new CustomEvent('tree-select', { detail: { node, value: node.key }, bubbles: true, composed: true }));
      }
    }
  }

  override render() {
    return html`<slot @slotchange=${this._sync}></slot>`;
  }

  /* ---------- elección y foco ---------- */

  private _applySelected(): void {
    for (const node of this.nodes) node.selected = this.selected != null && node.key === this.selected;
    this._syncTabindex();
  }

  private _sync = (): void => {
    this._applySelected();
  };

  private _syncTabindex(): void {
    const visible = this.visibleNodes;
    const stop = (this._current && visible.includes(this._current) ? this._current : null) ?? visible.find((n) => n.selected) ?? visible.find((n) => !n.disabled) ?? null;
    for (const node of this.nodes) node.tabIndex = node === stop ? 0 : -1;
  }

  private _nodeIn(event: Event): PaperTreeNode | null {
    return (event.composedPath().find((node) => node instanceof PaperTreeNode) as PaperTreeNode | undefined) ?? null;
  }

  private _fromRow(event: Event, node: PaperTreeNode): boolean {
    const path = event.composedPath();
    const row = node.shadowRoot?.getElementById('row');
    return Boolean(row && path.includes(row));
  }

  private readonly _onFocusIn = (event: FocusEvent): void => {
    const node = this._nodeIn(event);
    if (node && node !== this._current) {
      this._current = node;
      this._syncTabindex();
    }
  };

  private _moveTo(node: PaperTreeNode | undefined): void {
    if (!node) return;
    this._current = node;
    this._syncTabindex();
    node.focus();
  }

  private _onToggle(event: Event): boolean {
    return event.composedPath().some((node) => node instanceof HTMLElement && node.classList.contains('toggle'));
  }

  private readonly _onClick = (event: Event): void => {
    const node = this._nodeIn(event);
    if (!node || node.disabled || !this._fromRow(event, node)) return;
    this._moveTo(node);
    if (this._onToggle(event)) node.toggle();
    else this.select(node);
  };

  private readonly _onDoubleClick = (event: Event): void => {
    const node = this._nodeIn(event);
    // En la flecha, cada clic ya ha hecho lo suyo.
    if (node && !node.disabled && this._fromRow(event, node) && !this._onToggle(event)) node.toggle();
  };

  private readonly _onKeyDown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const node = this._nodeIn(event);
    if (!node) return;
    const visible = this.visibleNodes.filter((n) => !n.disabled);
    const index = visible.indexOf(node);
    const rtl = getComputedStyle(this).direction === 'rtl';
    const open = rtl ? 'ArrowLeft' : 'ArrowRight';
    const close = rtl ? 'ArrowRight' : 'ArrowLeft';
    let handled = true;
    switch (event.key) {
      case 'ArrowDown':
        this._moveTo(visible[index + 1]);
        break;
      case 'ArrowUp':
        this._moveTo(visible[Math.max(0, index - 1)]);
        break;
      case 'Home':
        this._moveTo(visible[0]);
        break;
      case 'End':
        this._moveTo(visible.at(-1));
        break;
      case open:
        if (node.isBranch && !node.expanded) node.expand();
        else if (node.expanded) this._moveTo(node.childNodesList.find((child) => !child.disabled));
        else handled = false;
        break;
      case close:
        if (node.expanded) node.collapse();
        else if (node.parentItem) this._moveTo(node.parentItem);
        else handled = false;
        break;
      case 'Enter':
      case ' ':
        this.select(node);
        break;
      case '*':
        for (const sibling of (node.parentItem ? node.parentItem.childNodesList : this.nodes.filter((n) => !n.parentItem))) {
          if (sibling.isBranch) sibling.expand();
        }
        break;
      default:
        if (event.key.length === 1) this._typeAhead(event.key, visible, index);
        else handled = false;
    }
    if (handled) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  private _typeAhead(letter: string, visible: PaperTreeNode[], from: number): void {
    clearTimeout(this._searchTimer);
    this._search += letter.toLocaleLowerCase();
    this._searchTimer = setTimeout(() => (this._search = ''), 600);
    const ordered = [...visible.slice(from + (this._search.length > 1 ? 0 : 1)), ...visible.slice(0, from + 1)];
    this._moveTo(ordered.find((n) => (n.label ?? n.textContent ?? '').trim().toLocaleLowerCase().startsWith(this._search)));
  }
}

if (!customElements.get('paper-tree')) customElements.define('paper-tree', PaperTree);

declare global {
  interface HTMLElementTagNameMap {
    'paper-tree': PaperTree;
  }
}
