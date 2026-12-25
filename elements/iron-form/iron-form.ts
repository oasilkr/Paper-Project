/**
 * `iron-form` sobre Lit.
 *
 * Comportamiento tomado de `@polymer/iron-form` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, css, html, type PropertyDeclarations } from 'lit';
import '../iron-ajax/iron-ajax.js';
import type { IronAjax } from '../iron-ajax/iron-ajax.js';

export type SerializedForm = Record<string, string | string[]>;

type Field = HTMLElement & {
  name?: unknown;
  value?: unknown;
  checked?: unknown;
  invalid?: unknown;
  disabled?: unknown;
  validate?: () => boolean;
  type?: string;
  /** De `iron-input`: el `<input>` que envuelve. */
  inputElement?: Field | null;
  /** De los nuestros: guarda y restablece él lo que tenga (un valor, una selección…). */
  _saveDefault?: () => void;
  formResetCallback?: () => void;
};

/** Quién tiene de verdad el valor: el de un `iron-input` es el del `<input>` que lleva. */
const holder = (field: Field): Field => (field.localName === 'iron-input' && field.inputElement) || field;

interface Defaults {
  value: unknown;
  checked?: unknown;
  invalid?: unknown;
}

/**
 * Envuelve un `<form>` y lo envía con `iron-ajax`, sin recargar la página.
 *
 *     <iron-form>
 *       <form method="post" action="/guardar">
 *         <paper-input name="nombre" required></paper-input>
 *         <paper-checkbox name="avisos" checked>Avisos</paper-checkbox>
 *         <paper-button type="submit" raised>Enviar</paper-button>
 *       </form>
 *     </iron-form>
 *
 * Envía lo que mandaría el formulario (controles nativos y los nuestros, que
 * van asociados a él) y además los campos con `name` dentro de la raíz de
 * sombra de otros componentes, como el original. Un botón `type="submit"`
 * (nativo o `paper-button`) o `submit()` lo envían; `type="reset"` o `reset()`
 * lo restablecen.
 *
 * `validate()` comprueba el formulario y llama a `validate()` de cada campo,
 * que así muestra su error. Al pulsar un botón de enviar con campos nuestros
 * inválidos no sale el globo del navegador (añadido propio): cada uno muestra
 * su error, el primero recibe el foco y llega `iron-form-invalid`. `serializeForm()` da `{ nombre: valor }`; un
 * nombre repetido da una lista. Por POST, un nombre repetido se envía una vez
 * por valor, y con `enctype="multipart/form-data"` van también los archivos.
 * `saveResetValues()` guarda los valores
 * actuales como los que vuelven al restablecer.
 *
 * Eventos: `iron-form-invalid` (se quiso enviar y hay algo no válido),
 * `iron-form-presubmit` (va a enviar; se puede cancelar, o cambiar `request`),
 * `iron-form-submit` (ha enviado; `detail` son los datos), `iron-form-response`
 * (ha llegado la respuesta), `iron-form-error` (el envío ha fallado) e
 * `iron-form-reset` (se ha restablecido).
 *
 * @slot - El `<form>`.
 */
export class IronForm extends LitElement {
  static override styles = css`
    :host {
      display: block;
    }

    #helper {
      display: none;
    }
  `;

  static override properties: PropertyDeclarations = {
    allowRedirect: { type: Boolean, attribute: 'allow-redirect' },
    headers: { type: Object },
    withCredentials: { type: Boolean, attribute: 'with-credentials' },
  };

  /** Envía como un formulario corriente: la página cambia. */
  declare allowRedirect: boolean;
  /** Cabeceras de la petición. En el atributo, en JSON. */
  declare headers: Record<string, unknown>;
  /** Manda las cookies también a otro dominio. */
  declare withCredentials: boolean;

  /** El `iron-ajax` con el que envía. Se crea en el primer envío. */
  request: IronAjax | undefined;

  private _form: HTMLFormElement | null = null;
  private _defaults = new WeakMap<Field, Defaults>();
  private _savedByHand = false;
  private _observer: MutationObserver | undefined;
  private _checking = false;
  private _invalidBatch: { first: Field | null; native: boolean } | null = null;

  constructor() {
    super();
    this.allowRedirect = false;
    this.headers = {};
    this.withCredentials = false;
  }

  /** El `<form>` envuelto. */
  get form(): HTMLFormElement | null {
    return this._form;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this._form) return;
    const form = this.querySelector('form');
    if (form) this._init(form);
    else {
      this._observer = new MutationObserver(() => {
        const added = this.querySelector(':scope > form') as HTMLFormElement | null;
        if (!added) return;
        this._observer?.disconnect();
        this._observer = undefined;
        this._init(added);
      });
      this._observer.observe(this, { childList: true });
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._observer?.disconnect();
    this._observer = undefined;
  }

