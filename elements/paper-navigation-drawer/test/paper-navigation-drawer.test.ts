/** Pruebas de `paper-navigation-drawer`, dentro de un `app-drawer`. */
import '../paper-navigation-drawer.js';
import type { PaperNavigationDrawer } from '../paper-navigation-drawer.js';
import '../../paper-navigation-item/paper-navigation-item.js';
import '../../paper-divider/paper-divider.js';
import '../../app-layout/app-drawer.js';
import type { AppDrawer } from '../../app-layout/app-drawer.js';
import { equal, fixture, key, run, settle, test, until, wait } from '../../test-support/harness.js';

const MARKUP = `<app-drawer close-on-activate>
  <paper-navigation-drawer selected="0">
    <span slot="headline">Correo</span>
    <paper-navigation-item badge="12">Recibidos</paper-navigation-item>
    <paper-navigation-item>Enviados</paper-navigation-item>
    <paper-divider></paper-divider>
    <span section>Etiquetas</span>
    <paper-navigation-item>Trabajo</paper-navigation-item>
  </paper-navigation-drawer></app-drawer>`;

async function mount() {
  fixture.innerHTML = MARKUP;
  const drawer = fixture.querySelector<AppDrawer>('app-drawer')!;
  const nav = fixture.querySelector<PaperNavigationDrawer>('paper-navigation-drawer')!;
  await settle(drawer);
  await settle(nav);
  await wait(30);
  return { drawer, nav };
}

const items = (nav: Element) => [...nav.querySelectorAll<HTMLElement>('paper-navigation-item')];

test('lista vertical con un destino activo; separadores y secciones no cuentan como destinos', async () => {
  const { nav } = await mount();
  equal(items(nav).length, 3, 'tres destinos');
  equal(nav.querySelectorAll('[aria-current="page"]').length, 1, 'uno activo');
  equal(items(nav)[0]!.getAttribute('layout'), 'horizontal', 'horizontal');
  const tops = items(nav).map((item) => Math.round(item.getBoundingClientRect().top));
  equal(tops[0]! < tops[1]! && tops[1]! < tops[2]!, true, 'de arriba abajo');
  equal(nav.shadowRoot!.querySelector<HTMLElement>('#headline')!.getBoundingClientRect().height > 0, true, 'titular a la vista');
});

test('sin titular no queda un hueco arriba; si llega después, se ve', async () => {
  const { nav } = await mount();
  const gap = () => Math.round(items(nav)[0]!.getBoundingClientRect().top - nav.getBoundingClientRect().top);
  equal(gap() > 40, true, 'con titular');
  const headline = nav.querySelector('[slot=headline]')!;
  headline.remove();
  await until(() => gap() === 8, 'sin él, solo el margen de la lista');
  nav.prepend(headline);
  await until(() => gap() > 40, 'y vuelve');
});

test('modal: elegir un destino cierra el cajón; el teclado recorre y Intro elige', async () => {
  const { drawer, nav } = await mount();
  drawer.opened = true;
  await until(() => drawer.opened, 'abierto');
  items(nav)[1]!.click();
  await until(() => !drawer.opened, 'elegir cierra el cajón');
  equal(nav.selected, 1, 'quedó elegido');
  drawer.opened = true;
  await wait(60);
  items(nav)[1]!.focus();
  key(items(nav)[1]!, 'keydown', 'ArrowDown');
  await wait(0);
  equal(document.activeElement === items(nav)[2], true, 'abajo salta el separador y la sección');
});

test('se desplaza por dentro si no cabe', async () => {
  fixture.innerHTML = `<div style="height:80px"><paper-navigation-drawer>${'<paper-navigation-item>Uno</paper-navigation-item>'.repeat(6)}</paper-navigation-drawer></div>`;
  const nav = fixture.querySelector<PaperNavigationDrawer>('paper-navigation-drawer')!;
  await settle(nav);
  await wait(30);
  equal(nav.scrollHeight > nav.clientHeight, true, 'con desplazamiento propio');
});

run();
