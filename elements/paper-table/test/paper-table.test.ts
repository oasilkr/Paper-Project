/** Pruebas de `paper-table` en navegador. Se abren con `test/index.html`. */
import '../paper-table.js';
import type { PaperTable } from '../paper-table.js';
import type { PaperRow } from '../paper-row.js';
import type { PaperCell } from '../paper-cell.js';
import { formatCellValue, isNumericCellFormat, parseCellNumber, toCellDate } from '../paper-table-format.js';
import '../../iron-ajax/iron-ajax.js';
import type { IronAjax } from '../../iron-ajax/iron-ajax.js';
import '../../iron-filter/iron-filter.js';
import type { IronFilter } from '../../iron-filter/iron-filter.js';
import '../../iron-sort/iron-sort.js';
import type { IronSort } from '../../iron-sort/iron-sort.js';
import '../../paper-item/paper-item.js';
import '../../paper-listbox/paper-listbox.js';
import type { PaperListbox } from '../../paper-listbox/paper-listbox.js';
import '../../paper-tabs/paper-tabs.js';
import '../../paper-tabs/paper-tab.js';
import type { PaperTabs } from '../../paper-tabs/paper-tabs.js';
import '../../paper-progress/paper-progress.js';
import '../../paper-button/paper-button.js';
import { count, equal, fixture, key, run, settle, test, until, wait } from '../../test-support/harness.js';

interface Dato {
  id: number;
  codigo: string;
  cliente: string;
  cedula: string;
  vence: string | null;
  saldo: number;
  estado: string;
}

const DATA: Dato[] = [
  { id: 1, codigo: '2391', cliente: 'Ana', cedula: '1-1', vence: '2026-12-16T23:59', saldo: 25000, estado: 'Pendiente' },
  { id: 2, codigo: '2390', cliente: 'Carlos', cedula: '2-2', vence: null, saldo: 150000.5, estado: 'Pagado' },
  { id: 3, codigo: '2389', cliente: 'Bea', cedula: '3-3', vence: '2027-01-09T08:00', saldo: 0, estado: 'Vencido' },
];

const copy = () => DATA.map((one) => ({ ...one }));
const space = (text: string) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();

/** Espera a que la tabla y sus filas terminen de dibujarse. */
async function refresh(table: PaperTable): Promise<void> {
  await wait(0);
  await settle(table);
  await Promise.all(table.rows.map((row) => settle(row)));
}

async function mount(markup: string, items?: unknown[]): Promise<PaperTable> {
  fixture.innerHTML = markup;
  const table = fixture.querySelector('paper-table')!;
  if (items) table.items = items;
  await refresh(table);
  return table;
}

const headers = (table: PaperTable) => [...table.shadowRoot!.querySelectorAll('.th:not(.select)')].map((th) => space(th.textContent ?? '')).join('|');
const cellText = (cell: Element) => space((cell as HTMLElement).innerText || cell.textContent || '');
const rowsText = (table: PaperTable, column = 0) => table.visibleRows.map((row) => cellText(row.cells[column]!)).join(',');
const sortButton = (table: PaperTable, label: string) =>
  [...table.shadowRoot!.querySelectorAll<HTMLButtonElement>('button.sort')].find((button) => space(button.textContent ?? '') === label)!;
const rowCheckbox = (row: PaperRow) => row.shadowRoot!.querySelector<HTMLElement & { checked: boolean }>('[part=checkbox]')!;
const selectAll = (table: PaperTable) => table.shadowRoot!.querySelector<HTMLElement & { checked: boolean; indeterminate: boolean }>('[part=select-all]')!;
const shown = (table: PaperTable, part: string) => !table.shadowRoot!.querySelector(`[part=${part}]`)!.hasAttribute('hidden');

const COLUMNS = `
  <paper-column key="codigo" label="Código" prefix="#" mono></paper-column>
  <paper-column key="cliente" label="Cliente" secondary="cedula" strong sortable></paper-column>
  <paper-column key="vence" format="datetime:24h" placeholder="—" sortable>Vence</paper-column>
  <paper-column key="saldo" label="Saldo" format="number:2" sortable></paper-column>
  <paper-column key="estado" label="Estado"><template><b>[[item.estado]]</b> ([[text.saldo]])</template></paper-column>`;

test('formatos: números, monedas, unidades, plurales, fechas y días', async () => {
  const f = (value: unknown, format: string, locale = 'es') => space(formatCellValue(value, format, { locale }));
  equal(f(25000, 'number:2', 'es-419'), '25,000.00', 'número de es-419');
  equal(f(25000, 'number:2', 'es'), '25.000,00', 'número de es');
  equal(f(3000, 'currency:CRC', 'es-CR'), '₡3 000,00', 'colones');
  equal(f(12.4, 'integer'), '12', 'entero');
  equal(f(0.256, 'percent:1'), '25,6 %', 'porcentaje');
  equal(`${f(1, 'unit:day')} / ${f(3, 'unit:day')}`, '1 día / 3 días', 'días');
  equal(`${f(1, 'plural:vencida:vencidas')} / ${f(3, 'plural:vencida:vencidas')}`, '1 vencida / 3 vencidas', 'plural');
  equal(f('2026-12-16T23:59', 'datetime:24h'), '16/12/2026 23:59', 'fecha y hora');
  equal(f('2026-12-16', 'date'), '16/12/2026', 'día');
  equal(f('2026-12-16T07:05', 'time:24h'), '07:05', 'hora');
  const now = new Date(2026, 11, 10, 9, 0);
  const relative = (value: string) => space(formatCellValue(value, 'relative', { locale: 'es', now }));
  equal(`${relative('2026-12-16T23:59')} · ${relative('2026-12-11')} · ${relative('2026-11-28T23:59')}`, 'dentro de 6 días · mañana · hace 12 días', 'días que faltan o pasaron');
  equal(formatCellValue(null, 'number'), '', 'vacío');
  equal(formatCellValue('abc', 'number'), 'abc', 'lo que no es número, tal cual');
  equal(formatCellValue(['a', 'b'], ''), 'a, b', 'una lista');
  equal(f(5, 'currency:XXXX'), '5', 'una moneda que no existe: el número');
  const parsed = ['25,000.00', '25.000,00', '₡3 000,00', '1.5', '1.234.567', '-12%', 'diez'].map((one) => String(parseCellNumber(one))).join(' ');
  equal(parsed, '25000 25000 3000 1.5 1234567 -12 null', 'números escritos');
  const day = toCellDate('2026-12-16')!;
  equal(`${day.getDate()} ${day.getHours()}`, '16 0', 'AAAA-MM-DD es ese día, aquí');
  equal(`${isNumericCellFormat('currency:CRC')} ${isNumericCellFormat('unit:day')} ${isNumericCellFormat('date')}`, 'true true false', 'formatos de números');
});

