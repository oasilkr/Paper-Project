/**
 * `IronButtonState` e `IronControlState` como clase base sobre Lit.
 *
 * Comportamiento tomado de `@polymer/iron-behaviors` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, type PropertyDeclarations, type PropertyValues } from 'lit';
import { fromNestedPopup } from './composition.js';

/** Evento de `active-changed`, `disabled-changed` y `focused-changed`. */
export type IronButtonChangedEvent = CustomEvent<{ value: boolean }>;

/**
 * Base de los elementos que se pulsan.
 *
 * Atributos: `disabled`, `toggles`, `active`, `aria-active-attribute`. De solo
 * lectura, reflejados: `pressed`, `focused`.
 *
 * Eventos: `change` (quien lo usa cambió `active`, con `toggles`),
 * `active-changed` (cambió `active`, también por código; `detail.value`),
 * `disabled-changed` (cambió `disabled`; `detail.value`) y `focused-changed`
 * (entró o salió el foco; `detail.value`). Los tres últimos son síncronos y no
 * burbujean.
 *
 * Teclado: Enter y Espacio activan, también con Shift. Se ignoran con Ctrl, Alt
 * o Meta, si otro código ya llamó a `preventDefault()` y cuando la tecla va
 * dirigida a un control interior.
 */
export abstract class IronButtonStateElement extends LitElement {
  static override properties: PropertyDeclarations = {
    disabled: { type: Boolean, reflect: true },
    toggles: { type: Boolean, reflect: true },
    active: { type: Boolean, reflect: true },
    ariaActiveAttribute: { type: String, attribute: 'aria-active-attribute' },
    _pressed: { state: true },
    _focused: { state: true },
    _focusVisible: { state: true },
  };

  /** Cada pulsación cambia `active`: queda activo, y a la siguiente deja de estarlo. */
  declare toggles: boolean;
  /** El atributo ARIA que dice si está activo, con `toggles`. */
  declare ariaActiveAttribute: string;
  protected declare _pressed: boolean;
  private declare _focused: boolean;
  /** `true` si el foco llegó por teclado. */
  protected declare _focusVisible: boolean;

  private _disabled = false;
  private _active = false;
  private _spaceDown = false;
  private _pointerDown = false;
  /** `tabindex` anterior a deshabilitar; `undefined` si no hay nada que restaurar. */
  private _oldTabIndex: string | null | undefined;

  constructor() {
    super();
    this.toggles = false;
    this.ariaActiveAttribute = 'aria-pressed';
    this._pressed = false;
    this._focused = false;
    this._focusVisible = false;

    this.addEventListener('click', this._onClick);
    this.addEventListener('pointerdown', this._onPointerDown);
    this.addEventListener('keydown', this._onKeyDown);
    this.addEventListener('keyup', this._onKeyUp);
    this.addEventListener('focusin', this._onFocusIn);
    this.addEventListener('focusout', this._onFocusOut);
  }

  /** No se puede pulsar ni recibe el foco. */
  get disabled(): boolean {
    return this._disabled;
  }

  set disabled(value: boolean) {
    if (value === this._disabled) return;
    this._disabled = value;
    this._notify('disabled-changed', value);
  }

  /** Uno de formulario cuenta también el `fieldset` que lo contiene. */
  get _isDisabled(): boolean {
    return this.disabled;
  }

  /** Está activo. Con `toggles` lo cambia cada pulsación; sin él, una pulsación lo quita. */
  get active(): boolean {
    return this._active;
  }

  set active(value: boolean) {
    if (value === this._active) return;
    this._active = value;
    this._notify('active-changed', value);
  }

  /** `true` mientras se mantiene pulsado con puntero o barra espaciadora. */
  get pressed(): boolean {
    return this._pressed;
  }

  /** `true` si el elemento o su contenido tienen el foco. */
  get focused(): boolean {
    return this._focused;
  }

  /** `role` que se pone si el elemento no trae otro. */
  protected get _defaultRole(): string {
    return 'button';
  }

  /** `true` si el clic o la pulsación son de un control interior. */
  protected _isForeign(event: Event): boolean {
    return fromNestedPopup(event, this);
  }

  /** `false` si un clic no debe cambiar `active` ni emitir `change` aunque haya `toggles`. */
  protected _canToggle(): boolean {
    return true;
  }

  /** Empieza una pulsación; sin evento cuando viene del teclado. */
  protected _pressStart(_event?: PointerEvent): void {}

  /** Termina una pulsación. */
  protected _pressEnd(): void {}

  override connectedCallback(): void {
    super.connectedCallback();
    this._applyHostAttributes();
  }

