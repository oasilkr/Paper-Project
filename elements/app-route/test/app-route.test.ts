/** Pruebas de `app-route`, `app-location` y `app-route-converter` en navegador. Se abren con `test/index.html`. */
import { LitElement } from 'lit';
import '../app-route.js';
import '../app-location.js';
import '../app-route-converter.js';
import '../../iron-pages/iron-pages.js';
import '../../paper-tabs/paper-tabs.js';
import '../../paper-listbox/paper-listbox.js';
import '../../paper-item/paper-item.js';
import type { AppRoute, AppRouteObject } from '../app-route.js';
import type { AppLocation } from '../app-location.js';
import type { AppRouteConverterElement } from '../app-route-converter.js';
import { count, equal, fixture, run, settle, test, wait } from '../../test-support/harness.js';

const route = (path: string | null, prefix = '', __queryParams: Record<string, string> = {}): AppRouteObject => ({ prefix, path, __queryParams });
const show = (value: AppRouteObject | null) => (value ? `${value.prefix}|${value.path}` : 'null');
const byId = <T extends HTMLElement>(id: string) => fixture.querySelector<T>(`#${id}`)!;

async function mount(markup: string): Promise<void> {
  fixture.innerHTML = markup;
  for (const element of fixture.querySelectorAll<HTMLElement>('*')) {
    if (element instanceof LitElement) await settle(element);
  }
}

test('compara con el patrón: datos, resto y segmentos completos', async () => {
  await mount('<app-route id="r" pattern="/:page"></app-route><app-route id="f" pattern="/foo"></app-route>');
  const r = byId<AppRoute>('r');
  r.route = route('/user/42/x');
  equal(`${r.active} ${JSON.stringify(r.data)} ${show(r.tail)}`, 'true {"page":"user"} /user|/42/x', 'encaja');
  r.route = route('/user');
  equal(`${r.active} ${show(r.tail)}`, 'true /user|', 'sin resto');
  r.route = route('');
  equal(r.active, false, 'vacía');
  const f = byId<AppRoute>('f');
  f.route = route('/foobar');
  equal(f.active, false, '/foobar no es /foo');
  f.route = route('/foo/bar', '/app');
  equal(`${f.active} ${show(f.tail)}`, 'true /app/foo|/bar', 'con prefijo');
  r.autoActivate = true;
  r.route = route('');
  equal(`${r.active} ${JSON.stringify(r.data)}`, 'true {"page":""}', 'auto-activate');
});

test('cambiar data cambia la ruta y suelta el resto; eventos', async () => {
  await mount('<app-route id="r" pattern="/:section/:id"></app-route>');
  const r = byId<AppRoute>('r');
  const routes = count(r, 'route-changed');
  const datas = count(r, 'data-changed');
  r.route = route('/fotos/3/grande');
  equal(`${routes()} ${datas()}`, '1 1', 'al llegar');
  r.data = { ...r.data, id: '4' };
  equal(`${show(r.route)} ${r.active} ${show(r.tail)} ${routes()}`, '|/fotos/4 true /fotos/4| 2', 'nueva ruta');
  r.data = { section: 'fotos', id: '4' };
  equal(routes(), 2, 'mismos valores: nada');
});

test('cadena con from: el resto pasa abajo y los cambios suben', async () => {
  await mount(`
    <app-route-converter id="c" path="/user/42/perfil"></app-route-converter>
    <app-route id="a" from="c" pattern="/user"></app-route>
    <app-route id="b" from="a" pattern="/:id"></app-route>`);
  const [c, a, b] = [byId<AppRouteConverterElement>('c'), byId<AppRoute>('a'), byId<AppRoute>('b')];
  equal(`${a.active} ${b.active} ${JSON.stringify(b.data)} ${show(b.tail)}`, 'true true {"id":"42"} /user/42|/perfil', 'abajo');
  b.data = { id: '7' };
  equal(`${c.path} ${show(a.route)} ${show(a.tail)}`, '/user/7 |/user/7 /user|/7', 'arriba');
  b.tail = { ...b.tail, path: '/fotos' };
  equal(c.path, '/user/7/fotos', 'resto de la última');
  c.path = '/otra';
  equal(`${a.active} ${c.route?.path}`, 'false /otra', 'deja de encajar');
});

test('parámetros de la consulta por toda la cadena', async () => {
  await mount(`
    <app-route-converter id="c" path="/a/b"></app-route-converter>
    <app-route id="a" from="c" pattern="/a"></app-route>
    <app-route id="b" from="a" pattern="/:x"></app-route>`);
  const [c, a, b] = [byId<AppRouteConverterElement>('c'), byId<AppRoute>('a'), byId<AppRoute>('b')];
  c.queryParams = { orden: 'nombre' };
  equal(`${JSON.stringify(a.queryParams)} ${JSON.stringify(b.queryParams)}`, '{"orden":"nombre"} {"orden":"nombre"}', 'bajan');
  b.queryParams = { orden: 'fecha', q: 'gato' };
  equal(`${JSON.stringify(c.queryParams)} ${JSON.stringify(a.queryParams)}`, '{"orden":"fecha","q":"gato"} {"orden":"fecha","q":"gato"}', 'suben');
});

