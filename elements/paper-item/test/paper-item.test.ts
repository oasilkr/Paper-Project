import '../paper-item.js';
import '../paper-icon-item.js';
import '../paper-item-body.js';
import type { PaperItem } from '../paper-item.js';
import { count, equal, fixture, key, mountElement, run, settle, test } from '../../test-support/harness.js';

const mount = (markup: string) => mountElement<PaperItem>('paper-item', markup);
const box = (element: Element) => element.getBoundingClientRect();

test('role, tabindex y alto mínimo', async () => {
  const element = await mount('<paper-item>Uno</paper-item>');
  equal(element.getAttribute('role'), 'option', 'role');
  equal(element.getAttribute('tabindex'), '0', 'tabindex');
  equal(Math.round(box(element).height), 48, 'alto');
  equal(getComputedStyle(element).display, 'flex', 'display');
  equal(getComputedStyle(element).paddingLeft, '16px', 'relleno');
});

test('respeta un role propio', async () => {
  const element = await mount('<paper-item role="menuitem">Uno</paper-item>');
  equal(element.getAttribute('role'), 'menuitem', 'role');
});

test('Enter y Espacio hacen un clic', async () => {
  const element = await mount('<paper-item>Uno</paper-item>');
  const clicks = count(element, 'click');
  key(element, 'keydown', 'Enter');
  key(element, 'keydown', ' ');
  equal(element.pressed, true, 'pulsado');
  key(element, 'keyup', ' ');
  equal(clicks(), 2, 'clics');
});

test('Enter y Espacio sobre un control interior no activan la fila', async () => {
  const element = await mount('<paper-item><button>b</button></paper-item>');
  const clicks = count(element, 'click');
  const button = element.querySelector('button')!;
  key(button, 'keydown', 'Enter');
  key(button, 'keydown', ' ');
  key(button, 'keyup', ' ');
  equal(clicks(), 0, 'clics');
});

test('cursor de mano', async () => {
  const element = await mount('<paper-item>Uno</paper-item>');
  equal(getComputedStyle(element).cursor, 'pointer', 'cursor');
  element.style.cursor = 'default';
  equal(getComputedStyle(element).cursor, 'default', 'se puede cambiar desde fuera');
});

test('foco y velo', async () => {
  const element = await mount('<paper-item>Uno</paper-item>');
  element.focus();
  await settle(element);
  equal(element.hasAttribute('focused'), true, 'focused');
  equal(getComputedStyle(element, '::before').opacity, '0.12', 'velo');
});

test('disabled', async () => {
  const element = await mount('<paper-item disabled>Uno</paper-item>');
  equal(element.getAttribute('tabindex'), '-1', 'tabindex');
  equal(element.getAttribute('aria-disabled'), 'true', 'aria');
  equal(getComputedStyle(element).pointerEvents, 'none', 'puntero');
  equal(getComputedStyle(element).color, 'rgb(155, 155, 155)', 'color');
  element.disabled = false;
  await settle(element);
  equal(element.getAttribute('tabindex'), '0', 'restaurado');
});

test('toggles emite change', async () => {
  const element = await mount('<paper-item toggles>Uno</paper-item>');
  const changes = count(element, 'change');
  element.click();
  await settle(element);
  equal(element.active, true, 'active');
  equal(element.getAttribute('aria-pressed'), 'true', 'aria-pressed');
  equal(changes(), 1, 'change');
});

test('iron-selected en negrita', async () => {
  const element = await mount('<paper-item class="iron-selected">Uno</paper-item>');
  equal(getComputedStyle(element).fontWeight, '700', 'peso');
});

test('paper-icon-item reserva la columna del icono', async () => {
  await mount('<paper-item></paper-item><paper-icon-item><span slot="item-icon">★</span><span class="text">Texto</span></paper-icon-item>');
  const element = fixture.querySelector('paper-icon-item')!;
  await settle(element);
  const column = element.shadowRoot!.querySelector('.content-icon')!;
  equal(Math.round(box(column).width), 56, 'columna');
  equal(Math.round(box(element.querySelector('.text')!).left - box(element).left), 72, 'texto');
  equal(element.getAttribute('role'), 'option', 'role');
});

test('paper-item-body: dos y tres líneas', async () => {
  await mount(
    '<paper-item><paper-item-body two-line><div>Título</div><div secondary>Detalle</div></paper-item-body></paper-item>' +
      '<paper-item><paper-item-body three-line><div>T</div></paper-item-body></paper-item>',
  );
  const [two, three] = fixture.querySelectorAll('paper-item-body');
  await settle(two!);
  await settle(three!);
  equal(Math.round(box(two!).height), 72, 'dos');
  equal(Math.round(box(three!).height), 88, 'tres');
  const secondary = getComputedStyle(two!.querySelector('[secondary]')!);
  equal(secondary.fontSize, '14px', 'tamaño');
  equal(secondary.color, 'rgb(115, 115, 115)', 'color');
  equal(secondary.textOverflow, 'ellipsis', 'recorte');
});

await run();
