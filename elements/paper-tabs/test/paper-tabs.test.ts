import type { PaperTab } from '../paper-tab.js';
import type { PaperTabs } from '../paper-tabs.js';
import type { NeonAnimatedPages } from '../../neon-animation/neon-animated-pages.js';
import '../paper-tabs.js';
import '../../neon-animation/neon-animated-pages.js';
import { count, equal, fixture, key, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

const THREE = '<paper-tab>Uno</paper-tab><paper-tab>Dos</paper-tab><paper-tab>Tres</paper-tab>';
const MANY = Array.from({ length: 12 }, (_, index) => `<paper-tab>Pestaña número ${index + 1}</paper-tab>`).join('');

const mount = async (attributes = 'selected="0"', tabs = THREE, style = 'width:300px') => {
  const element = await mountElement<PaperTabs>('paper-tabs', `<paper-tabs ${attributes} style="${style}">${tabs}</paper-tabs>`);
  for (const one of element.querySelectorAll('paper-tab')) await settle(one);
  return element;
};
const tab = (tabs: PaperTabs, index: number) => tabs.querySelectorAll('paper-tab')[index] as PaperTab;
const part = (tabs: PaperTabs, id: string) => tabs.shadowRoot!.getElementById(id)!;
const bar = (tabs: PaperTabs) => part(tabs, 'selectionBar');
const content = (element: PaperTab) => element.shadowRoot!.querySelector<HTMLElement>('.tab-content')!;
/** Color y opacidad del texto de cada pestaña. */
const texts = (tabs: PaperTabs) =>
  [...tabs.querySelectorAll('paper-tab')]
    .map((one) => {
      const { color, opacity } = getComputedStyle(content(one));
      return `${color} ${opacity}`;
    })
    .join('|');
/** La barra está quieta bajo la pestaña. */
const under = (tabs: PaperTabs, index: number) => () => {
  const a = bar(tabs).getBoundingClientRect();
  const b = tab(tabs, index).getBoundingClientRect();
  return !bar(tabs).className && Math.abs(a.left - b.left) < 0.6 && Math.abs(a.width - b.width) < 0.6;
};
const focused = (tabs: PaperTabs) => [...tabs.querySelectorAll('paper-tab')].indexOf(document.activeElement as PaperTab);
const press = (element: Element, value: string) => {
  key(element, 'keydown', value);
  key(element, 'keyup', value);
};
const pointer = (target: EventTarget, type: string, x: number) =>
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, button: 0, pointerId: 7, clientX: x }));

test('papeles, alto, reparto del ancho y opacidad', async () => {
  const tabs = await mount();
  equal(tabs.getAttribute('role'), 'tablist', 'lista');
  equal(tab(tabs, 0).getAttribute('role'), 'tab', 'pestaña');
  equal(tabs.getBoundingClientRect().height, 48, 'alto');
  equal(tab(tabs, 0).getBoundingClientRect().height, 48, 'alto de pestaña');
  const widths = [0, 1, 2].map((index) => tab(tabs, index).getBoundingClientRect().width);
  equal(Math.round(widths.reduce((sum, width) => sum + width)), 300, 'llenan');
  equal(tab(tabs, 0).getAttribute('aria-selected'), 'true', 'elegida');
  equal(tab(tabs, 1).getAttribute('aria-selected'), 'false', 'otra');
  await until(() => getComputedStyle(content(tab(tabs, 1))).opacity === '0.8', 'atenuada');
  equal(getComputedStyle(content(tab(tabs, 0))).opacity, '1', 'entera');
});

test('la barra queda bajo la elegida y es índigo, o del color pedido', async () => {
  const tabs = await mount('selected="1"');
  await until(under(tabs, 1), 'bajo la segunda');
  equal(getComputedStyle(bar(tabs)).borderBottomColor, 'rgb(63, 81, 181)', 'índigo');
  tabs.style.setProperty('--paper-tabs-selection-bar-color', 'rgb(1, 2, 3)');
  equal(getComputedStyle(bar(tabs)).borderBottomColor, 'rgb(1, 2, 3)', 'propio');
});

