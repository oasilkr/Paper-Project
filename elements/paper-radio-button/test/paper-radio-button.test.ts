import type { PaperRadioButton } from '../paper-radio-button.js';
import '../paper-radio-button.js';
import { count, equal, fixture, key, mountElement, pointerDown, pointerUp, run, settle, test, until } from '../../test-support/harness.js';

const mount = (attributes = '', label = 'Opción', outer = '') =>
  mountElement<PaperRadioButton>('paper-radio-button', `<paper-radio-button ${attributes} style="${outer}">${label}</paper-radio-button>`);
const part = (element: PaperRadioButton, id: string) => element.shadowRoot!.getElementById(id)!;
const style = (element: PaperRadioButton, id: string) => getComputedStyle(part(element, id));
const dot = (element: PaperRadioButton) => Math.round(part(element, 'onRadio').getBoundingClientRect().width);

test('papel, aria-checked, tabindex y medidas', async () => {
  const element = await mount();
  equal(element.getAttribute('role'), 'radio', 'papel');
  equal(element.getAttribute('aria-checked'), 'false', 'sin marcar');
  equal(element.getAttribute('tabindex'), '0', 'tabindex');
  equal(part(element, 'radioContainer').getBoundingClientRect().width, 16, 'ancho');
  equal(part(element, 'radioContainer').getBoundingClientRect().height, 16, 'alto');
  equal(style(element, 'radioLabel').marginLeft, '10px', 'separación');
  equal(dot(element), 0, 'sin punto');
});

test('un clic marca y otro desmarca, con change e iron-change', async () => {
  const element = await mount();
  const changes = count(element, 'change');
  const irons = count(element, 'iron-change');
  element.click();
  equal(element.checked, true, 'marcado');
  equal(element.hasAttribute('checked'), true, 'reflejado');
  await settle(element);
  equal(element.getAttribute('aria-checked'), 'true', 'aria');
  await until(() => dot(element) === 8, 'punto');
  element.click();
  equal(element.checked, false, 'desmarcado');
  equal([changes(), irons()].join(), '2,2', 'eventos');
});

test('Espacio y Enter lo marcan', async () => {
  const element = await mount();
  key(element, 'keydown', ' ');
  key(element, 'keyup', ' ');
  equal(element.checked, true, 'Espacio');
  key(element, 'keydown', 'Enter');
  equal(element.checked, false, 'Enter');
});

test('deshabilitado no cambia ni recibe el puntero', async () => {
  const element = await mount('disabled');
  element.click();
  equal(element.checked, false, 'igual');
  equal(getComputedStyle(element).pointerEvents, 'none', 'puntero');
  equal(style(element, 'offRadio').opacity, '0.5', 'atenuado');
  equal(style(element, 'radioLabel').opacity, '0.65', 'etiqueta');
});

test('colores por omisión y con variables', async () => {
  const element = await mount();
  equal(style(element, 'offRadio').borderTopColor, 'rgb(33, 33, 33)', 'borde');
  element.checked = true;
  await until(() => style(element, 'offRadio').borderTopColor === 'rgb(63, 81, 181)', 'índigo');
  equal(style(element, 'onRadio').backgroundColor, 'rgb(63, 81, 181)', 'punto');
  element.style.cssText = '--paper-radio-button-checked-color:rgb(1,2,3);--paper-radio-button-label-color:rgb(4,5,6);--paper-radio-button-label-spacing:30px';
  await until(() => style(element, 'offRadio').borderTopColor === 'rgb(1, 2, 3)', 'propio');
  equal(style(element, 'onRadio').backgroundColor, 'rgb(1, 2, 3)', 'punto propio');
  equal(style(element, 'radioLabel').color, 'rgb(4, 5, 6)', 'etiqueta');
  equal(style(element, 'radioLabel').marginLeft, '30px', 'separación');
});

test('la onda es el triple del botón y queda centrada', async () => {
  for (const [size, ink] of [[16, 48], [30, 90]] as const) {
    const element = await mount('', 'Opción', `margin:60px;--paper-radio-button-size:${size}px`);
    const ripple = element.getRipple();
    await settle(ripple);
    const a = ripple.getBoundingClientRect();
    const b = part(element, 'radioContainer').getBoundingClientRect();
    equal([b.width, a.width, a.height].join(), [size, ink, ink].join(), 'medidas');
    equal(Math.abs(a.left + a.width / 2 - (b.left + b.width / 2)) < 0.5, true, 'centro x');
    equal(Math.abs(a.top + a.height / 2 - (b.top + b.height / 2)) < 0.5, true, 'centro y');
  }
});

test('la onda toma el color según el estado, y noink no hace ondas', async () => {
  const element = await mount();
  const ripple = element.getRipple();
  equal(getComputedStyle(ripple).color, 'rgb(33, 33, 33)', 'sin marcar');
  element.checked = true;
  equal(getComputedStyle(ripple).color, 'rgb(63, 81, 181)', 'marcado');
  const quiet = await mount('noink');
  pointerDown(quiet);
  pointerUp();
  equal(quiet.getRipple().ripples.length, 0, 'sin ondas');
});

test('en RTL la etiqueta se separa por la derecha', async () => {
  const element = await mount('dir="rtl"');
  equal(style(element, 'radioLabel').marginRight, '10px', 'derecha');
  equal(style(element, 'radioLabel').marginLeft, '0px', 'izquierda');
});

test('en un formulario se envía solo si está marcado, y required lo exige', async () => {
  fixture.innerHTML = '<form><paper-radio-button name="acepto" value="si" required>Acepto</paper-radio-button></form>';
  const form = fixture.querySelector('form')!;
  const element = fixture.querySelector('paper-radio-button')!;
  await settle(element);
  equal(new FormData(form).get('acepto'), null, 'sin marcar');
  equal(form.checkValidity(), false, 'obligatorio');
  element.click();
  equal(new FormData(form).get('acepto'), 'si', 'marcado');
  equal(form.checkValidity(), true, 'válido');
  form.reset();
  equal(element.checked, false, 'restaurado');
});

test('no válido: el borde, en rojo; marcado o deshabilitado, no', async () => {
  const element = await mount('required');
  const border = () => style(element, 'offRadio').borderTopColor;
  equal(element.validate(), false, 'falta');
  await until(() => border() === 'rgb(221, 44, 0)', 'rojo');
  element.style.setProperty('--paper-radio-button-error-color', 'rgb(1, 2, 3)');
  await until(() => border() === 'rgb(1, 2, 3)', 'su variable');
  element.disabled = true;
  await until(() => border() === 'rgb(33, 33, 33)', 'deshabilitado');
  element.disabled = false;
  await settle(element);
  element.click();
  await until(() => border() === 'rgb(63, 81, 181)', 'marcado');
});

run();
