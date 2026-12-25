/** Pruebas de `paper-paginator` en navegador. Se abren con `test/index.html`. */
import '../paper-paginator.js';
import type { PaperPaginator } from '../paper-paginator.js';
import '../../iron-paginate/iron-paginate.js';
import type { IronPaginate } from '../../iron-paginate/iron-paginate.js';
import { count, equal, fixture, run, settle, test, until, wait } from '../../test-support/harness.js';

const buttons = (paginator: PaperPaginator) => [...paginator.shadowRoot!.querySelectorAll<HTMLElement & { disabled: boolean }>('paper-icon-button')];
const off = (paginator: PaperPaginator) => buttons(paginator).map((button) => (button.disabled ? 'x' : '.')).join('');
const info = (paginator: PaperPaginator) => paginator.shadowRoot!.querySelector('[part=info]')!.textContent!.trim();
const sizeMenu = (paginator: PaperPaginator) => paginator.shadowRoot!.querySelector('paper-dropdown-menu');

const DATA = Array.from({ length: 23 }, (_, i) => ({ id: i + 1 }));

async function mountLinked(attributes = '') {
  fixture.innerHTML = `<iron-paginate id="paginas" page-size="10"></iron-paginate><paper-paginator for="paginas" ${attributes}></paper-paginator>`;
  const source = fixture.querySelector<IronPaginate>('iron-paginate')!;
  const paginator = fixture.querySelector<PaperPaginator>('paper-paginator')!;
  source.items = DATA;
  await settle(source);
  await settle(paginator);
  await until(() => info(paginator) !== '', 'texto');
  return { source, paginator };
}

const click = async (paginator: PaperPaginator, index: number) => {
  buttons(paginator)[index]!.click();
  await wait(30);
  await settle(paginator);
};

test('con for: dice qué filas se ven y los botones llevan de página', async () => {
  const { source, paginator } = await mountLinked();
  equal(info(paginator), '1–10 de 23', 'primera página');
  equal(off(paginator), 'x.', 'sin anterior');
  await click(paginator, 1);
  equal(`${source.info?.page} ${info(paginator)} ${off(paginator)}`, '2 11–20 de 23 ..', 'segunda');
  await click(paginator, 1);
  equal(`${info(paginator)} ${off(paginator)}`, '21–23 de 23 .x', 'última: sin siguiente');
  await click(paginator, 0);
  equal(source.info?.page, 2, 'anterior');
});

test('first-last: primera y última página', async () => {
  const { source, paginator } = await mountLinked('first-last');
  equal(buttons(paginator).length, 4, 'cuatro botones');
  equal(off(paginator), 'xx..', 'al principio');
  await click(paginator, 3);
  equal(`${source.info?.page} ${off(paginator)}`, '3 ..xx', 'última');
  await click(paginator, 0);
  equal(source.info?.page, 1, 'primera');
});

test('page-sizes: el selector cambia page-size de iron-paginate y respeta el de ahora', async () => {
  const { source, paginator } = await mountLinked('page-sizes="5, 25"');
  const menu = sizeMenu(paginator)!;
  equal(!!menu, true, 'hay selector');
  const items = [...paginator.shadowRoot!.querySelectorAll('paper-item')].map((item) => item.textContent!.trim());
  equal(items.join(), '5,10,25', 'tamaños, con el de ahora');
  const listbox = paginator.shadowRoot!.querySelector<HTMLElement & { selected: string }>('paper-listbox')!;
  equal(listbox.selected, '10', 'elegido el de ahora');
  listbox.selected = '5';
  await until(() => source.pageSize === 5, 'page-size');
  await wait(30);
  await settle(paginator);
  equal(info(paginator), '1–5 de 23', 'texto con 5');
  equal(source.info?.pageCount, 5, 'cinco páginas');
});