test('datos: una fila por dato y una celda por columna', async () => {
  const table = await mount(`<paper-table locale="es-419" row-key="id">${COLUMNS}</paper-table>`, copy());
  equal(headers(table), 'Código|Cliente|Vence|Saldo|Estado', 'cabeceras (Vence, del texto de la columna)');
  equal(table.rows.length, 3, 'filas');
  const texts = table.rows.map((row) => row.cells.map(cellText).join('|'));
  equal(texts[0], '#2391|Ana 1-1|16/12/2026 23:59|25,000.00|Pendiente (25,000.00)', 'primera fila');
  equal(texts[1], '#2390|Carlos 2-2|—|150,000.50|Pagado (150,000.50)', 'sin fecha: placeholder');
  const [codigo, cliente, vence, saldo] = table.rows[0]!.cells as PaperCell[];
  equal(`${codigo!.mono} ${cliente!.strong} ${saldo!.align} ${vence!.nowrap} ${saldo!.nowrap} ${cliente!.nowrap}`, 'true true end true true false', 'lo que toman de la columna');
  equal(cliente!.querySelector('paper-item-body [secondary]')?.textContent, '1-1', 'segunda línea');
  equal(`${table.getAttribute('role')} ${table.rows[0]!.getAttribute('role')} ${codigo!.getAttribute('role')}`, 'table row cell', 'papeles sin filas que se usen');
  equal(table.rows[0]!.hasAttribute('tabindex'), false, 'sin filas que se usen, sin paradas de Tab');
});

test('row-key: los datos nuevos reutilizan sus filas', async () => {
  const table = await mount(`<paper-table locale="es-419" row-key="id">${COLUMNS}</paper-table>`, copy());
  const ana = table.rows[0];
  table.items = copy().map((one) => ({ ...one, saldo: one.saldo + 1 }));
  await refresh(table);
  equal(table.rows[0], ana, 'misma fila');
  equal(cellText(ana!.cells[3]!), '25,001.00', 'celda al día');
  table.items = [DATA[2]!, { ...DATA[0]! }];
  await refresh(table);
  equal(`${table.rows.length} ${table.rows[1] === ana} ${rowsText(table, 1)}`, '2 true Bea 3-3,Ana 1-1', 'quita, reordena y reutiliza');
  table.items = [];
  await refresh(table);
  equal(table.rows.length, 0, 'sin datos, sin filas');
});

test('ordenar: la cabecera sube, baja y quita el orden', async () => {
  const table = await mount(`<paper-table locale="es-419" row-key="id">${COLUMNS}</paper-table>`, copy());
  const changes = count(table, 'sort-by-changed');
  const cliente = sortButton(table, 'Cliente');
  equal(sortButton(table, 'Código'), undefined, 'sin sortable, sin botón');
  cliente.click();
  await refresh(table);
  const th = cliente.parentElement!;
  equal(`${table.sortBy} ${rowsText(table, 1)} ${th.getAttribute('aria-sort')}`, 'cliente Ana 1-1,Bea 3-3,Carlos 2-2 ascending', 'sube');
  cliente.click();
  await refresh(table);
  equal(`${table.getAttribute('sort-by')} ${rowsText(table, 1)} ${th.getAttribute('aria-sort')}`, '-cliente Carlos 2-2,Bea 3-3,Ana 1-1 descending', 'baja');
  cliente.click();
  await refresh(table);
  equal(`${table.sortBy}|${rowsText(table, 1)}|${th.getAttribute('aria-sort')}`, '|Ana 1-1,Carlos 2-2,Bea 3-3|none', 'como llegaron');
  equal(changes(), 3, 'sort-by-changed');
  table.sortBy = '-saldo';
  await refresh(table);
  equal(rowsText(table, 3), '150,000.50,25,000.00,0.00', 'números, como números');
  table.sortBy = 'vence';
  await refresh(table);
  equal(rowsText(table, 0), '#2391,#2389,#2390', 'fechas; sin fecha al final');
});

