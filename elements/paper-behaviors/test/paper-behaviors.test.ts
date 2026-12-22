import { html } from 'lit';
import { PaperButtonBehavior } from '../paper-button-behavior.js';
import { PaperCheckedElementBehavior } from '../paper-checked-element-behavior.js';
import { PaperInkyFocusBehavior } from '../paper-inky-focus-behavior.js';
import { PaperRippleBehavior } from '../paper-ripple-behavior.js';
import { count, equal, fixture, mountElement, pointerDown, pointerUp, run, settle, test } from '../../test-support/harness.js';

const view = () => html`<slot></slot>`;
class TestRipple extends PaperRippleBehavior {
  override render = view;
}
class TestInk extends PaperInkyFocusBehavior {
  override render = view;
}
class TestButton extends PaperButtonBehavior {
  override render = view;
}
class TestCheck extends PaperCheckedElementBehavior {
  override render = view;
}
// Con guarda, para poder volver a importar las pruebas en la misma página.
for (const [name, type] of [['test-ripple', TestRipple], ['test-ink', TestInk], ['test-button', TestButton], ['test-check', TestCheck]] as const) {
  if (!customElements.get(name)) customElements.define(name, type);
}

const mount = <T extends PaperRippleBehavior>(tag: string, attributes = '') =>
  mountElement<T>(tag, `<${tag} style="display:inline-block;position:relative;width:80px;height:40px" ${attributes}>x</${tag}>`);
const keyboardFocus = (element: HTMLElement) => element.focus({ focusVisible: true } as FocusOptions);

test('la onda no existe hasta que se enfoca o se pulsa', async () => {
  const element = await mount<TestRipple>('test-ripple');
  equal(element.hasRipple(), false, 'sin onda');
  pointerDown(element);
  equal(element.hasRipple(), true, 'creada');
  equal(element.getRipple().ripples.length, 1, 'una onda');
  pointerUp();
  equal(element.shadowRoot!.querySelectorAll('paper-ripple').length, 1, 'una sola');
});

test('al enfocar se crea la onda sin iniciarla', async () => {
  const element = await mount<TestRipple>('test-ripple');
  element.focus();
  equal(element.hasRipple(), true, 'creada');
  equal(element.getRipple().ripples.length, 0, 'sin ondas');
});

test('noink evita la onda y se traspasa a la ya creada', async () => {
  const element = await mount<TestRipple>('test-ripple', 'noink');
  pointerDown(element);
  equal(element.getRipple().ripples.length, 0, 'sin ondas');
  pointerUp();
  element.noink = false;
  equal(element.getRipple().noink, false, 'traspasado');
});

test('inky: el foco de teclado mantiene una onda circular centrada', async () => {
  const element = await mount<TestInk>('test-ink');
  keyboardFocus(element);
  await settle(element);
  equal(element.receivedFocusFromKeyboard, true, 'teclado');
  const ripple = element.getRipple();
  equal(ripple.id, 'ink', 'id');
  equal(ripple.classList.contains('circle') && ripple.hasAttribute('center'), true, 'circular');
  equal(ripple.holdDown, true, 'mantenida');
  element.blur();
  await settle(element);
  equal(ripple.holdDown, false, 'suelta');
});

test('botón: role, tabindex, animated y elevación', async () => {
  const element = await mount<TestButton>('test-button');
  equal(element.getAttribute('role'), 'button', 'role');
  equal(element.getAttribute('tabindex'), '0', 'tabindex');
  equal(element.hasAttribute('animated'), true, 'animated');
  equal(element.getAttribute('elevation'), '1', 'reposo');
  keyboardFocus(element);
  await settle(element);
  equal(element.getAttribute('elevation'), '3', 'foco');
  equal(element.classList.contains('keyboard-focus'), true, 'clase');
  pointerDown(element);
  await settle(element);
  equal(element.getAttribute('elevation'), '4', 'pulsado');
  pointerUp();
  element.disabled = true;
  await settle(element);
  equal(element.getAttribute('elevation'), '0', 'deshabilitado');
});

test('marcable: pulsar marca, avisa y sigue a active', async () => {
  const element = await mount<TestCheck>('test-check');
  const changes = count(element, 'iron-change');
  const native = count(element, 'change');
  equal(element.toggles, true, 'toggles');
  element.click();
  equal(element.checked, true, 'marcado');
  equal(element.hasAttribute('checked'), true, 'atributo');
  equal(changes(), 1, 'iron-change');
  equal(native(), 1, 'change');
  element.checked = false;
  equal(element.active, false, 'active');
  equal(changes(), 2, 'otro iron-change');
});

test('marcable: la onda lleva checked', async () => {
  const element = await mount<TestCheck>('test-check', 'checked');
  equal(element.active, true, 'active');
  equal(element.getRipple().hasAttribute('checked'), true, 'onda marcada');
  element.checked = false;
  equal(element.getRipple().hasAttribute('checked'), false, 'sin marca');
});

test('marcable: formulario, required y reset', async () => {
  fixture.innerHTML = '<form><test-check role="checkbox" name="a" required></test-check></form>';
  const form = fixture.querySelector('form')!;
  const element = form.querySelector('test-check') as TestCheck;
  await settle(element);
  equal(new FormData(form).has('a'), false, 'no se envía');
  equal(form.checkValidity(), false, 'no válido');
  equal(element.invalid, true, 'marcado como no válido');
  equal(element.getAttribute('aria-required'), 'true', 'aria');
  element.checked = true;
  equal(new FormData(form).get('a'), 'on', 'valor por omisión');
  equal(element.validate(), true, 'válido');
  element.value = 'sí';
  equal(new FormData(form).get('a'), 'sí', 'valor propio');
  form.reset();
  equal(element.checked, false, 'restaurado');
});

test('marcable: aria-required, solo si su rol lo admite', async () => {
  const element = await mount<TestCheck>('test-check', 'required role="button"');
  equal(element.hasAttribute('aria-required'), false, 'un botón no');
  equal(element.validate(), false, 'sigue siendo obligatorio');
});

run();
