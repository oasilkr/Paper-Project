/**
 * `paper-autocomplete` sobre Lit: un campo de texto que sugiere opciones
 * mientras se escribe.
 *
 * Propio de Paper: Polymer no tiene autocompletar. El funcionamiento se adapta
 * de `mat-autocomplete` de Angular Material (MIT, Google LLC): el foco se
 * queda en el campo, las flechas marcan una opción, Intro la elige y Escape
 * cierra. El aspecto es el de Paper, con sus piezas: `paper-input`,
 * `iron-dropdown`, `paper-listbox` y `paper-item`.
 */
import { LitElement, css, html, unsafeCSS, type PropertyDeclarations, type PropertyValues } from 'lit';
import { ASIDE_SELECTOR, isAside, isSeparator } from '../iron-behaviors/composition.js';
import { dataProperty } from '../iron-behaviors/element-link.js';
import { readPath } from '../iron-filter-query/iron-filter-query.js';
import { IronControlState } from '../iron-behaviors/iron-control-state.js';
import '../iron-dropdown/iron-dropdown.js';
import type { IronDropdown } from '../iron-dropdown/iron-dropdown.js';
import { IronValidatableMixin, type IronValidatable } from '../iron-validatable-behavior/iron-validatable-behavior.js';
import '../paper-input/paper-input.js';
import type { PaperInput } from '../paper-input/paper-input.js';
import '../paper-item/paper-item.js';
import '../paper-item/paper-item-body.js';
import '../paper-listbox/paper-listbox.js';
import type { PaperListbox } from '../paper-listbox/paper-listbox.js';
import { paperMenuCloseAnimation, paperMenuOpenAnimation } from '../paper-menu-button/paper-menu-button-animations.js';
import { resolveLocale } from '../paper-date-picker/date-utils.js';

export interface AutocompleteLabels {
  choose: string;
  valueMissing: string;
}

const LABELS: Record<string, AutocompleteLabels> = {
  es: { choose: 'Opciones', valueMissing: 'Elige una opción' },
  en: { choose: 'Options', valueMissing: 'Choose an option' },
};

/** Las opciones, entre los hijos. */
const OPTION = 'paper-item, paper-icon-item';

/** Avisos de las piezas de dentro que no deben salir del campo. */
const PRIVATE_EVENTS = ['opened-changed', 'iron-overlay-opened', 'iron-overlay-closed', 'iron-overlay-canceled', 'iron-select', 'iron-deselect', 'iron-activate', 'iron-items-changed', 'selected-changed'];

/** Para comparar: sin mayúsculas, sin tildes y con un espacio entre palabras. */
export const foldText = (text: string): string =>
  text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase().replace(/\s+/g, ' ').trim();

/** El texto de un elemento, con un espacio entre sus partes. */
function textOf(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
  if (node.nodeType !== Node.ELEMENT_NODE) return '';
  return [...node.childNodes].map(textOf).join(' ');
}

/** Lo que se escribe en el campo al elegir: `label`, o el primer renglón. */
export function optionLabel(item: Element): string {
  const own = item.getAttribute('label');
  if (own !== null) return own;
  const body = item.querySelector('paper-item-body');
  const first = body?.firstElementChild ?? body;
  return textOf(first ?? item).replace(/\s+/g, ' ').trim();
}

/** El valor de una opción: `value`, o lo que se escribe. */
export const optionValue = (item: Element): string => item.getAttribute('value') ?? optionLabel(item);

/** Lo que se compara al filtrar: todo su texto, también los renglones de abajo. */
const searchText = (item: Element): string => foldText(`${item.getAttribute('label') ?? ''} ${textOf(item)}`);

/** Rótulos que se prueban, en orden, si no se da `item-label`. */
const LABEL_KEYS = ['label', 'name', 'nombre', 'title', 'titulo', 'text', 'texto'];

const kebab = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

type Source = HTMLElement & Record<string, unknown> & { params?: Record<string, unknown>; auto?: boolean; loading?: boolean; generateRequest?: () => unknown };

type AriaReflection = HTMLElement & { ariaActiveDescendantElement: Element | null; ariaControlsElements: Element[] | null };

