/** Pruebas de `iron-filter` en navegador. Se abren con `test/index.html`. */
import '../iron-filter.js';
import type { IronFilter } from '../iron-filter.js';
import { filterItems, parseWhereFrom, whereFromCondition, type WhereFromClause } from '../iron-filter.js';
import '../../paper-checkbox/paper-checkbox.js';
import type { PaperCheckbox } from '../../paper-checkbox/paper-checkbox.js';
import '../../paper-date-picker/paper-date-picker.js';
import type { PaperDatePicker } from '../../paper-date-picker/paper-date-picker.js';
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

test('where-from: cada cláusula según el valor de su control', async () => {
  const clauses = parseWhereFrom('vence>=desde, vence <= hasta, estado=estados, nombre:buscar, mal escrito');
  equal(clauses.map((one) => `${one.path}${one.operator}${one.id}`).join(' '), 'vence>=desde vence<=hasta estado=estados nombre:buscar', 'se leen; lo que no se entiende se descarta');
  const on = (value: unknown, operator: WhereFromClause['operator'] = '=') => whereFromCondition({ path: 'vence', operator, id: 'x' }, value);
  equal(['', '  ', null, undefined, false, [], Number.NaN].map((value) => on(value)).every((one) => one === null), true, 'vacío, sin elección o sin marcar: no filtra');
  const whole = on('2026-12-16') as { vence: { $between: Date[] } };
  const [start, end] = whole.vence.$between;
  equal(`${start!.getDate()} ${start!.getHours()}:${start!.getMinutes()} ${end!.getDate()} ${end!.getHours()}:${end!.getMinutes()}`, '16 0:0 16 23:59', 'un día entero, aquí');
  const data = [{ vence: '2026-12-15T23:59:00' }, { vence: '2026-12-16T23:59:00' }, { vence: '2026-12-16' }, { vence: '2026-12-17T00:00:00' }, { vence: null }];
  const pick = (condition: Record<string, unknown> | null) =>
    filterItems(data, condition).map((one) => one.vence?.slice(5, 10) ?? '—').join(',');
  equal(pick(on('2026-12-16', '<=')), '12-15,12-16,12-16', 'hasta el 16 incluye su noche');
  equal(pick(on('2026-12-16', '>=')), '12-16,12-16,12-17', 'desde el 16, también la fecha sin hora');
  equal(pick(on('2026-12-16')), '12-16,12-16', 'ese día');
  equal(pick(on('2026-12-16', '>')), '12-17', 'después del 16');
  equal(pick(on('2026-12-16', '<')), '12-15', 'antes del 16');
  equal(pick(on('2026-12-16', '!=')), '12-15,12-17,—', 'otro día');
  equal(pick(on('2026-12-16/2026-12-17')), '12-16,12-16,12-17', 'un intervalo de paper-date-picker-range');
  equal(JSON.stringify(on(['a', 'b'])), '{"vence":{"$in":["a","b"]}}', 'una elección múltiple: cualquiera');
  equal(JSON.stringify(on(['a'], '!=')), '{"vence":{"$nin":["a"]}}', 'ninguno de ellos');
  equal(JSON.stringify(on(' ana ', ':')), '{"vence":{"$contains":"ana"}}', 'contiene, sin espacios de sobra');
  equal(JSON.stringify(on(true)), '{"vence":{"$eq":true}}', 'una casilla marcada');
});

