/** Pruebas de `iron-paginate` en navegador. Se abren con `test/index.html`. */
import '../iron-paginate.js';
import type { IronPaginate, PageRequest } from '../iron-paginate.js';
import '../../iron-filter/iron-filter.js';
import type { IronFilter } from '../../iron-filter/iron-filter.js';
import '../../iron-list/iron-list.js';
import '../../iron-scroll-threshold/iron-scroll-threshold.js';
import '../../paper-button/paper-button.js';
import '../../paper-input/paper-input.js';
import '../../paper-item/paper-item.js';
import '../../paper-listbox/paper-listbox.js';
import { count, equal, fixture, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

const N = Array.from({ length: 23 }, (_, i) => ({ n: i + 1 }));
const ns = (list: readonly unknown[]) => (list as Array<{ n: number }>).map((one) => one.n).join(',');
const mount = async (attributes: string, extra = '') => {
  const pager = await mountElement<IronPaginate>('iron-paginate', `<iron-paginate ${attributes}></iron-paginate>${extra}`);
  await wait(0);
  return pager;
};
const tick = async (element: HTMLElement) => {
  await settle(element as IronPaginate);
  await wait(0);
};
type Button = HTMLElement & { disabled: boolean };
const $ = <E extends HTMLElement>(selector: string) => fixture.querySelector(selector) as E;

const CONTROLS = `
  <paper-button id="primera">Primera</paper-button>
  <paper-button id="antes">Anterior</paper-button>
  <span id="estado"></span>
  <paper-button id="despues">Siguiente</paper-button>
  <paper-button id="ultima">Última</paper-button>
  <iron-list id="lista"><template><paper-item>[[item.n]]</paper-item></template></iron-list>`;

test('lista local: botones sin script, estado y atributos', async () => {
  const pager = await mount('page-size="10" for="lista" first-from="primera" previous-from="antes" next-from="despues" last-from="ultima" info-to="estado"', CONTROLS);
  const pages = count(pager, 'page-changed');
  pager.items = N;
  await tick(pager);
  const list = $<HTMLElement & { items: unknown[] }>('#lista');
  equal(`${ns(list.items)} | ${$('#estado').textContent}`, '1,2,3,4,5,6,7,8,9,10 | 1–10 de 23', 'primera página en la lista');
  equal(`${$<Button>('#antes').disabled} ${$<Button>('#primera').disabled} ${$<Button>('#despues').disabled}`, 'true true false', 'botones al principio');
  equal(`${pager.hasAttribute('at-start')} ${pager.hasAttribute('at-end')}`, 'true false', 'atributos');
  $('#despues').click();
  await tick(pager);
  equal(`${pager.page} ${$('#estado').textContent} ${pages()}`, '2 11–20 de 23 1', 'siguiente');
  $('#ultima').click();
  await tick(pager);
  equal(`${ns(pager.paged)} ${$<Button>('#despues').disabled} ${$<Button>('#ultima').disabled} ${pager.hasAttribute('at-end')}`, '21,22,23 true true true', 'última');
  $('#despues').click();
  await tick(pager);
  equal(pager.page, 3, 'un botón desactivado no hace nada');
  pager.page = 1;
  await tick(pager);
  equal(ns(pager.paged).slice(0, 5), '1,2,3', 'page como propiedad');
  pager.infoFormat = 'Página {page} de {pageCount}';
  await tick(pager);
  equal($('#estado').textContent, 'Página 1 de 3', 'info-format');
  equal(JSON.stringify(pager.info!.pages), '[1,2,3]', 'números de página');
  equal(getComputedStyle(pager).display, 'none', 'invisible');
});

test('encadenado: un filtro nuevo vuelve a la primera página; keep-page no', async () => {
  const pager = await mount('from="filtro" page-size="5"', `<iron-filter id="filtro"></iron-filter>`);
  const filter = $<IronFilter>('#filtro');
  filter.items = N;
  await settle(filter);
  await until(() => pager.paged.length === 5, 'paginado');
  await pager.goTo(3);
  equal(ns(pager.paged), '11,12,13,14,15', 'tercera');
  filter.where = { n: { $gt: 2 } };
  await until(() => ns(pager.paged) === '3,4,5,6,7', 'vuelve a la primera');
  pager.keepPage = true;
  await pager.goTo(4);
  filter.where = { n: { $lt: 22 } };
  await until(() => ns(pager.paged) === '16,17,18,19,20', 'se queda en la cuarta');
  filter.where = { n: { $lt: 9 } };
  await until(() => ns(pager.paged) === '6,7,8', 'si ya no existe, a la última');
});

test('remoto con src: páginas, total y errores', async () => {
  const pager = await mount('src="paginas/{page}.json" items-path="data" total-path="meta.total" info-to="estado" for="lista"', CONTROLS);
  await until(() => pager.paged.length === 10, 'primera página');
  equal(`${pager.total} ${pager.pageCount} ${$('#estado').textContent}`, '23 3 1–10 de 23', 'metadatos');
  const loading: boolean[] = [];
  pager.addEventListener('info-changed', () => loading.push(pager.hasAttribute('loading')));
  await pager.last();
  equal(`${ns(pager.paged)} ${loading.join(',')}`, '21,22,23 true,false', 'cargando y después no');
  const errors = count(pager, 'iron-paginate-error');
  pager.src = 'no-existe/{page}.json';
  await until(() => errors() === 1, 'error');
  equal(pager.hasAttribute('loading'), false, 'deja de cargar');
});

test('cursores con src, {cursor|inicio} y volver atrás', async () => {
  const pager = await mount('cursor src="cursor/{cursor|inicio}.json" next-cursor-path="next" previous-from="antes" next-from="despues"', CONTROLS);
  await until(() => pager.paged.length === 10, 'primera');
  $('#despues').click();
  await until(() => pager.page === 2, 'segunda');
  $('#despues').click();
  await until(() => pager.page === 3, 'tercera');
  equal(`${ns(pager.paged)} ${$<Button>('#despues').disabled}`, '21,22,23 true', 'no hay más');
  $('#antes').click();
  await until(() => pager.page === 2, 'vuelve');
  equal(ns(pager.paged).slice(0, 5), '11,12', 'con su cursor');
});

test('cargar más: botón e iron-scroll-threshold', async () => {
  const calls: number[] = [];
  const pager = await mount(
    'append page-size="10" more-from="mas umbral" for="lista"',
    `<paper-button id="mas">Más</paper-button><iron-scroll-threshold id="umbral"></iron-scroll-threshold>${CONTROLS}`,
  );
  pager.source = async (request: PageRequest) => {
    calls.push(request.page);
    await wait(5);
    return { items: N.slice(request.offset, request.offset + request.limit), total: N.length };
  };
  await until(() => pager.paged.length === 10, 'primera');
  $('#mas').click();
  await until(() => pager.paged.length === 20, 'con el botón');
  const threshold = $<HTMLElement & { clearTriggers: () => void }>('#umbral');
  let cleared = 0;
  const original = threshold.clearTriggers.bind(threshold);
  threshold.clearTriggers = () => {
    cleared++;
    original();
  };
  threshold.dispatchEvent(new CustomEvent('lower-threshold', { bubbles: true, composed: true }));
  await until(() => pager.paged.length === 23, 'con el umbral');
  await until(() => cleared === 1, 'el umbral vuelve a vigilar');
  equal(`${$<Button>('#mas').disabled} ${calls.join(',')} ${ns($<HTMLElement & { items: unknown[] }>('#lista').items).split(',').length}`, 'true 1,2,3 23', 'todo en la lista');
});

test('page-from y page-size-from: controles sin script, en los dos sentidos', async () => {
  const pager = await mount(
    'page-from="pagina" page-size-from="tamano"',
    `<paper-input id="pagina" type="number" value="2"></paper-input>
     <paper-listbox id="tamano" attr-for-selected="value" selected="5"><paper-item value="5">5</paper-item><paper-item value="10">10</paper-item></paper-listbox>`,
  );
  pager.items = N;
  await tick(pager);
  equal(`${pager.pageSize} ${pager.page} ${ns(pager.paged)}`, '5 2 6,7,8,9,10', 'toma página y tamaño');
  const input = $<HTMLElement & { value: string }>('#pagina');
  input.value = '4';
  input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  await until(() => pager.page === 4, 'página escrita');
  await pager.next();
  await until(() => input.value === '5', 'devuelve la página al campo');
  $<HTMLElement & { selected: string }>('#tamano').selected = '10';
  await until(() => pager.pageSize === 10, 'otro tamaño');
  equal(`${pager.page} ${ns(pager.paged)}`, '3 21,22,23', 'sigue mostrando el mismo elemento');
});

test('for, next-from e info-to: pueden llegar después', async () => {
  fixture.innerHTML = '<iron-paginate page-size="2" for="lista" next-from="sigue" info-to="dice"></iron-paginate>';
  const paginate = fixture.querySelector('iron-paginate')!;
  paginate.items = [1, 2, 3];
  await until(() => paginate.paged.length === 2, 'la primera página');
  const list = Object.assign(document.createElement('iron-list'), { id: 'lista' });
  const next = Object.assign(document.createElement('button'), { id: 'sigue' });
  const info = Object.assign(document.createElement('p'), { id: 'dice' });
  fixture.append(list, next, info);
  await until(() => list.items?.length === 2 && info.textContent !== '', 'la lista y el resumen');
  next.click();
  await until(() => list.items?.length === 1, 'el botón');
});

run();