/**
 * `<paper-autocomplete label="Cliente"><paper-item value="1">Ana</paper-item>…</paper-autocomplete>`
 *
 * Las opciones son sus hijos `paper-item` (o `paper-icon-item`). De cada una,
 * `value` es su valor y `label` lo que se escribe al elegirla; sin ellos, su
 * primer renglón. Al escribir se ven las que contienen lo escrito, sin
 * importar mayúsculas ni tildes, en cualquier renglón.
 *
 * Grupos: un `paper-divider` entre opciones, y cualquier otro hijo (un `div`
 * con un título) encabeza las opciones que lo siguen. Al filtrar, títulos y
 * divisores solo se ven si queda alguna opción en su grupo.
 *
 * Con `slot="empty"`, lo que se ve cuando nada coincide; con
 * `slot="loading"`, mientras se piden opciones.
 *
 * Opciones de un servidor: un `iron-ajax` hijo (o el de `from="id"`; también
 * vale un `iron-filter`, `iron-sort` o `iron-paginate`) da los datos, y cada
 * dato se vuelve un `paper-item`:
 *
 *     <paper-autocomplete label="Cliente" item-label="nombre" item-value="cedula" item-secondary="cedula">
 *       <iron-ajax auto url="/api/clientes.json"></iron-ajax>
 *     </paper-autocomplete>
 *
 * - `items-path`: dónde está la lista en la respuesta (`data.items`); sin él,
 *   la respuesta es la lista.
 * - `item-label`, `item-value`, `item-secondary`: rutas en cada dato del
 *   texto, el valor y un segundo renglón. Sin `item-label` prueba `label`,
 *   `name`, `nombre`, `title`, `text`; sin `item-value`, el texto. Una lista
 *   de textos también vale.
 * - Sin `query-param` se carga una vez y se filtra aquí. Con
 *   `query-param="q"` cada búsqueda va al servidor: lo escrito entra en los
 *   `params` del `iron-ajax` (con `debounce`, 300 ms) y se pide; lo que
 *   llega se muestra tal cual, sin volver a filtrar. `min-length` evita pedir
 *   con poco escrito.
 *
 * - `value`: el valor de la opción elegida; sin elegir, lo escrito (o vacío
 *   con `require-selection`). Escribir el texto exacto de una opción la elige.
 * - `require-selection`: solo vale una opción; al salir sin elegir se borra
 *   lo escrito.
 * - `auto-active-first`: la primera opción que se ve queda marcada, e Intro la
 *   elige.
 * - `min-length`: letras escritas antes de sugerir (0 por defecto: sugiere al
 *   entrar en el campo).
 * - `no-filter`: no filtra; las opciones las cambia la página (por ejemplo,
 *   con lo que traiga un `iron-ajax` al escuchar `input`).
 * - De `paper-input`: `label`, `placeholder`, `error-message`,
 *   `auto-validate`, `no-label-float`, `always-float-label`, `outlined`,
 *   `required`, `readonly`, `disabled`, `name`.
 *
 * En un `<form>` envía `value` con `name` y participa en la validación; en
 * `iron-form`, `paper-step` o un diálogo cuenta como un campo más.
 *
 * Teclado: flechas abajo y arriba abren y marcan opciones (dan la vuelta),
 * Intro elige la marcada, Tab sale. Escape, como en `iron-filter`: con las
 * sugerencias abiertas las cierra; cerradas, borra lo escrito; con el campo
 * vacío sigue su camino (cierra un diálogo, por ejemplo). Con `no-escape`,
 * Escape no es del campo: no cierra ni borra, y va directo al diálogo u hoja
 * que lo contenga.
 *
 * Eventos: `input` al escribir; `change` al cambiar `value` quien lo usa;
 * `autocomplete-select` (`detail.value`, `detail.item`; burbujea) al elegir
 * una opción; `value-changed` y `opened-changed` (`detail.value`, no
 * burbujean).
 *
 * Variables: las de `paper-input`; `--paper-autocomplete-max-height` (256 px),
 * `--paper-autocomplete-background` y `--paper-autocomplete-active-background`.
 *
 * @slot - Las opciones, divisores y títulos.
 * @slot empty - Lo que se ve si ninguna opción coincide.
 * @slot prefix - Antes del campo.
 * @slot suffix - Después del campo.
 */
export class PaperAutocomplete extends IronValidatableMixin(LitElement) implements IronValidatable {
  static formAssociated = true;
  static readonly keepsOwnChoices: boolean = true;