test('filas escritas: celdas a mano, orden por su texto y lo escrito manda', async () => {
  const table = await mount(`<paper-table>
      <paper-column label="Nombre" sortable></paper-column>
      <paper-column label="Peso" format="number" sortable></paper-column>
      <paper-row><paper-cell>Helio</paper-cell><paper-cell>4.0026</paper-cell></paper-row>
      <paper-row><paper-cell>Hidrógeno</paper-cell><paper-cell>1.008</paper-cell></paper-row>
      <paper-row><paper-cell>Neón</paper-cell><paper-cell align="center">20.18</paper-cell></paper-row>
      <paper-row><paper-cell>Boro</paper-cell><paper-cell value="10.81">diez coma ocho</paper-cell></paper-row>
    </paper-table>`);
  equal(headers(table), 'Nombre|Peso', 'cabeceras');
  const peso = (index: number) => table.rows[index]!.cells[1] as PaperCell;
  equal(`${peso(0).align} ${peso(2).align} ${peso(0).column}`, 'end center c1', 'de la columna, salvo lo escrito');
  table.sortBy = 'c1';
  await refresh(table);
  equal(rowsText(table), 'Hidrógeno,Helio,Boro,Neón', 'por número (value manda sobre el texto)');
  table.sortBy = '-c0';
  await refresh(table);
  equal(rowsText(table), 'Neón,Hidrógeno,Helio,Boro', 'por texto, al revés');
  table.sortBy = '';
  await refresh(table);
  equal(rowsText(table), 'Helio,Hidrógeno,Neón,Boro', 'vuelven a como se escribieron');
  const row = document.createElement('paper-row');
  row.innerHTML = '<paper-cell>Litio</paper-cell><paper-cell>6.94</paper-cell>';
  table.append(row);
  await refresh(table);
  equal(`${(row.cells[1] as PaperCell).align} ${rowsText(table)}`, 'end Helio,Hidrógeno,Neón,Boro,Litio', 'una fila nueva toma lo de sus columnas');
});

test('virtual: solo hay filas de lo que se ve; elegir, totales y teclado cuentan todos los datos', async () => {
  const many = Array.from({ length: 10000 }, (_, i) => ({ id: i, nombre: `Dato ${i}`, peso: i }));
  const table = await mount(
    `<paper-table virtual multi row-key="id" style="height: 300px">
       <paper-column key="nombre" label="Nombre" sortable></paper-column>
       <paper-column key="peso" label="Peso" format="integer" footer="{sum}"></paper-column>
       <template slot="summary"><span>[[count]] datos, [[selected]] elegidos</span></template>
     </paper-table>`,
    many,
  );
  await until(() => table.rows.length > 0 && table.rows[0]!.getBoundingClientRect().height > 0, 'filas');
  await wait(60);
  const scroller = table.shadowRoot!.querySelector<HTMLElement>('#scroller')!;
  const first = () => cellText(table.rows[0]!.cells[0]!);
  const indexes = () => table.rows.map((row) => row.getAttribute('aria-rowindex')).join();
  equal(table.rows.length > 0 && table.rows.length < 40, true, `pocas filas de 10 000 (${table.rows.length})`);
  equal(`${first()} ${table.getAttribute('aria-rowcount')}`, 'Dato 0 10001', 'empieza por el primero');
  equal(scroller.scrollHeight > 10000 * 30, true, 'el hueco da la altura de todos');
  equal(space(table.querySelector('span[slot=summary]')?.textContent ?? '').startsWith('10000 datos'), true, 'la barra cuenta todos');
  rowCheckbox(table.rows[2]!).click();
  await refresh(table);
  scroller.scrollTop = scroller.scrollHeight / 2;
  await until(() => table.rows.every((row) => Number(row.getAttribute('aria-rowindex')) > 1000), 'a mitad');
  equal(table.rows.length < 40, true, 'sigue habiendo pocas');
  const middle = Number(table.rows[0]!.getAttribute('aria-rowindex')) - 2;
  equal(first(), `Dato ${middle}`, `la fila es la que toca (${middle})`);
  equal(table.selectedItems.length, 1, 'la elección sigue aunque su fila no exista');
  scroller.scrollTop = 0;
  await until(() => first() === 'Dato 0', 'de vuelta');
  equal(`${table.rows[2]!.selected} ${rowCheckbox(table.rows[2]!).checked}`, 'true true', 'su fila vuelve elegida');
  selectAll(table).click();
  await refresh(table);
  equal(table.selectedItems.length, 10000, 'todas son todos los datos');
  selectAll(table).click();
  await refresh(table);
  equal(table.selectedItems.length, 0, 'y ninguna');
  const row = table.scrollToIndex(5000)!;
  equal(`${cellText(row.cells[0]!)} ${indexes().includes('5002')}`, 'Dato 5000 true', 'scrollToIndex');
  row.focus();
  key(row, 'keydown', 'End');
  await until(() => cellText(table.rows.at(-1)?.cells[0] ?? document.body) === 'Dato 9999', 'End llega al último');
  equal(document.activeElement === table.rows.at(-1), true, 'End: con el foco en el último dato');
  key(table.rows.at(-1)!, 'keydown', 'Home');
  await until(() => first() === 'Dato 0', 'Home vuelve al primero');
  sortButton(table, 'Nombre').click();
  await refresh(table);
  equal(first(), 'Dato 0', 'orden por nombre: 0 primero');
  sortButton(table, 'Nombre').click();
  await until(() => first() === 'Dato 9999', 'descendente: el último primero');
});

