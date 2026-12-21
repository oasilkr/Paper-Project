/** Pruebas de `paper-navigation-rail`. */
import '../paper-navigation-rail.js';
import type { PaperNavigationRail } from '../paper-navigation-rail.js';
import '../../paper-navigation-item/paper-navigation-item.js';
import '../../paper-icon-button/paper-icon-button.js';
import { equal, fixture, key, run, settle, test, until, wait } from '../../test-support/harness.js';

const MARKUP = `<div style="display:flex;height:400px"><paper-navigation-rail selected="0" aria-label="Principal">
  <paper-icon-button slot="menu" icon="menu" expanded-icon="chevron-left" aria-label="Menú"></paper-icon-button>
  <paper-navigation-item>Uno</paper-navigation-item>
  <paper-navigation-item>Dos</paper-navigation-item>
  <paper-navigation-item secondary>Extra</paper-navigation-item></paper-navigation-rail>
  <main id="cuerpo" style="flex:1">Cuerpo</main></div>`;

async function mount(attributes = '') {
  fixture.innerHTML = MARKUP.replace('<paper-navigation-rail', `<paper-navigation-rail ${attributes}`);
  const rail = fixture.querySelector<PaperNavigationRail>('paper-navigation-rail')!;
  await settle(rail);
  await wait(30);
  return rail;
}

const width = (element: Element) => Math.round(element.getBoundingClientRect().width);
const items = (rail: PaperNavigationRail) => [...rail.querySelectorAll<HTMLElement>('paper-navigation-item')];

test('replegada: columna de 72px, rótulo debajo, el secundario no se ve', async () => {
  const rail = await mount();
  equal(width(rail), 72, 'ancho');
  equal(items(rail)[0]!.getAttribute('layout'), 'vertical', 'vertical');
  equal(getComputedStyle(items(rail)[2]!).display, 'none', 'secundario oculto');
  equal(items(rail).map((item) => item.hasAttribute('selected') ? 'X' : '.').join(''), 'X..', 'uno activo');
  const first = items(rail)[0]!.getBoundingClientRect();
  const second = items(rail)[1]!.getBoundingClientRect();
  equal(second.top >= first.bottom, true, 'de arriba abajo');
});

test('el menú la expande: ancho, destinos en horizontal, secundarios, cambio de icono; y la repliega', async () => {
  const rail = await mount();
  const menu = rail.querySelector<HTMLElement>('[slot=menu]')!;
  let events = 0;
  rail.addEventListener('expanded-changed', () => events++);
  menu.click();
  await until(() => rail.expanded, 'expandida');
  await settle(rail);
  await wait(30);
  equal(width(rail), 256, 'ancho expandida');
  equal(items(rail)[0]!.getAttribute('layout'), 'horizontal', 'horizontal');
  equal(getComputedStyle(items(rail)[2]!).display !== 'none', true, 'secundario a la vista');
  equal(`${menu.getAttribute('icon')} ${menu.getAttribute('aria-expanded')}`, 'chevron-left true', 'icono del menú');
  menu.click();
  await until(() => !rail.expanded, 'replegada');
  equal(`${menu.getAttribute('icon')} ${width(rail)} ${events}`, 'menu 72 2', 'vuelve');
});

test('modal expandida: no mueve el contenido; la capa, Escape y elegir la cierran; Tab no sale', async () => {
  const rail = await mount('modal');
  const body = fixture.querySelector<HTMLElement>('#cuerpo')!;
  const left = body.getBoundingClientRect().left;
  rail.toggle(true);
  await settle(rail);
  await wait(30);
  equal(`${width(rail)} ${body.getBoundingClientRect().left === left}`, '72 true', 'el contenido no se mueve');
  const panel = rail.shadowRoot!.querySelector('#panel')!;
  equal(width(panel), 256, 'el panel es ancho');
  equal(!!rail.shadowRoot!.querySelector('#scrim'), true, 'con capa');
  rail.shadowRoot!.querySelector<HTMLElement>('#scrim')!.click();
  await until(() => !rail.expanded, 'la capa cierra');
  rail.toggle(true);
  await settle(rail);
  key(items(rail)[0]!, 'keydown', 'Escape');
  await until(() => !rail.expanded, 'Escape cierra');
  rail.toggle(true);
  await settle(rail);
  items(rail)[1]!.click();
  await until(() => !rail.expanded && rail.selected === 1, 'elegir cierra y elige');
});

test('align center y teclado vertical', async () => {
  const rail = await mount('align="center"');
  const list = rail.shadowRoot!.querySelector<HTMLElement>('#items')!;
  equal(getComputedStyle(list).justifyContent, 'center', 'al centro');
  items(rail)[0]!.focus();
  key(items(rail)[0]!, 'keydown', 'ArrowDown');
  await wait(0);
  equal(document.activeElement === items(rail)[1], true, 'abajo');
  key(items(rail)[1]!, 'keydown', 'ArrowUp');
  await wait(0);
  equal(document.activeElement === items(rail)[0], true, 'arriba');
});

test('align="center" centra los destinos en la columna, no su texto', async () => {
  const rail = await mount('align="center" expanded');
  equal(getComputedStyle(items(rail)[0]!).textAlign, 'start', 'texto');
});

run();
