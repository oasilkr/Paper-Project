/** Pruebas de `paper-page-indicator` en navegador. Se abren con `test/index.html`. */
import '../paper-page-indicator.js';
import type { PaperPageIndicator } from '../paper-page-indicator.js';
import '../../iron-pages/iron-pages.js';
import type { IronPages } from '../../iron-pages/iron-pages.js';
import '../../paper-tooltip/paper-tooltip.js';
import { count, equal, fixture, key, run, settle, test, until, wait } from '../../test-support/harness.js';

const dots = (indicator: PaperPageIndicator) => [...indicator.shadowRoot!.querySelectorAll<HTMLButtonElement>('button')];
const state = (indicator: PaperPageIndicator) => dots(indicator).map((dot) => (dot.getAttribute('aria-selected') === 'true' ? 'X' : '.')).join('');

async function mountPages(attributes = '', pages = '<div>Uno</div><div>Dos</div><div>Tres</div>') {
  fixture.innerHTML = `<paper-page-indicator for="paginas" ${attributes}></paper-page-indicator><iron-pages id="paginas" selected="0">${pages}</iron-pages>`;
  const indicator = fixture.querySelector('paper-page-indicator')!;
  const pagesElement = fixture.querySelector<IronPages>('iron-pages')!;
  await settle(pagesElement);
  await until(() => dots(indicator).length > 0, 'puntos');
  return { indicator, pages: pagesElement };
}

test('sin for: count puntos, selected, y al pulsar cambia con sus avisos', async () => {
  fixture.innerHTML = `<paper-page-indicator count="3" selected="1"></paper-page-indicator>`;
  const indicator = fixture.querySelector('paper-page-indicator')!;
  await settle(indicator);
  equal(state(indicator), '.X.', 'el segundo');
  equal(`${indicator.getAttribute('role')} ${dots(indicator)[1]!.getAttribute('aria-label')}`, 'tablist Página 2 de 3', 'roles y nombres');
  const changes = count(indicator, 'change');
  const own = count(indicator, 'selected-changed');
  dots(indicator)[2]!.click();
  await settle(indicator);
  equal(`${indicator.selected} ${state(indicator)} ${changes()} ${own()}`, '2 ..X 1 1', 'el tercero');
  indicator.count = 0;
  await settle(indicator);
  equal(`${indicator.hasAttribute('empty')} ${getComputedStyle(indicator).display}`, 'true none', 'sin páginas no se ve');
});

test('for: tantos puntos como páginas; sigue y cambia la página elegida', async () => {
  const { indicator, pages } = await mountPages('', '<div>Uno</div><paper-tooltip>Ayuda</paper-tooltip><div>Dos</div><div>Tres</div>');
  equal(state(indicator), 'X..', 'un rótulo no es página');
  pages.selected = 2;
  await until(() => state(indicator) === '..X', 'sigue a las páginas');
  dots(indicator)[1]!.click();
  equal(String(pages.selected), '1', 'el punto elige la página');
  await until(() => state(indicator) === '.X.', 'se marca');
  const extra = document.createElement('div');
  extra.textContent = 'Cuatro';
  pages.append(extra);
  await until(() => dots(indicator).length === 4, 'una página nueva, un punto más');
});

test('for con attr-for-selected: elige por nombre', async () => {
  const { indicator, pages } = await mountPages('', '<div name="a">A</div><div name="b">B</div><div name="c">C</div>');
  pages.attrForSelected = 'name';
  pages.selected = 'b';
  await until(() => state(indicator) === '.X.', 'por nombre');
  dots(indicator)[2]!.click();
  equal(pages.selected, 'c', 'pone el nombre');
});

test('teclado: una parada de Tab; flechas, Inicio y Fin', async () => {
  const { indicator, pages } = await mountPages('vertical');
  equal(dots(indicator).map((dot) => dot.tabIndex).join(','), '0,-1,-1', 'solo el elegido entra con Tab');
  equal(indicator.getAttribute('aria-orientation'), 'vertical', 'orientación');
  dots(indicator)[0]!.focus();
  key(dots(indicator)[0]!, 'keydown', 'ArrowDown');
  await until(() => String(pages.selected) === '1', 'abajo: la siguiente');
  await until(() => indicator.shadowRoot!.activeElement === dots(indicator)[1], 'el foco va con ella');
  key(dots(indicator)[1]!, 'keydown', 'End');
  await until(() => String(pages.selected) === '2', 'Fin');
  key(dots(indicator)[2]!, 'keydown', 'ArrowDown');
  await wait(20);
  equal(String(pages.selected), '2', 'en la última no da la vuelta');
  key(dots(indicator)[2]!, 'keydown', 'Home');
  await until(() => String(pages.selected) === '0', 'Inicio');
});

test('wheel: un gesto pasa una página; en la última deja seguir a la página', async () => {
  const { indicator, pages } = await mountPages('vertical wheel');
  const spin = (deltaY: number) => {
    const event = new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true });
    pages.firstElementChild!.dispatchEvent(event);
    return event.defaultPrevented;
  };
  equal(spin(60), true, 'la toma');
  await until(() => String(pages.selected) === '1', 'la siguiente');
  spin(60);
  await wait(30);
  equal(String(pages.selected), '1', 'el mismo gesto no pasa otra');
  await wait(500);
  spin(60);
  await until(() => String(pages.selected) === '2', 'otro gesto, otra');
  await wait(500);
  equal(spin(60), false, 'en la última la rueda sigue su camino');
  equal(spin(-60), true, 'hacia atrás sí');
  await until(() => String(pages.selected) === '1', 'la anterior');
  indicator.wheel = false;
  await settle(indicator);
  await wait(500);
  equal(spin(60), false, 'sin wheel, nada');
});

test('aspecto: en columna o en fila, del color principal y tenues los demás', async () => {
  const { indicator } = await mountPages('vertical');
  const [first, second] = dots(indicator).map((dot) => dot.getBoundingClientRect());
  equal(`${first!.left === second!.left} ${second!.top - first!.top} ${first!.width}`, 'true 12 12', 'en columna, cada 12px');
  const dot = (i: number) => getComputedStyle(dots(indicator)[i]!, '::before');
  equal(`${dot(0).width} ${dot(0).backgroundColor}`, '6px rgb(63, 81, 181)', 'el elegido');
  equal(dot(1).backgroundColor.startsWith('rgb(63, 81, 181') || dot(1).backgroundColor.includes('0.35'), true, `tenue: ${dot(1).backgroundColor}`);
  indicator.vertical = false;
  await settle(indicator);
  const [a, b] = dots(indicator).map((one) => one.getBoundingClientRect());
  equal(`${a!.top === b!.top} ${b!.left - a!.left}`, 'true 12', 'en fila');
});

await run();
