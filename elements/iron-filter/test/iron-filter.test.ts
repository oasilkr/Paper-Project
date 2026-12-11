/** Pruebas de `iron-filter` en navegador. Se abren con `test/index.html`. */
import '../iron-filter.js';
import type { IronFilter } from '../iron-filter.js';
import '../../paper-input/paper-input.js';
import type { PaperInput } from '../../paper-input/paper-input.js';
import '../../paper-item/paper-item.js';
import '../../paper-listbox/paper-listbox.js';
import '../../paper-divider/paper-divider.js';
import type { PaperListbox } from '../../paper-listbox/paper-listbox.js';
import '../../iron-list/iron-list.js';
import { count, equal, fixture, key, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

type Persona = {
  nombre: string;
  edad: number;
  alta: string;
  activo: boolean;
  dirección: { ciudad: string; calle?: string };
  etiquetas: string[];
  pedidos: { total: number; estado: string }[];
};

const PERSONAS: Persona[] = [
  { nombre: 'Ana Pérez', edad: 34, alta: '2021-03-10', activo: true, dirección: { ciudad: 'Lima' }, etiquetas: ['vip', 'norte'], pedidos: [{ total: 120, estado: 'pagado' }, { total: 40, estado: 'pendiente' }] },
  { nombre: 'Bruno Díaz', edad: 17, alta: '2023-07-01', activo: false, dirección: { ciudad: 'Cusco', calle: 'Sol' }, etiquetas: [], pedidos: [] },
  { nombre: 'Carla Ñúñez', edad: 52, alta: '2019-11-23', activo: true, dirección: { ciudad: 'Lima' }, etiquetas: ['norte'], pedidos: [{ total: 300, estado: 'pagado' }] },
  { nombre: 'Daniel Ruiz', edad: 25, alta: '2024-01-15', activo: true, dirección: { ciudad: 'Arequipa' }, etiquetas: ['vip'], pedidos: [{ total: 15, estado: 'cancelado' }] },
];

const names = (list: readonly unknown[]) => (list as Persona[]).map((one) => one.nombre.split(' ')[0]).join(',');

/* ---------- Elemento ---------- */

const mountFilter = async (attributes: string, extra = '') => {
  const filter = await mountElement<IronFilter>('iron-filter', `<iron-filter ${attributes}></iron-filter>${extra}`);
  await wait(0);
  return filter;
};

test('con datos: query, where, sort, limit y avisos', async () => {
  const filter = await mountFilter('query="lima" sort="-edad"');
  const changes = count(filter, 'filtered-changed');
  filter.items = PERSONAS;
  await settle(filter);
  await wait(0);
  equal(names(filter.filtered), 'Carla,Ana', 'ordenado');
  equal(`${filter.count} ${changes()}`, '2 1', 'un aviso');
  filter.setAttribute('where', '{"etiquetas": "vip"}');
  await settle(filter);
  await wait(0);
  equal(names(filter.filtered), 'Ana', 'query y where a la vez');
  filter.query = '';
  filter.limit = 1;
  await settle(filter);
  await wait(0);
  equal(names(filter.filtered), 'Ana', 'límite tras ordenar');
  filter.query = 'nadie';
  await settle(filter);
  await wait(0);
  equal(`${filter.count} ${filter.hasAttribute('empty')}`, '0 true', 'vacío');
  equal(getComputedStyle(filter).display, 'none', 'invisible');
});

test('una consulta mal escrita no vacía la lista y avisa', async () => {
  const filter = await mountFilter('');
  filter.items = PERSONAS;
  await settle(filter);
  await wait(0);
  const errors = count(filter, 'iron-filter-error');
  filter.setAttribute('where', '{"edad": {"$gt": ');
  await settle(filter);
  await wait(0);
  equal(`${filter.count} ${errors()} ${filter.error !== null}`, '4 1 true', 'JSON roto');
  filter.where = { edad: { $gt: 30 } };
  await settle(filter);
  await wait(0);
  equal(`${filter.count} ${filter.error}`, '2 null', 'corregida');
});

test('for: pone el resultado en un iron-list', async () => {
  const filter = await mountFilter('for="lista" where=\'{"activo": true}\'', '<iron-list id="lista"></iron-list>');
  filter.items = PERSONAS;
  await settle(filter);
  await wait(0);
  const list = fixture.querySelector('iron-list') as HTMLElement & { items: unknown[] };
  equal(names(list.items), 'Ana,Carla,Daniel', 'items de la lista');
});

test('from: toma los datos de otra pieza y sigue sus cambios', async () => {
  const filter = await mountFilter('from="origen" from-property="data" query="cusco"', '<div id="origen"></div>');
  const source = fixture.querySelector('#origen') as HTMLElement & { data?: unknown };
  source.data = PERSONAS;
  source.dispatchEvent(new CustomEvent('data-changed', { detail: { value: PERSONAS } }));
  await wait(0);
  equal(names(filter.filtered), 'Bruno', 'filtrado');
  source.data = PERSONAS.slice(0, 1);
  source.dispatchEvent(new CustomEvent('data-changed', { detail: { value: source.data } }));
  await wait(0);
  equal(filter.count, 0, 'otros datos');
});

const ROWS = `
  <paper-input id="buscar" label="Buscar"></paper-input>
  <paper-listbox id="lista">
    <paper-item>Manzana</paper-item>
    <paper-item>Mandarina</paper-item>
    <paper-item>Pera</paper-item>
    <paper-item hidden>Mango oculto</paper-item>
  </paper-listbox>`;

test('filas: oculta las que no cumplen; las flechas las saltan', async () => {
  const filter = await mountFilter('for="lista" query="man"', ROWS);
  const list = fixture.querySelector('paper-listbox') as PaperListbox;
  await settle(list);
  await wait(0);
  const rows = [...list.querySelectorAll('paper-item')];
  equal(rows.map((row) => Number(row.hidden)).join(''), '0011', 'ocultas');
  equal(`${filter.count} ${names(filter.filtered.map((row) => ({ nombre: (row as Element).textContent!.trim() })))}`, '2 Manzana,Mandarina', 'filtered son las filas');
  list.focus();
  await settle(list);
  key(list, 'keydown', 'ArrowDown');
  key(list, 'keydown', 'ArrowDown');
  await settle(list);
  equal(list.focusedItem?.textContent?.trim(), 'Manzana', 'vuelve a la primera sin pasar por las ocultas');
  filter.query = '';
  await settle(filter);
  await wait(0);
  equal(rows.map((row) => Number(row.hidden)).join(''), '0001', 'la que ya estaba oculta sigue oculta');
  filter.query = 'pera';
  await settle(filter);
  await wait(0);
  filter.remove();
  equal(rows.map((row) => Number(row.hidden)).join(''), '0001', 'al quitar el filtro vuelven');
});

test('filas con divisores: no cuentan; solo se ven entre dos filas visibles', async () => {
  const filter = await mountFilter(
    'for="lista"',
    `<paper-listbox id="lista"><paper-divider></paper-divider><paper-item>Uva</paper-item><paper-divider></paper-divider><paper-item>Pera</paper-item>
      <paper-divider></paper-divider><paper-divider></paper-divider><paper-item>Piña</paper-item><paper-divider></paper-divider></paper-listbox>`,
  );
  const list = fixture.querySelector('paper-listbox')!;
  const shape = () => [...list.children].map((one) => (one.localName === 'paper-divider' ? '-' : one.textContent![0]) + (one.hasAttribute('hidden') ? '.' : '')).join('');
  const query = async (text: string) => {
    filter.query = text;
    await settle(filter);
    await wait(0);
  };
  await query('');
  equal(`${shape()} ${filter.count}`, '-U-P--P- 3', 'sin búsqueda, todo; tres filas');
  await query('p');
  equal(`${shape()} ${filter.count}`, '-.U.-.P--.P-. 2', 'uno entre Pera y Piña; ni sueltos ni dobles');
  await query('uva');
  equal(shape(), '-.U-.P.-.-.P.-.', 'una fila, ninguno');
  await query('');
  equal(shape(), '-U-P--P-', 'vuelven todos');
});

test('filas: query-from sigue lo que se escribe, con debounce', async () => {
  const filter = await mountFilter('for="lista" query-from="buscar" debounce="30"', ROWS);
  const input = fixture.querySelector('paper-input') as PaperInput;
  await settle(input);
  const rows = [...fixture.querySelectorAll('paper-item')];
  input.value = 'pe';
  input.dispatchEvent(new Event('input'));
  await settle(filter);
  await wait(0);
  equal(rows.map((row) => Number(row.hidden)).join(''), '0001', 'aún espera');
  await until(() => rows[0]!.hidden, 'filtrado tras la espera');
  equal(rows.map((row) => Number(row.hidden)).join(''), '1101', 'solo Pera');
  const added = document.createElement('paper-item');
  added.textContent = 'Kiwi';
  fixture.querySelector('paper-listbox')!.append(added);
  await until(() => added.hidden, 'una fila nueva también se filtra');
  rows[2]!.textContent = 'Uva';
  await until(() => rows[2]!.hidden, 'texto cambiado');
});

test('Escape en el buscador borra la búsqueda; vacío, deja pasar Escape', async () => {
  const filter = await mountFilter('for="lista" query-from="buscar"', ROWS);
  const input = fixture.querySelector('paper-input') as PaperInput;
  await settle(input);
  const rows = [...fixture.querySelectorAll('paper-item')];
  input.value = 'pera';
  input.dispatchEvent(new Event('input'));
  await until(() => rows[0]!.hidden, 'filtrado');
  const outside = count(fixture, 'keydown');
  key(input.nativeInput!, 'keydown', 'Escape');
  await settle(filter);
  await wait(0);
  equal(`[${input.value}] [${filter.query}] ${outside()}`, '[] [] 0', 'borrado, sin salir del buscador');
  equal(rows.map((row) => Number(row.hidden)).join(''), '0001', 'todas a la vista');
  const second = key(input.nativeInput!, 'keydown', 'Escape');
  equal(`${outside()} ${second.defaultPrevented}`, '1 false', 'vacío: Escape sigue');
  filter.noEscape = true;
  input.value = 'pera';
  input.dispatchEvent(new Event('input'));
  await until(() => rows[0]!.hidden, 'otra vez');
  key(input.nativeInput!, 'keydown', 'Escape');
  equal(input.value, 'pera', 'no-escape');
});

run();
