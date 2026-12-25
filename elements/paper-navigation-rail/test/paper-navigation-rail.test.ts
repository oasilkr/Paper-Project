/** Pruebas de `paper-navigation-rail`. */
import '../paper-navigation-rail.js';
import type { PaperNavigationRail } from '../paper-navigation-rail.js';
import '../../paper-navigation-item/paper-navigation-item.js';
import type { PaperNavigationItem } from '../../paper-navigation-item/paper-navigation-item.js';
import '../../paper-icon-button/paper-icon-button.js';
import { equal, fixture, key, run, settle, test, until, wait } from '../../test-support/harness.js';

const MARKUP = `<div style="display:flex;height:400px"><paper-navigation-rail selected="0" aria-label="Principal">
  <paper-icon-button slot="menu" icon="menu" expanded-icon="chevron-left" aria-label="Menú"></paper-icon-button>
  <paper-navigation-item>Uno</paper-navigation-item>
  <paper-navigation-item>Dos</paper-navigation-item>
  <paper-navigation-item secondary>Extra</paper-navigation-item></paper-navigation-rail>
  <main id="cuerpo" style="flex:1">Cuerpo</main></div>`;

async function mount(attributes = '') {
  fixture.innerHTML = MARKUP.replace('<paper-navigation-rail', `<paper-navigation-rail ${attributes}`);
  const rail = fixture.querySelector<PaperNavigationRail>('paper-navigation-rail')!;
  await settle(rail);
  await wait(30);
  return rail;
}

const width = (element: Element) => Math.round(element.getBoundingClientRect().width);
const items = (rail: PaperNavigationRail) => [...rail.querySelectorAll<HTMLElement>('paper-navigation-item')];

test('replegada: columna de 72px, rótulo debajo, el secundario no se ve', async () => {
  const rail = await mount();
  equal(width(rail), 72, 'ancho');
  equal(items(rail)[0]!.getAttribute('layout'), 'vertical', 'vertical');
  equal(getComputedStyle(items(rail)[2]!).display, 'none', 'secundario oculto');
  equal(items(rail).map((item) => item.hasAttribute('selected') ? 'X' : '.').join(''), 'X..', 'uno activo');
  const first = items(rail)[0]!.getBoundingClientRect();
  const second = items(rail)[1]!.getBoundingClientRect();
  equal(second.top >= first.bottom, true, 'de arriba abajo');
});

test('el menú la expande: ancho, destinos en horizontal, secundarios, cambio de icono; y la repliega', async () => {
  const rail = await mount();
  const menu = rail.querySelector<HTMLElement>('[slot=menu]')!;
  let events = 0;
  rail.addEventListener('expanded-changed', () => events++);
  menu.click();
  await until(() => rail.expanded, 'expandida');
  await settle(rail);
  await until(() => width(rail) === 256, 'ancho expandida');
  equal(items(rail)[0]!.getAttribute('layout'), 'horizontal', 'horizontal');
  equal(getComputedStyle(items(rail)[2]!).display !== 'none', true, 'secundario a la vista');
  equal(`${menu.getAttribute('icon')} ${menu.getAttribute('aria-expanded')}`, 'chevron-left true', 'icono del menú');
  menu.click();
  await until(() => !rail.expanded && width(rail) === 72, 'replegada');
  equal(`${menu.getAttribute('icon')} ${events}`, 'menu 2', 'vuelve');
});

test('modal expandida: no mueve el contenido; la capa, Escape y elegir la cierran; Tab no sale', async () => {
  const rail = await mount('modal');
  const body = fixture.querySelector<HTMLElement>('#cuerpo')!;
  const left = body.getBoundingClientRect().left;
  rail.toggle(true);
  await settle(rail);
  await wait(30);
  equal(`${width(rail)} ${body.getBoundingClientRect().left === left}`, '72 true', 'el contenido no se mueve');
  const panel = rail.shadowRoot!.querySelector('#panel')!;
  await until(() => width(panel) === 256, 'el panel es ancho');
  equal(!!rail.shadowRoot!.querySelector('#scrim'), true, 'con capa');
  rail.shadowRoot!.querySelector<HTMLElement>('#scrim')!.click();
  await until(() => !rail.expanded, 'la capa cierra');
  rail.toggle(true);
  await settle(rail);
  key(items(rail)[0]!, 'keydown', 'Escape');
  await until(() => !rail.expanded, 'Escape cierra');
  rail.toggle(true);
  await settle(rail);
  items(rail)[1]!.click();
  await until(() => !rail.expanded && rail.selected === 1, 'elegir cierra y elige');
});

