import '../iron-selector.js';
import type { IronSelector } from '../iron-selector.js';
import { count, equal, mountElement, run, settle, test, wait } from '../../test-support/harness.js';

const list = (attributes = '') =>
  `<iron-selector ${attributes}><div name="a">A</div><div name="b">B</div><div name="c">C</div></iron-selector>`;

async function mount(markup: string): Promise<IronSelector> {
  const element = await mountElement<IronSelector>('iron-selector', markup);
  await wait(0);
  return element;
}

const marked = (element: IronSelector) =>
  [...element.children].map((child, i) => (child.classList.contains('iron-selected') ? i : '')).join('');

test('selected por índice desde el marcado', async () => {
  const element = await mount(list('selected="1"'));
  equal(element.items.length, 3, 'elementos');
  equal(marked(element), '1', 'marcado');
  equal(element.selectedItem, element.children[1], 'selectedItem');
});

test('cambiar selected mueve la marca y avisa', async () => {
  const element = await mount(list());
  const values: unknown[] = [];
  element.addEventListener('selected-changed', (event) => values.push((event as CustomEvent).detail.value));
  const items = count(element, 'selected-item-changed');
  element.selected = 0;
  element.selected = 2;
  element.selected = 2;
  equal(marked(element), '2', 'marca');
  equal(values.join(), '0,2', 'avisos');
  equal(items() >= 2, true, 'selected-item-changed');
  element.selected = null;
  equal(marked(element), '', 'sin selección');
});

test('click selecciona y emite iron-activate, cancelable', async () => {
  const element = await mount(list());
  (element.children[1] as HTMLElement).click();
  equal(element.selected, 1, 'selected');
  element.addEventListener('iron-activate', (event) => event.preventDefault(), { once: true });
  (element.children[2] as HTMLElement).click();
  equal(element.selected, 1, 'cancelado');
});

test('iron-select e iron-deselect', async () => {
  const element = await mount(list('selected="0"'));
  const log: string[] = [];
  for (const type of ['iron-select', 'iron-deselect']) {
    element.addEventListener(type, (event) => log.push(`${type}:${(event as CustomEvent).detail.item.textContent}`));
  }
  element.selected = 1;
  equal(log.join(' '), 'iron-deselect:A iron-select:B', 'orden');
});

test('attr-for-selected, selected-attribute y selected-class', async () => {
  const element = await mount(list('attr-for-selected="name" selected="b" selected-attribute="chosen" selected-class="on"'));
  const second = element.children[1]!;
  equal(second.classList.contains('on'), true, 'clase');
  equal(second.hasAttribute('chosen'), true, 'atributo');
  element.attrForSelected = undefined;
  equal(element.selected, 1, 'traducido a índice');
});

test('multi alterna valores', async () => {
  const element = await mount(list('multi selected-values="[0]"'));
  equal(marked(element), '0', 'inicial');
  (element.children[2] as HTMLElement).click();
  equal(marked(element), '02', 'añadido');
  equal(element.selectedItems.length, 2, 'selectedItems');
  element.select(0);
  equal(marked(element), '2', 'quitado');
  equal(element.selectedValues.join(), '2', 'valores');
});

test('selectNext, selectPrevious y selectIndex dan la vuelta', async () => {
  const element = await mount(list());
  element.selectPrevious();
  equal(element.selected, 2, 'anterior desde nada');
  element.selectNext();
  equal(element.selected, 0, 'siguiente');
  element.selectIndex(1);
  equal(element.selected, 1, 'índice');
});

test('fallback-selection', async () => {
  const element = await mount(list('attr-for-selected="name" fallback-selection="c" selected="zz"'));
  await settle(element);
  equal(element.selected, 'c', 'alternativa');
});

test('selectable filtra y los hijos nuevos se detectan', async () => {
  const element = await mount('<iron-selector selectable="p" selected="1"><p>uno</p><hr></iron-selector>');
  equal(element.items.length, 1, 'filtrado');
  const added = document.createElement('p');
  element.append(added);
  await wait(0);
  equal(element.items.length, 2, 'nuevo');
  equal(added.classList.contains('iron-selected'), true, 'seleccionado al llegar');
  added.remove();
  await wait(0);
  equal(element.selectedItem, null, 'quitado');
});

await run();