test('select-by: con la fila o solo con la casilla', async () => {
  const table = await mount(`<paper-table multi row-key="id"><paper-column key="cliente"></paper-column></paper-table>`, copy());
  table.rows[0]!.click();
  await refresh(table);
  equal(table.selectedItems.length, 1, 'por defecto, pulsar la fila la elige');
  table.selectBy = 'checkbox';
  await refresh(table);
  table.rows[1]!.click();
  await refresh(table);
  equal(`${table.selectedItems.length} ${table.getAttribute('select-by')} ${getComputedStyle(table.rows[1]!).cursor}`, '1 checkbox auto', 'solo casilla: la fila no elige ni parece botón');
  rowCheckbox(table.rows[1]!).click();
  await refresh(table);
  equal(table.selectedItems.length, 2, 'la casilla sí');
  table.rows[2]!.focus();
  key(table.rows[2]!, 'keydown', ' ');
  await refresh(table);
  equal(table.selectedItems.length, 3, 'Espacio en la fila, como la casilla');
});

test('multi: casillas, la de todas y selectedItems', async () => {
  const table = await mount(`<paper-table multi row-key="id"><paper-column key="cliente"></paper-column></paper-table>`, copy());
  const changes = count(table, 'selected-items-changed');
  const all = selectAll(table);
  equal(`${table.getAttribute('role')} ${table.getAttribute('aria-multiselectable')} ${table.rows[0]!.checkbox}`, 'grid true true', 'rejilla de elección múltiple');
  rowCheckbox(table.rows[0]!).click();
  await refresh(table);
  equal(`${table.selectedItems.map((one) => (one as Dato).cliente).join()} ${all.checked} ${all.indeterminate}`, 'Ana false true', 'una');
  equal(`${table.rows[0]!.selected} ${table.rows[0]!.getAttribute('aria-selected')}`, 'true true', 'la fila');
  all.click();
  await refresh(table);
  equal(`${table.selectedItems.length} ${all.checked} ${all.indeterminate}`, '3 true false', 'todas');
  all.click();
  await refresh(table);
  equal(table.selectedItems.length, 0, 'ninguna');
  table.rows[1]!.disabled = true;
  await refresh(table);
  table.selectAll();
  await refresh(table);
  equal(`${table.selectedItems.map((one) => (one as Dato).id).join()} ${all.checked}`, '1,3 true', 'las deshabilitadas no cuentan');
  table.selected = DATA[1];
  await refresh(table);
  equal((table.selected as Dato).id, 2, 'selected deja solo esa (por row-key)');
  table.items = copy();
  await refresh(table);
  equal(`${table.selectedItems.length} ${table.selectedItems[0] === table.items[1]}`, '1 true', 'con datos nuevos sigue elegida, con el dato nuevo');
  equal(changes() >= 4, true, `selected-items-changed (${changes()})`);
  table.clearSelection();
  await refresh(table);
  equal(table.rows.some((row) => row.selected), false, 'clearSelection');
});

test('selectable: pulsar elige una; row-activate se puede cancelar', async () => {
  const table = await mount(`<paper-table selectable row-key="id"><paper-column key="cliente"></paper-column></paper-table>`, copy());
  const activations: number[] = [];
  table.addEventListener('row-activate', (event) => activations.push((event as CustomEvent<{ index: number }>).detail.index));
  table.rows[1]!.click();
  await refresh(table);
  table.rows[0]!.click();
  await refresh(table);
  equal(`${table.selectedItems.map((one) => (one as Dato).cliente).join()} ${activations.join()}`, 'Ana 1,0', 'solo una');
  table.addEventListener('row-activate', (event) => event.preventDefault(), { once: true });
  table.rows[2]!.click();
  await refresh(table);
  equal((table.selected as Dato).cliente, 'Ana', 'cancelado: no cambia');
  equal(table.hasAttribute('aria-multiselectable'), false, 'sin multi');
});

test('detalle: se abre al pulsar, uno a la vez, y se crea al abrirlo', async () => {
  const table = await mount(
    `<paper-table locale="es-419" row-key="id">
      <paper-column key="cliente"></paper-column>
      <paper-column key="saldo" format="number:2" hidden></paper-column>
      <template slot="detail"><p>Detalle de [[item.cliente]] ([[text.saldo]]) <paper-button>Pagar</paper-button></p></template>
    </paper-table>`,
    copy(),
  );
  const toggles: string[] = [];
  table.addEventListener('row-toggle', (event) => {
    const { item, expanded } = (event as CustomEvent<{ item: Dato; expanded: boolean }>).detail;
    toggles.push(`${item.cliente}:${expanded}`);
  });
  const [ana, carlos, bea] = table.rows as [PaperRow, PaperRow, PaperRow];
  equal(`${headers(table)} ${ana.cells.length}`, 'cliente 1', 'la columna oculta no se ve (sin label, su key)');
  equal(`${ana.expandable} ${ana.getAttribute('aria-expanded')} ${ana.querySelector('[slot=detail]')}`, 'true false null', 'cerrada y sin detalle aún');
  equal(table.getAttribute('role'), 'treegrid', 'las filas de una rejilla no pueden decir si están abiertas');
  ana.click();
  await refresh(table);
  const detail = ana.querySelector('[slot=detail]')!;
  equal(`${ana.expanded} ${space(detail.textContent ?? '')}`, 'true Detalle de Ana (25,000.00) Pagar', 'abierta, con su detalle');
  equal(ana.shadowRoot!.querySelector('#detail')!.getAttribute('role'), 'gridcell', 'el detalle es una celda más');
  detail.querySelector('paper-button')!.click();
  detail.querySelector('p')!.click();
  await refresh(table);
  equal(ana.expanded, true, 'lo de dentro del detalle no la cierra');
  carlos.click();
  await refresh(table);
  equal(`${ana.expanded} ${carlos.expanded}`, 'false true', 'una a la vez');
  table.multiExpand = true;
  await refresh(table);
  bea.click();
  await refresh(table);
  equal(`${carlos.expanded} ${bea.expanded}`, 'true true', 'multi-expand');
  table.collapseAll();
  await refresh(table);
  table.toggleRow(DATA[0]);
  await refresh(table);
  equal(table.rows.filter((row) => row.expanded).length, 1, 'toggleRow con el dato');
  equal(toggles.slice(0, 4).join(' '), 'Ana:true Carlos:true Ana:false Bea:true', 'row-toggle (la que se abre y luego la que se cierra por ella)');
});

