import { LitElement } from 'lit';
import { IronMeta } from '../../iron-meta/iron-meta.js';
import { IronValidatableMixin, type IronValidatable } from '../iron-validatable-behavior.js';
import type { IronInput } from '../../iron-input/iron-input.js';
import type { PaperInput } from '../../paper-input/paper-input.js';
import type { PaperTextarea } from '../../paper-input/paper-textarea.js';
import type { PaperCheckbox } from '../../paper-checkbox/paper-checkbox.js';
import type { PaperDropdownMenu } from '../../paper-dropdown-menu/paper-dropdown-menu.js';
import type { PaperDropdownMenuMulti } from '../../paper-dropdown-menu/paper-dropdown-menu-multi.js';
import '../../iron-input/iron-input.js';
import '../../paper-input/paper-input.js';
import '../../paper-input/paper-textarea.js';
import '../../paper-checkbox/paper-checkbox.js';
import '../../paper-radio-button/paper-radio-button.js';
import '../../paper-toggle-button/paper-toggle-button.js';
import '../../paper-dropdown-menu/paper-dropdown-menu.js';
import '../../paper-dropdown-menu/paper-dropdown-menu-light.js';
import '../../paper-dropdown-menu/paper-dropdown-menu-multi.js';
import '../../paper-listbox/paper-listbox.js';
import '../../paper-item/paper-item.js';
import { equal, fixture, mountElement, run, settle, test, until } from '../../test-support/harness.js';

class Field extends IronValidatableMixin(LitElement) implements IronValidatable {
  value = '';
}
customElements.define('x-field', Field);

new IronMeta({ type: 'validator', key: 'solo-gatos', value: { validate: (value: unknown) => value === 'gato' } });

const mount = () => mountElement<Field>('x-field', '<x-field></x-field>');

test('sin validador todo vale; un nombre desconocido tampoco invalida', async () => {
  const field = await mount();
  equal(field.hasValidator(), false, 'sin validador');
  equal(field.validate(), true, 'vale');
  field.validator = 'no-existe';
  equal(field.hasValidator(), false, 'nombre desconocido');
  equal(field.validate(), true, 'vale');
});

test('validador por nombre, como atributo; también función y objeto', async () => {
  const field = await mount();
  field.setAttribute('validator', 'solo-gatos');
  equal(field.hasValidator(), true, 'encontrado');
  field.value = 'perro';
  equal(field.validate(), false, 'perro');
  equal(field.validate('gato'), true, 'valor indicado');
  field.validator = (value) => value === 'perro';
  equal(field.validate(), true, 'función');
  field.validator = { validate: () => false };
  equal(field.validate(), false, 'objeto');
});

test('invalid se refleja, pone aria-invalid y avisa una vez', async () => {
  const field = await mount();
  const seen: unknown[] = [];
  field.addEventListener('invalid-changed', (event) => seen.push((event as CustomEvent).detail.value));
  field.invalid = true;
  field.invalid = true;
  equal(field.hasAttribute('invalid'), true, 'atributo');
  equal(field.getAttribute('aria-invalid'), 'true', 'aria');
  field.removeAttribute('invalid');
  equal(field.invalid, false, 'desde el atributo');
  equal(field.hasAttribute('aria-invalid'), false, 'sin aria');
  equal(seen.join(), 'true,false', 'avisos');
});

for (const tag of ['paper-checkbox', 'paper-radio-button', 'paper-toggle-button']) {
  test(`${tag}: anuncia aria-invalid`, async () => {
    const element = await mountElement<PaperCheckbox>(tag, `<form><${tag} required>Acepto</${tag}></form>`);
    equal(element.hasAttribute('aria-invalid'), false, 'al empezar');
    equal(element.validate(), false, 'sin marcar');
    equal(element.getAttribute('aria-invalid'), 'true', 'anunciado');
    element.checked = true;
    equal(element.validate(), true, 'marcado');
    equal(element.hasAttribute('aria-invalid'), false, 'retirado');
    element.checked = false;
    element.invalid = false;
    equal(element.form!.checkValidity(), false, 'formulario');
    equal(element.getAttribute('aria-invalid'), 'true', 'por el formulario');
  });
}