  /** Pone `role` y `tabindex` si faltan; quien delegue el foco lo sustituye. */
  protected _applyHostAttributes(): void {
    if (!this.hasAttribute('role')) this.setAttribute('role', this._defaultRole);
    if (!this.hasAttribute('tabindex')) this.setAttribute('tabindex', '0');
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._endPointer();
    this._spaceDown = false;
    this._pressed = false;
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (!this._isDisabled || !(changed.has('disabled') || changed.has('_formDisabled'))) return;
    this._endPointer();
    this._spaceDown = false;
    this._pressed = false;
    this._setFocused(false);
    this._focusVisible = false;
  }

  protected override updated(changed: PropertyValues): void {
    if (changed.has('disabled') || changed.has('_formDisabled')) this._applyDisabled(changed.get('disabled') !== undefined || changed.has('_formDisabled'));

    if (changed.has('ariaActiveAttribute')) {
      const previous = changed.get('ariaActiveAttribute') as string | undefined;
      if (previous) this.removeAttribute(previous);
    }
    if (changed.has('toggles') || changed.has('active') || changed.has('ariaActiveAttribute')) {
      if (this.toggles) this.setAttribute(this.ariaActiveAttribute, String(this.active));
      // Sin `toggles` solo se retira un atributo puesto por el propio elemento.
      else if (changed.get('toggles') === true) this.removeAttribute(this.ariaActiveAttribute);
    }

    this.toggleAttribute('pressed', this._pressed);
    this.toggleAttribute('focused', this._focused);
  }

  private _applyDisabled(wasInitialised: boolean): void {
    if (this._isDisabled) {
      this.setAttribute('aria-disabled', 'true');
      // Puede llegar dos veces: por él y por su `fieldset`.
      if (this._oldTabIndex === undefined) this._oldTabIndex = this.getAttribute('tabindex');
      this.setAttribute('tabindex', '-1');
      this.blur();
      return;
    }
    if (wasInitialised) this.setAttribute('aria-disabled', 'false');
    if (this._oldTabIndex === undefined) return;
    if (this._oldTabIndex === null) this.removeAttribute('tabindex');
    else this.setAttribute('tabindex', this._oldTabIndex);
    this._oldTabIndex = undefined;
  }

  private _onClick(event: Event): void {
    if (this._isDisabled || this._isForeign(event)) return;
    if (!this.toggles) {
      this.active = false;
      return;
    }
    if (!this._canToggle()) return;
    this.active = !this.active;
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  }

  private _onPointerDown(event: PointerEvent): void {
    if (this._isDisabled || event.button !== 0 || this._isForeign(event)) return;
    this._pointerDown = true;
    this._pressed = true;
    this._focusVisible = false;
    this._pressStart(event);
    window.addEventListener('pointerup', this._onPointerEnd);
    window.addEventListener('pointercancel', this._onPointerEnd);
  }

  private readonly _onPointerEnd = (): void => {
    this._endPointer();
    this._pressed = false;
  };

  private _endPointer(): void {
    window.removeEventListener('pointerup', this._onPointerEnd);
    window.removeEventListener('pointercancel', this._onPointerEnd);
    this._pointerDown = false;
    this._pressEnd();
  }

  /**
   * `true` si la tecla puede activar el elemento. Las dirigidas a contenido
   * enfocable interior las gestiona ese contenido.
   */
  private _isOwnKey(event: KeyboardEvent): boolean {
    if (this._isDisabled || event.defaultPrevented) return false;
    if (event.altKey || event.ctrlKey || event.metaKey) return false;
    return event.composedPath()[0] === this;
  }

  private _onKeyDown(event: KeyboardEvent): void {
    if (!this._isOwnKey(event)) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      this._pressStart();
      this._pressEnd();
      this.click();
    } else if (event.key === ' ') {
      event.preventDefault();
      if (this._spaceDown) return;
      this._spaceDown = true;
      this._pressed = true;
      this._pressStart();
    }
  }

  private _onKeyUp(event: KeyboardEvent): void {
    if (event.key !== ' ' || !this._spaceDown) return;
    const activates = this._isOwnKey(event);
    this._spaceDown = false;
    this._pressed = false;
    this._pressEnd();
    if (!activates) return;
    event.preventDefault();
    this.click();
  }

  private _onFocusIn(): void {
    if (this._isDisabled) return;
    this._setFocused(true);
    this._focusVisible = !this._pointerDown && this.matches(':focus-visible');
  }

  private _onFocusOut(): void {
    this._setFocused(false);
    this._focusVisible = false;
    if (this._spaceDown) {
      this._spaceDown = false;
      this._pressed = false;
      this._pressEnd();
    }
  }

  private _setFocused(value: boolean): void {
    if (value === this._focused) return;
    this._focused = value;
    this._notify('focused-changed', value);
  }

  private _notify(type: string, value: boolean): void {
    this.dispatchEvent(new CustomEvent(type, { detail: { value } }));
  }
}
