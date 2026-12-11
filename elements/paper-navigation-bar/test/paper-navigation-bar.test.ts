/** Pruebas de `paper-navigation-bar` y de `paper-navigation-item`. */
import '../paper-navigation-bar.js';
import type { PaperNavigationBar } from '../paper-navigation-bar.js';
import '../../paper-navigation-item/paper-navigation-item.js';
import '../../iron-pages/iron-pages.js';
import type { IronPages } from '../../iron-pages/iron-pages.js';
import { equal, fixture, key, run, settle, test, until, wait } from '../../test-support/harness.js';

const MARKUP = `<paper-navigation-bar selected="1">
  <paper-navigation-item>Uno</paper-navigation-item>
  <paper-navigation-item badge="3">Dos</paper-navigation-item>
  <paper-navigation-item badge="dot">Tres</paper-navigation-item></paper-navigation-bar>`;

async function mount(markup = MARKUP) {
  fixture.innerHTML = markup;
  const bar = fixture.querySelector<PaperNavigationBar>('paper-navigation-bar')!;
  await settle(bar);
  await wait(30);
  return bar;
}

const state = (bar: PaperNavigationBar) => [...bar.querySelectorAll('paper-navigation-item')].map((item) => (item.hasAttribute('selected') ? 'X' : '.')).join('');

test('un destino siempre activo: el elegido, y si no hay, el primero; aria-current', async () => {
  const bar = await mount();
  equal(`${state(bar)} ${bar.selected}`, '.X. 1', 'el segundo');
  equal(bar.querySelectorAll('[aria-current="page"]').length, 1, 'uno solo con aria-current');
  const empty = await mount(`<paper-navigation-bar><paper-navigation-item>A</paper-navigation-item><paper-navigation-item>B</paper-navigation-item><paper-navigation-item>C</paper-navigation-item></paper-navigation-bar>`);
  await until(() => state(empty) === 'X..', 'el primero');
  (empty.querySelectorAll('paper-navigation-item')[2] as HTMLElement).click();
  await settle(empty);
  equal(state(empty), '..X', 'pulsar elige');
  (empty.querySelectorAll('paper-navigation-item')[2] as HTMLElement).click();
  equal(state(empty), '..X', 'volver a pulsar no lo desactiva');
});

test('los destinos se reparten el ancho; layout vertical y horizontal', async () => {
  const bar = await mount(`<div style="width:300px">${MARKUP}</div>`);
  const items = [...bar.querySelectorAll('paper-navigation-item')];
  equal(items.map((item) => Math.round(item.getBoundingClientRect().width)).join(), '100,100,100', 'a partes iguales');
  equal(items[0]!.getAttribute('layout'), 'vertical', 'vertical');
  const label = items[0]!.shadowRoot!.querySelector('#label')!.getBoundingClientRect();
  const icon = items[0]!.shadowRoot!.querySelector('#icon')!.getBoundingClientRect();
  equal(label.top >= icon.bottom - 1, true, 'rótulo debajo');
  bar.setAttribute('horizontal', '');
  await settle(bar);
  await wait(30);
  equal(items[0]!.getAttribute('layout'), 'horizontal', 'horizontal');
  const label2 = items[0]!.shadowRoot!.querySelector('#label')!.getBoundingClientRect();
  const icon2 = items[0]!.shadowRoot!.querySelector('#icon')!.getBoundingClientRect();
  equal(label2.left >= icon2.right - 1, true, 'rótulo al lado');
});

test('insignias: con texto y punto, de paper-badge', async () => {
  const bar = await mount();
  const [, two, three] = [...bar.querySelectorAll('paper-navigation-item')];
  const badge = (item: Element) => item.shadowRoot!.querySelector('paper-badge');
  equal(badge(bar.querySelector('paper-navigation-item')!), null, 'sin insignia');
  equal(badge(two!)!.getAttribute('label'), '3', 'con número');
  equal(badge(three!)!.classList.contains('dot'), true, 'punto');
});

test('for: las páginas siguen al destino y al revés; reselect-scroll y navigation-reselect', async () => {
  fixture.innerHTML = `<paper-navigation-bar for="paginas" reselect-scroll="paginas" selected="0">
      <paper-navigation-item>Uno</paper-navigation-item><paper-navigation-item>Dos</paper-navigation-item><paper-navigation-item>Tres</paper-navigation-item></paper-navigation-bar>
    <iron-pages id="paginas" style="display:block;height:60px;overflow:auto"><div style="height:300px">Uno</div><div>Dos</div><div>Tres</div></iron-pages>`;
  const bar = fixture.querySelector<PaperNavigationBar>('paper-navigation-bar')!;
  const pages = fixture.querySelector<IronPages>('iron-pages')!;
  await settle(bar);
  await settle(pages);
  const items = [...bar.querySelectorAll<HTMLElement>('paper-navigation-item')];
  items[1]!.click();
  await until(() => pages.selected === 1, 'las páginas siguen');
  pages.selected = 2;
  await until(() => bar.selected === 2, 'el destino sigue a las páginas');
  items[0]!.click();
  await until(() => pages.selected === 0, 'vuelve a la primera');
  pages.scrollTop = 120;
  let seen = 0;
  bar.addEventListener('navigation-reselect', () => seen++);
  items[0]!.click();
  await until(() => pages.scrollTop === 0, 'vuelve arriba al pulsar el activo');
  equal(seen, 1, 'avisa');
});

test('teclado: flechas laterales mueven el foco, Intro elige', async () => {
  const bar = await mount();
  const items = [...bar.querySelectorAll<HTMLElement>('paper-navigation-item')];
  items[1]!.focus();
  key(items[1]!, 'keydown', 'ArrowRight');
  await wait(0);
  equal(document.activeElement === items[2], true, 'siguiente');
  key(items[2]!, 'keydown', 'Home');
  await wait(0);
  equal(document.activeElement === items[0], true, 'Inicio');
  key(items[0]!, 'keydown', 'Enter');
  await settle(bar);
  equal(state(bar), 'X..', 'Intro elige');
});

test('hide-on-scroll: se esconde al bajar y vuelve al subir', async () => {
  fixture.innerHTML = `<paper-navigation-bar hide-on-scroll scroll-target="zona" selected="0"><paper-navigation-item>A</paper-navigation-item><paper-navigation-item>B</paper-navigation-item><paper-navigation-item>C</paper-navigation-item></paper-navigation-bar>
    <div id="zona" style="height:100px;overflow:auto"><div style="height:1000px"></div></div>`;
  const bar = fixture.querySelector<PaperNavigationBar>('paper-navigation-bar')!;
  const zona = fixture.querySelector<HTMLElement>('#zona')!;
  await settle(bar);
  await wait(30);
  zona.scrollTop = 300;
  await until(() => bar.hasAttribute('scroll-hidden'), 'se esconde');
  zona.scrollTop = 100;
  await until(() => !bar.hasAttribute('scroll-hidden'), 'vuelve');
});

run();
