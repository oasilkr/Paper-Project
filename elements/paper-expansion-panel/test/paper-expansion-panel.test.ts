/** Pruebas de `paper-expansion-panel` y `paper-accordion` en navegador. Se abren con `test/index.html`. */
import '../paper-accordion.js';
import '../../paper-button/paper-button.js';
import '../../paper-checkbox/paper-checkbox.js';
import '../../paper-dropdown-menu/paper-dropdown-menu.js';
import '../../paper-item/paper-item.js';
import '../../paper-listbox/paper-listbox.js';
import '../../paper-tooltip/paper-tooltip.js';
import type { IronCollapse } from '../../iron-collapse/iron-collapse.js';
import type { PaperRipple } from '../../paper-ripple/paper-ripple.js';
import type { PaperAccordion } from '../paper-accordion.js';
import type { PaperExpansionPanel } from '../paper-expansion-panel.js';
import { count, equal, fixture, key, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

const $ = <T extends Element = HTMLElement>(selector: string) => fixture.querySelector(selector) as unknown as T;
const one = <T extends Element = HTMLElement>(panel: Element, selector: string) => panel.shadowRoot!.querySelector(selector) as unknown as T;
const button = (panel: Element) => one<HTMLButtonElement>(panel, 'button');
const header = (panel: Element) => one(panel, '.header');
const body = (panel: Element) => one<IronCollapse>(panel, 'iron-collapse');
const height = (element: Element) => Math.round(element.getBoundingClientRect().height);

async function mount(markup: string): Promise<PaperExpansionPanel> {
  const panel = await mountElement<PaperExpansionPanel>('paper-expansion-panel', `<div style="width: 400px">${markup}</div>`);
  for (const each of fixture.querySelectorAll('paper-expansion-panel')) await settle(each);
  await wait(30);
  return panel;
}

const panel = (attributes = '', content = 'Contenido') => mount(`<paper-expansion-panel heading="Título" ${attributes}>${content}</paper-expansion-panel>`);

async function accordion(attributes = '', panels = ''): Promise<PaperAccordion> {
  await mount(
    `<paper-accordion ${attributes}>${
      panels ||
      '<paper-expansion-panel id="a" heading="A">uno</paper-expansion-panel><paper-expansion-panel id="b" heading="B">dos</paper-expansion-panel><paper-expansion-panel id="c" heading="C">tres</paper-expansion-panel>'
    }</paper-accordion>`,
  );
  const element = $<PaperAccordion>('paper-accordion');
  await settle(element);
  await wait(30);
  return element;
}

const states = (element: PaperAccordion) => element.panels.map((each) => (each.opened ? 1 : 0)).join('');
const focused = () => document.activeElement?.id;

test('de serie: cerrado, con la superficie de una tarjeta y la cabecera de una fila', async () => {
  const element = await panel();
  equal(`${element.opened} ${element.getAttribute('elevation')}`, 'false 1', 'estado');
  equal(getComputedStyle(element).boxShadow.includes('0px 2px 2px 0px'), true, 'sombra');
  equal(getComputedStyle(element).backgroundColor, 'rgb(255, 255, 255)', 'fondo');
  equal(`${button(element).type} ${button(element).getAttribute('aria-expanded')}`, 'button false', 'botón');
  equal(height(header(element)), 48, 'alto de una fila');
  equal(`${height(body(element))} ${body(element).hasAttribute('inert')}`, '0 true', 'contenido fuera');
  equal(one(element, 'slot[name="heading"]').textContent, 'Título', 'título');
});

test('con description, la cabecera es de dos líneas', async () => {
  const element = await panel('description="Resumen"');
  equal(height(header(element)), 72, 'alto');
  equal(getComputedStyle(one(element, '[secondary]')).color, 'rgb(115, 115, 115)', 'gris');
});

test('pulsar la cabecera abre y cierra, y avisa al cambiar y al terminar', async () => {
  const element = await panel();
  const changes = count(element, 'opened-changed');
  const opened = count(element, 'paper-expansion-panel-opened');
  const closed = count(element, 'paper-expansion-panel-closed');
  button(element).click();
  await settle(element);
  equal(`${element.opened} ${element.hasAttribute('opened')} ${button(element).getAttribute('aria-expanded')}`, 'true true true', 'abierto');
  await until(() => opened() === 1, 'terminó de abrir');
  equal(height(body(element)) > 20, true, 'se ve');
  button(element).click();
  await until(() => closed() === 1, 'terminó de cerrar');
  equal(`${changes()} ${height(body(element))}`, '2 0', 'cerrado');
});

test('abierto de entrada no anuncia que se abrió', async () => {
  let announced = 0;
  const listener = () => announced++;
  document.addEventListener('paper-expansion-panel-opened', listener);
  const element = await panel('opened');
  await wait(60);
  document.removeEventListener('paper-expansion-panel-opened', listener);
  equal(`${announced} ${height(body(element)) > 20}`, '0 true', 'quieto');
});

test('open(), close() y toggle(), sin animación', async () => {
  const element = await panel('no-animation');
  element.open();
  await settle(element);
  equal(height(body(element)) > 20, true, 'abierto ya');
  element.toggle();
  await settle(element);
  equal(`${element.opened} ${height(body(element))}`, 'false 0', 'cerrado ya');
});

test('disabled: quien usa la página no lo abre, el código sí', async () => {
  const element = await panel('disabled no-animation');
  header(element).click();
  button(element).click();
  equal(element.opened, false, 'no se abre');
  equal(button(element).disabled, true, 'botón');
  equal(getComputedStyle(one(element, 'iron-icon')).display, 'none', 'sin flecha');
  equal(getComputedStyle(header(element)).color, 'rgb(155, 155, 155)', 'color');
  element.open();
  await settle(element);
  equal(height(body(element)) > 20, true, 'por código');
});

test('la flecha: cambia al abrir, se quita y se pone al inicio', async () => {
  const element = await panel();
  const arrow = () => one<HTMLElement & { icon: string }>(element, 'iron-icon');
  equal(arrow().icon, 'icons:expand-more', 'cerrado');
  element.open();
  await settle(element);
  equal(arrow().icon, 'icons:expand-less', 'abierto');
  const text = () => one(element, 'paper-item-body').getBoundingClientRect().left;
  equal(arrow().getBoundingClientRect().left > text(), true, 'al final');
  element.togglePosition = 'before';
  await settle(element);
  equal(arrow().getBoundingClientRect().left < text(), true, 'al inicio');
  element.hideToggle = true;
  await settle(element);
  equal(getComputedStyle(arrow()).display, 'none', 'sin flecha');
});

test('item-icon e item-action: un icono abre, un control hace lo suyo', async () => {
  const element = await panel(
    '',
    '<span slot="item-icon" id="icon">★</span><paper-checkbox slot="item-action" id="check" aria-label="c"></paper-checkbox>Contenido',
  );
  const check = $<HTMLElement & { checked: boolean }>('#check');
  check.click();
  equal(`${check.checked} ${element.opened}`, 'true false', 'la casilla');
  one(element, '.end').click();
  equal(element.opened, false, 'su zona');
  $('#icon').click();
  equal(element.opened, true, 'el icono abre');
});

test('un control al inicio de la cabecera tampoco abre', async () => {
  const element = await panel('', '<paper-checkbox slot="item-icon" id="check" aria-label="c"></paper-checkbox>Contenido');
  $('#check').click();
  equal(element.opened, false, 'cerrado');
});

test('la onda es de la cabecera entera, no de lo que lleva dentro', async () => {
  const element = await panel('', '<span slot="item-icon" id="icon">★</span><paper-checkbox slot="item-action" id="check" aria-label="c"></paper-checkbox>');
  const ripple = one<PaperRipple>(element, 'paper-ripple');
  const press = (target: Element) =>
    target.dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true, composed: true, clientX: 5, clientY: 5 }));
  press($('#check'));
  equal(ripple.ripples.length, 0, 'en el control, ninguna');
  window.dispatchEvent(new PointerEvent('pointerup'));
  press($('#icon'));
  equal(ripple.ripples.length, 1, 'en el icono, sí');
  window.dispatchEvent(new PointerEvent('pointerup'));
  equal(Math.round(ripple.getBoundingClientRect().width), 400, 'de lado a lado');
});