test('lo que rodea a las filas también son filas y celdas', async () => {
  const table = await mount('<paper-table loading row-key="id"><paper-column key="cliente"></paper-column><p slot="loading">Cargando</p><p slot="empty">Nada</p><p slot="summary">Total</p></paper-table>', []);
  for (const name of ['loading', 'empty', 'summary']) {
    const cell = table.querySelector(`[slot="${name}"]`)!.assignedSlot!.closest('[role]');
    equal(`${cell?.getAttribute('role')} ${cell?.parentElement!.closest('[role]')?.getAttribute('role')}`, 'cell row', name);
  }
});

test('teclado: flechas entre filas, Espacio elige, Intro activa, derecha abre', async () => {
  const table = await mount(
    `<paper-table selectable row-key="id">
      <paper-column key="cliente"></paper-column>
      <template slot="detail">Detalle</template>
    </paper-table>`,
    copy(),
  );
  const [ana, carlos, bea] = table.rows as [PaperRow, PaperRow, PaperRow];
  equal([ana, carlos, bea].map((row) => row.tabIndex).join(), '0,-1,-1', 'una sola parada de Tab');
  ana.focus();
  key(ana, 'keydown', 'ArrowDown');
  equal(`${document.activeElement === carlos} ${carlos.tabIndex} ${ana.tabIndex}`, 'true 0 -1', 'baja');
  key(carlos, 'keydown', 'End');
  equal(document.activeElement, bea, 'Fin');
  key(bea, 'keydown', 'Home');
  equal(document.activeElement, ana, 'Inicio');
  key(ana, 'keydown', ' ');
  await refresh(table);
  equal((table.selected as Dato).cliente, 'Ana', 'Espacio elige');
  key(ana, 'keydown', 'ArrowRight');
  await refresh(table);
  equal(ana.expanded, true, 'derecha abre');
  key(ana, 'keydown', 'ArrowLeft');
  await refresh(table);
  equal(ana.expanded, false, 'izquierda cierra');
  const activated = count(table, 'row-activate');
  key(ana, 'keydown', 'Enter');
  await refresh(table);
  equal(`${activated()} ${ana.expanded}`, '1 true', 'Intro activa (y abre, porque tiene detalle)');
  const inside = document.createElement('input');
  ana.cells[0]!.append(inside);
  key(inside, 'keydown', 'ArrowDown');
  equal(document.activeElement === carlos, false, 'las teclas de un control de dentro son suyas');
});

test('from: datos de iron-ajax con loading, de iron-filter, y vacío', async () => {
  fixture.innerHTML = `
    <iron-ajax id="carga" url="elementos.json"></iron-ajax>
    <iron-filter id="filtro" from="carga" fields="nombre"></iron-filter>
    <paper-table from="filtro">
      <paper-column key="nombre"></paper-column>
      <paper-progress slot="loading" indeterminate></paper-progress>
      <div slot="empty">Nada</div>
    </paper-table>`;
  const table = fixture.querySelector('paper-table')!;
  const ajax = fixture.querySelector<IronAjax>('iron-ajax')!;
  const filter = fixture.querySelector<IronFilter>('iron-filter')!;
  await refresh(table);
  equal(`${table.loading} ${shown(table, 'empty')}`, 'false true', 'sin datos: vacío');
  const request = ajax.generateRequest();
  await settle(table);
  equal(`${table.loading} ${table.getAttribute('aria-busy')} ${shown(table, 'loading')} ${shown(table, 'empty')}`, 'true true true false', 'cargando');
  await request.completes;
  await until(() => table.rows.length === 3 && !table.loading, 'llegan los datos');
  await refresh(table);
  equal(`${rowsText(table)} ${shown(table, 'loading')} ${shown(table, 'empty')}`, 'Hidrógeno,Helio,Litio false false', 'filas');
  filter.query = 'zzz';
  await until(() => table.rows.length === 0, 'filtra');
  await refresh(table);
  equal(shown(table, 'empty'), true, 'nada cumple: vacío');
  filter.query = 'he';
  await until(() => table.rows.length === 1, 'filtra otra vez');
  equal(rowsText(table), 'Helio', 'una');
});

test('iron-sort en la cadena: la cabecera le pide el orden y la flecha lo sigue', async () => {
  fixture.innerHTML = `
    <iron-sort id="orden"></iron-sort>
    <paper-table from="orden" locale="es-419">${COLUMNS}</paper-table>`;
  const table = fixture.querySelector('paper-table')!;
  const sorter = fixture.querySelector<IronSort>('iron-sort')!;
  sorter.items = copy();
  await until(() => table.rows.length === 3, 'datos');
  await refresh(table);
  sortButton(table, 'Saldo').click();
  await refresh(table);
  equal(`${String(sorter.by)} ${sorter.reverse}`, 'saldo false', 'el iron-sort ordena');
  await until(() => rowsText(table, 3) === '0.00,25,000.00,150,000.50', `filas en su orden: ${rowsText(table, 3)}`);
  sorter.by = '-cliente';
  await until(() => table.sortBy === '-cliente', 'la tabla sigue al iron-sort');
  await refresh(table);
  equal(`${rowsText(table, 1)} ${sortButton(table, 'Cliente').hasAttribute('descending')}`, 'Carlos 2-2,Bea 3-3,Ana 1-1 true', 'flecha y filas');
  equal(String(sorter.by), '-cliente', 'no se le devuelve el cambio');
});