test('--paper-tab-content y --paper-tab-content-unselected: el texto se ve del color pedido, sin atenuar', async () => {
  const three = '<paper-tab>Uno</paper-tab><paper-tab link><a href="#dos">Dos</a></paper-tab><paper-tab disabled>Tres</paper-tab>';
  const tabs = await mount('selected="0"', three, 'width:300px;--paper-tab-content:rgb(63, 81, 181);--paper-tab-content-unselected:rgb(95, 99, 104)');
  const [chosen, other, disabled] = ['rgb(63, 81, 181) 1', 'rgb(95, 99, 104) 1', 'rgb(95, 99, 104) 0.38'];
  await until(() => texts(tabs) === [chosen, other, disabled].join('|'), 'la elegida, otra y una deshabilitada');
  equal(getComputedStyle(tabs.querySelector('a')!).color, 'rgb(95, 99, 104)', 'el enlace, como su pestaña');
  tabs.selected = 1;
  await until(() => texts(tabs) === [other, chosen, disabled].join('|'), 'al elegir otra');
});

test('solo con --paper-tab-content, las demás llevan ese color al 80 %; sin ninguna, el que heredan', async () => {
  const tabs = await mount('selected="0"', THREE, 'width:300px;color:rgb(9, 8, 7);--paper-tab-content:rgb(63, 81, 181)');
  await until(() => texts(tabs) === 'rgb(63, 81, 181) 1|rgb(63, 81, 181) 0.8|rgb(63, 81, 181) 0.8', 'con una');
  tabs.style.removeProperty('--paper-tab-content');
  await until(() => texts(tabs) === 'rgb(9, 8, 7) 1|rgb(9, 8, 7) 0.8|rgb(9, 8, 7) 0.8', 'sin ninguna');
});

test('al pulsar elige y la barra se estira y luego se encoge', async () => {
  const tabs = await mount();
  await until(under(tabs, 0), 'inicio');
  const changes = count(tabs, 'selected-changed');
  tab(tabs, 2).click();
  equal(String(tabs.selected), '2', 'elegida');
  equal(changes(), 1, 'un cambio');
  equal(bar(tabs).classList.contains('expand'), true, 'estirando');
  await until(() => bar(tabs).classList.contains('contract'), 'encogiendo');
  await until(under(tabs, 2), 'llega');
  tab(tabs, 0).click();
  await until(under(tabs, 0), 'vuelve');
});

test('no-slide la mueve de golpe; no-bar la quita; align-bottom la pone arriba', async () => {
  const tabs = await mount('selected="0" no-slide');
  await until(under(tabs, 0), 'inicio');
  tab(tabs, 2).click();
  equal(bar(tabs).className, '', 'sin fases');
  await until(under(tabs, 2), 'llega');
  tabs.alignBottom = true;
  await settle(tabs);
  equal(bar(tabs).getBoundingClientRect().top, tabs.getBoundingClientRect().top, 'arriba');
  tabs.noBar = true;
  await settle(tabs);
  equal(getComputedStyle(bar(tabs)).display, 'none', 'sin barra');
});

test('quitar la selección retira la barra', async () => {
  const tabs = await mount();
  await until(under(tabs, 0), 'inicio');
  tabs.selected = undefined;
  await until(() => bar(tabs).getBoundingClientRect().width === 0, 'sin barra');
});

test('la barra sigue los cambios de tamaño y de pestañas', async () => {
  const tabs = await mount('selected="1"');
  await until(under(tabs, 1), 'inicio');
  tabs.style.width = '600px';
  await until(under(tabs, 1), 'más ancho');
  const first = document.createElement('paper-tab');
  first.textContent = 'Cero';
  tabs.prepend(first);
  await until(() => tabs.selectedItem === tab(tabs, 1) && under(tabs, 1)(), 'pestaña nueva');
  tabs.style.display = 'none';
  await wait(50);
  tabs.style.display = '';
  await until(under(tabs, 1), 'tras ocultar');
});