test('where-from: fechas, lista, casilla y campo filtran sin script', async () => {
  const filter = await mountFilter(
    'where-from="alta>=desde, alta<=hasta, dirección.ciudad=ciudad, activo=activos, edad>=edad"',
    `<paper-date-picker id="desde"></paper-date-picker>
     <paper-date-picker id="hasta"></paper-date-picker>
     <paper-listbox id="ciudad" attr-for-selected="value">
       <paper-item value="">Todas</paper-item><paper-item value="Lima">Lima</paper-item><paper-item value="Cusco">Cusco</paper-item>
     </paper-listbox>
     <paper-checkbox id="activos">Solo activos</paper-checkbox>
     <paper-input id="edad"></paper-input>`,
  );
  filter.items = PERSONAS;
  const shows = (expected: string, label: string) => until(() => names(filter.filtered) === expected, `${label}: ${names(filter.filtered)}`);
  await shows('Ana,Bruno,Carla,Daniel', 'controles vacíos');
  const desde = fixture.querySelector<PaperDatePicker>('#desde')!;
  const hasta = fixture.querySelector<PaperDatePicker>('#hasta')!;
  const ciudad = fixture.querySelector<PaperListbox>('#ciudad')!;
  const activos = fixture.querySelector<PaperCheckbox>('#activos')!;
  const edad = fixture.querySelector<PaperInput>('#edad')!;
  desde.value = '2021-03-10';
  await shows('Ana,Bruno,Daniel', 'desde el día de alta de Ana, incluido');
  hasta.value = '2023-07-01';
  await shows('Ana,Bruno', 'hasta el de Bruno, incluido');
  ciudad.selected = 'Lima';
  await shows('Ana', 'Lima');
  ciudad.selected = '';
  await shows('Ana,Bruno', '«Todas» no filtra');
  activos.checked = true;
  await shows('Ana', 'solo activos');
  activos.checked = false;
  await shows('Ana,Bruno', 'casilla sin marcar no filtra');
  edad.value = '18';
  edad.dispatchEvent(new Event('input'));
  await shows('Ana', 'edad escrita, comparada como número');
  filter.where = '{"nombre": {"$contains": "Bruno"}}';
  await shows('', 'junto con where');
  filter.where = null;
  filter.whereFrom = 'activo=activos';
  await shows('Ana,Bruno,Carla,Daniel', 'cambiar where-from suelta los otros controles');
});

test('where-from: una casilla filtra filas por un atributo con valor, o sin él', async () => {
  const filter = await mountFilter(
    'for="envios" where-from="urgente=urgentes"',
    `<paper-checkbox id="urgentes">Solo urgentes</paper-checkbox>
     <paper-listbox id="envios"><paper-item urgente="true">Uno</paper-item><paper-item urgente="false">Dos</paper-item><paper-item urgente>Tres</paper-item><paper-item>Cuatro</paper-item></paper-listbox>`,
  );
  await until(() => filter.count === 4, 'todas');
  fixture.querySelector<PaperCheckbox>('#urgentes')!.checked = true;
  await until(() => filter.count < 4, 'filtra');
  equal((filter.filtered as Element[]).map((one) => one.textContent).join(), 'Uno,Tres', 'las urgentes');
  filter.query = 'urgente=false';
  fixture.querySelector<PaperCheckbox>('#urgentes')!.checked = false;
  await until(() => (filter.filtered as Element[]).map((one) => one.textContent).join() === 'Dos', 'y escrito');
});

test('for y query-from: pueden llegar después', async () => {
  fixture.innerHTML = '<iron-filter for="filas" query-from="busca"></iron-filter>';
  const filter = fixture.querySelector('iron-filter')!;
  await settle(filter);
  fixture.insertAdjacentHTML('beforeend', '<input id="busca" value="lima"><div id="filas"><p>Lima</p><p>Quito</p></div>');
  const [lima, quito] = fixture.querySelectorAll('p');
  await until(() => quito!.hidden && !lima!.hidden, 'filtra lo que llegó después');
  fixture.innerHTML = '<iron-filter for="filas" query="lima"></iron-filter>';
  await settle(fixture.querySelector('iron-filter')!);
  fixture.insertAdjacentHTML('beforeend', '<div id="filas"><p>Lima</p><p>Quito</p></div>');
  await until(() => fixture.querySelectorAll('p')[1]!.hidden, 'solo las filas, después');
});

run();
