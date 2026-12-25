import '../paper-textarea.js';
import type { PaperTextarea } from '../paper-textarea.js';
import { count, equal, fixture, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

const containerOf = (element: PaperTextarea) => element.shadowRoot!.querySelector('paper-input-container')!;

async function ready(element: PaperTextarea): Promise<void> {
  for (let round = 0; round < 3; round++) {
    await settle(element);
    await settle(element.inputElement!);
    await settle(containerOf(element));
    await wait(0);
  }
}

async function mount(markup: string): Promise<PaperTextarea> {
  const element = await mountElement<PaperTextarea>('paper-textarea', markup);
  await ready(element);
  return element;
}

async function type(element: PaperTextarea, value: string): Promise<void> {
  const textarea = element.nativeInput!;
  textarea.value = value;
  textarea.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
  await ready(element);
}

const floating = (element: PaperTextarea) =>
  containerOf(element).shadowRoot!.querySelector('.input-content')!.classList.contains('label-is-floating');
const part = (element: PaperTextarea, selector: string) => element.shadowRoot!.querySelector<HTMLElement>(selector)!;
const shown = (target: Element) => getComputedStyle(target).visibility === 'visible';

test('etiqueta, valor y nombre accesible', async () => {
  const element = await mount('<paper-textarea label="Notas"></paper-textarea>');
  equal(element.nativeInput!.getAttribute('aria-label'), 'Notas', 'aria-label');
  equal(floating(element), false, 'vacío');
  const values: string[] = [];
  element.addEventListener('value-changed', (event) => values.push((event as CustomEvent).detail.value));
  await type(element, 'hola');
  equal(element.value, 'hola', 'valor');
  equal(floating(element), true, 'etiqueta arriba');
  element.value = 'adiós';
  equal(element.nativeInput!.value, 'adiós', 'síncrono');
  equal(values.join(), 'hola,adiós', 'un aviso por cambio');
});

test('el contenedor quita el borde y el ancho fijo del textarea', async () => {
  const element = await mount('<paper-textarea label="L" style="width: 300px"></paper-textarea>');
  const style = getComputedStyle(element.inputElement!);
  equal(style.borderTopWidth, '0px', 'borde');
  equal(style.paddingTop, '0px', 'relleno');
  equal(Math.round(element.inputElement!.getBoundingClientRect().width), 300, 'ancho');
});

test('crece y respeta max-rows', async () => {
  const element = await mount('<paper-textarea max-rows="3"></paper-textarea>');
  const height = () => Math.round(element.inputElement!.getBoundingClientRect().height);
  equal(height(), 24, 'una línea');
  await type(element, '1\n2');
  equal(height(), 48, 'dos');
  await type(element, '1\n2\n3\n4\n5');
  equal(height(), 72, 'máximo');
});

test('rows', async () => {
  const element = await mount('<paper-textarea rows="3"></paper-textarea>');
  equal(Math.round(element.inputElement!.getBoundingClientRect().height), 72, 'alto');
});

test('foco', async () => {
  const element = await mount('<paper-textarea label="L"></paper-textarea>');
  element.focus();
  await ready(element);
  equal(element.focused, true, 'focused');
  equal(element.inputElement!.shadowRoot!.activeElement, element.nativeInput, 'textarea activo');
  element.blur();
  await ready(element);
  equal(element.focused, false, 'sin foco');
});

test('auto-validate con required muestra el error y lo describe', async () => {
  const element = await mount('<paper-textarea required auto-validate error-message="Falta"></paper-textarea>');
  equal(element.invalid, false, 'al cargar');
  element.focus();
  element.blur();
  await ready(element);
  equal(element.invalid, true, 'al salir');
  equal(shown(part(element, 'paper-input-error')), true, 'error');
  equal(element.nativeInput!.getAttribute('aria-description'), 'Falta', 'descripción');
  await type(element, 'a');
  equal(element.invalid, false, 'corregido');
});

test('auto-validate comprueba un valor inicial con validador', async () => {
  fixture.innerHTML = '';
  const element = document.createElement('paper-textarea');
  element.autoValidate = true;
  element.validator = (value) => value.length > 5;
  element.value = 'abc';
  fixture.append(element);
  await settle(element);
  await ready(element);
  equal(element.invalid, true, 'no válido');
});

test('contador de caracteres cuenta los saltos de línea', async () => {
  const element = await mount('<paper-textarea char-counter maxlength="20"></paper-textarea>');
  const counter = part(element, 'paper-input-char-counter');
  await type(element, 'ab\ncd');
  await until(() => counter.shadowRoot!.textContent!.trim() === '5/20', 'contador');
});

test('el contador sigue a maxlength si cambia', async () => {
  const element = await mount('<paper-textarea char-counter value="hola" maxlength="10"></paper-textarea>');
  const text = () => part(element, 'paper-input-char-counter').shadowRoot!.textContent!.trim();
  await until(() => text() === '4/10', 'con el primero');
  element.maxlength = 20;
  await until(() => text() === '4/20', 'con el nuevo');
});

test('change llega fuera una sola vez', async () => {
  const element = await mount('<paper-textarea></paper-textarea>');
  const changes = count(fixture, 'change');
  element.nativeInput!.dispatchEvent(new Event('change', { bubbles: true }));
  equal(changes(), 1, 'avisos');
});

test('formulario: valor, validación y reinicio', async () => {
  await mount('<form><paper-textarea name="bio" required value="Hola"></paper-textarea></form>');
  const element = fixture.querySelector('paper-textarea')!;
  const form = fixture.querySelector('form')!;
  equal(new FormData(form).get('bio'), 'Hola', 'inicial');
  await type(element, '');
  equal(form.checkValidity(), false, 'vacío no válido');
  await type(element, 'a\nb');
  equal(form.checkValidity(), true, 'válido');
  equal(new FormData(form).get('bio'), 'a\nb', 'saltos de línea');
  form.reset();
  await ready(element);
  equal(element.value, 'Hola', 'reinicio');
});

test('formulario: required vacío es no válido desde el principio', async () => {
  const element = await mount('<paper-textarea required></paper-textarea>');
  equal(element.matches(':invalid'), true, ':invalid');
});

test('disabled', async () => {
  const element = await mount('<paper-textarea disabled></paper-textarea>');
  equal(element.nativeInput!.disabled, true, 'deshabilitado');
  element.disabled = false;
  await ready(element);
  equal(element.nativeInput!.disabled, false, 'habilitado');
});

test('selección y cursor', async () => {
  const element = await mount('<paper-textarea value="abcd"></paper-textarea>');
  element.selectionStart = 1;
  element.selectionEnd = 3;
  equal(element.nativeInput!.selectionEnd, 3, 'selección');
  element.updateValueAndPreserveCaret('ABCD');
  equal(element.selectionStart, 1, 'cursor');
});

test('outlined: el campo crece con las filas y la etiqueta se posa en el borde', async () => {
  const element = await mount('<paper-textarea outlined label="Notas" rows="3"></paper-textarea>');
  const container = containerOf(element);
  const wrapper = container.shadowRoot!.querySelector('.input-wrapper')!;
  equal(container.outlined, true, 'pasado al contenedor');
  equal(Math.round(wrapper.getBoundingClientRect().height), 96, 'tres filas y 12px arriba y abajo');
  equal(element.offsetHeight, 120, 'alto');
  await type(element, 'Hola');
  await ready(element);
  await wait(300);
  const label = element.shadowRoot!.querySelector('label')!.getBoundingClientRect();
  equal(Math.abs(label.top + label.height / 2 - wrapper.getBoundingClientRect().top) <= 1, true, 'sobre el borde');
  equal(container.shadowRoot!.querySelector('legend span')!.textContent, 'Notas', 'hueco');
});

await run();
