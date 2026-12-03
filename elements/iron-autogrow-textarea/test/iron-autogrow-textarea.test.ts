import '../iron-autogrow-textarea.js';
import type { IronAutogrowTextarea } from '../iron-autogrow-textarea.js';
import { count, equal, fixture, mountElement, run, settle, test, wait } from '../../test-support/harness.js';

const mount = (markup: string) => mountElement<IronAutogrowTextarea>('iron-autogrow-textarea', markup);
const style = 'style="width: 200px; font: 16px/24px monospace; border: 0; padding: 0"';

async function type(element: IronAutogrowTextarea, value: string): Promise<void> {
  const textarea = element.textarea!;
  textarea.value = value;
  textarea.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
  await settle(element);
}

const height = (element: IronAutogrowTextarea) => Math.round(element.getBoundingClientRect().height);

test('value y bind-value son lo mismo y escriben en el textarea', async () => {
  const element = await mount('<iron-autogrow-textarea bind-value="uno"></iron-autogrow-textarea>');
  equal(element.value, 'uno', 'value');
  equal(element.textarea!.value, 'uno', 'textarea');
  const values = count(element, 'value-changed');
  const bound = count(element, 'bind-value-changed');
  element.value = 'dos';
  equal(element.textarea!.value, 'dos', 'síncrono');
  element.bindValue = 'dos';
  equal(values(), 1, 'value-changed');
  equal(bound(), 1, 'bind-value-changed');
  element.value = null;
  equal(element.textarea!.value, '', 'null');
});

test('crece con las líneas y vuelve a encoger', async () => {
  const element = await mount(`<iron-autogrow-textarea ${style}></iron-autogrow-textarea>`);
  equal(height(element), 24, 'una línea');
  await type(element, 'a\nb\nc');
  equal(height(element), 72, 'tres líneas');
  await type(element, 'a\n');
  equal(height(element), 48, 'línea final vacía');
  await type(element, '');
  equal(height(element), 24, 'vacío');
});

test('crece con las líneas ajustadas sin desbordar el textarea', async () => {
  const element = await mount(`<iron-autogrow-textarea ${style}></iron-autogrow-textarea>`);
  await type(element, 'palabra   con    espacios '.repeat(6));
  const textarea = element.textarea!;
  equal(height(element) > 48, true, 'varias líneas');
  equal(textarea.scrollHeight <= textarea.clientHeight + 1, true, 'cabe todo');
});

test('rows fija el mínimo y max-rows el máximo, también con líneas ajustadas', async () => {
  const element = await mount(`<iron-autogrow-textarea rows="2" max-rows="3" ${style}></iron-autogrow-textarea>`);
  equal(height(element), 48, 'mínimo');
  await type(element, '1\n2\n3\n4\n5');
  equal(height(element), 72, 'máximo');
  equal(element.textarea!.scrollHeight > element.textarea!.clientHeight, true, 'desplaza');
  await type(element, 'larga '.repeat(60));
  equal(height(element), 72, 'máximo con ajuste');
});

test('el texto no se interpreta como HTML', async () => {
  const element = await mount('<iron-autogrow-textarea></iron-autogrow-textarea>');
  await type(element, '<img src=x>');
  equal(element.shadowRoot!.querySelector('img'), null, 'sin elementos');
});

test('pasa atributos al textarea', async () => {
  const element = await mount(
    '<iron-autogrow-textarea label="Notas" placeholder="…" maxlength="5" readonly autocapitalize="words"></iron-autogrow-textarea>',
  );
  const textarea = element.textarea!;
  equal(textarea.getAttribute('aria-label'), 'Notas', 'aria-label');
  equal(textarea.placeholder, '…', 'placeholder');
  equal(textarea.maxLength, 5, 'maxlength');
  equal(textarea.readOnly, true, 'readonly');
  equal(textarea.getAttribute('autocapitalize'), 'words', 'autocapitalize');
});

test('validate: required y validador', async () => {
  const element = await mount('<iron-autogrow-textarea></iron-autogrow-textarea>');
  element.required = true;
  equal(element.validate(), false, 'vacío');
  equal(element.hasAttribute('invalid'), true, 'invalid');
  element.value = 'gato';
  equal(element.validate(), true, 'con valor');
  element.validator = (value) => value === 'perro';
  equal(element.validate(), false, 'validador');
});

test('foco y disabled', async () => {
  const element = await mount('<iron-autogrow-textarea></iron-autogrow-textarea>');
  element.focus();
  equal(element.shadowRoot!.activeElement, element.textarea, 'activo');
  equal(element.focused, true, 'focused');
  element.disabled = true;
  await settle(element);
  equal(element.textarea!.disabled, true, 'disabled');
  equal(element.focused, false, 'sin foco');
});

test('change se vuelve a emitir fuera', async () => {
  const element = await mount('<iron-autogrow-textarea></iron-autogrow-textarea>');
  let source: Event | undefined;
  fixture.addEventListener('change', (event) => (source = (event as CustomEvent).detail.sourceEvent), { once: true });
  element.textarea!.dispatchEvent(new Event('change', { bubbles: true }));
  await wait(0);
  equal(source?.type, 'change', 'sourceEvent');
});

await run();
