/**
 * `paper-dropdown-menu-multi`: un desplegable en el que se eligen varios.
 *
 * Elemento propio de Paper, de la familia de `paper-dropdown-menu`; no hay
 * original en Polymer.
 */
import { css } from 'lit';
import { isNestedChoice } from '../iron-behaviors/composition.js';
import { PaperDropdownMenu } from './paper-dropdown-menu.js';

type Selector = HTMLElement & {
  items?: HTMLElement[];
  selectedItems?: HTMLElement[];
  selectedValues?: Array<string | number>;
  attrForSelected?: string;
};

const sameItems = (a: readonly unknown[], b: readonly unknown[]) =>
  a.length === b.length && a.every((one, i) => one === b[i]);

/* El menú mide al menos lo que el campo. */
const multiStyles = css`
  ::slotted([slot='dropdown-content']) {
    min-width: var(--calculated-paper-dropdown-menu-multi-width, 0px);
  }
`;

/**
 * Como `paper-dropdown-menu`, pero se pueden elegir varios elementos: el menú
 * pone `multi` en la lista, añade una casilla a cada fila, se abre debajo del
 * campo y sigue abierto mientras se elige. Se cierra con Escape, con Tab, con
 * un clic fuera o en el campo.
 *
 * La selección inicial va en `selected-values` de la lista (índices, o los
 * valores de `attr-for-selected`). El campo muestra los textos elegidos, en el
 * orden de la lista y separados por comas.
 *
 * `value` es ese texto; `selectedItems` y `selectedItemLabels`, la lista. Con
 * `name`, el formulario recibe una entrada por cada elegido, como un
 * `<select multiple>`; con `required` hace falta elegir al menos uno.
 *
 * Atributos, partes y variables: los de `paper-dropdown-menu`, también
 * `outlined`.
 *
 * Eventos: `change` (el usuario marcó o desmarcó) y, con `detail.value` y sin
 * burbujeo, `value-changed`, `selected-items-changed`,
 * `selected-item-labels-changed`, `opened-changed` e `invalid-changed`.
 *
 * @slot dropdown-content - El menú: un `paper-listbox` o cualquier selector.
 */
export class PaperDropdownMenuMulti extends PaperDropdownMenu {
  static override styles = [...PaperDropdownMenu.styles, multiStyles];

  private _content: Selector | undefined;
  private _chosen: HTMLElement[] = [];
  private _labels: string[] = [];
  /** Filas y lista a las que el menú puso `checkbox` y `multi`. */
  private readonly _marked = new Set<HTMLElement>();
  private _setMulti = false;
  private _byUser = false;

  constructor() {
    super();
    this.addEventListener('iron-activate', this._onActivate);
    this.addEventListener('keydown', this._onTab);
  }

  get selectedItems(): HTMLElement[] {
    return [...this._chosen];
  }

  get selectedItemLabels(): string[] {
    return [...this._labels];
  }

  /** `validator` recibe la lista de textos elegidos. */
  override get _validationValue(): unknown {
    return this.selectedItemLabels;
  }

  override formStateRestoreCallback(state: unknown): void {
    const content = this._content;
    if (!content || typeof state !== 'string') return;
    const wanted = JSON.parse(state) as string[];
    const attribute = content.attrForSelected;
    content.selectedValues = (content.items ?? []).flatMap((item, index) =>
      wanted.includes(this._labelOf(item)) ? [attribute ? item.getAttribute(attribute)! : index] : [],
    );
  }

  protected override get _staysOpen(): boolean {
    return true;
  }

  protected override get _opensBelow(): boolean {
    return true;
  }

  protected override get _defaultOffset(): number {
    return -6;
  }

  protected override get _hasContent(): boolean {
    return this._labels.length > 0;
  }

  protected override get _formEntry(): [value: FormData | null, state?: string] {
    if (!this.name || !this._labels.length) return [null];
    const data = new FormData();
    for (const label of this._labels) data.append(this.name, label);
    return [data, JSON.stringify(this._labels)];
  }

