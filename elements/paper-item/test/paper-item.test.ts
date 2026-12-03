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

const shadow = (element: Element) => getComputedStyle(element).boxShadow;

test('elevation: por defecto la fila es plana y sin atributo', async () => {
  const element = await mount('<paper-item>Uno</paper-item>');
  equal(element.elevation, 0, 'valor');
  equal(element.hasAttribute('elevation'), false, 'atributo');
  equal(shadow(element), 'none', 'sombra');
  equal(getComputedStyle(element).backgroundColor, 'rgba(0, 0, 0, 0)', 'fondo');
  equal(getComputedStyle(element).borderTopLeftRadius, '0px', 'esquinas');
});

test('elevation: de 1 a 5 hay sombra, fondo y esquinas, sin margen impuesto', async () => {
  const element = await mount('<paper-item elevation="1">Uno</paper-item>');
  const seen = new Set<string>();
  for (const level of [1, 2, 3, 4, 5]) {
    element.elevation = level;
    await settle(element);
    equal(element.getAttribute('elevation'), String(level), 'reflejo');
    equal(shadow(element) === 'none', false, `sombra ${level}`);
    equal(getComputedStyle(element).backgroundColor, 'rgb(255, 255, 255)', 'fondo');
    equal(getComputedStyle(element).borderTopLeftRadius, '2px', 'esquinas');
    seen.add(shadow(element));
  }
  equal(seen.size, 5, 'sombras distintas');
  equal(getComputedStyle(element).marginTop, '0px', 'margen');
});

test('elevation: 0 o quitar el atributo la deja plana', async () => {
  const element = await mount('<paper-item elevation="3">Uno</paper-item>');
  element.elevation = 0;
  await settle(element);
  equal(shadow(element), 'none', 'cero');
  element.setAttribute('elevation', '2');
  await settle(element);
  element.removeAttribute('elevation');
  await settle(element);
  equal(element.elevation, 0, 'valor restaurado');
  equal(shadow(element), 'none', 'sin atributo');
});

test('elevation: fondo de la lista, y cambios desde fuera', async () => {
  const element = await mount('<paper-item elevation="1">Uno</paper-item>');
  fixture.style.setProperty('--paper-listbox-background-color', 'rgb(38, 50, 56)');
  equal(getComputedStyle(element).backgroundColor, 'rgb(38, 50, 56)', 'de la lista');
  fixture.style.removeProperty('--paper-listbox-background-color');
  element.style.background = 'rgb(1, 2, 3)';
  equal(getComputedStyle(element).backgroundColor, 'rgb(1, 2, 3)', 'desde fuera');
  element.style.setProperty('--paper-material-elevation-1', 'rgb(255, 0, 0) 0px 0px 4px 0px');
  equal(shadow(element), 'rgb(255, 0, 0) 0px 0px 4px 0px', 'sombra propia');
});

test('elevation: el velo del foco respeta las esquinas', async () => {
  const element = await mount('<paper-item elevation="2">Uno</paper-item>');
  element.focus();
  await settle(element);
  equal(getComputedStyle(element, '::before').borderTopLeftRadius, '2px', 'velo');
});

test('elevation: también en paper-icon-item', async () => {
  await mount('<paper-item></paper-item><paper-icon-item elevation="2">Dos</paper-icon-item>');
  const element = fixture.querySelector('paper-icon-item')!;
  await settle(element);
  equal(element.elevation, 2, 'valor');
  equal(shadow(element) === 'none', false, 'sombra');
  equal(getComputedStyle(element).borderTopLeftRadius, '2px', 'esquinas');
  equal(element.getAttribute('role'), 'option', 'role');
});

await run();