test('flechas laterales mueven el foco sin elegir; Enter y arriba eligen', async () => {
  const tabs = await mount();
  tab(tabs, 0).focus();
  press(tab(tabs, 0), 'ArrowRight');
  equal(focused(tabs), 1, 'derecha');
  equal(String(tabs.selected), '0', 'sin elegir');
  press(tab(tabs, 1), 'Enter');
  equal(String(tabs.selected), '1', 'Enter');
  press(tab(tabs, 1), 'ArrowLeft');
  press(tab(tabs, 0), 'ArrowLeft');
  equal(focused(tabs), 2, 'da la vuelta');
  press(tab(tabs, 2), 'ArrowUp');
  equal(String(tabs.selected), '2', 'arriba');
  press(tab(tabs, 2), 'Home');
  equal(focused(tabs), 0, 'inicio');
  press(tab(tabs, 0), 'End');
  equal(focused(tabs), 2, 'fin');
  press(tab(tabs, 2), ' ');
  equal([0, 1, 2].map((index) => tab(tabs, index).tabIndex).join(), '-1,-1,0', 'una tabulable');
});

test('en RTL las flechas se invierten y una deshabilitada se salta', async () => {
  const tabs = await mount('selected="0" dir="rtl"', '<paper-tab>Uno</paper-tab><paper-tab disabled>Dos</paper-tab><paper-tab>Tres</paper-tab>');
  tab(tabs, 0).focus();
  press(tab(tabs, 0), 'ArrowLeft');
  equal(focused(tabs), 2, 'izquierda avanza');
  tab(tabs, 1).click();
  equal(String(tabs.selected), '0', 'deshabilitada');
  await until(under(tabs, 0), 'barra');
});

test('autoselect elige tras la espera y un clic la cancela', async () => {
  const tabs = await mount('selected="0" autoselect autoselect-delay="200"');
  tab(tabs, 0).focus();
  press(tab(tabs, 0), 'ArrowRight');
  await wait(60);
  equal(String(tabs.selected), '0', 'espera');
  await until(() => String(tabs.selected) === '1', 'elegida');
  press(tab(tabs, 1), 'ArrowRight');
  tab(tabs, 0).click();
  await wait(300);
  equal(String(tabs.selected), '0', 'cancelada');
});

test('sin autoselect las flechas no eligen', async () => {
  const tabs = await mount();
  tab(tabs, 0).focus();
  press(tab(tabs, 0), 'ArrowRight');
  await wait(60);
  equal(String(tabs.selected), '0', 'igual');
});

test('noink se hereda, también por las pestañas nuevas', async () => {
  const tabs = await mount('selected="0" noink');
  equal(tab(tabs, 0).noink, true, 'primera');
  const extra = document.createElement('paper-tab');
  tabs.append(extra);
  await until(() => extra.noink, 'nueva');
  tabs.noink = false;
  await settle(tabs);
  equal(tab(tabs, 0).noink, false, 'quitado');
});

test('sin noink se respeta el de una pestaña, y la onda es índigo', async () => {
  const tabs = await mount('selected="0"', '<paper-tab noink>Uno</paper-tab><paper-tab>Dos</paper-tab>');
  equal(tab(tabs, 0).noink, true, 'propio');
  equal(getComputedStyle(tab(tabs, 1).getRipple()).color, 'rgb(63, 81, 181)', 'onda');
  tab(tabs, 1).style.setProperty('--paper-tab-ink', 'rgb(4, 5, 6)');
  equal(getComputedStyle(tab(tabs, 1).getRipple()).color, 'rgb(4, 5, 6)', 'propia');
});

