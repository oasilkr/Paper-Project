/** Pruebas de `paper-app-bar`. */
import '../paper-app-bar.js';
import type { PaperAppBar } from '../paper-app-bar.js';
import '../../paper-icon-button/paper-icon-button.js';
import '../../paper-fab/paper-fab.js';
import { equal, fixture, run, settle, test, until, wait } from '../../test-support/harness.js';

const actions = (count: number, overflow = true) =>
  Array.from({ length: count }, (_, i) => `<paper-icon-button slot="actions" icon="add" ${overflow ? `overflow-label="Acción ${i + 1}"` : ''} id="a${i + 1}"></paper-icon-button>`).join('');

async function mount(attributes = '', content = '', width = 600) {
  fixture.innerHTML = `<div style="width:${width}px"><paper-app-bar ${attributes}>${content}</paper-app-bar></div>`;
  const bar = fixture.querySelector<PaperAppBar>('paper-app-bar')!;
  await settle(bar);
  await wait(120);
  return bar;
}

const part = (bar: PaperAppBar, selector: string) => bar.shadowRoot!.querySelector<HTMLElement>(selector)!;

test('acoplada: a todo el ancho, esquinas rectas, role toolbar y huecos en orden', async () => {
  const bar = await mount('', `<paper-icon-button slot="leading" icon="menu" aria-label="Menú"></paper-icon-button><span>Titular</span>${actions(2)}<paper-fab slot="fab" mini icon="add" aria-label="Nuevo"></paper-fab>`);
  equal(bar.getAttribute('role'), 'toolbar', 'role');
  equal(Math.round(bar.getBoundingClientRect().width), 600, 'ancho completo');
  equal(getComputedStyle(part(bar, '#bar')).borderRadius, '0px', 'esquinas rectas');
  const x = (selector: string) => bar.querySelector(selector)!.getBoundingClientRect().left;
  equal(x('[slot=leading]') < x('span') && x('span') < x('#a1') && x('#a1') < x('#a2') && x('#a2') < x('paper-fab'), true, 'orden de los huecos');
  equal(Math.round(part(bar, '#bar').getBoundingClientRect().height), 64, 'altura');
});

test('sin botón flotante, las acciones llegan hasta el margen de la barra', async () => {
  const bar = await mount('', `<span>Titular</span>${actions(1)}`);
  const end = () => Math.round(bar.getBoundingClientRect().right - bar.querySelector('#a1')!.getBoundingClientRect().right);
  equal(end(), 16, 'sin hueco de más');
  const fab = document.createElement('paper-fab');
  fab.slot = 'fab';
  bar.append(fab);
  await until(() => end() > 60, 'si llega después, se ve');
});

test('flotante: una barra con sombra que no ocupa todo el ancho; no-elevation la quita; vibrant cambia el color', async () => {
  const bar = await mount('variant="floating"', `<paper-icon-button slot="actions" icon="add"></paper-icon-button><paper-icon-button slot="actions" icon="add"></paper-icon-button>`);
  const box = part(bar, '#bar');
  equal(Math.round(bar.getBoundingClientRect().width) < 600, true, 'no a todo el ancho');
  equal(getComputedStyle(box).borderRadius, '2px', 'las esquinas de Paper');
  equal(getComputedStyle(box).boxShadow !== 'none', true, 'con sombra');
  bar.noElevation = true;
  await settle(bar);
  equal(getComputedStyle(box).boxShadow, 'none', 'sin sombra');
  const normal = getComputedStyle(box).backgroundColor;
  bar.vibrant = true;
  await settle(bar);
  equal(getComputedStyle(box).backgroundColor !== normal, true, 'vibrante cambia el color');
});

test('fixed y position: pegada arriba o abajo de la ventana', async () => {
  const bar = await mount('fixed position="bottom"', '<span>x</span>');
  const rect = bar.getBoundingClientRect();
  equal(Math.round(rect.bottom), innerHeight, 'abajo');
  bar.position = 'top';
  await settle(bar);
  equal(Math.round(bar.getBoundingClientRect().top), 0, 'arriba');
});

test('desbordamiento: las acciones que no caben pasan al menú, de derecha a izquierda, y se recuperan', async () => {
  const bar = await mount('', `<span>Titular largo de la página</span>${actions(5)}`, 420);
  let events = 0;
  bar.addEventListener('overflow-changed', () => events++);
  const shown = () => [...bar.querySelectorAll<HTMLElement>('[slot=actions]')].filter((a) => !a.hasAttribute('data-overflowed')).length;
  const wide = await mount('', `<span>T</span>${actions(5)}`, 700);
  equal(shown() <= 5 && wide.querySelectorAll('[data-overflowed]').length, 0, 'ancho: todas a la vista');
  equal(part(wide, '#more').hidden, true, 'sin menú');
  fixture.querySelector<HTMLElement>('div')!.style.width = '220px';
  await until(() => wide.querySelectorAll('[data-overflowed]').length > 0, 'se esconden');
  const hiddenIds = [...wide.querySelectorAll('[data-overflowed]')].map((a) => a.id);
  equal(hiddenIds[hiddenIds.length - 1], 'a5', 'la última se esconde primero');
  equal(part(wide, '#more').hidden, false, 'aparece el menú');
  equal(part(wide, 'paper-listbox').querySelectorAll('paper-item').length, hiddenIds.length, 'un elemento de menú por acción escondida');
  let clicks = 0;
  wide.querySelector('#a5')!.addEventListener('click', () => clicks++);
  const items = part(wide, 'paper-listbox').querySelectorAll<HTMLElement>('paper-item');
  items[items.length - 1]!.click();
  equal(clicks, 1, 'elegir en el menú pulsa la acción');
  fixture.querySelector<HTMLElement>('div')!.style.width = '700px';
  await until(() => wide.querySelectorAll('[data-overflowed]').length === 0, 'se recuperan');
  void bar;
  void events;
});

test('las acciones sin overflow-label nunca se esconden', async () => {
  const bar = await mount('', `<span>x</span>${actions(4, false)}`, 200);
  equal(bar.querySelectorAll('[data-overflowed]').length, 0, 'ninguna escondida');
});

run();