test('actions y panel-close: cierran sin escribir nada', async () => {
  const element = await panel('opened no-animation', '<p id="text">texto</p><paper-button slot="actions" id="close" panel-close><span id="in">Cerrar</span></paper-button>');
  equal(getComputedStyle(one(element, '.actions')).display, 'flex', 'pie');
  $('#text').click();
  equal(element.opened, true, 'el contenido no cierra');
  $('#in').click();
  equal(element.opened, false, 'cerrado');
  const plain = await panel('opened');
  equal(getComputedStyle(one(plain, '.actions')).display, 'none', 'sin acciones no hay pie');
});

test('al cerrarse con el foco dentro, el foco vuelve a la cabecera', async () => {
  const element = await panel('opened no-animation', '<button id="inside">dentro</button>');
  $('#inside').focus();
  element.close();
  equal(document.activeElement === element && element.shadowRoot!.activeElement === button(element), true, 'en la cabecera');
});

test('template lazy: no se crea hasta la primera vez que se abre, y solo una', async () => {
  const element = await panel('no-animation', '<template lazy><p class="late">tarde</p></template>');
  const late = () => element.querySelectorAll('.late').length;
  equal(late(), 0, 'sin crear');
  element.open();
  equal(late(), 1, 'creado');
  element.close();
  element.open();
  await settle(element);
  equal(`${late()} ${height(body(element)) > 20}`, '1 true', 'una vez');
  const already = await panel('opened', '<template lazy><p class="late">ya</p></template>');
  equal(already.querySelectorAll('.late').length, 1, 'abierto de entrada');
});

