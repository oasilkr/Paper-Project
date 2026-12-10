/** Pruebas de `paper-fab` en navegador. Se abren con `test/index.html`. */
import '../paper-fab.js';
import '../../iron-icons/iron-icons.js';
import '../../paper-tooltip/paper-tooltip.js';
import type { PaperFab } from '../paper-fab.js';
import { equal, fixture, key, mountElement, pointerDown, pointerUp, run, settle, test, wait } from '../../test-support/harness.js';

const style = (element: Element, pseudo?: string) => getComputedStyle(element, pseudo);
const inner = (fab: PaperFab, selector: string) => fab.shadowRoot!.querySelector(selector) as HTMLElement | null;

test('tamaños, forma y colores del original', async () => {
  const fab = await mountElement<PaperFab>('paper-fab', '<paper-fab icon="add"></paper-fab>');
  const own = style(fab);
  equal(`${own.width} ${own.height} ${own.borderTopLeftRadius} ${own.paddingTop}`, '56px 56px 50% 16px', 'normal');
  equal(`${own.backgroundColor} ${own.color}`, 'rgb(255, 64, 129) rgb(255, 255, 255)', 'colores');
  fab.mini = true;
  await settle(fab);
  equal(`${style(fab).width} ${style(fab).paddingTop}`, '40px 8px', 'mini');
  const icon = inner(fab, 'iron-icon')!;
  equal(`${icon.getBoundingClientRect().width} ${icon.getBoundingClientRect().height}`, '24 24', 'icono de 24');
  fab.disabled = true;
  await settle(fab);
  equal(`${style(fab).backgroundColor} ${style(fab).color} ${fab.getAttribute('elevation')}`, 'rgb(224, 224, 224) rgb(158, 158, 158) 0', 'desactivado');
});

test('icono o texto; label es el nombre accesible', async () => {
  const fab = await mountElement<PaperFab>('paper-fab', '<paper-fab label="5"></paper-fab>');
  equal(`${inner(fab, 'iron-icon')} ${inner(fab, 'span')?.textContent}`, 'null 5', 'texto');
  equal(`${fab.getAttribute('role')} ${fab.getAttribute('aria-label')}`, 'button 5', 'accesible');
  fab.icon = 'add';
  await settle(fab);
  equal(`${Boolean(inner(fab, 'iron-icon'))} ${inner(fab, 'span')}`, 'true null', 'con icono');
  fab.label = '';
  await settle(fab);
  equal(fab.hasAttribute('aria-label'), false, 'sin label, sin aria-label');
});

test('elevación: 1 en reposo, 4 pulsado, 3 con foco de teclado', async () => {
  const fab = await mountElement<PaperFab>('paper-fab', '<paper-fab icon="add" label="a"></paper-fab>');
  equal(fab.getAttribute('elevation'), '1', 'reposo');
  pointerDown(fab);
  await settle(fab);
  equal(fab.getAttribute('elevation'), '4', 'pulsado');
  equal(Boolean(inner(fab, 'paper-ripple')), true, 'onda');
  pointerUp();
  await settle(fab);
  fab.blur();
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
  fab.focus();
  await settle(fab);
  equal(`${fab.getAttribute('elevation')} ${fab.classList.contains('keyboard-focus')}`, '3 true', 'teclado');
  equal(style(fab).backgroundColor, 'rgb(136, 14, 79)', 'fondo con foco');
});

test('Enter y Espacio lo pulsan', async () => {
  const fab = await mountElement<PaperFab>('paper-fab', '<paper-fab icon="add" label="a"></paper-fab>');
  let clicks = 0;
  fab.addEventListener('click', () => clicks++);
  key(fab, 'keydown', 'Enter');
  key(fab, 'keydown', ' ');
  key(fab, 'keyup', ' ');
  await wait(10);
  equal(clicks, 2, 'clics');
});

test('un rótulo dentro se ve; el texto suelto no', async () => {
  fixture.innerHTML = '<paper-fab icon="add" label="a" style="margin:60px">suelto<paper-tooltip animation="none">Añadir</paper-tooltip></paper-fab>';
  const fab = fixture.querySelector('paper-fab') as PaperFab;
  await settle(fab);
  const tooltip = fixture.querySelector('paper-tooltip') as HTMLElement & { show(): void };
  equal(fab.getBoundingClientRect().height, 56, 'el texto no lo agranda');
  tooltip.show();
  await wait(30);
  const box = tooltip.shadowRoot!.querySelector('#tooltip')!.getBoundingClientRect();
  equal(box.width > 0, true, 'rótulo visible');
});

await run();