  static override properties: PropertyDeclarations = {
    value: { type: String, noAccessor: true },
    label: { type: String },
    placeholder: { type: String },
    requireSelection: { type: Boolean, attribute: 'require-selection', reflect: true },
    autoActiveFirst: { type: Boolean, attribute: 'auto-active-first' },
    minLength: { type: Number, attribute: 'min-length' },
    noFilter: { type: Boolean, attribute: 'no-filter' },
    noEscape: { type: Boolean, attribute: 'no-escape' },
    from: { type: String },
    fromProperty: { type: String, attribute: 'from-property' },
    itemsPath: { type: String, attribute: 'items-path' },
    itemLabel: { type: String, attribute: 'item-label' },
    itemValue: { type: String, attribute: 'item-value' },
    itemSecondary: { type: String, attribute: 'item-secondary' },
    queryParam: { type: String, attribute: 'query-param' },
    debounce: { type: Number },
    _loading: { state: true },
    required: { type: Boolean, reflect: true },
    readonly: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    name: { type: String, reflect: true },
    errorMessage: { type: String, attribute: 'error-message' },
    autoValidate: { type: Boolean, attribute: 'auto-validate' },
    noLabelFloat: { type: Boolean, attribute: 'no-label-float' },
    alwaysFloatLabel: { type: Boolean, attribute: 'always-float-label' },
    outlined: { type: Boolean, reflect: true },
    noAnimations: { type: Boolean, attribute: 'no-animations' },
    locale: { type: String },
    labels: { attribute: false },
    _opened: { state: true },
    _empty: { state: true },
    _formDisabled: { state: true },
  };

  static override styles = css`
    :host {
      display: block;
      outline: none;
    }

    :host([hidden]),
    [hidden] {
      display: none !important;
    }

    .popup {
      max-height: var(--paper-autocomplete-max-height, 256px);
      overflow-y: auto;
      overscroll-behavior: contain;
      border-radius: 2px;
      background: var(--paper-autocomplete-background, var(--primary-background-color, #fff));
      box-shadow: var(
        --shadow-elevation-4dp,
        0 4px 5px 0 rgba(0, 0, 0, 0.14),
        0 1px 10px 0 rgba(0, 0, 0, 0.12),
        0 2px 4px -1px rgba(0, 0, 0, 0.4)
      );
    }

    .popup paper-listbox {
      background: transparent;
    }

    ::slotted([hidden]) {
      display: none !important;
    }

    /* La opción marcada con las flechas: el foco sigue en el campo. */
    ::slotted([data-active]) {
      background: var(--paper-autocomplete-active-background, rgba(0, 0, 0, 0.12));
    }

    /* Títulos de grupo. */
    ::slotted(:not([slot], paper-item, paper-icon-item, paper-divider, [role='separator'], ${unsafeCSS(ASIDE_SELECTOR)})) {
      display: block;
      padding: 8px 16px 4px;
      font-size: 12px;
      font-weight: 500;
      color: var(--secondary-text-color, #737373);
    }

    .empty,
    .loading {
      padding: 8px 16px;
      color: var(--secondary-text-color, #737373);
    }
  `;

  declare label: string | undefined;
  declare placeholder: string;
  declare requireSelection: boolean;
  declare autoActiveFirst: boolean;
  declare minLength: number;
  declare noFilter: boolean;
  declare noEscape: boolean;
  declare from: string | undefined;
  declare fromProperty: string | undefined;
  declare itemsPath: string | undefined;
  declare itemLabel: string | undefined;
  declare itemValue: string | undefined;
  declare itemSecondary: string | undefined;
  declare queryParam: string | undefined;
  declare debounce: number;
  declare private _loading: boolean;
  declare required: boolean;
  declare readonly: boolean;
  declare disabled: boolean;
  declare name: string | undefined;
  declare errorMessage: string | undefined;
  declare autoValidate: boolean;
  declare noLabelFloat: boolean;
  declare alwaysFloatLabel: boolean;
  declare outlined: boolean;
  declare noAnimations: boolean;
  declare locale: string | undefined;
  declare labels: Partial<AutocompleteLabels> | undefined;
  declare private _opened: boolean;
  /** Abierta sin opciones que se vean: solo el texto de `empty`. */
  declare private _empty: boolean;
  declare private _formDisabled: boolean;

  /** Lo que hay escrito. */
  private _text = '';
  private _value = '';
  private _chosen: HTMLElement | null = null;
  private _active: HTMLElement | null = null;
  private _committed = '';
  private _default: string | null = null;
  /** Lo que ocultó el filtro: solo eso se vuelve a mostrar. */
  private readonly _hidden = new Set<Element>();
  /** De dónde salen las opciones: un `iron-ajax` u otra pieza con datos. */
  private _source: Source | null = null;
  private _sourceProperty = '';
  private _requestTimer: ReturnType<typeof setTimeout> | undefined;
  private _requested = false;
  private readonly _internals: ElementInternals;
  private readonly _controlState = new IronControlState(this);
  private readonly _openAnimation = paperMenuOpenAnimation();
  private readonly _closeAnimation = paperMenuCloseAnimation();

  constructor() {
    super();
    this._internals = this.attachInternals();
    this.placeholder = '';
    this.requireSelection = false;
    this.autoActiveFirst = false;
    this.minLength = 0;
    this.noFilter = false;
    this.noEscape = false;
    this.debounce = 300;
    this._loading = false;
    this.required = false;
    this.readonly = false;
    this.disabled = false;
    this.autoValidate = false;
    this.noLabelFloat = false;
    this.alwaysFloatLabel = false;
    this.outlined = false;
    this.noAnimations = false;
    this._opened = false;
    this._empty = false;
    this._formDisabled = false;
    this.addEventListener('invalid', () => (this.invalid = true));
  }