test('modal: Tab da la vuelta contando también los enlaces normales del pie', async () => {
  const rail = await mount('modal');
  rail.insertAdjacentHTML('beforeend', '<a slot="footer" href="#ayuda">Ayuda</a>');
  rail.toggle(true);
  await settle(rail);
  const link = rail.querySelector<HTMLElement>('a')!;
  const tab = (from: HTMLElement, shiftKey = false) => {
    from.focus();
    const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, composed: true, cancelable: true });
    from.dispatchEvent(event);
    return `${event.defaultPrevented} ${document.activeElement?.localName}`;
  };
  equal(tab(link), 'true paper-icon-button', 'del enlace, que es el último, al menú');
  equal(tab(rail.querySelector<HTMLElement>('[slot=menu]')!, true), 'true a', 'y al revés');
  equal(tab(items(rail)[0]!).startsWith('false'), true, 'desde un destino, el navegador sigue al enlace');
});

test('se expande y se repliega poco a poco, sin que los iconos salten; al cargar, nada se mueve', async () => {
  const rail = await mount('expanded');
  const panel = rail.shadowRoot!.querySelector<HTMLElement>('#panel')!;
  const moving = () => panel.getAnimations().map((animation) => (animation as CSSTransition).transitionProperty);
  equal(`${width(rail)} ${moving()}`, '256 ', 'al cargar');
  const middle = () => {
    const box = items(rail)[0]!.getBoundingClientRect();
    return Math.round(box.left + box.width / 2);
  };
  rail.toggle(false);
  await settle(rail);
  equal(moving().includes('width'), true, 'se estrecha');
  equal(`${width(rail) > 72} ${middle()}`, `true ${Math.round(rail.getBoundingClientRect().left + 35.5)}`, 'los destinos ya están en su sitio');
  await until(() => width(rail) === 72, 'replegada');
  rail.toggle(true);
  await settle(rail);
  equal(`${moving().includes('width')} ${width(rail) < 256}`, 'true true', 'se ensancha');
  await until(() => width(rail) === 256, 'expandida');
});

test('modal: mientras se cierra sigue por encima del contenido, y la capa se va con ella', async () => {
  const rail = await mount('modal expanded');
  const panel = rail.shadowRoot!.querySelector<HTMLElement>('#panel')!;
  const scrim = rail.shadowRoot!.querySelector<HTMLElement>('#scrim')!;
  const look = () => `${getComputedStyle(panel).position} ${getComputedStyle(scrim).visibility}`;
  equal(`${width(panel)} ${look()} ${getComputedStyle(scrim).opacity}`, '256 fixed visible 1', 'abierta');
  const height = panel.offsetHeight;
  rail.toggle(false);
  await settle(rail);
  await wait(50);
  equal(`${width(panel) > 72 && width(panel) < 256} ${look()}`, 'true fixed visible', 'cerrándose');
  equal(panel.offsetHeight, height, 'de arriba abajo de la ventana');
  await until(() => look() === 'static hidden' && width(panel) === 72, 'cerrada');
  equal(getComputedStyle(scrim).opacity, '0', 'sin capa');
});

test('align center y teclado vertical', async () => {
  const rail = await mount('align="center"');
  const list = rail.shadowRoot!.querySelector<HTMLElement>('#items')!;
  equal(getComputedStyle(list).justifyContent, 'center', 'al centro');
  items(rail)[0]!.focus();
  key(items(rail)[0]!, 'keydown', 'ArrowDown');
  await wait(0);
  equal(document.activeElement === items(rail)[1], true, 'abajo');
  key(items(rail)[1]!, 'keydown', 'ArrowUp');
  await wait(0);
  equal(document.activeElement === items(rail)[0], true, 'arriba');
});

