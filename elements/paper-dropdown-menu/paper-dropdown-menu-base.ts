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

type Content = HTMLElement & { multi?: boolean; selected?: unknown; selectedItem?: HTMLElement | null };

/**
 * El menú va en `slot="dropdown-content"` y debe avisar con `iron-select` e
 * `iron-deselect` (`paper-listbox` o cualquier selector).
 *
 * El texto de una opción es su `label` o su contenido; si cambia, el del campo
 * también. En un formulario, con `required` y sin elegir no es válido, y tampoco
 * si `validator` lo rechaza.
 *
 * Teclado: flechas arriba y abajo, Enter y Espacio abren; Escape cierra.
 *
 * Para los lectores de pantalla el campo es un desplegable (`combobox`): dice
 * su rótulo, lo elegido, si es obligatorio y el error. En el original era un
 * botón, que no puede decir lo segundo ni lo tercero.
 *
 * Eventos: `change` (el usuario ha elegido otra opción; burbujea),
 * `value-changed` (ha cambiado el valor, también por código; `detail.value`),
 * `opened-changed` (se ha abierto o cerrado; `detail.value`), `invalid-changed`
 * (ha cambiado `invalid`; `detail.value`), `selected-item-changed` (ha cambiado
 * el elemento elegido; `detail.value`) y `selected-item-label-changed` (ha
 * cambiado su texto; `detail.value`).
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

  /** El rótulo del campo. */
  declare label: string | undefined;
  /** Lo que se lee sin nada elegido. */
  declare placeholder: string | undefined;
  /** Lo que se lee debajo si no es válido. */
  declare errorMessage: string | undefined;
  /** Hace falta elegir. */
  declare required: boolean;
  /** El nombre con el que envía el texto elegido en un `<form>`. */
  declare name: string | undefined;
  /** Con el menú abierto, la página se puede desplazar. */
  declare allowOutsideScroll: boolean;
  /** El rótulo no sube: desaparece al elegir. */
  declare noLabelFloat: boolean;
  /** El rótulo, siempre arriba. */
  declare alwaysFloatLabel: boolean;
  /** Se abre y se cierra sin animación. */
  declare noAnimations: boolean;
  /** Cómo sale el menú: `fade`, `scale`, `slide-down`, `slide-up`, `slide-left`, `slide-right` o `none`. */
  declare animation: string | undefined;
  /** Qué lado del menú se alinea con el del campo. */
  declare horizontalAlign: HorizontalAlign;
  /** `top` lo abre hacia abajo y `bottom`, hacia arriba. */
  declare verticalAlign: VerticalAlign;
  /** Cuánto se separa del borde del campo, en píxeles. Sin él, 8; con `no-label-float`, −4. */
  declare verticalOffset: number | undefined;
  /** Si no cabe, se abre hacia el otro lado. */
  declare dynamicAlign: boolean;
  /** Al cerrarse, el foco vuelve al campo. */
  declare restoreFocusOnClose: boolean;

  private _value = '';
  private _opened = false;
  private _selectedItem: HTMLElement | null = null;
  private _selectedItemLabel = '';
  private _default: { selection: unknown } | undefined;
  private _triggerSpace = false;
  /** El nombre que puso a la lista. */
  private _listName: string | null = null;
  /** La elección que llega la ha hecho el usuario. */
  private _byUser = false;
  /** El texto de una opción puede cambiar ya elegida: al traducir la página, al llegar los datos. */
  private readonly _texts = new MutationObserver(() => this._onTexts());
  private _watched: HTMLElement | undefined;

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
    this.addEventListener('iron-activate', this._onActivate);
    this.addEventListener('iron-select', this._onSelection);
    this.addEventListener('iron-deselect', this._onSelection);
    this.addEventListener('click', this._onHostClick);
    this.addEventListener('keydown', this._onTriggerKeyDown);
    this.addEventListener('keyup', this._onTriggerKeyUp);
  }

  /** El texto de lo elegido, que es lo que se envía. Asignarlo no cambia la selección. */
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

  /** El menú está abierto. */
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

  /** El elemento elegido, o `null`. */
  get selectedItem(): HTMLElement | null {
    return this._selectedItem;
  }

  /** El texto del elegido: su `label` o su contenido. */
  get selectedItemLabel(): string {
    return this._selectedItemLabel;
  }

  /** El elemento de `slot="dropdown-content"`. */
  get contentElement(): HTMLElement | undefined {
    const child = [...this.children].find((one) => one.slot === 'dropdown-content');
    if (child instanceof HTMLSlotElement) return child.assignedElements({ flatten: true })[0] as HTMLElement | undefined;
    return child as HTMLElement | undefined;
  }

  /** Abre el menú. Deshabilitado, no hace nada. */
  open(): void {
    if (this._isDisabled) return;
    this._menu?.open();
  }

  /** Cierra el menú. */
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

  /** `true` si el menú se abre debajo del campo, o encima si no cabe, en vez de taparlo. */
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

  /** Cambió la selección del menú: `item` es el elegido, o `null`. Devuelve si es otra. */
  protected _onChoice(item: HTMLElement | null): boolean {
    if (item === this._selectedItem) return false;
    this._showChoice(item, item ? this._labelOf(item) : '');
    return true;
  }

  /** Cambió el texto de alguna opción. */
  protected _onTexts(): void {
    const item = this._selectedItem;
    const label = item && this._labelOf(item);
    if (label !== null && label !== this._selectedItemLabel) this._showChoice(item, label);
  }

  /** La selección cambia justo después, en la misma tarea. */
  private readonly _onActivate = (event: Event): void => {
    if (isNestedChoice(event, this.contentElement)) return;
    this._byUser = true;
    queueMicrotask(() => (this._byUser = false));
  };

  private readonly _onSelection = (event: Event): void => {
    const content = this.contentElement as Content | undefined;
    if (isNestedChoice(event, content)) return;
    const chosen = event.type === 'iron-select';
    // Al pasar de una a otra, antes llega el aviso de la que se va: el campo no se vacía entre medias.
    if (!chosen && content && !content.multi && content.selected != null) {
      queueMicrotask(() => content === this.contentElement && !content.selectedItem && this._onChoice(null));
      return;
    }
    const byUser = this._byUser;
    this._byUser = false;
    if (this._onChoice(chosen ? (event as CustomEvent<{ item: HTMLElement }>).detail.item : null) && byUser) this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  };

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
    if (content !== this._watched) {
      this._texts.disconnect();
      this._watched = content;
      if (content) this._texts.observe(content, { subtree: true, childList: true, characterData: true, attributeFilter: ['label'] });
    }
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
        .dynamicAlign=${this.dynamicAlign || this._opensBelow}
        .verticalOffset=${offset}
        .disabled=${this._isDisabled}
        .noAnimations=${this.noAnimations}
        .animation=${this.animation}
        .ignoreSelect=${this._staysOpen}
        .closeOnActivate=${!this._staysOpen}
        .noOverlap=${this._opensBelow}
        ._stacks=${this._opensBelow}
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