  /* ------------------------------------------------------------- valor */

  get value(): string {
    return this._value;
  }

  set value(value: string | null | undefined) {
    const next = value ?? '';
    const item = this.options.find((one) => optionValue(one) === next) ?? null;
    this._chosen = item;
    this._text = item ? optionLabel(item) : this.requireSelection ? '' : next;
    // Con `require-selection` solo vale una opción; si aún no hay opciones, se espera a ellas.
    this._setValue(item || !this.requireSelection || !this.options.length ? next : '');
    this._committed = this._value;
    const field = this._field;
    if (field) field.value = this._text;
  }

  /** Lo escrito en el campo. */
  get text(): string {
    return this._text;
  }

  /** La opción elegida, o `null`. */
  get selectedItem(): HTMLElement | null {
    return this._chosen;
  }

  /** La opción marcada con las flechas, o `null`. */
  get activeItem(): HTMLElement | null {
    return this._active;
  }

  /** Todas las opciones, se vean o no. */
  get options(): HTMLElement[] {
    return [...this.children].filter((child): child is HTMLElement => child.matches(OPTION) && !child.hasAttribute('slot'));
  }

  /** Las opciones que deja ver lo escrito. */
  get visibleOptions(): HTMLElement[] {
    return this.options.filter((item) => !item.hasAttribute('hidden') && !item.hasAttribute('disabled'));
  }

  get opened(): boolean {
    return this._opened;
  }

  set opened(value: boolean) {
    if (value) this.open();
    else this.close();
  }

  get form(): HTMLFormElement | null {
    return this._internals.form;
  }

  get validity(): ValidityState {
    return this._internals.validity;
  }

  get validationMessage(): string {
    return this._internals.validationMessage;
  }

  override get _announcesInvalid(): boolean {
    return false;
  }

  override _getValidity(_value: unknown): boolean {
    return !(this.required && !this._value) && this._passesValidator(this._value);
  }

  checkValidity(): boolean {
    this._syncForm();
    return this._internals.checkValidity();
  }

  reportValidity(): boolean {
    this._syncForm();
    return this._internals.reportValidity();
  }

  /* ------------------------------------------------------------ órdenes */

  /** Abre las sugerencias, si hay algo que sugerir. */
  open(): void {
    if (this._blocked || !this.isConnected) return;
    if (this._text.length < this.minLength) {
      this.close();
      return;
    }
    this._filter();
    const visible = this.visibleOptions;
    const empty = visible.length === 0;
    const waiting = this._loading && this._hasSlot('loading');
    if (empty && !waiting && !(this._hasSlot('empty') && this._text)) {
      this.close();
      return;
    }
    this._empty = empty && !waiting;
    if (!this._active || !visible.includes(this._active)) {
      this._setActive(this.autoActiveFirst ? visible[0] ?? null : null);
    }
    if (this._opened) return;
    this._setOpened(true);
    void this._show();
  }

  close(): void {
    if (!this._opened) return;
    this._dropdown?.close();
    this._setActive(null);
    this._setOpened(false);
  }

  override focus(options?: FocusOptions): void {
    this._field?.focus(options);
  }

  formResetCallback(): void {
    this.value = this._default;
    this.invalid = false;
  }

  formDisabledCallback(disabled: boolean): void {
    this._formDisabled = disabled;
  }

  formStateRestoreCallback(state: unknown): void {
    if (typeof state === 'string') this.value = state;
  }

  /* ------------------------------------------------------ ciclo de vida */

  override connectedCallback(): void {
    if (!this.hasAttribute('role')) this.setAttribute('role', 'group');
    super.connectedCallback();
    // Antes que las superposiciones, que escuchan Escape en `document`.
    window.addEventListener('keydown', this._onEscape, true);
    this._connectSource();
    this._default ??= this.getAttribute('value') ?? this.value;
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener('keydown', this._onEscape, true);
    this._disconnectSource();
    clearTimeout(this._requestTimer);
    if (this._opened) this._setOpened(false);
  }

  protected override firstUpdated(): void {
    const dropdown = this._dropdown!;
    for (const type of PRIVATE_EVENTS) dropdown.addEventListener(type, this._contain);
    if (this.hasAttribute('value')) this.value = this.getAttribute('value');
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (this._opened && this._blocked) this.close();
    if (changed.has('noFilter') && this.noFilter) this._showAll();
    if ((['from', 'fromProperty'] as const).some((key) => changed.has(key)) && this.isConnected) this._connectSource();
    if ((['itemsPath', 'itemLabel', 'itemValue', 'itemSecondary'] as const).some((key) => changed.has(key)) && this._source) this._applyData();
  }