test('un rótulo dentro del panel no queda escondido con el contenido', async () => {
  await panel('', '<paper-tooltip>ayuda</paper-tooltip>texto');
  equal($('paper-tooltip').slot, 'helpers', 'fuera del contenido');
});

test('acordeón: solo uno abierto; si varios nacen abiertos, queda el último', async () => {
  const element = await accordion();
  const [a, b] = element.panels;
  a!.open();
  b!.open();
  equal(states(element), '010', 'uno');
  b!.close();
  equal(states(element), '000', 'ninguno');
  const born = await accordion('', '<paper-expansion-panel opened heading="A">a</paper-expansion-panel><paper-expansion-panel opened heading="B">b</paper-expansion-panel>');
  equal(states(born), '01', 'el último');
});

test('acordeón multi: varios, openAll y closeAll sin tocar los deshabilitados', async () => {
  const element = await accordion('multi', '<paper-expansion-panel heading="A">a</paper-expansion-panel><paper-expansion-panel heading="B" disabled>b</paper-expansion-panel><paper-expansion-panel heading="C">c</paper-expansion-panel>');
  element.openAll();
  equal(states(element), '101', 'abiertos');
  element.panels[1]!.open();
  element.closeAll();
  equal(states(element), '010', 'cerrados');
  element.panels[1]!.close();
  element.multi = false;
  await settle(element);
  element.openAll();
  equal(states(element), '000', 'sin multi, openAll no hace nada');
});

test('acordeón: los paneles quedan unidos y heredan flecha y posición', async () => {
  const element = await accordion('toggle-position="before"');
  const [a, b] = element.panels;
  equal(Math.round(b!.getBoundingClientRect().top - a!.getBoundingClientRect().bottom), 0, 'unidos');
  equal(getComputedStyle(b!).borderTopWidth, '1px', 'con línea');
  equal(button(a!).className, 'before', 'posición');
  element.togglePosition = 'after';
  element.hideToggle = true;
  await settle(element);
  await settle(a!);
  equal(`${button(a!).className} ${getComputedStyle(one(a!, 'iron-icon')).display}`, 'after none', 'cambia');
  const late = document.createElement('paper-expansion-panel');
  element.append(late);
  await wait(30);
  equal(getComputedStyle(one(late, 'iron-icon')).display, 'none', 'uno añadido');
  late.opened = true;
  a!.open();
  equal(late.opened, false, 'y se gobierna');
});