test('align="center" centra los destinos en la columna, no su texto', async () => {
  const rail = await mount('align="center" expanded');
  equal(getComputedStyle(items(rail)[0]!).textAlign, 'start', 'texto');
});

test('con el foco, el destino activo conserva su fondo: el del foco va encima', async () => {
  const rail = await mount('style="--paper-navigation-item-selected-background: rgb(232, 234, 246)"');
  const [one, two] = items(rail);
  const look = (item: HTMLElement) => `${getComputedStyle(item).backgroundColor} ${getComputedStyle(item, '::before').backgroundColor}`;
  one!.focus();
  equal(look(one!), 'rgb(232, 234, 246) rgba(0, 0, 0, 0.06)', 'el activo');
  two!.focus();
  equal(look(two!), 'rgba(0, 0, 0, 0) rgba(0, 0, 0, 0.06)', 'otro');
  equal(getComputedStyle(one!, '::before').content, 'none', 'sin el foco, nada');
});

test('href: los destinos son enlaces de verdad; se sigue y se elige con el puntero y con el teclado', async () => {
  fixture.innerHTML = `<paper-navigation-rail selected="uno" attr-for-selected="value" aria-label="Principal">
    <paper-navigation-item value="uno" href="#uno" icon="icons:home">Uno</paper-navigation-item>
    <paper-navigation-item value="dos" href="#dos" icon="icons:settings" badge="3">Dos</paper-navigation-item></paper-navigation-rail>`;
  const rail = fixture.querySelector<PaperNavigationRail>('paper-navigation-rail')!;
  await settle(rail);
  await wait(30);
  const [one, two] = items(rail) as PaperNavigationItem[];
  const area = two!.getBoundingClientRect();
  const link = two!.shadowRoot!.elementFromPoint(area.left + area.width / 2, area.top + area.height / 2) as HTMLAnchorElement;
  equal(`${link.localName} ${link.getAttribute('href')} ${two!.getAttribute('role')}`, 'a #dos link', 'debajo del puntero, el enlace');
  let again = 0;
  rail.addEventListener('navigation-reselect', () => again++);
  link.click();
  await wait(0);
  equal(`${location.hash} ${rail.selected}`, '#dos dos', 'con el puntero');
  one!.focus();
  key(one!, 'keydown', 'Enter');
  await wait(0);
  equal(`${location.hash} ${rail.selected} ${again}`, '#uno uno 0', 'con Intro');
  key(one!, 'keydown', 'Enter');
  equal(again, 1, 'el activo otra vez, un solo aviso');
  history.replaceState(null, '', '#');
});

test('si la página está en un sitio que no es ninguno de los destinos, ninguno queda activo', async () => {
  const inside = '<paper-navigation-item value="uno">Uno</paper-navigation-item><paper-navigation-item value="dos">Dos</paper-navigation-item>';
  fixture.innerHTML = `<paper-navigation-rail attr-for-selected="value" selected="ajustes">${inside}</paper-navigation-rail>`;
  const rail = fixture.querySelector<PaperNavigationRail>('paper-navigation-rail')!;
  await settle(rail);
  await wait(30);
  const active = () => items(rail).map((item) => (item.hasAttribute('selected') ? 'X' : '.')).join('');
  equal(`${active()} ${rail.selected}`, '.. ajustes', 'se respeta');
  const late = document.createElement('paper-navigation-item');
  late.setAttribute('value', 'ajustes');
  rail.append(late);
  await until(() => active() === '..X', 'si llega después, se activa');
  late.remove();
  await wait(30);
  equal(`${active()} ${rail.selected}`, '.. ajustes', 'y si se va, no se elige otro');
  fixture.innerHTML = `<paper-navigation-rail attr-for-selected="value">${inside}</paper-navigation-rail>`;
  const free = fixture.querySelector<PaperNavigationRail>('paper-navigation-rail')!;
  await until(() => free.selected === 'uno', 'sin decir nada, el primero');
});

run();