test('link: pulsar la pestaña pulsa su enlace una vez', async () => {
  const tabs = await mount('selected="0"', '<paper-tab>Uno</paper-tab><paper-tab link><a href="#destino">Dos</a></paper-tab>');
  const anchor = tabs.querySelector('a')!;
  equal(anchor.getAttribute('tabindex'), '-1', 'fuera de la tabulación');
  equal(Math.round(anchor.getBoundingClientRect().width), Math.round(tab(tabs, 1).getBoundingClientRect().width), 'llena la pestaña');
  equal(anchor.getBoundingClientRect().height, 48, 'a lo alto');
  let clicks = 0;
  anchor.addEventListener('click', (event) => {
    clicks++;
    event.preventDefault();
  });
  tab(tabs, 1).click();
  equal(clicks, 1, 'desde la pestaña');
  equal(String(tabs.selected), '1', 'elegida');
  anchor.click();
  equal(clicks, 2, 'desde el enlace');
  tab(tabs, 1).focus();
  press(tab(tabs, 1), 'Enter');
  equal(clicks, 3, 'con Enter');
});

test('sin scrollable no hay botones; con él aparecen según el extremo', async () => {
  const plain = await mount();
  equal(getComputedStyle(part(plain, 'left')).display, 'none', 'sin botones');
  const tabs = await mount('selected="0" scrollable', MANY);
  await until(() => part(tabs, 'right').className === '', 'derecha visible');
  equal(part(tabs, 'left').className, 'not-visible', 'izquierda no');
  equal(part(tabs, 'right').getAttribute('aria-hidden'), 'true', 'oculto a lectores');
  tabs.hideScrollButtons = true;
  await settle(tabs);
  equal(getComputedStyle(part(tabs, 'right')).display, 'none', 'ocultos');
});

test('mantener una flecha desplaza y soltar la detiene', async () => {
  const tabs = await mount('selected="0" scrollable', MANY);
  const container = part(tabs, 'tabsContainer');
  pointer(part(tabs, 'right'), 'pointerdown', 0);
  await until(() => container.scrollLeft > 60, 'desplaza');
  pointer(window, 'pointerup', 0);
  const stopped = container.scrollLeft;
  await wait(80);
  equal(container.scrollLeft, stopped, 'parado');
  await settle(tabs);
  equal(part(tabs, 'left').className, '', 'ya se puede volver');
});

test('elegir una pestaña fuera de la vista la trae', async () => {
  const tabs = await mount('selected="0" scrollable', MANY);
  const container = part(tabs, 'tabsContainer');
  tabs.selected = 11;
  await until(() => tab(tabs, 11).getBoundingClientRect().right <= container.getBoundingClientRect().right + 1, 'al final');
  await until(under(tabs, 11), 'barra');
  await settle(tabs);
  equal(part(tabs, 'right').className, 'not-visible', 'tope');
  tabs.selected = 0;
  await until(() => container.scrollLeft === 0, 'al principio');
});

test('en RTL los botones también siguen los extremos', async () => {
  const tabs = await mount('selected="0" scrollable dir="rtl"', MANY);
  await until(() => part(tabs, 'left').className === '', 'izquierda visible');
  equal(part(tabs, 'right').className, 'not-visible', 'derecha no');
  tabs.selected = 11;
  await until(() => part(tabs, 'left').className === 'not-visible', 'tope');
});

test('arrastrar desplaza sin elegir; con disable-drag no', async () => {
  const tabs = await mount('selected="0" scrollable', MANY);
  const container = part(tabs, 'tabsContainer');
  const second = tab(tabs, 1);
  pointer(second, 'pointerdown', 200);
  pointer(window, 'pointermove', 140);
  pointer(window, 'pointermove', 100);
  pointer(window, 'pointerup', 100);
  second.click();
  equal(container.scrollLeft, 100, 'desplazado');
  equal(String(tabs.selected), '0', 'sin elegir');
  await wait(20);
  second.click();
  equal(String(tabs.selected), '1', 'el siguiente clic sí');
  tabs.disableDrag = true;
  await settle(tabs);
  const before = container.scrollLeft;
  pointer(tab(tabs, 2), 'pointerdown', 200);
  pointer(window, 'pointermove', 100);
  pointer(window, 'pointerup', 100);
  equal(container.scrollLeft, before, 'quieto');
});