test('elegir el tamaño en su menú no avisa fuera con un change', async () => {
  const { source, paginator } = await mountLinked('page-sizes="5, 25"');
  const changes = count(fixture, 'change');
  const menu = sizeMenu(paginator)!;
  menu.open();
  await until(() => menu.contentElement!.getBoundingClientRect().height > 0, 'abierto');
  paginator.shadowRoot!.querySelector<HTMLElement>('paper-item')!.click();
  await until(() => source.pageSize === 5, 'page-size');
  equal(changes(), 0, 'es cosa suya');
});

test('sin page-sizes no hay selector; info-format y etiquetas', async () => {
  const { paginator } = await mountLinked('info-format="Página {page} de {pageCount}" next-label="Siguiente"');
  equal(sizeMenu(paginator), null, 'sin selector');
  equal(info(paginator), 'Página 1 de 3', 'formato');
  equal(buttons(paginator)[1]!.getAttribute('aria-label'), 'Siguiente', 'etiqueta');
});

test('sin for: total, page y page-size propios, con page-changed', async () => {
  fixture.innerHTML = `<paper-paginator total="95" page-size="10" first-last page-sizes="10, 50"></paper-paginator>`;
  const paginator = fixture.querySelector<PaperPaginator>('paper-paginator')!;
  await settle(paginator);
  const seen: string[] = [];
  paginator.addEventListener('page-changed', (event) => seen.push(JSON.stringify((event as CustomEvent).detail)));
  equal(info(paginator), '1–10 de 95', 'inicio');
  await click(paginator, 3);
  equal(`${paginator.page} ${info(paginator)} ${off(paginator)}`, '10 91–95 de 95 ..xx', 'última');
  await click(paginator, 1);
  equal(paginator.page, 9, 'anterior');
  const listbox = paginator.shadowRoot!.querySelector<HTMLElement & { selected: string }>('paper-listbox')!;
  listbox.selected = '50';
  await until(() => paginator.pageSize === 50, 'tamaño');
  await settle(paginator);
  equal(`${paginator.page} ${info(paginator)}`, '2 51–95 de 95', 'mantiene el primer dato a la vista (81→ página 2 de 50)');
  equal(seen.length >= 3, true, 'avisó de cada cambio');
});

test('con el teclado: si el botón que tiene el foco se queda sin página, el foco pasa al contrario', async () => {
  fixture.innerHTML = '<paper-paginator total="20" page-size="10" first-last></paper-paginator>';
  const paginator = fixture.querySelector<PaperPaginator>('paper-paginator')!;
  await settle(paginator);
  const buttons = () => [...paginator.shadowRoot!.querySelectorAll<HTMLElement>('paper-icon-button')];
  const focused = () => paginator.shadowRoot!.activeElement?.getAttribute('aria-label') ?? 'nada';
  buttons()[2]!.focus();
  buttons()[2]!.click();
  await settle(paginator);
  equal(focused(), 'Página anterior', 'en la última');
  buttons()[0]!.focus();
  buttons()[0]!.click();
  await settle(paginator);
  equal(focused(), 'Página siguiente', 'en la primera');
  (document.activeElement as HTMLElement).blur();
  paginator.go('last');
  await settle(paginator);
  equal(focused(), 'nada', 'sin foco dentro, no lo toma');
});

test('total desconocido: siguiente siempre, sin última', async () => {
  fixture.innerHTML = `<paper-paginator page-size="10" first-last></paper-paginator>`;
  const paginator = fixture.querySelector<PaperPaginator>('paper-paginator')!;
  await settle(paginator);
  equal(`${info(paginator)} ${off(paginator)}`, '1–10 xx.x', 'sin total');
});

test('for se puede cambiar y quitar', async () => {
  const { paginator } = await mountLinked();
  paginator.removeAttribute('for');
  await settle(paginator);
  equal(info(paginator).startsWith('1–10'), true, 'propio');
  paginator.setAttribute('for', 'paginas');
  await settle(paginator);
  equal(info(paginator), '1–10 de 23', 'de vuelta con iron-paginate');
});

run();