test('acordeón: flechas, Inicio y Fin recorren las cabeceras dando la vuelta', async () => {
  const element = await accordion('', '<paper-expansion-panel id="a" heading="A">a</paper-expansion-panel><paper-expansion-panel id="b" heading="B" disabled>b</paper-expansion-panel><paper-expansion-panel id="c" heading="C">c</paper-expansion-panel><paper-expansion-panel id="d" heading="D">d</paper-expansion-panel>');
  element.panels[0]!.focus();
  const send = (value: string) => key(button(document.activeElement!), 'keydown', value);
  equal(send('ArrowDown').defaultPrevented, true, 'es suya');
  equal(focused(), 'c', 'salta el deshabilitado');
  send('End');
  equal(focused(), 'd', 'fin');
  send('ArrowDown');
  equal(focused(), 'a', 'da la vuelta');
  send('ArrowUp');
  equal(focused(), 'd', 'hacia arriba');
  send('Home');
  equal(focused(), 'a', 'inicio');
});

test('acordeón: panel-next y panel-previous pasan de panel; al final, cierra', async () => {
  const element = await accordion('', '<paper-expansion-panel id="a" heading="A" opened><button panel-next id="n1">sig</button></paper-expansion-panel><paper-expansion-panel id="b" heading="B" disabled>b</paper-expansion-panel><paper-expansion-panel id="c" heading="C"><button panel-previous id="p">ant</button><button panel-next id="n3">fin</button></paper-expansion-panel>');
  $('#n1').click();
  equal(`${states(element)} ${focused()}`, '001 c', 'siguiente');
  $('#p').click();
  equal(`${states(element)} ${focused()}`, '100 a', 'anterior');
  element.panels[2]!.open();
  $('#n3').click();
  equal(`${states(element)} ${focused()}`, '000 c', 'cierra');
});

test('un acordeón dentro de un panel va por su cuenta', async () => {
  const element = await accordion(
    '',
    '<paper-expansion-panel id="out" heading="Fuera" opened><paper-accordion id="inner"><paper-expansion-panel id="x" heading="X">x</paper-expansion-panel></paper-accordion><paper-expansion-panel id="loose" heading="Suelto"><button id="up" panel-close>cerrar</button></paper-expansion-panel></paper-expansion-panel><paper-expansion-panel id="other" heading="Otro">o</paper-expansion-panel>',
  );
  const out = $<PaperExpansionPanel>('#out');
  const loose = $<PaperExpansionPanel>('#loose');
  equal(element.panels.map((each) => each.id).join(), 'out,other', 'los suyos');
  button($('#x')).click();
  button(loose).click();
  equal(`${out.opened} ${$<PaperExpansionPanel>('#x').opened} ${loose.opened}`, 'true true true', 'no cierran el de fuera');
  $('#up').click();
  equal(`${out.opened} ${loose.opened}`, 'true false', 'panel-close es del suyo');
});

test('una lista dentro llega a los bordes; la de un menú desplegable, no', async () => {
  const element = await panel(
    'opened no-animation',
    `<paper-listbox id="list"><paper-item>Uno</paper-item></paper-listbox>
     <paper-dropdown-menu label="País" no-animations>
       <paper-listbox id="menu" slot="dropdown-content"><paper-item>México</paper-item></paper-listbox>
     </paper-dropdown-menu>`,
  );
  const panelBox = element.getBoundingClientRect();
  const list = $('#list').getBoundingClientRect();
  equal(`${list.left - panelBox.left} ${panelBox.right - list.right}`, '0 0', 'de borde a borde');
  const menu = $('paper-dropdown-menu') as HTMLElement & { open(): void; close(): void };
  menu.open();
  const items = $('#menu');
  await until(() => items.getBoundingClientRect().width > 0, 'el menú se abre');
  await wait(50);
  const dropdown = menu.shadowRoot!.querySelector('paper-menu-button')!.shadowRoot!.querySelector('iron-dropdown') as Element & { sizingTarget: HTMLElement };
  const box = dropdown.sizingTarget;
  equal(getComputedStyle(items).marginLeft, '0px', 'la lista del menú no lleva el margen');
  equal(`${box.scrollWidth <= box.clientWidth} ${Math.round(items.getBoundingClientRect().width) <= Math.round(box.getBoundingClientRect().width)}`, 'true true', 'sus opciones caben a lo ancho');
  menu.close();
});

await run();