test('fit-container estira las pestañas que caben', async () => {
  const tabs = await mount('selected="0" scrollable', THREE, 'width:600px');
  const total = () => Math.round([0, 1, 2].reduce((sum, index) => sum + tab(tabs, index).getBoundingClientRect().width, 0));
  equal(total() < 500, true, 'a su medida');
  tabs.fitContainer = true;
  await settle(tabs);
  // Cada botón ocupa 48 px más 4 px de margen a cada lado, como el original.
  equal(total(), 600 - 2 * 56, 'llenan lo que dejan los botones');
  await until(under(tabs, 0), 'barra');
});

test('for copia la selección en otro elemento, sin script', async () => {
  fixture.innerHTML = `<paper-tabs for="vistas" selected="1">${THREE}</paper-tabs>
    <neon-animated-pages id="vistas" style="height:60px"><div>A</div><div>B</div><div>C</div></neon-animated-pages>`;
  const tabs = fixture.querySelector('paper-tabs')!;
  const pages = fixture.querySelector('neon-animated-pages') as NeonAnimatedPages;
  await settle(tabs);
  await until(() => String(pages.selected) === '1', 'inicial');
  tab(tabs, 2).click();
  equal(String(pages.selected), '2', 'sigue');
});

test('for respeta attr-for-selected', async () => {
  fixture.innerHTML = `<paper-tabs for="v" attr-for-selected="name" selected="b"><paper-tab name="a">A</paper-tab><paper-tab name="b">B</paper-tab></paper-tabs>
    <neon-animated-pages id="v" attr-for-selected="name" style="height:60px"><div name="a">A</div><div name="b">B</div></neon-animated-pages>`;
  const tabs = fixture.querySelector('paper-tabs')!;
  const pages = fixture.querySelector('neon-animated-pages') as NeonAnimatedPages;
  await settle(tabs);
  await until(() => pages.selectedItem?.getAttribute('name') === 'b', 'inicial');
  tab(tabs, 0).click();
  equal(pages.selectedItem?.getAttribute('name'), 'a', 'sigue');
});

test('for: si otro cambia las páginas, la pestaña las sigue', async () => {
  fixture.innerHTML = `<paper-tabs for="vistas" selected="0">${THREE}</paper-tabs>
    <neon-animated-pages id="vistas" style="height:60px"><div>A</div><div>B</div><div>C</div></neon-animated-pages>`;
  const tabs = fixture.querySelector('paper-tabs')!;
  const pages = fixture.querySelector('neon-animated-pages') as NeonAnimatedPages;
  await settle(tabs);
  await until(() => String(pages.selected) === '0', 'inicial');
  const changes = count(tabs, 'selected-changed');
  pages.selected = 2;
  await until(() => String(tabs.selected) === '2', 'la pestaña sigue a las páginas');
  equal(`${tab(tabs, 2).classList.contains('iron-selected')} ${changes()} ${String(pages.selected)}`, 'true 1 2', 'una vez, sin rebote');
  tab(tabs, 1).click();
  equal(String(pages.selected), '1', 'y las pestañas siguen mandando');
});

const wired = async (markup: string) => {
  fixture.innerHTML = markup;
  const tabs = fixture.querySelector('paper-tabs')!;
  await settle(tabs);
  await wait(20);
  return tabs;
};
const panel = (index: number) => fixture.querySelector('neon-animated-pages')!.children[index] as HTMLElement;
/** Para cada pestaña, a qué página dice controlar y si esa página le toma el nombre. */
const links = (tabs: PaperTabs) =>
  [...tabs.querySelectorAll('paper-tab')].map((one) => {
    const target = document.getElementById(one.getAttribute('aria-controls') ?? '');
    if (!target) return '-';
    const both = target.getAttribute('role') === 'tabpanel' && target.getAttribute('aria-labelledby') === one.id;
    return `${[...target.parentElement!.children].indexOf(target)}${both ? '' : '?'}`;
  }).join();