  /** Cualquier cambio de la selección se lee entero de la lista. */
  protected override _onChoice(): void {
    const byUser = this._byUser;
    this._byUser = false;
    this._refresh();
    if (byUser) this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  }

  protected override _adoptContent(): void {
    const content = this.contentElement as Selector | undefined;
    if (content !== this._content) {
      this._release();
      this._content = content;
      content?.addEventListener('iron-items-changed', this._onItems);
      if (content && !content.hasAttribute('multi')) {
        this._setMulti = true;
        // Como atributo: vale también si la lista aún no está registrada.
        content.setAttribute('multi', '');
      }
    }
    if (content?.localName.includes('-') && !content.matches(':defined')) {
      void customElements.whenDefined(content.localName).then(() => {
        if (this._content === content) this._adoptContent();
      });
      return;
    }
    super._adoptContent();
    this._markItems();
    this._refresh();
  }

  protected override _readSelection(content: HTMLElement): unknown {
    return [...((content as Selector).selectedValues ?? [])];
  }

  protected override _restoreSelection(content: HTMLElement, selection: unknown): void {
    (content as Selector).selectedValues = [...(selection as Array<string | number>)];
  }

  protected override _applyExpanded(): void {
    const slot = this.renderRoot?.querySelector<HTMLElement>('#content');
    // El campo, no el elemento: un contenedor puede darle relleno (un diálogo).
    const width = this._trigger?.offsetWidth ?? 0;
    if (this.opened) slot?.style.setProperty('--calculated-paper-dropdown-menu-multi-width', `${width}px`);
    super._applyExpanded();
  }

  private _refresh(): void {
    const content = this._content;
    const order = content?.items ?? [];
    const chosen = [...(content?.selectedItems ?? [])].sort((a, b) => order.indexOf(a) - order.indexOf(b));
    const labels = chosen.map((item) => this._labelOf(item));
    const itemsChanged = !sameItems(chosen, this._chosen);
    const labelsChanged = !sameItems(labels, this._labels);
    this._chosen = chosen;
    this._labels = labels;
    this._showChoice(chosen[0] ?? null, labels.join(', '));
    // El texto puede no cambiar aunque cambie lo elegido.
    if (itemsChanged || labelsChanged) this._syncForm();
    if (itemsChanged) this._announce('selected-items-changed', this.selectedItems);
    if (labelsChanged) this._announce('selected-item-labels-changed', this.selectedItemLabels);
  }

  private _markItems(): void {
    const content = this._content;
    const items = content ? (content.items ?? ([...content.children] as HTMLElement[])) : [];
    for (const item of this._marked) {
      if (items.includes(item)) continue;
      item.removeAttribute('checkbox');
      this._marked.delete(item);
    }
    for (const item of items) {
      if (item.hasAttribute('checkbox')) continue;
      item.setAttribute('checkbox', '');
      this._marked.add(item);
    }
  }

  /** Deja la lista anterior como estaba. */
  private _release(): void {
    const content = this._content;
    if (!content) return;
    content.removeEventListener('iron-items-changed', this._onItems);
    this._content = undefined;
    this._markItems();
    if (this._setMulti) content.removeAttribute('multi');
    this._setMulti = false;
  }

  private readonly _onItems = (): void => {
    this._markItems();
    this._refresh();
  };

  /** La selección cambia justo después, en la misma tarea. */
  private readonly _onActivate = (event: Event): void => {
    if (isNestedChoice(event, this.contentElement)) return;
    this._byUser = true;
    queueMicrotask(() => (this._byUser = false));
  };

  private readonly _onTab = (event: KeyboardEvent): void => {
    if (event.key === 'Tab' && this.opened) this.close();
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-dropdown-menu-multi': PaperDropdownMenuMulti;
  }
}

if (!customElements.get('paper-dropdown-menu-multi')) {
  customElements.define('paper-dropdown-menu-multi', PaperDropdownMenuMulti);
}