  protected override updated(changed: PropertyValues): void {
    if (changed.has('disabled') || changed.has('_formDisabled')) this._controlState.applyDisabled(this._isDisabled);
    this._syncForm();
    void this._syncAria();
  }

  /* ------------------------------------------------------------- dibujo */

  override render() {
    const texts = this._texts;
    const chosen = this._chosen ? this._listItems.indexOf(this._chosen) : -1;
    return html`
      <paper-input
        class="field"
        part="field"
        exportparts="input, label, error, outline"
        input-role="combobox"
        input-aria-haspopup="listbox"
        autocomplete="off"
        .label=${this.label}
        .placeholder=${this.placeholder}
        .noLabelFloat=${this.noLabelFloat}
        .alwaysFloatLabel=${this.alwaysFloatLabel}
        .outlined=${this.outlined}
        .disabled=${this._isDisabled}
        .readonly=${this.readonly}
        .invalid=${this.invalid}
        .errorMessage=${this.invalid ? this._errorText : this.errorMessage}
        .value=${this._text}
        @input=${this._onInput}
        @change=${this._stop}
        @keydown=${this._onKey}
        @click=${this._onFieldClick}
        @focusin=${this._onFieldFocus}
        @focusout=${this._onFieldBlur}
      >
        <slot name="prefix" slot="prefix"></slot>
        <slot name="suffix" slot="suffix"></slot>
      </paper-input>
      <iron-dropdown
        class="surface"
        no-auto-focus
        .dynamicAlign=${true}
        .noAnimations=${this.noAnimations}
        .openAnimationConfig=${this._openAnimation}
        .closeAnimationConfig=${this._closeAnimation}
        @opened-changed=${this._onDropdownOpened}
        @iron-overlay-canceled=${this._onCanceled}
      >
        <div class="popup" slot="dropdown-content" @mousedown=${this._keepFocus}>
          <paper-listbox
            class="list"
            selectable=${OPTION}
            aria-label=${this.label || texts.choose}
            ?hidden=${this._empty}
            .selected=${chosen >= 0 ? chosen : undefined}
            @iron-activate=${this._onActivate}
          >
            <slot @slotchange=${this._onSlotChange}></slot>
          </paper-listbox>
          <div class="loading" ?hidden=${!this._loading}><slot name="loading"></slot></div>
          <div class="empty" ?hidden=${!this._empty || this._loading}><slot name="empty" @slotchange=${this._onEmptyChange}></slot></div>
        </div>
      </iron-dropdown>
    `;
  }

  /* --------------------------------------------------------------- datos */

  private get _isDisabled(): boolean {
    return this.disabled || this._formDisabled;
  }

  private get _blocked(): boolean {
    return this._isDisabled || this.readonly;
  }

  private get _texts(): AutocompleteLabels {
    const locale = resolveLocale(this.locale, this);
    return { ...(LABELS[locale.split('-')[0]!] ?? LABELS['es']!), ...this.labels };
  }

  private get _errorText(): string {
    return this.errorMessage || this._texts.valueMissing;
  }

  private _hasSlot(name: string): boolean {
    return [...this.children].some((child) => child.getAttribute('slot') === name);
  }

  /** Los elementos de la lista, en el orden de la lista. */
  private get _listItems(): HTMLElement[] {
    return (this._list?.items ?? []) as HTMLElement[];
  }

  private _setValue(value: string): void {
    if (value === this._value) return;
    const old = this._value;
    this._value = value;
    this.requestUpdate('value', old);
    this._syncForm();
    this._notify('value-changed', value);
  }

  private _syncForm(): void {
    this._internals.setFormValue(this._value);
    if (this._getValidity(this._value)) {
      this._internals.setValidity({});
      return;
    }
    const flags: ValidityStateFlags = this.required && !this._value ? { valueMissing: true } : { customError: true };
    this._internals.setValidity(flags, this._errorText, this._field?.nativeInput ?? undefined);
  }

  /** Avisa con `change` si `value` cambió a mano, y valida si toca. */
  private _userDone(): void {
    if (this._value !== this._committed) {
      this._committed = this._value;
      this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    }
    if (this.autoValidate || this.invalid) this.validate();
  }

