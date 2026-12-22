/** Pruebas de `iron-list` en navegador. Se abren con `test/index.html`. */
import { html } from 'lit';
import '../iron-list.js';
import '../../paper-button/paper-button.js';
import '../../paper-item/paper-item.js';
import '../../paper-checkbox/paper-checkbox.js';
import type { IronList } from '../iron-list.js';
import { count, equal, fixture, key, run, settle, test, until, wait } from '../../test-support/harness.js';

const frame = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
const people = (n: number) => Array.from({ length: n }, (_, i) => ({ name: `P${i}`, vip: i % 2 === 0 }));

async function list(markup: string, items?: unknown[]): Promise<IronList> {
  fixture.innerHTML = markup;
  const element = fixture.querySelector('iron-list') as IronList;
  if (items) element.items = items;
  await settle(element);
  await frame();
  return element;
}

const rows = (element: IronList) => [...element.children].filter((one) => one.localName !== 'template') as HTMLElement[];
const shown = (element: IronList) =>
  rows(element)
    .map((one) => Number(element.modelForElement(one)?.['index']))
    .sort((a, b) => a - b);

const TEMPLATE = `<template><paper-item data-index$="[[index]]" class$="[[item.name]]" title$="[[!item.vip]]" disabled="[[!item.vip]]">[[item.name]] / [[index]] / [[selected]]</paper-item></template>`;

test('con mil datos solo crea las filas que se ven; enlaces de texto, atributo y propiedad', async () => {
  const element = await list(`<iron-list style="height:200px">${TEMPLATE}</iron-list>`, people(1000));
  const all = rows(element);
  equal(all.length > 3 && all.length < 20, true, `pocas filas (${all.length})`);
  const first = element.querySelector('[data-index="0"]') as HTMLElement & { disabled: boolean };
  equal(first.textContent, 'P0 / 0 / false', 'texto');
  equal(`${first.className} ${first.getAttribute('title')} ${first.disabled}`, 'P0 null false', 'atributos y propiedad');
  const second = element.querySelector('[data-index="1"]') as HTMLElement & { disabled: boolean };
  equal(`${second.getAttribute('title')} ${second.disabled}`, ' true', 'negados');
  const height = first.offsetHeight;
  equal(element.shadowRoot!.querySelector<HTMLElement>('#items')!.style.height, `${height * 1000}px`, 'alto total');
  equal(getComputedStyle(element).overflowY, 'auto', 'se desplaza sola');
});

test('al desplazar reutiliza las filas; primera y última visibles; scrollToIndex', async () => {
  const element = await list(`<iron-list style="height:200px">${TEMPLATE}</iron-list>`, people(1000));
  const before = rows(element).length;
  const height = (element.querySelector('[data-index="0"]') as HTMLElement).offsetHeight;
  element.scrollTop = height * 300;
  element.dispatchEvent(new Event('scroll'));
  await frame();
  equal(element.firstVisibleIndex, 300, 'primera');
  equal(element.lastVisibleIndex, 300 + Math.ceil(200 / height) - 1, 'última');
  equal(shown(element).includes(300) && !shown(element).includes(0), true, 'filas nuevas');
  // Lo visible y medio alto de margen a cada lado (al menos 100 px).
  equal(rows(element).length <= Math.ceil(400 / height) + 2 && before <= Math.ceil(300 / height) + 1, true, 'reutilizadas');
  element.scrollToIndex(750);
  await frame();
  equal(`${element.firstVisibleIndex} ${element.scrollTop}`, `750 ${height * 750}`, 'scrollToIndex');
  const row = element.querySelector('[data-index="750"]') as HTMLElement;
  equal(Math.round(row.getBoundingClientRect().top - element.getBoundingClientRect().top), 0, 'arriba del todo');
});

