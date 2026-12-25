/**
 * `IronFormFieldMixin`: lo que todo control de formulario tiene por igual.
 *
 * Propio de Paper: el original usaba `IronFormElementBehavior`, de cuando los
 * elementos no podían pertenecer a un `<form>`. Aquí es `ElementInternals`.
 */
import type { LitElement } from 'lit';

export interface IronFormField {
  /** El `<form>` al que pertenece, o `null`. */
  readonly form: HTMLFormElement | null;
  /** Qué falla, como en los campos del navegador. */
  readonly validity: ValidityState;
  /** Por qué no es válido, o `''`. */
  readonly validationMessage: string;
  /** `false` si no se valida: deshabilitado o de solo lectura. */
  readonly willValidate: boolean;
  /** Si es válido. Si no, se marca y emite `invalid`. */
  checkValidity(): boolean;
  /** Como `checkValidity()`, y además le lleva el foco. */
  reportValidity(): boolean;
  /** Lo da por no válido con ese mensaje; con `''`, deja de hacerlo. */
  setCustomValidity(message: string): void;
  formDisabledCallback(disabled: boolean): void;
  formStateRestoreCallback(state: unknown): void;

  /* Los que siguen son para el elemento, no para usarlos desde fuera. */
  readonly _internals: ElementInternals;
  /** El mensaje de `setCustomValidity()`. */
  readonly _customMessage: string;
  /** Deshabilitado él o el `<fieldset>` que lo contiene. */
  readonly _isDisabled: boolean;
  /**
   * El nombre que le da la página con `aria-label`, un `iron-label` o un
   * `<label>`, o `''`. Quien da el foco a un control de dentro se lo pasa: es
   * ese el que anuncia un lector de pantalla.
   */
  readonly _pageName: string;
  /** Pone al día el valor que se envía y la validez. Lo redefine cada uno. */
  _syncForm(): void;
  /** Lo que tiene ahora es, desde ya, lo que vuelve al restablecer. Lo redefine cada uno. */
  _saveDefault(): void;
  /** Sin `flags`, válido; manda el mensaje de `setCustomValidity()`, si hay. */
  _setValidity(flags: ValidityStateFlags | null, message?: string, anchor?: HTMLElement | null): void;
}

// Las mezclas de TypeScript exigen este constructor. Abstracto: también valen
// las bases abstractas.
type Constructor<T> = abstract new (...args: any[]) => T;

/** Lo que la mezcla espera de su base. */
declare class FieldBase extends LitElement {
  /** No se puede usar ni se envía. Lo pone el elemento. */
  disabled: boolean;
  _passesValidator?(value: unknown): boolean;
  _markInvalid?(value: boolean): void;
  _unmarkInvalid?(): void;
}

type Named = Element & { ariaLabelledByElements?: readonly Element[] | null };

/**
 * El mensaje que se le da al navegador. Su globo no admite estilos, y en blanco
 * no lo abre: solo lleva el foco al campo. Firefox lo abriría vacío: ahí va el
 * de verdad.
 */
const nativeMessage = (message: string): string => (navigator.userAgent.includes('Firefox/') ? message : ' ');

/** El texto de un rótulo, sin el del campo si lo lleva dentro. */
function titleText(title: Node, field: Element): string {
  if (title === field) return '';
  return title.nodeType === Node.TEXT_NODE ? title.textContent! : [...title.childNodes].map((node) => titleText(node, field)).join('');
}

/**
 * Hace de un elemento un control de formulario. El elemento pone `disabled`,
 * `name` reflejado, `_syncForm()`, `formResetCallback()` y `_saveDefault()`; y
 * si lo que se recupera al volver atrás no es su `value`,
 * `formStateRestoreCallback()`.
 *
 * Con `IronValidatableMixin`, va por fuera de ella: se marca con `invalid`
 * cuando un formulario lo encuentra no válido, y se desmarca en cuanto vale.
 *
 * El navegador no saca su globo (salvo Firefox). El motivo queda en
 * `validationMessage`.
 */
export function IronFormFieldMixin<T extends Constructor<LitElement>>(Base: T): T & Constructor<IronFormField> {
  const Parent = Base as unknown as typeof FieldBase;

  class FormField extends Parent implements IronFormField {
    static formAssociated = true;

    readonly _internals: ElementInternals = this.attachInternals();
    _customMessage = '';
    private _message = '';
    private _formDisabled = false;

    static override get observedAttributes(): string[] {
      return [...super.observedAttributes, 'aria-label', 'aria-labelledby'];
    }

    constructor() {
      super();
      // El texto de un rótulo de fuera puede haber cambiado: se relee al llegar el foco.
      this.addEventListener('focusin', () => this.requestUpdate());
      // Lo emite el navegador cuando un formulario encuentra el campo no válido. Luego
      // lleva el foco al primero: se le repite a qué parte, que ahora ya está pintada.
      this.addEventListener('invalid', () => {
        this._syncForm();
        this._markInvalid?.(true);
      });
    }

    override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
      super.attributeChangedCallback(name, old, value);
      if (name === 'aria-label' || name === 'aria-labelledby') this.requestUpdate();
    }

    get _pageName(): string {
      const titles = (this as Named).ariaLabelledByElements ?? [];
      const own = titles.length ? '' : this.getAttribute('aria-label');
      return own || [...(titles.length ? titles : this._internals.labels)].map((title) => titleText(title, this).trim()).join(' ');
    }

    get form(): HTMLFormElement | null {
      return this._internals.form;
    }

    get validity(): ValidityState {
      return this._internals.validity;
    }

    get validationMessage(): string {
      return this._internals.validationMessage && this._message;
    }

    get willValidate(): boolean {
      return this._internals.willValidate;
    }

    get _isDisabled(): boolean {
      return this.disabled || this._formDisabled;
    }

    override focus(options?: FocusOptions): void {
      if (!this._isDisabled) super.focus(options);
    }

    /** Dice si vale. Si no, lo marca y emite `invalid`. */
    checkValidity(): boolean {
      this._syncForm();
      return this._internals.checkValidity();
    }

    /** Como `checkValidity()` y, si no vale, le lleva el foco. */
    reportValidity(): boolean {
      this._syncForm();
      return this._internals.reportValidity();
    }

    setCustomValidity(message: string): void {
      this._customMessage = String(message);
      this._syncForm();
      this.requestUpdate();
    }

    formDisabledCallback(disabled: boolean): void {
      const updating = this.isUpdatePending;
      this._formDisabled = disabled;
      this.requestUpdate('_formDisabled', !disabled);
      // También llega mientras se refleja `disabled`, y ahí lo pedido se pierde.
      if (updating) queueMicrotask(() => this.requestUpdate());
    }

    formStateRestoreCallback(state: unknown): void {
      if (typeof state === 'string') (this as unknown as { value: string }).value = state;
    }

    _syncForm(): void {}

    _saveDefault(): void {}

    _setValidity(flags: ValidityStateFlags | null, message = '', anchor?: HTMLElement | null): void {
      const custom = this._customMessage;
      if (custom || flags) {
        this._message = custom || message;
        this._internals.setValidity(custom ? { ...flags, customError: true } : flags!, nativeMessage(this._message), anchor ?? undefined);
      } else {
        this._internals.setValidity({});
        this._unmarkInvalid?.();
      }
    }

    /** El mensaje de `setCustomValidity()` cuenta como un `validator` que no pasa. */
    override _passesValidator(value: unknown): boolean {
      if (this._customMessage && this.willValidate) return false;
      return super._passesValidator?.(value) ?? true;
    }
  }

  return FormField as unknown as T & Constructor<IronFormField>;
}
