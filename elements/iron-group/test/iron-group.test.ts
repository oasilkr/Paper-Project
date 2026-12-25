/** Pruebas de `iron-group` en navegador. Se abren con `test/index.html`. */
import '../iron-group.js';
import type { IronGroup, Group } from '../iron-group.js';
import '../../iron-filter/iron-filter.js';
import type { IronFilter } from '../../iron-filter/iron-filter.js';
import '../../iron-sort/iron-sort.js';
import type { IronSort } from '../../iron-sort/iron-sort.js';
import '../../iron-list/iron-list.js';
import '../../paper-item/paper-item.js';
import '../../paper-tabs/paper-tabs.js';
import { count, equal, fixture, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

type V = { región: string; canal: string; importe: number; fecha: string };
const VENTAS: V[] = [
  { región: 'Norte', canal: 'web', importe: 120, fecha: '2024-01-10' },
  { región: 'Sur', canal: 'tienda', importe: 80, fecha: '2024-01-22' },
  { región: 'Norte', canal: 'tienda', importe: 40, fecha: '2024-02-05' },
  { región: 'Sur', canal: 'web', importe: 200, fecha: '2024-02-14' },
  { región: 'Norte', canal: 'web', importe: 60, fecha: '2024-03-01' },
];
const labels = (groups: readonly unknown[]) => (groups as Group[]).map((g) => `${g.label}:${g.count}`).join(' ');
const mount = async (attributes: string, extra = '') => {
  const group = await mountElement<IronGroup>('iron-group', `<iron-group ${attributes}></iron-group>${extra}`);
  await wait(0);
  return group;
};
const tick = async (element: HTMLElement) => {
  await settle(element as IronGroup);
  await wait(0);
};

test('con datos: by, aggregate, sort, totals y avisos', async () => {
  const group = await mount('by="región" aggregate="total: sum(importe), media: avg(importe)" precision="1"');
  const changes = count(group, 'groups-changed');
  const totals = count(group, 'totals-changed');
  group.items = VENTAS;
  await tick(group);
  equal(labels(group.groups), 'Norte:3 Sur:2', 'grupos');
  equal(JSON.stringify((group.groups as Group[]).map((g) => [g.total, g.media])), '[[220,73.3],[280,140]]', 'cálculos');
  equal(JSON.stringify(group.totals), JSON.stringify({ count: 5, total: 500, media: 100 }), 'totales');
  equal(`${changes()} ${totals()}`, '1 1', 'un aviso de cada');
  group.sort = '-total';
  await tick(group);
  equal(labels(group.groups), 'Sur:2 Norte:3', 'por total');
  equal(totals(), 1, 'los totales no cambian: sin aviso');
  group.by = 'fecha:month > canal';
  group.sort = 'key';
  await tick(group);
  equal(labels(group.groups), '2024-01:2 2024-02:2 2024-03:1', 'por mes');
  equal(labels((group.groups[0] as Group).groups!), 'tienda:1 web:1', 'y canal dentro, también por clave');
  equal(getComputedStyle(group).display, 'none', 'invisible');
});

test('flat: los niveles en una lista, con o sin elementos', async () => {
  const group = await mount('by="región > canal" flat');
  group.items = VENTAS;
  await tick(group);
  equal((group.groups as Array<{ label: string; level: number }>).map((r) => `${r.level}${r.label}`).join(' '), '0Norte 1web 1tienda 0Sur 1tienda 1web', 'grupos');
  group.flat = 'items';
  await tick(group);
  equal(group.groups.length, 6 + 5, 'grupos y elementos');
  equal((group.groups as Array<{ isItem: boolean }>).filter((r) => r.isItem).length, 5, 'elementos marcados');
});

test('un error avisa y deja el resultado', async () => {
  const group = await mount('by="región"');
  group.items = VENTAS;
  await tick(group);
  const errors = count(group, 'iron-group-error');
  group.aggregate = 'x: nada(importe)';
  await tick(group);
  equal(`${labels(group.groups)} ${errors()} ${group.error !== null}`, 'Norte:3 Sur:2 1 true', 'error');
});

test('encadenado: iron-filter → iron-group → iron-sort → iron-list', async () => {
  await mount(
    'id="grupos" from="filtro" by="región" aggregate="total: sum(importe)"',
    `<iron-filter id="filtro" where='{"canal": "web"}'></iron-filter>
     <iron-sort id="orden" from="grupos" by="-total" for="lista"></iron-sort>
     <iron-list id="lista"><template><paper-item>[[item.label]] [[item.total]]</paper-item></template></iron-list>`,
  );
  const filter = fixture.querySelector('#filtro') as IronFilter;
  filter.items = VENTAS;
  await settle(filter);
  const sort = fixture.querySelector('#orden') as IronSort;
  await until(() => sort.sorted.length === 2, 'ordenado');
  equal(labels(sort.sorted), 'Sur:1 Norte:2', 'web: Sur 200, Norte 180');
  const list = fixture.querySelector('iron-list') as HTMLElement;
  await until(() => list.querySelector('paper-item')?.textContent === 'Sur 200', 'en la lista');
});

test('by-from: la clave la elige un control, sin script', async () => {
  const group = await mount(
    'by-from="clave" for="lista"',
    `<paper-tabs id="clave" attr-for-selected="value" selected="región"><paper-tab value="región">Región</paper-tab><paper-tab value="canal">Canal</paper-tab></paper-tabs>
     <iron-list id="lista"><template><paper-item>[[item.label]]</paper-item></template></iron-list>`,
  );
  group.items = VENTAS;
  await tick(group);
  equal(labels(group.groups), 'Norte:3 Sur:2', 'región');
  (fixture.querySelector('#clave') as HTMLElement & { selected: string }).selected = 'canal';
  await until(() => labels(group.groups) === 'web:3 tienda:2', 'canal');
  const list = fixture.querySelector('iron-list') as HTMLElement & { items: unknown[] };
  equal(list.items, group.groups, 'la lista recibe los grupos');
});

test('for: la lista puede llegar después', async () => {
  fixture.innerHTML = '<iron-group by="c" for="lista"></iron-group>';
  const group = fixture.querySelector('iron-group')!;
  group.items = [{ c: 'a' }, { c: 'b' }, { c: 'a' }];
  await settle(group);
  const list = Object.assign(document.createElement('iron-list'), { id: 'lista' });
  fixture.append(list);
  await until(() => list.items?.length === 2, 'recibe los grupos');
});

run();