test('filas de alto distinto: cada una en su sitio, y se recolocan si cambian', async () => {
  const items = Array.from({ length: 50 }, (_, i) => ({ h: 20 + (i % 3) * 20 }));
  const element = await list(`<iron-list style="height:300px"><template><div style$="height: [[item.h]]px">[[index]]</div></template></iron-list>`, items);
  const tops = [0, 1, 2, 3].map((i) => {
    const row = [...rows(element)].find((one) => one.textContent === String(i))!;
    return Math.round(row.getBoundingClientRect().top - element.getBoundingClientRect().top);
  });
  equal(tops.join(), '0,20,60,120', 'apiladas');
  const first = rows(element).find((one) => one.textContent === '0')!;
  first.style.height = '100px';
  await until(() => {
    const next = rows(element).find((one) => one.textContent === '1')!;
    return Math.round(next.getBoundingClientRect().top - element.getBoundingClientRect().top) === 100;
  }, 'recolocada');
});

test('selección: clic en la fila sí, en un control de dentro no; una o varias', async () => {
  const element = await list(
    `<iron-list style="height:200px" selection-enabled><template><paper-item>[[item.name]]<paper-checkbox aria-label="c"></paper-checkbox></paper-item></template></iron-list>`,
    people(20),
  );
  const changes = count(element, 'selected-item-changed');
  const [a, b] = rows(element);
  a!.click();
  equal(`${element.selectedItem === element.items![0]} ${a!.classList.contains('iron-selected')} ${a!.getAttribute('aria-selected')}`, 'true true true', 'elegida');
  b!.click();
  equal(`${element.selectedItem === element.items![1]} ${a!.classList.contains('iron-selected')} ${changes()}`, 'true false 2', 'una sola');
  (b!.querySelector('paper-checkbox') as HTMLElement).click();
  equal(element.selectedItem === element.items![1], true, 'la casilla no cambia la selección');
  element.multiSelection = true;
  await settle(element);
  element.selectIndex(3);
  element.selectIndex(5);
  element.toggleSelectionForIndex(3);
  equal(`${element.selectedItem} ${element.selectedItems.map((one) => (one as { name: string }).name).join()}`, 'null P5', 'varias');
  element.items = element.items!.slice(6);
  await settle(element);
  equal(element.selectedItems.length, 0, 'sin los datos que ya no están');
});

test('teclado: solo una fila entra con Tab; flechas mueven el foco; Enter elige', async () => {
  const element = await list(`<iron-list style="height:150px" selection-enabled>${TEMPLATE}</iron-list>`, people(100));
  const zeros = () => rows(element).filter((one) => one.tabIndex === 0);
  equal(`${zeros().length} ${zeros()[0]?.dataset['index']}`, '1 0', 'tabindex');
  element.focusItem(0);
  key(document.activeElement!, 'keydown', 'ArrowDown');
  await frame();
  equal((document.activeElement as HTMLElement).dataset['index'], '1', 'abajo');
  key(document.activeElement!, 'keydown', 'Enter');
  equal(element.selectedItem === element.items![1], true, 'Enter elige');
  element.focusItem(60);
  await frame();
  equal(`${(document.activeElement as HTMLElement).dataset['index']} ${zeros().length} ${zeros()[0]?.dataset['index']}`, '60 1 60', 'lejos');
  key(document.activeElement!, 'keydown', 'ArrowUp');
  equal((document.activeElement as HTMLElement).dataset['index'], '59', 'arriba');
});

test('grid: filas por línea según el ancho, centradas', async () => {
  const element = await list(
    `<iron-list grid style="height:200px;width:330px"><template><div style="width:100px;height:50px">[[index]]</div></template></iron-list>`,
    Array.from({ length: 40 }, (_, i) => i),
  );
  await frame();
  const left = element.getBoundingClientRect().left;
  const place = (i: number) => {
    const box = rows(element).find((one) => one.textContent === String(i))!.getBoundingClientRect();
    return `${Math.round(box.left - left)},${Math.round(box.top - element.getBoundingClientRect().top)}`;
  };
  const width = element.shadowRoot!.querySelector<HTMLElement>('#items')!.clientWidth;
  const offset = Math.floor((width - 300) / 2);
  equal(`${place(0)} ${place(2)} ${place(3)}`, `${offset},0 ${offset + 200},0 ${offset},50`, 'posiciones');
  equal(element.shadowRoot!.querySelector<HTMLElement>('#items')!.style.height, `${Math.ceil(40 / 3) * 50}px`, 'alto');
});

