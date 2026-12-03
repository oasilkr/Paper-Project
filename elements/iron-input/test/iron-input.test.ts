import '../iron-input.js';
import type { IronInput } from '../iron-input.js';
import { IronA11yAnnouncer } from '../../iron-a11y-announcer/iron-a11y-announcer.js';
import { count, equal, mountElement, run, settle, test, until } from '../../test-support/harness.js';

const mount = async (markup: string) => {
  const element = await mountElement<IronInput>('iron-input', markup);
  const input = element.querySelector('input')!;
  await until(() => element.inputElement === input, 'control hijo');
  await new Promise((resolve) => setTimeout(resolve));
  return { element, input };
};

const type = (input: HTMLInputElement, value: string) => {
  input.value = value;
  input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
};

const beforeInput = (input: HTMLInputElement, data: string) => {
  const event = new InputEvent('beforeinput', { inputType: 'insertText', data, bubbles: true, cancelable: true });
  input.dispatchEvent(event);
  return event;
};

test('toma el valor inicial del input', async () => {
  const { element } = await mount('<iron-input><input value="hola"></iron-input>');
  equal(element.bindValue, 'hola', 'bindValue');
});

test('bind-value escribe en el input y avisa', async () => {
  const { element, input } = await mount('<iron-input bind-value="uno"><input></iron-input>');
  equal(input.value, 'uno', 'valor inicial');
  const changes = count(element, 'bind-value-changed');
  element.bindValue = 'dos';
  equal(input.value, 'dos', 'valor');
  element.bindValue = 'dos';
  equal(changes(), 1, 'avisos');
  element.bindValue = undefined as unknown as string;
  equal(input.value, '', 'indefinido');
});

test('escribir actualiza bindValue', async () => {
  const { element, input } = await mount('<iron-input><input></iron-input>');
  type(input, 'abc');
  equal(element.bindValue, 'abc', 'bindValue');
});

test('allowed-pattern impide escribir y revierte lo pegado', async () => {
  const { element, input } = await mount('<iron-input allowed-pattern="[0-9]"><input></iron-input>');
  const announced: string[] = [];
  element.addEventListener('iron-announce', (event) => announced.push((event as CustomEvent).detail.text));
  equal(beforeInput(input, '5').defaultPrevented, false, 'permitido');
  equal(beforeInput(input, 'a').defaultPrevented, true, 'rechazado');
  equal(announced[0], 'Invalid character a not entered.', 'anuncio');
  type(input, '12');
  type(input, '12x');
  equal(input.value, '12', 'revertido');
  equal(element.bindValue, '12', 'bindValue');
});

test('un input numérico solo admite caracteres de número', async () => {
  const { input } = await mount('<iron-input><input type="number"></iron-input>');
  equal(beforeInput(input, 'a').defaultPrevented, true, 'letra');
  equal(beforeInput(input, '-').defaultPrevented, false, 'signo');
});

test('validate usa la validación nativa y el validador', async () => {
  const { element } = await mount('<iron-input><input required></iron-input>');
  const checks = count(element, 'iron-input-validate');
  equal(element.validate(), false, 'vacío');
  equal(element.invalid, true, 'invalid');
  equal(element.getAttribute('aria-invalid'), 'true', 'aria-invalid');
  element.bindValue = 'gato';
  element.validator = (value) => value === 'perro';
  equal(element.validate(), false, 'validador');
  element.validator = { validate: (value) => value === 'gato' };
  equal(element.validate(), true, 'validador como objeto');
  equal(element.hasAttribute('aria-invalid'), false, 'sin aria-invalid');
  equal(checks(), 3, 'avisos');
});

test('auto-validate valida con cada cambio', async () => {
  const { element, input } = await mount('<iron-input auto-validate><input pattern="[0-9]+"></iron-input>');
  type(input, 'a');
  equal(element.invalid, true, 'no válido');
  type(input, '1');
  equal(element.invalid, false, 'válido');
});

test('el anunciador compartido escribe el texto pedido', async () => {
  await mount('<iron-input><input></iron-input>');
  const announcer = IronA11yAnnouncer.instance!;
  equal(announcer.isConnected, true, 'en el documento');
  equal(document.querySelectorAll('iron-a11y-announcer').length, 1, 'uno solo');
  document.dispatchEvent(new CustomEvent('iron-announce', { detail: { text: 'Aviso de prueba' } }));
  await until(() => announcer.shadowRoot!.textContent!.includes('Aviso de prueba'), 'texto');
  await settle(announcer);
  equal(announcer.shadowRoot!.querySelector('div')!.getAttribute('aria-live'), 'polite', 'aria-live');
});

await run();
