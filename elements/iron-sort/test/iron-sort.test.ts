/** Pruebas de `iron-sort` en navegador. Se abren con `test/index.html`. */
import '../iron-sort.js';
import type { IronSort } from '../iron-sort.js';
import '../../iron-filter/iron-filter.js';
import type { IronFilter } from '../../iron-filter/iron-filter.js';
import '../../iron-list/iron-list.js';
import '../../paper-item/paper-item.js';
import '../../paper-listbox/paper-listbox.js';
import type { PaperListbox } from '../../paper-listbox/paper-listbox.js';
import '../../paper-toggle-button/paper-toggle-button.js';
import { count, equal, fixture, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

type Persona = { nombre: string; edad: number | null; ciudad: string };
const PERSONAS: Persona[] = [
  { nombre: 'Carla', edad: 52, ciudad: 'Lima' },
  { nombre: 'ana', edad: 34, ciudad: 'Cusco' },
  { nombre: 'Bruno', edad: null, ciudad: 'Lima' },
  { nombre: 'Ángel', edad: 17, ciudad: 'Piura' },
];
const names = (list: readonly unknown[]) => (list as Persona[]).map((one) => one.nombre).join(',');
const texts = (list: Element) => [...list.querySelectorAll('paper-item')].map((row) => row.textContent!.trim()).join(',');
const tick = async (element: IronSort) => {
  await settle(element);
  await wait(0);
};

const mountSort = async (attributes: string, extra = '') => {
  const sort = await mountElement<IronSort>('iron-sort', `<iron-sort ${attributes}></iron-sort>${extra}`);
  await wait(0);
  return sort;
};

test('con datos: by, reverse, nulls y aviso', async () => {
  const sort = await mountSort('by="-edad" locale="es"');
  const changes = count(sort, 'sorted-changed');
  sort.items = PERSONAS;
  await tick(sort);
  equal(names(sort.sorted), 'Carla,ana,Ángel,Bruno', 'edad descendente, sin edad al final');
  equal(changes(), 1, 'un aviso');
  sort.by = 'nombre';
  await tick(sort);
  equal(names(sort.sorted), 'ana,Ángel,Bruno,Carla', 'alfabético, acentos junto a su letra');
  sort.reverse = true;
  await tick(sort);
  equal(names(sort.sorted), 'Carla,Bruno,Ángel,ana', 'invertido');
  sort.reverse = false;
  sort.setAttribute('nulls', 'first');
  sort.by = 'edad';
  await tick(sort);
  equal(names(sort.sorted), 'Bruno,Ángel,ana,Carla', 'nulls first');
  sort.by = 'ciudad:[Piura|Lima], -edad';
  await tick(sort);
  equal(names(sort.sorted), 'Ángel,Bruno,Carla,ana', 'prioridad y luego edad');
  equal(names(PERSONAS), 'Carla,ana,Bruno,Ángel', 'no toca los datos');
  equal(getComputedStyle(sort).display, 'none', 'invisible');
});

test('un tipo desconocido avisa y deja el orden como estaba', async () => {
  const sort = await mountSort('by="nombre"');
  sort.items = PERSONAS;
  await tick(sort);
  const errors = count(sort, 'iron-sort-error');
  sort.by = 'nombre:nada';
  await tick(sort);
  equal(`${names(sort.sorted)} ${errors()} ${sort.error !== null}`, 'ana,Ángel,Bruno,Carla 1 true', 'error');
});

test('encadenado: iron-filter → iron-sort → iron-list, y al revés', async () => {
  const sort = await mountSort(
    'id="ordenado" from="filtro" by="-edad" for="lista"',
    '<iron-filter id="filtro" where=\'{"ciudad": "Lima"}\'></iron-filter><iron-list id="lista"></iron-list><iron-filter id="despues" from="ordenado" query="a"></iron-filter>',
  );
  const filter = fixture.querySelector('#filtro') as IronFilter;
  filter.items = PERSONAS;
  await settle(filter);
  await until(() => sort.sorted.length === 2, 'ordenado');
  const list = fixture.querySelector('iron-list') as HTMLElement & { items: unknown[] };
  equal(names(list.items), 'Carla,Bruno', 'filtrado y ordenado en la lista');
  const after = fixture.querySelector('#despues') as IronFilter;
  await until(() => after.filtered.length === 2, 'filtro después del orden');
  equal(names(after.filtered), 'Carla,Bruno', 'el filtro toma sorted');
});

const ROWS = `
  <paper-toggle-button id="al-reves"></paper-toggle-button>
  <paper-listbox id="criterio" attr-for-selected="value" selected="text">
    <paper-item value="text">Nombre</paper-item>
    <paper-item value="-precio:number">Precio</paper-item>
  </paper-listbox>
  <paper-listbox id="lista" selected="0">
    <paper-item precio="30">Pera</paper-item>
    <paper-item precio="5">manzana</paper-item>
    <paper-tooltip>Ayuda</paper-tooltip>
    <paper-item precio="100">Uva</paper-item>
    <paper-item precio="9">ciruela</paper-item>
  </paper-listbox>`;

test('filas: las mueve, deja quietas las piezas aparte y sigue eligiendo la misma', async () => {
  const sort = await mountSort('for="lista" by="text"', ROWS);
  const list = fixture.querySelector('#lista') as PaperListbox;
  await settle(list);
  await tick(sort);
  equal(texts(list), 'ciruela,manzana,Pera,Uva', 'alfabético');
  equal(list.children[2]!.localName, 'paper-tooltip', 'el aviso sigue en su sitio');
  await until(() => list.selectedItem?.textContent === 'Pera', 'la misma fila elegida');
  equal(list.selected, 2, 'con su nuevo índice');
  sort.by = '-precio:number';
  await tick(sort);
  equal(texts(list), 'Uva,Pera,ciruela,manzana', 'por atributo, numérico');
  sort.by = '';
  await tick(sort);
  equal(texts(list), 'Pera,manzana,Uva,ciruela', 'sin criterio, como estaban');
  await until(() => list.selectedItem?.textContent === 'Pera', 'sigue la misma');
  const added = document.createElement('paper-item');
  added.textContent = 'Albaricoque';
  sort.by = 'text';
  list.append(added);
  await until(() => list.firstElementChild === added, 'una fila nueva también se ordena');
});

test('filas: by-from y reverse-from, sin script', async () => {
  const sort = await mountSort('for="lista" by-from="criterio" reverse-from="al-reves"', ROWS);
  const list = fixture.querySelector('#lista') as PaperListbox;
  const criterio = fixture.querySelector('#criterio') as PaperListbox;
  const toggle = fixture.querySelector('paper-toggle-button') as HTMLElement & { checked: boolean };
  await settle(criterio);
  await tick(sort);
  equal(`${sort.by} ${texts(list)}`, 'text ciruela,manzana,Pera,Uva', 'el criterio elegido');
  criterio.selected = '-precio:number';
  await until(() => texts(list) === 'Uva,Pera,ciruela,manzana', 'otro criterio');
  toggle.click();
  await until(() => texts(list) === 'manzana,ciruela,Pera,Uva', 'al revés');
  equal(toggle.checked, true, 'interruptor');
});

test('sin for, o con un for que no existe, no falla', async () => {
  const errors: string[] = [];
  const onError = (event: ErrorEvent) => errors.push(event.message);
  window.addEventListener('error', onError);
  fixture.innerHTML = '<iron-sort by="text"></iron-sort><iron-sort for="no-existe" by="text"></iron-sort>';
  await wait(50);
  window.removeEventListener('error', onError);
  const sorts = [...fixture.querySelectorAll('iron-sort')] as Array<HTMLElement & { sorted: unknown[] }>;
  equal(`${errors.length} ${sorts.map((one) => one.sorted.length).join()}`, '0 0,0', 'sin errores; nada ordenado');
});

test('from: la fuente puede llegar después, o cambiarse por otra', async () => {
  fixture.innerHTML = '<iron-sort by="n" from="fuente"></iron-sort>';
  const sort = fixture.querySelector('iron-sort')!;
  await settle(sort);
  const make = (items: unknown[]) => Object.assign(document.createElement('iron-list'), { id: 'fuente', items });
  const one = make([{ n: 2 }, { n: 1 }]);
  fixture.append(one);
  await until(() => JSON.stringify(sort.sorted) === '[{"n":1},{"n":2}]', 'la que llegó después');
  one.replaceWith(make([{ n: 4 }, { n: 3 }]));
  await until(() => JSON.stringify(sort.sorted) === '[{"n":3},{"n":4}]', 'la que la cambió');
});

test('for: la lista puede llegar después', async () => {
  fixture.innerHTML = '<iron-sort by="n" for="lista"></iron-sort>';
  const sort = fixture.querySelector('iron-sort')!;
  sort.items = [{ n: 2 }, { n: 1 }];
  await settle(sort);
  const list = Object.assign(document.createElement('iron-list'), { id: 'lista' });
  fixture.append(list);
  await until(() => JSON.stringify(list.items) === '[{"n":1},{"n":2}]', 'recibe los datos');
});

run();