test('scroll-target="document": la página se desplaza', async () => {
  const element = await list(`<iron-list scroll-target="document">${TEMPLATE}</iron-list>`, people(500));
  equal(getComputedStyle(element).overflowY, 'visible', 'no se desplaza sola');
  const height = (element.querySelector('[data-index="0"]') as HTMLElement).offsetHeight;
  element.scrollToIndex(200);
  await frame();
  const row = element.querySelector('[data-index="200"]') as HTMLElement;
  equal(Math.round(row.getBoundingClientRect().top), 0, 'arriba de la ventana');
  equal(rows(element).length < Math.ceil(innerHeight / height) * 3, true, 'pocas filas');
  window.scrollTo(0, 0);
});

test('renderItem con Lit, JSON en el atributo, as e index-as', async () => {
  const element = await list(`<iron-list style="height:100px" items='["a","b","c"]' as="letra" index-as="n"><template><span>[[n]]:[[letra]]</span></template></iron-list>`);
  equal(rows(element).map((one) => one.textContent).join(' '), '0:a 1:b 2:c', 'plantilla');
  element.renderItem = (item, index) => html`<b>${index}-${item}</b>`;
  await settle(element);
  await frame();
  equal(rows(element).map((one) => one.textContent).join(' '), '0-a 1-b 2-c', 'renderItem');
  await wait(10);
});

test('enlaces seguros: ni manejadores, ni HTML, ni href javascript:', async () => {
  const items = [{ name: '<b>x</b>', code: 'alert(1)', url: ' java\tscript:alert(1)', ok: 'https://example.com/a' }];
  const element = await list(
    `<iron-list style="height:100px"><template><div><a onclick$="[[item.code]]" href$="[[item.url]]" title$="[[item.name]]">[[item.name]]</a><a href="[[item.ok]]"></a><span inner-h-t-m-l="[[item.name]]"></span></div></template></iron-list>`,
    items,
  );
  const [bad, good] = [...rows(element)[0]!.querySelectorAll('a')];
  const span = rows(element)[0]!.querySelector('span')!;
  equal(`${bad!.hasAttribute('onclick')} ${bad!.hasAttribute('href')} ${bad!.title} ${bad!.textContent}`, 'false false <b>x</b> <b>x</b>', 'texto como texto; sin onclick ni javascript:');
  equal(`${good!.getAttribute('href')} ${span.innerHTML}`, 'https://example.com/a ', 'una dirección normal sí; innerHTML no');
});

const PLAIN = '<template><div style="height:30px">[[item.name]]</div></template>';

test('con elección es un listbox y sin ella una lista: rol, posición y total de cada fila', async () => {
  const element = await list(`<iron-list style="height:90px" selection-enabled multi-selection>${PLAIN}</iron-list>`, people(500));
  const row = (text: string) => {
    const one = rows(element).find((each) => each.textContent === text)!;
    return ['role', 'aria-selected', 'aria-posinset', 'aria-setsize'].map((name) => one.getAttribute(name)).join();
  };
  equal(`${element.getAttribute('role')} ${element.getAttribute('aria-multiselectable')}`, 'listbox true', 'lista');
  equal(row('P0'), 'option,false,1,500', 'fila');
  element.scrollToIndex(200);
  await frame();
  equal(row('P200'), 'option,false,201,500', 'fila reutilizada');
  element.multiSelection = false;
  await settle(element);
  equal(element.hasAttribute('aria-multiselectable'), false, 'una sola');
  element.selectionEnabled = false;
  await settle(element);
  equal(`${element.getAttribute('role')} ${row('P200')}`, 'list listitem,,201,500', 'sin elección');
  element.selectionEnabled = true;
  await settle(element);
  equal(`${element.getAttribute('role')} ${row('P200')}`, 'listbox option,false,201,500', 'otra vez con ella');
});

