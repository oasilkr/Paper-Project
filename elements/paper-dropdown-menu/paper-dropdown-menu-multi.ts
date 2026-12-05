/**
 * `paper-dropdown-menu-multi`: un desplegable en el que se eligen varios.
 *
 * Elemento propio de Paper, de la familia de `paper-dropdown-menu`; no hay
 * original en Polymer.
 */
import { css, html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { isNestedChoice } from '../iron-behaviors/composition.js';
import { opt } from '../paper-input/paper-input-base.js';
import { paperFontCaption, paperFontSubhead } from '../paper-styles/typography.js';
import { PaperDropdownMenu } from './paper-dropdown-menu.js';

type Selector = HTMLElement & {
  items?: HTMLElement[];
  selectedItems?: HTMLElement[];
  selectedValues?: Array<string | number>;
  attrForSelected?: string;
};

const sameItems = (a: readonly unknown[], b: readonly unknown[]) =>
  a.length === b.length && a.every((one, i) => one === b[i]);

const outlinedStyles = css`
  /* El menú mide al menos lo que el campo. */
  ::slotted([slot='dropdown-content']) {
    min-width: var(--calculated-paper-dropdown-menu-multi-width, 0px);
  }

  /* El valor queda a la misma altura que en la variante subrayada. */
  .outlined {
    display: block;
    padding: 16px 0 8px;
  }

  :host([no-label-float]) .outlined {
    padding-top: 0;
  }

  :host([no-label-float]) .field {
    height: 40px;
  }

  :host([no-label-float]) label {
    top: 8px;
  }

  :host([disabled]) .outlined {
    opacity: 0.33;
  }

  .field {
    position: relative;
    display: flex;
    align-items: center;
    box-sizing: border-box;
    min-width: 200px;
    height: 48px;
    cursor: pointer;
  }

  .outlined .field paper-ripple {
    top: 0;
    bottom: 0;
    border-radius: 4px;
  }

  /* El borde pasa por la mitad de la leyenda, que le abre el hueco al rótulo. */
  fieldset {
    position: absolute;
    inset: -9px 0 0;
    min-width: 0;
    margin: 0;
    padding: 0 7px;
    border: 1px solid var(--paper-input-container-color, var(--secondary-text-color, #737373));
    border-radius: 4px;
    text-align: inherit;
    pointer-events: none;
  }

  /* Sin leyenda no hay hueco que abrir ni nada que sobresalga. */
  fieldset.bare {
    top: 0;
  }

  legend {
    max-width: 100%;
    padding: 0;
    overflow: hidden;
    visibility: hidden;
    ${paperFontSubhead}
    font-size: 12px;
    line-height: 18px;
    white-space: nowrap;
    transition: max-width 0.1s;
  }

  legend span {
    padding: 0 4px;
  }

  .field:not(.floating) legend {
    max-width: 0.01px;
  }

  label {
    position: absolute;
    top: 12px;
    inset-inline-start: 12px;
    max-width: calc(100% - 48px);
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    ${paperFontSubhead}
    color: var(--paper-input-container-color, var(--secondary-text-color, #737373));
    transform-origin: left top;
    transition: transform 0.25s;
    pointer-events: none;
  }

  label:dir(rtl) {
    transform-origin: right top;
  }

  label[hidden] {
    display: none;
  }

  .floating label {
    max-width: calc((100% - 24px) * 4 / 3);
    transform: translateY(-21px) scale(0.75);
  }

  input {
    flex: 1 1 0;
    min-width: 0;
    margin: 0;
    padding: 0;
    padding-inline-start: 12px;
    border: none;
    outline: none;
    background: transparent;
    ${paperFontSubhead}
    color: var(--paper-input-container-input-color, var(--primary-text-color, #212121));
    text-align: inherit;
    text-overflow: ellipsis;
    caret-color: transparent;
    cursor: pointer;
  }

  input::placeholder {
    color: var(--paper-input-container-color, var(--secondary-text-color, #737373));
  }

  .field iron-icon {
    flex: none;
    margin-inline: 4px 8px;
  }

  .field:focus-within fieldset {
    padding: 0 6px;
    border-width: 2px;
    border-color: var(--paper-input-container-focus-color, var(--primary-color, #3f51b5));
  }

  .field.floating:focus-within label {
    color: var(--paper-input-container-focus-color, var(--primary-color, #3f51b5));
  }

  :host([invalid]) .field fieldset {
    border-color: var(--paper-input-container-invalid-color, var(--error-color, #dd2c00));
  }

  :host([invalid]) .field label {
    color: var(--paper-input-container-invalid-color, var(--error-color, #dd2c00));
  }

  .error {
    ${paperFontCaption}
    padding: 0 12px;
    color: var(--paper-input-container-invalid-color, var(--error-color, #dd2c00));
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
 * Atributos: los de `paper-dropdown-menu` y `outlined`, el campo con borde en
 * vez de subrayado.
 *
 * Eventos: `change` (el usuario marcó o desmarcó) y, con `detail.value` y sin
 * burbujeo, `value-changed`, `selected-items-changed`,
 * `selected-item-labels-changed`, `opened-changed` e `invalid-changed`.
 *
 * Con `outlined` valen las variables `--paper-input-container-color`,
 * `-focus-color`, `-invalid-color` e `-input-color`, y las partes `field`,
 * `outline`, `label`, `input` y `error`.
 *
 * @slot dropdown-content - El menú: un `paper-listbox` o cualquier selector.
 */
export class PaperDropdownMenuMulti extends PaperDropdownMenu {
  static override styles = [...PaperDropdownMenu.styles, outlinedStyles];

  static override properties: PropertyDeclarations = {
    outlined: { type: Boolean, reflect: true },
  };

  /** Campo con borde y el rótulo sobre él. */
  declare outlined: boolean;

  private _content: Selector | undefined;
  private _chosen: HTMLElement[] = [];
  private _labels: string[] = [];
  /** Filas y lista a las que el menú puso `checkbox` y `multi`. */
  private readonly _marked = new Set<HTMLElement>();
  private _setMulti = false;
  private _byUser = false;

  constructor() {
    super();
    this.outlined = false;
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

  protected override get _focusControl(): HTMLElement | null {
    if (!this.outlined) return super._focusControl;
    return this.renderRoot?.querySelector<HTMLElement>('#control') ?? null;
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
    if (!this.outlined) super._applyExpanded();
  }

  protected override async updated(changed: PropertyValues): Promise<void> {
    super.updated(changed);
    if (!changed.has('outlined') || changed.get('outlined') === undefined) return;
    // El campo es otro: hay que volver a ponerle `aria-expanded`.
    await this.renderRoot.querySelector('paper-input')?.updateComplete;
    this._applyExpanded();
  }

  protected override _renderTrigger() {
    if (!this.outlined) return super._renderTrigger();
    const floating = !this.noLabelFloat && Boolean(this.alwaysFloatLabel || this.placeholder || this.value);
    const notched = Boolean(this.label) && !this.noLabelFloat;
    const error = this.invalid && this.errorMessage;
    return html`
      <div class="dropdown-trigger outlined" slot="dropdown-trigger">
        <div class=${floating ? 'field floating' : 'field'} part="field">
          <paper-ripple .noink=${this.noink}></paper-ripple>
          <fieldset class=${notched ? '' : 'bare'} part="outline" aria-hidden="true">
            ${notched ? html`<legend><span>${this.label}</span></legend>` : nothing}
          </fieldset>
          ${this.label
            ? html`<label id="label" for="control" part="label" ?hidden=${this.noLabelFloat && Boolean(this.value)}
                >${this.label}</label
              >`
            : nothing}
          <input
            id="control"
            part="input"
            type="text"
            readonly
            role="button"
            aria-haspopup="listbox"
            aria-expanded=${String(this.opened)}
            aria-labelledby=${this.label ? 'label' : nothing}
            aria-describedby=${error ? 'error' : nothing}
            aria-invalid=${this.invalid ? 'true' : nothing}
            autocomplete="off"
            placeholder=${opt(this.placeholder)}
            ?disabled=${this._isDisabled}
            .value=${this.value}
          />
          <iron-icon icon="paper-dropdown-menu:arrow-drop-down"></iron-icon>
        </div>
        ${error ? html`<div id="error" class="error" part="error">${this.errorMessage}</div>` : nothing}
      </div>
    `;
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
