/**
 * Lo común de la familia `paper-dropdown-menu`.
 *
 * Comportamiento tomado de `@polymer/paper-dropdown-menu` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { html, nothing, type PropertyDeclarations, type PropertyValues, type TemplateResult } from 'lit';
import { isNestedChoice } from '../iron-behaviors/composition.js';
import { helperSlot } from '../iron-behaviors/helper-slot.js';
import { itemText } from '../iron-behaviors/row-action.js';
import type { HorizontalAlign, VerticalAlign } from '../iron-fit-behavior/iron-fit-behavior.js';
import { IronFormFieldMixin, type IronFormField } from '../iron-behaviors/iron-form-field.js';
import { IronValidatableMixin, type IronValidatable } from '../iron-validatable-behavior/iron-validatable-behavior.js';
import { PaperRippleBehavior } from '../paper-behaviors/paper-ripple-behavior.js';
import type { PaperMenuButton } from '../paper-menu-button/paper-menu-button.js';
import '../paper-menu-button/paper-menu-button.js';
import './paper-dropdown-menu-icons.js';

type Content = HTMLElement & { selected?: unknown; selectedItem?: HTMLElement | null };

/**
 * El menú va en `slot="dropdown-content"` y debe avisar con `iron-select` e
 * `iron-deselect` (`paper-listbox` o cualquier selector).
 *
 * `selectedItem` es el elemento elegido y `selectedItemLabel` su texto: el
 * `label` del elemento o su contenido. `value` copia ese texto; asignarlo a mano
 * no cambia la selección. Participa en formularios; con `required` y sin valor
 * no es válido, y tampoco si `validator` lo rechaza.
 *
 * `animation` elige el efecto del menú, como en `paper-menu-button`.
 *
 * Teclado: flechas arriba y abajo, Enter y Espacio abren; Escape cierra.
 *
 * Para los lectores de pantalla el campo es un desplegable (`combobox`): dice
 * su rótulo, lo elegido, si es obligatorio y el error. En el original era un
 * botón, que no puede decir lo segundo ni lo tercero.
 *
 * Eventos con `detail.value`, sin burbujeo: `value-changed`, `opened-changed`,
 * `invalid-changed`, `selected-item-changed`, `selected-item-label-changed`.
 */
export abstract class PaperDropdownMenuBase extends IronFormFieldMixin(IronValidatableMixin(PaperRippleBehavior)) implements IronFormField, IronValidatable {
  static readonly keepsOwnChoices: boolean = true;

  static override shadowRootOptions: ShadowRootInit = { ...PaperRippleBehavior.shadowRootOptions, delegatesFocus: true };

  static override properties: PropertyDeclarations = {
    value: { type: String, noAccessor: true },
    label: { type: String },
    placeholder: { type: String },
    errorMessage: { type: String, attribute: 'error-message' },
    opened: { type: Boolean, noAccessor: true },
    required: { type: Boolean, reflect: true },
    name: { type: String, reflect: true },
    allowOutsideScroll: { type: Boolean, attribute: 'allow-outside-scroll' },
    noLabelFloat: { type: Boolean, attribute: 'no-label-float', reflect: true },
    alwaysFloatLabel: { type: Boolean, attribute: 'always-float-label' },
    noAnimations: { type: Boolean, attribute: 'no-animations' },
    animation: { type: String },
    horizontalAlign: { type: String, attribute: 'horizontal-align' },
    verticalAlign: { type: String, attribute: 'vertical-align' },
    verticalOffset: { type: Number, attribute: 'vertical-offset' },
    dynamicAlign: { type: Boolean, attribute: 'dynamic-align' },
    restoreFocusOnClose: { attribute: false },
  };

  /** La etiqueta del campo. */
  declare label: string | undefined;
  declare placeholder: string | undefined;
  declare errorMessage: string | undefined;
  declare required: boolean;
  declare name: string | undefined;
  declare allowOutsideScroll: boolean;
  declare noLabelFloat: boolean;
  declare alwaysFloatLabel: boolean;
  declare noAnimations: boolean;
  declare animation: string | undefined;
  declare horizontalAlign: HorizontalAlign;
  declare verticalAlign: VerticalAlign;
  declare verticalOffset: number | undefined;
  declare dynamicAlign: boolean;
  declare restoreFocusOnClose: boolean;

  private _value = '';
  private _opened = false;
  private _selectedItem: HTMLElement | null = null;
  private _selectedItemLabel = '';
  private _default: { selection: unknown } | undefined;
  private _triggerSpace = false;
  /** El nombre que puso a la lista. */
  private _listName: string | null = null;