test('app-location con use-hash-as-path, en las dos direcciones', async () => {
  const before = location.href;
  history.replaceState({}, '', '#/inicio');
  await mount(`
    <app-location id="l" use-hash-as-path dwell-time="-1"></app-location>
    <app-route id="r" from="l" pattern="/:pagina"></app-route>`);
  const [l, r] = [byId<AppLocation>('l'), byId<AppRoute>('r')];
  equal(`${l.path} ${JSON.stringify(r.data)}`, '/inicio {"pagina":"inicio"}', 'lee');
  location.hash = '#/ajustes/color';
  await wait(30);
  equal(`${JSON.stringify(r.data)} ${r.tail.path}`, '{"pagina":"ajustes"} /color', 'sigue el hash');
  r.data = { pagina: 'personas' };
  equal(location.hash, '#/personas', 'escribe');
  r.queryParams = { q: 'ana' };
  equal(location.search, '?q=ana', 'consulta');
  const link = document.createElement('a');
  link.href = '#/enlace';
  fixture.append(link);
  link.click();
  await wait(30);
  equal(JSON.stringify(r.data), '{"pagina":"enlace"}', 'enlace');
  fixture.innerHTML = '';
  history.replaceState({}, '', before);
});

test('for: páginas y pestañas siguen la ruta, y elegir cambia la ruta', async () => {
  await mount(`
    <app-route-converter id="c" path="/"></app-route-converter>
    <app-route id="r" from="c" pattern="/:pagina" for="tabs pages"></app-route>
    <paper-tabs id="tabs" attr-for-selected="name"><paper-tab name="uno">1</paper-tab><paper-tab name="dos">2</paper-tab></paper-tabs>
    <iron-pages id="pages" attr-for-selected="name" fallback-selection="uno"><div name="uno">1</div><div name="dos">2</div></iron-pages>`);
  await wait(20);
  const [c, r] = [byId<AppRouteConverterElement>('c'), byId<AppRoute>('r')];
  const tabs = byId<HTMLElement & { selected: unknown }>('tabs');
  const pages = byId<HTMLElement & { selected: unknown }>('pages');
  equal(`${c.path} ${tabs.selected} ${pages.selected}`, '/uno uno uno', 'vacía: la de reserva');
  c.path = '/dos';
  equal(`${tabs.selected} ${pages.selected}`, 'dos dos', 'sigue la ruta');
  (fixture.querySelector('paper-tab[name=uno]') as HTMLElement).click();
  equal(`${c.path} ${pages.selected} ${JSON.stringify(r.data)}`, '/uno uno {"pagina":"uno"}', 'elegir cambia la ruta');
  c.path = '/nada';
  equal(`${c.path} ${tabs.selected ?? '-'} ${pages.selected}`, '/nada nada uno', 'desconocida: la dirección se queda');
});

test('for con la ruta inactiva: sin selección; elegir la activa', async () => {
  await mount(`
    <app-route-converter id="c" path="/personas"></app-route-converter>
    <app-route id="a" from="c" pattern="/personas"></app-route>
    <app-route id="b" from="a" pattern="/:nombre" for="lista"></app-route>
    <paper-listbox id="lista" attr-for-selected="name"><paper-item name="ana">Ana</paper-item><paper-item name="beto">Beto</paper-item></paper-listbox>`);
  await wait(20);
  const [c, b] = [byId<AppRouteConverterElement>('c'), byId<AppRoute>('b')];
  const lista = byId<HTMLElement & { selected: unknown }>('lista');
  c.path = '/personas/ana';
  equal(`${b.active} ${lista.selected}`, 'true ana', 'activa');
  c.path = '/personas';
  equal(`${b.active} ${lista.selected}`, 'false undefined', 'inactiva: sin selección');
  (fixture.querySelector('paper-item[name=beto]') as HTMLElement).click();
  equal(`${c.path} ${b.active} ${lista.selected}`, '/personas/beto true beto', 'elegir la activa');
});

test('app-route-converter: ruta y dirección', async () => {
  await mount('<app-route-converter id="c"></app-route-converter>');
  const c = byId<AppRouteConverterElement>('c');
  const changes = count(c, 'route-changed');
  c.path = '/a/b';
  equal(`${show(c.route)} ${changes()}`, '|/a/b 1', 'de la dirección');
  c.route = route('/c', '/x', { k: 'v' });
  equal(`${c.path} ${JSON.stringify(c.queryParams)} ${changes()}`, '/x/c {"k":"v"} 2', 'de la ruta');
});

await run();