test('iron-sort e iron-filter sobre filas escritas (for)', async () => {
  fixture.innerHTML = `
    <iron-sort for="tabla"></iron-sort>
    <iron-filter id="filtro" for="tabla"></iron-filter>
    <paper-table id="tabla" multi>
      <paper-column label="Nombre" sortable></paper-column>
      <paper-column label="Peso" format="number" sortable></paper-column>
      <paper-row><paper-cell>Helio</paper-cell><paper-cell>4.0026</paper-cell></paper-row>
      <paper-row><paper-cell>Hidrógeno</paper-cell><paper-cell>1.008</paper-cell></paper-row>
      <paper-row><paper-cell>Neón</paper-cell><paper-cell>20.18</paper-cell></paper-row>
      <template slot="summary"><span>[[count]] de [[total]]</span></template>
    </paper-table>`;
  const table = fixture.querySelector('paper-table')!;
  const sorter = fixture.querySelector<IronSort>('iron-sort')!;
  const filter = fixture.querySelector<IronFilter>('iron-filter')!;
  await refresh(table);
  sortButton(table, 'Peso').click();
  await until(() => rowsText(table) === 'Hidrógeno,Helio,Neón', `el iron-sort mueve las filas: ${rowsText(table)}`);
  equal(typeof sorter.by, 'function', 'con una comparación por celda');
  sortButton(table, 'Peso').click();
  await until(() => rowsText(table) === 'Neón,Helio,Hidrógeno', `al revés: ${rowsText(table)}`);
  equal(headers(table).startsWith('Nombre'), true, 'las columnas no se mueven');
  filter.query = 'h';
  await until(() => table.visibleRows.length === 2, 'filtra las filas');
  await refresh(table);
  equal(space(fixture.querySelector('span[slot=summary]')!.textContent ?? ''), '2 de 3', 'la barra cuenta las que se ven');
  table.selectAll();
  await refresh(table);
  equal(table.selectedItems.length, 2, 'todas: solo las que se ven');
});

test('barra de abajo y pie: totales con el formato de la columna', async () => {
  const table = await mount(
    `<paper-table locale="es-419" multi row-key="id">
      <paper-column key="cliente" footer="{count} clientes"></paper-column>
      <paper-column key="saldo" format="number:2" footer="{sum}"></paper-column>
      <template slot="summary">
        <span>[[count]] de [[total]]</span>
        <span>Saldo: <b>[[sum.saldo]]</b> · media [[avg.saldo]] · mayor [[max.saldo]]</span>
        <span>[[selected]] elegidos</span>
      </template>
    </paper-table>`,
    copy(),
  );
  const pieces = [...table.querySelectorAll('[slot^=summary]:not(template)')];
  equal(pieces.map((piece) => piece.getAttribute('slot')).join(), 'summary,summary-center,summary-end', 'izquierda, centro, derecha');
  equal(pieces.map((piece) => space(piece.textContent ?? '')).join(' | '), '3 de 3 | Saldo: 175,000.50 · media 58,333.50 · mayor 150,000.50 | 0 elegidos', 'totales');
  const footer = [...table.shadowRoot!.querySelectorAll('.tf:not(.select)')].map((cell) => space(cell.textContent ?? '')).join('|');
  equal(footer, '3 clientes|175,000.50', 'pie');
  table.rows[1]!.hidden = true;
  table.select(DATA[0]);
  await refresh(table);
  equal(pieces.map((piece) => space(piece.textContent ?? '')).join(' | '), '2 de 3 | Saldo: 25,000.00 · media 12,500.00 · mayor 25,000.00 | 1 elegidos', 'de lo que se ve');
  equal(table.shadowRoot!.querySelector('#summary')!.hasAttribute('hidden'), false, 'se ve');
});

test('columns y columns-from: cuáles y en qué orden', async () => {
  const table = await mount(`<paper-table columns="saldo, cliente">${COLUMNS}</paper-table>`, copy());
  equal(headers(table), 'Saldo|Cliente', 'columns, en su orden');
  equal(table.rows[0]!.cells.length, 2, 'celdas');
  table.columns = null;
  await refresh(table);
  equal(headers(table), 'Código|Cliente|Vence|Saldo|Estado', 'todas');
  fixture.innerHTML = `
    <paper-listbox id="columnas" multi attr-for-selected="value" selected-values='["estado", "cliente"]'>
      <paper-item value="codigo">Código</paper-item><paper-item value="cliente">Cliente</paper-item><paper-item value="estado">Estado</paper-item>
    </paper-listbox>
    <paper-table columns-from="columnas">${COLUMNS}</paper-table>`;
  const linked = fixture.querySelector('paper-table')!;
  linked.items = copy();
  await refresh(linked);
  equal(headers(linked), 'Cliente|Estado', 'de una lista múltiple, en el orden de la tabla');
  fixture.querySelector<PaperListbox>('paper-listbox')!.select('codigo');
  await refresh(linked);
  equal(headers(linked), 'Código|Cliente|Estado', 'sigue a la lista');
  fixture.innerHTML = `
    <paper-tabs id="vistas" attr-for-selected="value" selected="cliente">
      <paper-tab value="cliente">Corta</paper-tab><paper-tab value="codigo, cliente, saldo">Larga</paper-tab>
    </paper-tabs>
    <paper-table columns-from="vistas">${COLUMNS}</paper-table>`;
  const tabbed = fixture.querySelector('paper-table')!;
  await refresh(tabbed);
  equal(headers(tabbed), 'Cliente', 'de unas pestañas');
  fixture.querySelector<PaperTabs>('paper-tabs')!.selected = 'codigo, cliente, saldo';
  await until(() => headers(tabbed) === 'Código|Cliente|Saldo', `otra pestaña: ${headers(tabbed)}`);
});