  constructor() {
    super();
    this.required = false;
    this.allowOutsideScroll = false;
    this.noLabelFloat = false;
    this.alwaysFloatLabel = false;
    this.noAnimations = false;
    this.horizontalAlign = 'right';
    this.verticalAlign = 'top';
    this.dynamicAlign = false;
    this.restoreFocusOnClose = true;
    this.addEventListener('iron-select', (event) => {
      if (!isNestedChoice(event, this.contentElement)) this._onChoice((event as CustomEvent).detail.item);
    });
    this.addEventListener('iron-deselect', (event) => {
      if (!isNestedChoice(event, this.contentElement)) this._onChoice(null);
    });
    this.addEventListener('click', this._onHostClick);
    this.addEventListener('keydown', this._onTriggerKeyDown);
    this.addEventListener('keyup', this._onTriggerKeyUp);
  }

  get value(): string {
    return this._value;
  }

  set value(value: string | null | undefined) {
    const next = value === null || value === undefined ? '' : String(value);
    if (next === this._value) return;
    const old = this._value;
    this._value = next;
    this._syncForm();
    this.requestUpdate('value', old);
    this._announce('value-changed', next);
  }

  get opened(): boolean {
    return this._opened;
  }

  set opened(value: boolean) {
    const next = Boolean(value);
    const menu = this._menu;
    if (menu) {
      if (next) this.open();
      else this.close();
    } else this._setOpened(next);
  }

  get selectedItem(): HTMLElement | null {
    return this._selectedItem;
  }

  get selectedItemLabel(): string {
    return this._selectedItemLabel;
  }

  /** El elemento de `slot="dropdown-content"`. */
  get contentElement(): HTMLElement | undefined {
    const child = [...this.children].find((one) => one.slot === 'dropdown-content');
    if (child instanceof HTMLSlotElement) return child.assignedElements({ flatten: true })[0] as HTMLElement | undefined;
    return child as HTMLElement | undefined;
  }

  open(): void {
    if (this._isDisabled) return;
    this._menu?.open();
  }

  close(): void {
    this._menu?.close();
  }

  override focus(options?: FocusOptions): void {
    if (!this._isDisabled) this._focusControl?.focus(options);
  }

  /** Valida y marca el campo. */
  override validate(value?: unknown): boolean {
    this._syncForm();
    return super.validate(value);
  }

  protected get _errorText(): string | undefined {
    return this._customMessage || this.errorMessage;
  }

  /** El error lo anuncia el control interior. */
  override get _announcesInvalid(): boolean {
    return false;
  }

  /** Deshabilitado vale siempre; si no, `required` y después `validator`. */
  override _getValidity(value: unknown): boolean {
    return this._isDisabled || (this._hasRequired && this._passesValidator(value));
  }

  override _saveDefault(): void {
    const content = this.contentElement;
    if (content) this._default = { selection: this._readSelection(content) };
  }

  /** Vuelve a la selección que había al principio. */
  formResetCallback(): void {
    const content = this.contentElement;
    if (content && this._default) this._restoreSelection(content, this._default.selection);
    else this.value = '';
    this.invalid = false;
  }

  protected override _applyHostAttributes(): void {
    // El foco y el papel son del control interior.
  }

  /** Solo cuenta como pulsación la del disparador, no la del menú. */
  protected override _isForeign(event: Event): boolean {
    const trigger = this._trigger;
    return !trigger || !event.composedPath().includes(trigger);
  }

  protected override firstUpdated(): void {
    // Una selección previa puede haberse anunciado antes de escuchar.
    this._adoptContent();
    if (this._opened) this._menu?.open();
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this._syncForm();
    this._nameContent();
  }

  /** Al abrirse, el foco va a la lista: se llama como el campo, si no trae su nombre. */
  private _nameContent(): void {
    const content = this.contentElement;
    if (!content || content.hasAttribute('aria-labelledby')) return;
    const given = content.getAttribute('aria-label');
    if (given !== null && given !== this._listName) return;
    this._listName = this._pageName || this.label || null;
    if (this._listName) content.setAttribute('aria-label', this._listName);
    else if (given !== null) content.removeAttribute('aria-label');
  }

  /** `true` si elegir no cierra el menú. */
  protected get _staysOpen(): boolean {
    return false;
  }

  /** `true` si el menú se abre debajo del campo en vez de taparlo. */
  protected get _opensBelow(): boolean {
    return false;
  }

  /** Separación vertical del menú si la página no pone `vertical-offset`. */
  protected get _defaultOffset(): number {
    return this.noLabelFloat ? -4 : 8;
  }

  /** Lo que se envía con el formulario y, si es otra cosa, el estado a restaurar. */
  protected get _formEntry(): [value: string | FormData | null, state?: string] {
    return [this.value || null];
  }

  /** Cambió la selección del menú: `item` es el recién elegido, o `null`. */
  protected _onChoice(item: HTMLElement | null): void {
    if (item === this._selectedItem) return;
    this._showChoice(item, item ? this._labelOf(item) : '');
  }

  /** Publica lo elegido. */
  protected _showChoice(item: HTMLElement | null, label: string): void {
    if (item !== this._selectedItem) {
      this._selectedItem = item;
      this._announce('selected-item-changed', item);
    }
    this.value = label;
    if (label === this._selectedItemLabel) return;
    this._selectedItemLabel = label;
    this._announce('selected-item-label-changed', label);
  }