  override render() {
    return html`<slot></slot><form id="helper"></form>`;
  }

  /** Guarda los valores actuales como los de `reset()`. */
  saveResetValues(): void {
    this._savedByHand = true;
    this._saveInitialValues(true);
  }

  /** `true` si todo es válido. Los campos con `validate()` muestran su error. */
  validate(): boolean {
    const form = this._form;
    if (!form) return false;
    if (form.getAttribute('novalidate') === '') return true;
    this._checking = true;
    let valid: boolean;
    try {
      valid = form.checkValidity();
    } finally {
      this._checking = false;
    }
    for (const field of this._fields(true)) {
      if (typeof field.validate === 'function') valid = Boolean(field.validate()) && valid;
    }
    return valid;
  }

  /** Valida y envía. Se llama sola con el `submit` del formulario. */
  submit(event?: Event): void {
    event?.preventDefault();
    const form = this._form;
    if (!form) return;
    if (!this.validate()) {
      this._fire('iron-form-invalid');
      return;
    }
    const json = this.serializeForm();
    if (this.allowRedirect) this._redirect(form, json);
    else this._makeAjaxRequest(form, json);
  }

  /** Restablece el formulario y quita los errores. */
  reset(event?: Event): void {
    const form = this._form;
    if (!form) return;
    if (!event || event.type !== 'reset' || event.target !== form) {
      form.reset();
      return;
    }
    // El restablecimiento nativo sigue (los nuestros tienen formResetCallback);
    // después se ponen los valores guardados y se quitan los errores.
    setTimeout(() => {
      const associated = this._associated;
      for (const field of this._fields(true)) {
        const saved = this._defaults.get(field);
        if (!saved) continue;
        if (field._saveDefault) {
          // Los que están en el formulario ya han vuelto con el restablecimiento nativo.
          if (!associated.has(field)) field.formResetCallback?.();
        } else if (this._savedByHand || !associated.has(holder(field))) {
          field.value = saved.value;
          if ('checked' in saved) field.checked = saved.checked;
        } else if (holder(field) !== field) {
          field.value = holder(field).value;
        }
        if ('invalid' in saved) field.invalid = saved.invalid;
      }
      this._fire('iron-form-reset');
    });
  }

  /** Los datos, por nombre. Si un nombre se repite, su valor es una lista. */
  serializeForm(): SerializedForm {
    const json: SerializedForm = {};
    if (!this._form) return json;
    for (const [name, value] of this._formData(this._form)) {
      if (typeof value !== 'string') continue;
      const before = json[name];
      if (before === undefined) json[name] = value;
      else if (Array.isArray(before)) before.push(value);
      else json[name] = [before, value];
    }
    return json;
  }

  /** Lo que envía el formulario, con sus archivos, y los campos en raíces de sombra. */
  private _formData(form: HTMLFormElement): FormData {
    const data = new FormData(form);
    const associated = this._associated;
    for (const field of this._fields(false)) {
      if (associated.has(field)) continue;
      for (const value of serializeValues(field)) data.append(String(field.name), value);
    }
    return data;
  }

  private _init(form: HTMLFormElement): void {
    this._form = form;
    form.addEventListener('submit', (event) => this.submit(event));
    form.addEventListener('reset', (event) => this.reset(event));
    form.addEventListener('invalid', this._onInvalid, true);
    this._saveInitialValues();
    // Como el original: otra vez cuando los campos ya están listos.
    setTimeout(() => this._saveInitialValues(), 1);
  }

  /**
   * Un botón de enviar valida antes de que haya `submit`. Los campos nuestros
   * muestran su propio error: se quita el globo del navegador, se avisa con
   * `iron-form-invalid` y se enfoca el primero. Los nativos lo conservan.
   *
   * Todo una vez, cuando ya se sabe de todos. En una microtarea no: con un clic
   * de verdad corren entre el aviso de un campo y el del siguiente.
   */
  private readonly _onInvalid = (event: Event): void => {
    if (this._checking) return;
    const field = event.target as Field;
    const own = field.localName.includes('-') && 'invalid' in field;
    if (own) event.preventDefault();
    if (!this._invalidBatch) {
      this._invalidBatch = { first: null, native: false };
      setTimeout(() => {
        const batch = this._invalidBatch!;
        this._invalidBatch = null;
        for (const one of this._fields(true)) if (typeof one.validate === 'function') one.validate();
        if (!batch.native) batch.first?.focus();
        this._fire('iron-form-invalid');
      });
    }
    if (own) this._invalidBatch.first ??= field;
    else this._invalidBatch.native = true;
  };