test('un paper-item es una opción si se puede elegir y, si no, un elemento de la lista', async () => {
  const element = await list('<iron-list style="height:200px"><template><paper-item>[[item.name]]</paper-item></template></iron-list>', people(5));
  const says = () => `${element.getAttribute('role')} ${['role', 'aria-posinset', 'aria-setsize'].map((name) => rows(element)[1]!.getAttribute(name)).join()}`;
  equal(says(), 'list listitem,2,5', 'sin elección');
  element.selectionEnabled = true;
  await settle(element);
  equal(says(), 'listbox option,2,5', 'con ella');
});

test('al llegar a una fila con el teclado se lee lo que lleva, salvo que la página le dé un nombre', async () => {
  const element = await list('<iron-list style="height:90px"><template><div aria-labelledby$="[[item.por]]" style="height:30px">[[item.name]]</div></template></iron-list>', [{ name: 'Ana' }, { name: 'Luis', por: 'rotulo' }]);
  const [ana, luis] = rows(element);
  equal(ana!.ariaLabelledByElements?.[0] === ana, true, 'su propio contenido');
  equal(luis!.getAttribute('aria-labelledby'), 'rotulo', 'el que le da la página');
});

test('una fila que ya es otra cosa (un enlace, un botón) lo sigue siendo', async () => {
  const says = (element: IronList) => `${element.getAttribute('role')} ${['role', 'aria-setsize'].map((name) => rows(element)[0]!.getAttribute(name)).join()}`;
  const links = await list('<iron-list style="height:90px"><template><a href="#uno" style="display:block;height:30px">[[item.name]]</a></template></iron-list>', people(5));
  equal(says(links), 'null ,', 'enlaces');
  links.selectionEnabled = true;
  await settle(links);
  equal(says(links), 'listbox option,5', 'enlaces que se eligen');
  links.selectionEnabled = false;
  await settle(links);
  equal(says(links), 'null ,', 'enlaces otra vez');
  equal(says(await list('<iron-list style="height:90px"><template><paper-button>[[item.name]]</paper-button></template></iron-list>', people(5))), 'null button,', 'botones');
  equal(says(await list('<iron-list style="height:90px"><template><div role="article" style="height:30px">[[item.name]]</div></template></iron-list>', people(5))), 'null article,', 'lo que diga la página');
  equal(says(await list('<iron-list style="height:90px"><template><div role$="[[item.papel]]" style="height:30px">[[item.name]]</div></template></iron-list>', people(5).map((one) => ({ ...one, papel: 'article' })))), 'null article,', 'y lo que diga con un enlace de datos');
});

test('respeta los roles del autor, en la lista y en las filas', async () => {
  const own = await list(`<iron-list role="grid" style="height:90px" selection-enabled>${PLAIN}</iron-list>`, people(5));
  equal(`${own.getAttribute('role')} ${rows(own)[0]!.hasAttribute('role')}`, 'grid false', 'lista');
  own.selectionEnabled = false;
  await settle(own);
  equal(own.getAttribute('role'), 'grid', 'no se lo quita');
  const items = await list('<iron-list style="height:200px" selection-enabled><template><paper-item>[[item.name]]</paper-item></template></iron-list>', people(5));
  equal(`${rows(items)[0]!.getAttribute('role')} ${rows(items)[0]!.getAttribute('aria-setsize')}`, 'option 5', 'paper-item');
  items.selectionEnabled = false;
  await settle(items);
  equal(rows(items)[0]!.getAttribute('role'), 'listitem', 'sin elección ya no es una opción');
});

await run();