  /** Texto de un elemento del menú: su `label` o su contenido. */
  protected _labelOf(item: HTMLElement): string {
    const own = (item as HTMLElement & { label?: unknown }).label;
    return (typeof own === 'string' && own) || item.getAttribute('label') || itemText(item);
  }

  /** Recoge el menú, en cuanto esté registrado: hasta entonces no tiene elección. */
  protected _adoptContent(): void {
    const content = this.contentElement as Content | undefined;
    if (!content) return;
    this._nameContent();
    this._applyExpanded();
    if (content.matches(':defined')) {
      this._contentReady(content);
      return;
    }
    void customElements.whenDefined(content.localName).then(() => {
      if (this.contentElement === content) this._contentReady(content);
    });
  }

  /** Recuerda la selección inicial del menú y muestra la actual. */
  protected _contentReady(content: Content): void {
    this._default ??= { selection: this._readSelection(content) };
    if (content.selectedItem) this._onChoice(content.selectedItem);
  }

  protected _readSelection(content: HTMLElement): unknown {
    return (content as Content).selected;
  }

  protected _restoreSelection(content: HTMLElement, selection: unknown): void {
    (content as Content).selected = selection;
  }

  protected _announce(type: string, value: unknown): void {
    this.dispatchEvent(new CustomEvent(type, { detail: { value } }));
  }

  protected get _hasContent(): boolean {
    return Boolean(this.value);
  }

  protected get _trigger(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('.dropdown-trigger') ?? null;
  }

  /** El control que recibe el foco. */
  protected abstract get _focusControl(): HTMLElement | null;

  /** Pone `aria-expanded` en el control. */
  protected abstract _applyExpanded(): void;

  protected abstract _renderTrigger(): TemplateResult;

  /** El mensaje de error, si no lo pinta el propio campo. */
  protected _renderError(): TemplateResult | typeof nothing {
    return nothing;
  }

  override render() {
    // El original solo respetaba un desplazamiento distinto de 0.
    const offset = this.verticalOffset ?? this._defaultOffset;
    return html`
      <paper-menu-button
        id="menuButton"
        .verticalAlign=${this.verticalAlign}
        .horizontalAlign=${this.horizontalAlign}
        .dynamicAlign=${this.dynamicAlign}
        .verticalOffset=${offset}
        .disabled=${this._isDisabled}
        .noAnimations=${this.noAnimations}
        .animation=${this.animation}
        .ignoreSelect=${this._staysOpen}
        .closeOnActivate=${!this._staysOpen}
        .noOverlap=${this._opensBelow}
        .allowOutsideScroll=${this.allowOutsideScroll}
        .restoreFocusOnClose=${this.restoreFocusOnClose}
        @opened-changed=${this._onMenuOpened}
      >
        ${this._renderTrigger()}
        <slot id="content" name="dropdown-content" slot="dropdown-content" @slotchange=${this._adoptContent}></slot>
      </paper-menu-button>
      ${this._renderError()}
      ${helperSlot}
    `;
  }

  private get _menu(): PaperMenuButton | null {
    return this.renderRoot?.querySelector<PaperMenuButton>('#menuButton') ?? null;
  }

  private get _hasRequired(): boolean {
    return !this.required || this._hasContent;
  }

  private _setOpened(value: boolean): void {
    if (value === this._opened) return;
    this._opened = value;
    this.requestUpdate('opened', !value);
    this._applyExpanded();
    this._announce('opened-changed', value);
  }

  private _onMenuOpened(event: Event): void {
    this._setOpened((event.currentTarget as PaperMenuButton).opened);
  }

  /** `click()` sobre el propio elemento, o el de su `<label>`, lo abre. */
  private readonly _onHostClick = (event: Event): void => {
    if (event.composedPath()[0] === this) this.open();
  };

  private readonly _onTriggerKeyDown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape') {
      if (this.opened) this.close();
      return;
    }
    const trigger = this._trigger;
    if (!trigger || !event.composedPath().includes(trigger)) return;
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown' || event.key === 'Enter') {
      event.preventDefault();
      if (!this.opened) this.open();
    } else if (event.key === ' ') {
      event.preventDefault();
      this._triggerSpace = true;
    }
  };

  private readonly _onTriggerKeyUp = (event: KeyboardEvent): void => {
    if (event.key !== ' ' || !this._triggerSpace) return;
    this._triggerSpace = false;
    event.preventDefault();
    if (!this.opened) this.open();
  };

  override _syncForm(): void {
    this._internals.setFormValue(...this._formEntry);
    if (this._getValidity(this._validationValue)) {
      this._setValidity(null);
      return;
    }
    const flags: ValidityStateFlags = this._hasRequired ? { customError: true } : { valueMissing: true };
    this._setValidity(flags, this.errorMessage || 'Invalid value', this._focusControl);
  }
}