test('casilla con validador: recibe el valor solo si está marcada y cuenta en el formulario', async () => {
  const element = await mountElement<PaperCheckbox>('paper-checkbox', '<paper-checkbox value="gato">Gato</paper-checkbox>');
  element.validator = 'solo-gatos';
  await settle(element);
  equal(element.checkValidity(), false, 'sin marcar: null');
  equal(element.validity.customError, true, 'error propio');
  element.checked = true;
  equal(element.checkValidity(), true, 'marcada');
  element.disabled = true;
  element.checked = false;
  equal(element.validate(), true, 'deshabilitada vale');
});

test('iron-input y paper-input aceptan el validador por nombre', async () => {
  const inner = await mountElement<IronInput>('iron-input', '<iron-input validator="solo-gatos"><input value="perro" /></iron-input>');
  await until(() => inner.bindValue === 'perro', 'valor');
  equal(inner.validate(), false, 'iron-input');
  equal(inner.getAttribute('aria-invalid'), 'true', 'aria en iron-input');

  const input = await mountElement<PaperInput>('paper-input', '<form><paper-input label="Animal" name="a" validator="solo-gatos" value="perro"></paper-input></form>');
  equal(input.validate(), false, 'paper-input');
  await settle(input);
  equal(input.hasAttribute('invalid'), true, 'atributo');
  equal(input.hasAttribute('aria-invalid'), false, 'lo anuncia el control interior');
  equal(input.nativeInput!.getAttribute('aria-invalid'), 'true', 'control interior');
  equal(input.form!.checkValidity(), false, 'formulario');
  input.value = 'gato';
  equal(input.validate(), true, 'gato');
  equal(input.form!.checkValidity(), true, 'formulario válido');
});

test('paper-textarea acepta el validador por nombre', async () => {
  const area = await mountElement<PaperTextarea>('paper-textarea', '<paper-textarea label="Animal" validator="solo-gatos" value="perro"></paper-textarea>');
  await until(() => area.nativeInput !== null, 'dibujado');
  equal(area.validate(), false, 'perro');
  area.value = 'gato';
  equal(area.validate(), true, 'gato');
});

const menu = (tag: string, extra = '') =>
  `<${tag} label="Animal" ${extra}><paper-listbox slot="dropdown-content"><paper-item>perro</paper-item><paper-item>gato</paper-item></paper-listbox></${tag}>`;

for (const tag of ['paper-dropdown-menu', 'paper-dropdown-menu-light']) {
  test(`${tag}: validador y anuncio en el control interior`, async () => {
    const element = await mountElement<PaperDropdownMenu>(tag, menu(tag, 'validator="solo-gatos"'));
    const list = element.contentElement as HTMLElement & { selected: unknown };
    list.selected = 0;
    await until(() => element.value === 'perro', 'perro');
    equal(element.validate(), false, 'perro');
    await settle(element);
    const root = element.shadowRoot!;
    const control = tag === 'paper-dropdown-menu'
      ? (root.querySelector('paper-input') as PaperInput)
      : (root.querySelector('#dropdown-trigger') as HTMLElement);
    if ('nativeInput' in control) await settle(control as PaperInput);
    const announced = 'nativeInput' in control ? (control as PaperInput).nativeInput! : control;
    equal(announced.getAttribute('aria-invalid'), 'true', 'anunciado');
    list.selected = 1;
    await until(() => element.value === 'gato', 'gato');
    equal(element.validate(), true, 'gato');
  });

  test(`${tag}: validate(valor) responde por ese valor, y su rojo se queda aunque el elegido valga`, async () => {
    const element = await mountElement<PaperDropdownMenu>(tag, menu(tag, 'validator="solo-gatos"'));
    (element.contentElement as HTMLElement & { selected: unknown }).selected = 1;
    await until(() => element.value === 'gato', 'gato');
    equal(element.validate('perro'), false, 'perro');
    await settle(element);
    equal(element.invalid, true, 'pintado');
    equal(element.validate(), true, 'el elegido');
  });
}

test('paper-dropdown-menu-multi: el validador recibe los textos elegidos', async () => {
  const element = await mountElement<PaperDropdownMenuMulti>('paper-dropdown-menu-multi', menu('paper-dropdown-menu-multi'));
  element.validator = (labels: string[]) => labels.length === 2;
  const list = element.contentElement as HTMLElement & { selectedValues: unknown[] };
  list.selectedValues = [0];
  await until(() => element.selectedItemLabels.length === 1, 'uno');
  equal(element.validate(), false, 'uno');
  list.selectedValues = [0, 1];
  await until(() => element.selectedItemLabels.length === 2, 'dos');
  equal(element.validate(), true, 'dos');
  fixture.innerHTML = '';
});

await run();