test('columnas fijas: cada una después de las fijas anteriores', async () => {
  const table = await mount(
    `<paper-table multi style="width: 320px">
      <paper-column key="cliente" width="100px" sticky></paper-column>
      <paper-column key="codigo" width="100px" sticky></paper-column>
      <paper-column key="saldo" width="200px"></paper-column>
      <paper-column key="estado" width="90px" sticky="end"></paper-column>
    </paper-table>`,
    copy(),
  );
  await until(() => table.style.getPropertyValue('--_paper-table-start-2') !== '', 'medidas');
  const grid = table.shadowRoot!.querySelector('#grid')!;
  const first = parseFloat(getComputedStyle(grid).gridTemplateColumns);
  equal(table.style.getPropertyValue('--_paper-table-start-1'), `${first}px`, 'la primera, tras las casillas');
  equal(table.style.getPropertyValue('--_paper-table-start-2'), `${first + 100}px`, 'la segunda, tras la primera');
  equal(table.style.getPropertyValue('--_paper-table-end-4'), '0px', 'la del final');
  const cell = table.rows[0]!.cells[1] as PaperCell;
  equal(`${cell.getAttribute('sticky')} ${getComputedStyle(cell).position} ${table.rows[0]!.hasAttribute('sticky-select')}`, 'start sticky true', 'celdas fijas');
  const scroller = table.shadowRoot!.querySelector<HTMLElement>('#scroller')!;
  scroller.scrollLeft = 200;
  await wait(50);
  const left = (element: Element) => Math.round(element.getBoundingClientRect().left - scroller.getBoundingClientRect().left);
  equal(left(table.rows[0]!.cells[0]!), Math.round(first), 'no se mueve al desplazar');
});

test('anidadas: una tabla dentro del detalle de otra no se mezcla', async () => {
  const table = await mount(
    `<paper-table multi>
      <paper-column label="Fuera"></paper-column>
      <paper-row id="fuera">
        <paper-cell>Uno</paper-cell>
        <div slot="detail">
          <paper-table selectable>
            <paper-column label="Dentro"></paper-column>
            <paper-row id="dentro"><paper-cell>A</paper-cell></paper-row>
          </paper-table>
        </div>
      </paper-row>
    </paper-table>`,
  );
  const outer = fixture.querySelector<PaperRow>('#fuera')!;
  const inner = fixture.querySelector<PaperRow>('#dentro')!;
  const innerTable = inner.parentElement as PaperTable;
  equal(`${table.rows.length} ${innerTable.rows.length}`, '1 1', 'cada una sus filas');
  outer.click();
  await refresh(table);
  await refresh(innerTable);
  equal(outer.expanded, true, 'se abre la de fuera');
  inner.click();
  await refresh(innerTable);
  await refresh(table);
  equal(`${outer.expanded} ${innerTable.selectedItems.length} ${table.selectedItems.length}`, 'true 1 0', 'la de dentro elige solo en la suya');
});

test('sin paper-column: una columna por campo; filas escritas ya elegidas o abiertas', async () => {
  const auto = await mount(`<paper-table></paper-table>`, [{ a: 1, b: 'x' }, { a: 2, b: 'y' }]);
  equal(`${headers(auto)} ${rowsText(auto, 1)}`, 'a|b x,y', 'columnas del primer dato');
  const table = await mount(`<paper-table multi>
      <paper-column label="Nombre"></paper-column>
      <paper-row selected><paper-cell>Uno</paper-cell></paper-row>
      <paper-row expanded><paper-cell>Dos</paper-cell><div slot="detail">Más</div></paper-row>
      <paper-row expanded><paper-cell>Tres</paper-cell></paper-row>
    </paper-table>`);
  const [one, two, three] = table.rows as [PaperRow, PaperRow, PaperRow];
  equal(`${table.selectedItems[0] === one} ${two.expanded} ${three.expanded} ${three.expandable}`, 'true true false false', 'lo escrito cuenta; sin detalle no se abre');
});

/** Datos que cuentan cuántas veces se lee su `saldo`. */
function counted(total: number): { items: object[]; reads: () => number } {
  let reads = 0;
  const items = Array.from({ length: total }, (_, id) => ({
    id,
    get saldo() {
      reads++;
      return id;
    },
  }));
  return { items, reads: () => reads };
}

test('sin pie ni barra no se calculan totales: elegir una fila no recorre los datos', async () => {
  const { items, reads } = counted(2000);
  fixture.innerHTML = '<paper-table virtual selectable style="--paper-table-max-height: 200px"><paper-column key="saldo" format="integer"></paper-column></paper-table>';
  const table = fixture.querySelector<PaperTable>('paper-table')!;
  table.items = items;
  await settle(table);
  await wait(100);
  const drawn = table.rows.length;
  const before = reads();
  table.rows[0]!.click();
  await wait(100);
  equal(table.selectedItems.length, 1, 'elegida');
  const extra = reads() - before;
  equal(drawn < 100 && extra <= drawn * 2, true, `lee solo lo dibujado (${drawn} filas, ${extra} lecturas)`);
});