  private _saveInitialValues(overwrite = false): void {
    const associated = this._associated;
    for (const field of this._fields(true)) {
      if (this._defaults.has(field) && !overwrite) continue;
      // Los del formulario ya guardan lo suyo al empezar, para el restablecimiento nativo.
      if (overwrite || !associated.has(field)) field._saveDefault?.();
      const saved: Defaults = { value: holder(field).value };
      if ('checked' in field) saved.checked = field.checked;
      if ('invalid' in field) saved.invalid = field.invalid;
      this._defaults.set(field, saved);
    }
  }

  private _makeAjaxRequest(form: HTMLFormElement, json: SerializedForm): void {
    if (!this.request) {
      const request = document.createElement('iron-ajax');
      request.addEventListener('iron-ajax-response', (event) => this._fire('iron-form-response', (event as CustomEvent).detail));
      request.addEventListener('iron-ajax-error', (event) => this._fire('iron-form-error', (event as CustomEvent).detail));
      this.request = request;
    }
    const request = this.request;
    request.url = form.getAttribute('action');
    request.method = form.getAttribute('method') || 'GET';
    request.contentType = form.getAttribute('enctype') || 'application/x-www-form-urlencoded';
    request.withCredentials = this.withCredentials;
    request.headers = this.headers;
    if (form.method.toUpperCase() === 'POST') {
      const multipart = form.enctype === 'multipart/form-data';
      // El tipo lo pone el navegador, con el separador que use.
      if (multipart) request.contentType = null;
      request.body = multipart ? this._formData(form) : json;
      request.params = {};
    } else {
      request.params = json;
      request.body = null;
    }
    const presubmit = this._fire('iron-form-presubmit', {}, true);
    if (presubmit.defaultPrevented) return;
    request.generateRequest();
    this._fire('iron-form-submit', json);
  }

  private _redirect(form: HTMLFormElement, json: SerializedForm): void {
    const helper = this.renderRoot.querySelector('#helper') as HTMLFormElement;
    helper.replaceChildren();
    for (const [name, values] of Object.entries(json)) {
      for (const value of Array.isArray(values) ? values : [values]) {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = name;
        input.value = value;
        helper.append(input);
      }
    }
    helper.action = form.getAttribute('action') ?? '';
    helper.method = form.getAttribute('method') || 'GET';
    helper.enctype = form.getAttribute('enctype') || 'application/x-www-form-urlencoded';
    helper.submit();
    this._fire('iron-form-submit', json);
  }

  /** Los campos que el navegador cuenta como del formulario. */
  private get _associated(): Set<Element> {
    return new Set(this._form?.elements);
  }

  /** Los campos: con nombre, o con `validate()` si `validatable`. */
  private _fields(validatable: boolean): Field[] {
    const found: Field[] = [];
    if (this._form) collect(this._form, validatable, false, found);
    return found;
  }

  private _fire(type: string, detail: unknown = {}, cancelable = false): CustomEvent {
    const event = new CustomEvent(type, { detail, bubbles: true, composed: true, cancelable });
    this.dispatchEvent(event);
    return event;
  }
}

function isField(node: Field, validatable: boolean): boolean {
  if (node.disabled) return false;
  return validatable ? Boolean(node.name) || typeof node.validate === 'function' : Boolean(node.name);
}

function consider(node: Field, validatable: boolean, found: Field[]): void {
  if (isField(node, validatable)) found.push(node);
  else if (node.shadowRoot) collect(node.shadowRoot, validatable, true, found);
}

/** Recorre como el original: las ranuras dan lo que tienen asignado. */
function collect(parent: ParentNode, validatable: boolean, skipSlots: boolean, found: Field[]): void {
  for (const node of parent.querySelectorAll<Field>('*')) {
    if (!skipSlots && node instanceof HTMLSlotElement) {
      for (const assigned of node.assignedElements({ flatten: true }) as Field[]) {
        consider(assigned, validatable, found);
        for (const nested of assigned.querySelectorAll<Field>('*')) consider(nested, validatable, found);
      }
    } else {
      consider(node, validatable, found);
    }
  }
}

/** Los valores que envía un campo que no va asociado al formulario. */
function serializeValues(field: Field): string[] {
  if (field instanceof HTMLButtonElement) return [];
  if (field instanceof HTMLSelectElement) return [...field.selectedOptions].map((option) => option.value);
  if (field instanceof HTMLInputElement) {
    const type = field.type.toLowerCase();
    if (type === 'submit' || type === 'reset' || type === 'button' || type === 'file') return [];
    if ((type === 'checkbox' || type === 'radio') && !field.checked) return [];
    return [field.value];
  }
  if (typeof field.checked === 'boolean' && !field.checked) return [];
  return field.value == null ? [] : [String(field.value)];
}

declare global {
  interface HTMLElementTagNameMap {
    'iron-form': IronForm;
  }
}

if (!customElements.get('iron-form')) customElements.define('iron-form', IronForm);