test('for enlaza cada pestaña con su página para lectores de pantalla', async () => {
  const tabs = await wired(`<paper-tabs for="p" selected="0">${THREE}</paper-tabs>
    <neon-animated-pages id="p"><div>A</div><div id="propia">B</div><div>C</div></neon-animated-pages>`);
  equal(links(tabs), '0,1,2', 'enlaces');
  equal(panel(1).id, 'propia', 'conserva su id');
  equal(new Set([0, 1, 2].map((index) => panel(index).id)).size, 3, 'ids distintos');
  tab(tabs, 2).click();
  equal(links(tabs), '0,1,2', 'tras elegir');
});

test('el enlace sigue attr-for-selected, no el orden', async () => {
  const tabs = await wired(`<paper-tabs for="p" attr-for-selected="name" selected="a"><paper-tab name="a">A</paper-tab><paper-tab name="b">B</paper-tab><paper-tab name="z">Z</paper-tab></paper-tabs>
    <neon-animated-pages id="p" attr-for-selected="name"><div name="b">B</div><div name="a">A</div></neon-animated-pages>`);
  equal(links(tabs), '1,0,-', 'enlaces');
});

test('el enlace no pisa lo que ponga la página', async () => {
  const tabs = await wired(`<paper-tabs for="p" selected="0"><paper-tab aria-controls="otra">Uno</paper-tab><paper-tab>Dos</paper-tab></paper-tabs>
    <neon-animated-pages id="p"><div>A</div><div role="group" aria-label="Mía">B</div></neon-animated-pages>`);
  equal(tab(tabs, 0).getAttribute('aria-controls'), 'otra', 'aria-controls');
  equal([panel(1).getAttribute('role'), panel(1).getAttribute('aria-label'), panel(1).getAttribute('aria-labelledby')].join(), 'group,Mía,', 'página');
});

test('el enlace sigue lo que se añade o quita, y se deshace sin for', async () => {
  const tabs = await wired(`<paper-tabs for="p" selected="0">${THREE}</paper-tabs><neon-animated-pages id="p"><div>A</div></neon-animated-pages>`);
  equal(links(tabs), '0,-,-', 'una página');
  panel(0).parentElement!.insertAdjacentHTML('beforeend', '<div>B</div>');
  await until(() => links(tabs) === '0,1,-', 'página añadida');
  tab(tabs, 0).remove();
  await until(() => links(tabs) === '0,1', 'pestaña quitada');
  tabs.for = null;
  await settle(tabs);
  equal(links(tabs), '-,-', 'sin enlaces');
  equal([panel(0).getAttribute('role'), panel(0).getAttribute('aria-labelledby')].join(), ',', 'página limpia');
});

test('unas páginas insertadas después se enlazan al cambiar de pestaña', async () => {
  const tabs = await wired(`<paper-tabs for="tarde" selected="0">${THREE}</paper-tabs>`);
  tabs.insertAdjacentHTML('afterend', '<neon-animated-pages id="tarde"><div>A</div><div>B</div><div>C</div></neon-animated-pages>');
  tab(tabs, 1).click();
  await until(() => links(tabs) === '0,1,2', 'enlazadas');
});

test('for hacia algo que no son páginas no le cambia los papeles', async () => {
  const tabs = await wired(`<paper-tabs for="x" selected="0">${THREE}</paper-tabs><div id="x"><p>A</p></div>`);
  equal(links(tabs), '-,-,-', 'sin enlaces');
  equal(fixture.querySelector('p')!.getAttribute('role'), null, 'sin papel');
});

run();