test('los totales aparecen al poner el pie o la barra después', async () => {
  const { items } = counted(5);
  fixture.innerHTML = '<paper-table><paper-column key="saldo" format="integer"></paper-column></paper-table>';
  const table = fixture.querySelector<PaperTable>('paper-table')!;
  table.items = items;
  await settle(table);
  await wait(50);
  fixture.querySelector('paper-column')!.setAttribute('footer', '{sum}');
  await wait(50);
  await settle(table);
  equal(space(table.renderRoot.querySelector('[part=footer-cell]')?.textContent ?? ''), '10', 'pie');
  fixture.querySelector('paper-column')!.removeAttribute('footer');
  table.insertAdjacentHTML('beforeend', '<template slot="summary"><span>[[max.saldo]]</span></template>');
  await wait(50);
  equal(space(table.querySelector('span[slot=summary]')?.textContent ?? ''), '4', 'barra');
});

test('con pie, elegir una fila no vuelve a calcular los totales si los datos son los mismos', async () => {
  let compared = 0;
  // Valores que cuentan cada vez que se convierten en texto para ordenarlos.
  const items = Array.from({ length: 500 }, (_, id) => ({ id, nombre: { toString: () => (compared++, `n${String(id).padStart(3, '0')}`) } }));
  fixture.innerHTML = '<paper-table virtual selectable style="--paper-table-max-height: 200px"><paper-column key="nombre" footer="{max}"></paper-column></paper-table>';
  const table = fixture.querySelector<PaperTable>('paper-table')!;
  table.items = items;
  await settle(table);
  await wait(100);
  const total = () => space(table.renderRoot.querySelector('[part=footer-cell]')?.textContent ?? '');
  equal(total(), 'n499', 'total');
  const drawn = table.rows.length;
  const before = compared;
  table.rows[0]!.click();
  await wait(100);
  equal(`${table.selectedItems.length} ${total()}`, '1 n499', 'elegida, con su total');
  equal(drawn < 100 && compared - before < 500, true, `sin ordenar otra vez (${drawn} filas, ${compared - before} conversiones)`);
});

test('un dato cambiado por dentro corrige los totales al actualizar, también una fecha', async () => {
  const items = [
    { saldo: 1, vence: new Date(2026, 0, 1) },
    { saldo: 2, vence: new Date(2026, 0, 2) },
  ];
  fixture.innerHTML = '<paper-table selectable><paper-column key="saldo" format="integer" footer="{sum}"></paper-column><paper-column key="vence" footer="{max}"></paper-column></paper-table>';
  const table = fixture.querySelector<PaperTable>('paper-table')!;
  table.items = items;
  await settle(table);
  await wait(50);
  const cells = () => [...table.renderRoot.querySelectorAll('[part=footer-cell]')].map((cell) => space(cell.textContent ?? ''));
  const [sum, latest] = cells();
  items[0]!.saldo = 10;
  items[1]!.vence.setFullYear(2030);
  table.rows[0]!.click();
  await wait(50);
  await settle(table);
  equal(`${sum} ${cells()[0]}`, '3 12', 'suma');
  equal(cells()[1] !== latest && cells()[1]!.includes('2030'), true, `fecha (${latest} → ${cells()[1]})`);
});

/** Columnas que no se ordenan: en la tabla no hay ningún botón. */
const PLAIN = '<paper-column key="codigo" label="Código"></paper-column><paper-column key="cliente" label="Cliente"></paper-column><paper-column key="estado" label="Estado"></paper-column>';

test('si no cabe y dentro no hay nada que enfocar, Tab llega a lo que se desplaza, con el nombre de la tabla', async () => {
  const table = await mount(`<paper-table aria-label="Socios" row-key="id" style="width:150px">${PLAIN}</paper-table>`, copy());
  const scroller = table.shadowRoot!.querySelector<HTMLElement>('#scroller')!;
  const says = () => ['tabindex', 'role', 'aria-label'].map((name) => scroller.getAttribute(name)).join();
  await until(() => says() === '0,rowgroup,Socios', `no cabe a lo ancho: ${says()}`);
  table.style.width = '1500px';
  await until(() => says() === ',,', `cabe: ${says()}`);
  table.style.height = '60px';
  await until(() => says() === '0,rowgroup,Socios', `no cabe a lo alto: ${says()}`);
  table.selectable = true;
  await refresh(table);
  equal(says(), ',,', 'con filas que se usan, la parada son ellas');
  table.selectable = false;
  await refresh(table);
  equal(says(), '0,rowgroup,Socios', 'otra vez sin ellas');
  table.rows[0]!.cells[0]!.innerHTML = '<paper-button>Ver</paper-button>';
  await until(() => says() === ',,', `con un botón en una celda: ${says()}`);
});

test('al cambiarla de sitio, sigue midiendo', async () => {
  const table = await mount(`<div id="a"><paper-table aria-label="Socios" row-key="id" style="width:1500px">${PLAIN}</paper-table></div><div id="b"></div>`, copy());
  const scroller = table.shadowRoot!.querySelector<HTMLElement>('#scroller')!;
  fixture.querySelector('#b')!.append(table);
  await refresh(table);
  await wait(60);
  table.style.width = '150px';
  await until(() => scroller.getAttribute('tabindex') === '0', 'se entera de que ya no cabe');
});

void run();
