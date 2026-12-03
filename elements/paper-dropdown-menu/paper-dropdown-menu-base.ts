/**
 * Lo común de `paper-dropdown-menu` y `paper-dropdown-menu-light`.
 *
 * Comportamiento tomado de `@polymer/paper-dropdown-menu` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { html, type PropertyDeclarations, type PropertyValues, type TemplateResult } from 'lit';
import type { HorizontalAlign, VerticalAlign } from '../iron-fit-behavior/iron-fit-behavior.js';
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
 * no es válido.
 *
 * `animation` elige el efecto del menú, como en `paper-menu-button`.
 *
 * Teclado: flechas arriba y abajo, Enter y Espacio abren; Escape cierra.
 *
 * Eventos con `detail.value`, sin burbujeo: `value-changed`, `opened-changed`,
 * `invalid-changed`, `selected-item-changed`, `selected-item-label-changed`.
 */
export abstract class PaperDropdownMenuBase extends PaperRippleBehavior {
  static formAssociated = true;

  static override shadowRootOptions: ShadowRootInit = { ...PaperRippleBehavior.shadowRootOptions, delegatesFocus: true };

  static override properties: PropertyDeclarations = {
    value: { type: String, noAccessor: true },
    label: { type: String },
    placeholder: { type: String },
    errorMessage: { type: String, attribute: 'error-message' },
    opened: { type: Boolean, noAccessor: true },
    invalid: { type: Boolean, noAccessor: true },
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

  private readonly _internals: ElementInternals;
  private _value = '';
  private _opened = false;
  private _invalid = false;
  private _formDisabled = false;
  private _selectedItem: HTMLElement | null = null;
  private _selectedItemLabel = '';
  private _default: { selected: unknown } | undefined;
  private _triggerSpace = false;

  constructor() {
    super();
    this._internals = this.attachInternals();
    this.required = false;
    this.allowOutsideScroll = false;
    this.noLabelFloat = false;
    this.alwaysFloatLabel = false;
    this.noAnimations = false;
    this.horizontalAlign = 'right';
    this.verticalAlign = 'top';
    this.dynamicAlign = false;
    this.restoreFocusOnClose = true;
    this.addEventListener('iron-select', (event) => this._setSelectedItem((event as CustomEvent).detail.item));
    this.addEventListener('iron-deselect', () => this._setSelectedItem(null));
    this.addEventListener('click', this._onHostClick);
    this.addEventListener('keydown', this._onTriggerKeyDown);
    this.addEventListener('keyup', this._onTriggerKeyUp);
    // Lo emite el navegador cuando un formulario encuentra el campo no válido.
    this.addEventListener('invalid', () => (this.invalid = true));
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

  get invalid(): boolean {
    return this._invalid;
  }

  set invalid(value: boolean) {
    if (value === this._invalid) return;
    this._invalid = value;
    this.toggleAttribute('invalid', value);
    this.requestUpdate('invalid', !value);
    this._announce('invalid-changed', value);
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

  get form(): HTMLFormElement | null {
    return this._internals.form;
  }

  get validity(): ValidityState {
    return this._internals.validity;
  }

  open(): void {
    if (this._isDisabled) return;
    this._menu?.open();
  }

  close(): void {
    this._menu?.close();
  }

  override focus(options?: FocusOptions): void {
    this._focusControl?.focus(options);
  }

  /** Valida y marca el campo. */
  validate(): boolean {
    this._syncForm();
    const valid = this._isValid;
    this.invalid = !valid;
    return valid;
  }

  checkValidity(): boolean {
    this._syncForm();
    return this._internals.checkValidity();
  }

  reportValidity(): boolean {
    this._syncForm();
    return this._internals.reportValidity();
  }

  /** Vuelve a la selección que había al principio. */
  formResetCallback(): void {
    const content = this.contentElement as Content | undefined;
    if (content && this._default) content.selected = this._default.selected;
    else this.value = '';
    this.invalid = false;
  }

  formDisabledCallback(disabled: boolean): void {
    this._formDisabled = disabled;
    // También llega mientras se refleja `disabled`: se redibuja después.
    queueMicrotask(() => this.requestUpdate());
  }

  formStateRestoreCallback(state: unknown): void {
    if (typeof state === 'string') this.value = state;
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
  }

  protected get _isDisabled(): boolean {
    return this.disabled || this._formDisabled;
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

  override render() {
    // El original solo respetaba un desplazamiento distinto de 0.
    const offset = this.verticalOffset ?? (this.noLabelFloat ? -4 : 8);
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
        .closeOnActivate=${true}
        .allowOutsideScroll=${this.allowOutsideScroll}
        .restoreFocusOnClose=${this.restoreFocusOnClose}
        @opened-changed=${this._onMenuOpened}
      >
        ${this._renderTrigger()}
        <slot id="content" name="dropdown-content" slot="dropdown-content" @slotchange=${this._adoptContent}></slot>
      </paper-menu-button>
    `;
  }

  private get _menu(): PaperMenuButton | null {
    return this.renderRoot?.querySelector<PaperMenuButton>('#menuButton') ?? null;
  }

  private get _isValid(): boolean {
    return this._isDisabled || !this.required || this._hasContent;
  }

  private _adoptContent(): void {
    const content = this.contentElement as Content | undefined;
    if (!content) return;
    this._default ??= { selected: content.selected };
    if (content.selectedItem) this._setSelectedItem(content.selectedItem);
  }

  private _setSelectedItem(item: HTMLElement | null): void {
    if (item === this._selectedItem) return;
    this._selectedItem = item;
    this._announce('selected-item-changed', item);
    const own = (item as (HTMLElement & { label?: unknown }) | null)?.label;
    const label = !item ? '' : (typeof own === 'string' && own) || item.getAttribute('label') || item.textContent!.trim();
    this.value = label;
    if (label === this._selectedItemLabel) return;
    this._selectedItemLabel = label;
    this._announce('selected-item-label-changed', label);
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

  private _syncForm(): void {
    this._internals.setFormValue(this.value || null);
    if (this._isValid) this._internals.setValidity({});
    else this._internals.setValidity({ valueMissing: true }, this.errorMessage || 'Invalid value', this._focusControl ?? undefined);
  }

  private _announce(type: string, value: unknown): void {
    this.dispatchEvent(new CustomEvent(type, { detail: { value } }));
  }
}