  /** Oculta lo que no coincide con lo escrito. */
  private _filter(): void {
    // Lo que llega del servidor ya viene filtrado.
    if (this.noFilter || this._serverSide) {
      this._showAll();
      return;
    }
    const chosenShown = this._chosen && this._text === optionLabel(this._chosen);
    const query = chosenShown ? '' : foldText(this._text);
    const rows = [...this.children].filter((child) => !child.hasAttribute('slot') && !isAside(child));
    // Primero las opciones; luego títulos y divisores, según lo que quede.
    for (const row of rows) {
      if (!row.matches(OPTION)) continue;
      this._hide(row, Boolean(query) && !searchText(row).includes(query));
    }
    const shown = (row: Element) => row.matches(OPTION) && !row.hasAttribute('hidden');
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]!;
      if (row.matches(OPTION)) continue;
      // Hasta el siguiente título o divisor, ¿queda alguna opción?
      let after = false;
      for (let j = i + 1; j < rows.length && rows[j]!.matches(OPTION); j++) if (shown(rows[j]!)) after = true;
      let before = false;
      if (isSeparator(row)) {
        for (let j = i - 1; j >= 0; j--) {
          if (shown(rows[j]!)) {
            before = true;
            break;
          }
        }
      }
      this._hide(row, query ? !(after && (before || !isSeparator(row))) : false);
    }
  }

  private _hide(row: Element, hide: boolean): void {
    if (hide && !row.hasAttribute('hidden')) {
      row.setAttribute('hidden', '');
      this._hidden.add(row);
    } else if (!hide && this._hidden.delete(row)) row.removeAttribute('hidden');
  }

  private _showAll(): void {
    for (const row of this._hidden) row.removeAttribute('hidden');
    this._hidden.clear();
  }

  private _setActive(item: HTMLElement | null): void {
    if (item === this._active) return;
    this._active?.removeAttribute('data-active');
    this._active = item;
    if (item) {
      item.setAttribute('data-active', '');
      this._reveal(item);
    }
    void this._syncAria();
  }

  /** Desplaza la lista lo justo para ver `item`. */
  private _reveal(item: HTMLElement): void {
    const popup = this.renderRoot?.querySelector<HTMLElement>('.popup');
    if (!popup || !this._opened) return;
    const box = popup.getBoundingClientRect();
    const own = item.getBoundingClientRect();
    if (own.top < box.top) popup.scrollTop -= box.top - own.top;
    else if (own.bottom > box.bottom) popup.scrollTop += own.bottom - box.bottom;
  }

  private _move(step: 1 | -1): void {
    const visible = this.visibleOptions;
    if (!visible.length) return;
    const from = this._active ? visible.indexOf(this._active) : -1;
    const next = from < 0 ? (step === 1 ? 0 : visible.length - 1) : (from + step + visible.length) % visible.length;
    this._setActive(visible[next]!);
  }

  /** Elige una opción: se escribe, cierra y avisa. */
  private _pick(item: HTMLElement): void {
    this._chosen = item;
    this._text = optionLabel(item);
    const field = this._field;
    if (field) field.value = this._text;
    this._setValue(optionValue(item));
    this.close();
    this.requestUpdate();
    this.dispatchEvent(new CustomEvent('autocomplete-select', { detail: { value: this._value, item }, bubbles: true, composed: true }));
    this._userDone();
  }

  private async _syncAria(): Promise<void> {
    await this._field?.updateComplete;
    const input = this._field?.nativeInput as AriaReflection | null | undefined;
    if (!input) return;
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', String(this._opened));
    if ('ariaActiveDescendantElement' in input) {
      input.ariaActiveDescendantElement = this._opened ? this._active : null;
      input.ariaControlsElements = this._list ? [this._list] : null;
    }
  }

  private get _field(): PaperInput | null {
    return this.renderRoot?.querySelector<PaperInput>('paper-input.field') ?? null;
  }

  private get _dropdown(): IronDropdown | null {
    return this.renderRoot?.querySelector<IronDropdown>('iron-dropdown') ?? null;
  }

  private get _list(): PaperListbox | null {
    return this.renderRoot?.querySelector<PaperListbox>('paper-listbox') ?? null;
  }

  private async _show(): Promise<void> {
    await this.updateComplete;
    const dropdown = this._dropdown;
    const field = this._field;
    if (!this._opened || !dropdown || !field) return;
    const popup = dropdown.querySelector<HTMLElement>('.popup')!;
    popup.style.minWidth = `${field.getBoundingClientRect().width}px`;
    dropdown.positionTarget = field;
    dropdown.noAutoFocus = true;
    // Escape lo decide el campo (`_onEscape`).
    dropdown.noCancelOnEscKey = true;
    dropdown.noOverlap = true;
    dropdown.verticalAlign = 'top';
    dropdown.horizontalAlign = 'left';
    dropdown.open();
    requestAnimationFrame(() => {
      const target = this._active ?? this._chosen;
      if (target && this._opened) this._reveal(target);
    });
  }

  private _setOpened(value: boolean): void {
    this._opened = value;
    this._notify('opened-changed', value);
  }

  private readonly _contain = (event: Event): void => {
    event.stopPropagation();
  };

  private _stop(event: Event): void {
    event.stopPropagation();
  }

  /** Un clic en la lista no saca el foco del campo. */
  private _keepFocus(event: Event): void {
    event.preventDefault();
  }

  private _onSlotChange(): void {
    this._list?.forceSynchronousItemUpdate();
    // Llegaron las opciones de un `value` puesto antes que ellas.
    if (!this._chosen && this._value) {
      const item = this.options.find((one) => optionValue(one) === this._value);
      if (item) {
        this._chosen = item;
        if (!this._text || this._text === this._value) {
          this._text = optionLabel(item);
          const field = this._field;
          if (field) field.value = this._text;
        }
      }
    }
    if (this._chosen && !this._chosen.isConnected) this._chosen = null;
    if (this._active && !this.options.includes(this._active)) this._setActive(null);
    if (this._opened || this._focused) this.open();
    this.requestUpdate();
  }

  private _onEmptyChange(): void {
    if (this._opened) this.open();
  }

  private get _focused(): boolean {
    return this.matches(':focus-within');
  }

  private _onDropdownOpened(event: CustomEvent<{ value: boolean }>): void {
    if (event.target === event.currentTarget && !event.detail.value && this._opened) {
      this._setActive(null);
      this._setOpened(false);
    }
  }

  /** Un clic en el campo no la cierra: el campo es suyo. */
  private _onCanceled(event: CustomEvent<Event | undefined>): void {
    const path = event.detail?.composedPath() ?? [];
    const field = this._field;
    if (field && path.includes(field)) event.preventDefault();
  }

  private _onFieldFocus(): void {
    if (this._serverSide && !this._requested && this._text.length >= this.minLength) this._request();
    if (!this._opened) this.open();
  }

  private _onFieldClick(): void {
    if (!this._opened) this.open();
  }

  private _onFieldBlur(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (next && (this.contains(next) || this.shadowRoot!.contains(next) || this._field?.shadowRoot?.contains(next))) return;
    this.close();
    if (this.requireSelection && !this._value && this._text) {
      this._text = '';
      const field = this._field;
      if (field) field.value = '';
      this.requestUpdate();
    }
    this._userDone();
  }

  private _onInput(): void {
    const text = String(this._field?.nativeInput?.value ?? '');
    this._text = text;
    if (this._chosen && text !== optionLabel(this._chosen)) this._chosen = null;
    // El texto exacto de una opción la elige.
    const folded = foldText(text);
    const exact = folded ? this.options.find((item) => foldText(optionLabel(item)) === folded) : undefined;
    if (exact) this._chosen = exact;
    this._setValue(this._chosen ? optionValue(this._chosen) : this.requireSelection ? '' : text);
    this._setActive(null);
    this.open();
    this.requestUpdate();
    if (this.autoValidate || this.invalid) this.validate();
    if (this._serverSide) {
      clearTimeout(this._requestTimer);
      if (text.length >= this.minLength) this._requestTimer = setTimeout(() => this._request(), Math.max(0, this.debounce));
    }
  }

  /* ---------------------------------------------------- opciones de datos */

  /** Las búsquedas van al servidor: hay de dónde pedir y `query-param`. */
  private get _serverSide(): boolean {
    return Boolean(this.queryParam && this._source);
  }

  private _connectSource(): void {
    this._disconnectSource();
    const root = this.getRootNode() as Document | ShadowRoot;
    const found = this.from
      ? (root.getElementById?.(this.from) as Source | null)
      : ([...this.children].find((child) => child.localName === 'iron-ajax') as Source | undefined) ?? null;
    if (!found) return;
    if (!found.matches(':defined')) {
      void customElements.whenDefined(found.localName).then(() => this.isConnected && this._connectSource());
      return;
    }
    this._source = found;
    this._sourceProperty = this.fromProperty || dataProperty(found);
    found.addEventListener(`${kebab(this._sourceProperty)}-changed`, this._onData);
    found.addEventListener('loading-changed', this._onLoading);
    this._loading = Boolean(found.loading);
    if (found[this._sourceProperty] != null) this._applyData();
  }

  private _disconnectSource(): void {
    const source = this._source;
    if (!source) return;
    source.removeEventListener(`${kebab(this._sourceProperty)}-changed`, this._onData);
    source.removeEventListener('loading-changed', this._onLoading);
    this._source = null;
  }

  private readonly _onData = (): void => this._applyData();

  private readonly _onLoading = (): void => {
    this._loading = Boolean(this._source?.loading);
    if (this._focused) this.open();
  };

  /** Pide al servidor lo escrito. */
  private _request(): void {
    const source = this._source;
    if (!source || !this.queryParam) return;
    this._requested = true;
    source.params = { ...(source.params ?? {}), [this.queryParam]: this._text };
    if (!source.auto) source.generateRequest?.();
  }

  /** Vuelve los datos `paper-item`: quita los de antes y pone los nuevos. */
  private _applyData(): void {
    const data = this._source?.[this._sourceProperty];
    const list = this.itemsPath ? readPath(data, this.itemsPath) : data;
    for (const old of this.querySelectorAll(':scope > [data-from]')) {
      this._hidden.delete(old);
      old.remove();
    }
    if (!Array.isArray(list)) return;
    const items = document.createDocumentFragment();
    for (const one of list) items.append(this._itemFor(one));
    this.append(items);
  }

  private _itemFor(data: unknown): HTMLElement {
    const plain = data === null || typeof data !== 'object';
    const text = (value: unknown) => (value === null || value === undefined ? '' : String(value));
    const label = plain
      ? text(data)
      : text(this.itemLabel ? readPath(data, this.itemLabel) : LABEL_KEYS.map((key) => readPath(data, key)).find((one) => one !== undefined && one !== null));
    const own = plain || !this.itemValue ? undefined : readPath(data, this.itemValue);
    const value = own === undefined || own === null ? label : text(own);
    const secondary = plain || !this.itemSecondary ? '' : text(readPath(data, this.itemSecondary));
    const item = document.createElement('paper-item');
    item.setAttribute('data-from', '');
    item.setAttribute('value', value);
    item.setAttribute('label', label);
    if (secondary) {
      const body = document.createElement('paper-item-body');
      body.setAttribute('two-line', '');
      const first = document.createElement('div');
      first.textContent = label;
      const second = document.createElement('div');
      second.setAttribute('secondary', '');
      second.textContent = secondary;
      body.append(first, second);
      item.append(body);
    } else item.textContent = label;
    return item;
  }

  private _onKey(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey) return;
    if ((event.composedPath()[0] as Element).localName !== 'input') return;
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        if (event.altKey) {
          if (event.key === 'ArrowUp') this.close();
          else this.open();
          event.preventDefault();
          return;
        }
        event.preventDefault();
        const wasOpen = this._opened;
        this.open();
        if (!this._opened) return;
        if (!wasOpen && this._active) return;
        this._move(event.key === 'ArrowDown' ? 1 : -1);
        return;
      }
      case 'Enter':
        if (this._opened && this._active) {
          event.preventDefault();
          this._pick(this._active);
        }
        return;
      case 'Tab':
        this.close();
        return;
    }
  }

  /** Escape en el campo: cierra, borra o, con `no-escape`, pasa al contenedor. */
  private readonly _onEscape = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
    const input = this._field?.nativeInput;
    if (!input || !event.composedPath().includes(input)) return;
    if (this.noEscape) {
      if (!this._opened) return;
      // Las sugerencias están encima: Escape va a quien contiene el campo.
      const holder = this._escapeHolder;
      if (!holder) return;
      this.close();
      event.stopPropagation();
      holder.handleEsc(event);
      return;
    }
    if (this._opened) {
      this.close();
    } else if (this._text) {
      this._chosen = null;
      this._text = '';
      input.value = '';
      this._setValue('');
      this.requestUpdate();
      this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      this.close();
      this._userDone();
    } else return;
    event.preventDefault();
    event.stopPropagation();
  };

  /** El diálogo u hoja abiertos que contienen el campo. */
  private get _escapeHolder(): (HTMLElement & { handleEsc(event: KeyboardEvent): void }) | null {
    for (let node: Node | null = this.parentNode; node; node = node instanceof ShadowRoot ? node.host : node.parentNode) {
      const one = node as HTMLElement & { handleEsc?: (event: KeyboardEvent) => void; opened?: boolean };
      if (typeof one.handleEsc === 'function' && one.opened) return one as HTMLElement & { handleEsc(event: KeyboardEvent): void };
    }
    return null;
  }

  private _onActivate(event: CustomEvent<{ item: HTMLElement }>): void {
    event.preventDefault();
    const item = event.detail.item;
    if (item.hasAttribute('disabled')) return;
    this._pick(item);
  }

  private _notify(type: string, value: unknown): void {
    this.dispatchEvent(new CustomEvent(type, { detail: { value } }));
  }
}

if (!customElements.get('paper-autocomplete')) customElements.define('paper-autocomplete', PaperAutocomplete);

declare global {
  interface HTMLElementTagNameMap {
    'paper-autocomplete': PaperAutocomplete;
  }
}
