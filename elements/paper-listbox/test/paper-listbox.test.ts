import '../paper-listbox.js';
import '../../paper-item/paper-item.js';
import '../../paper-button/paper-button.js';
import '../../paper-icon-button/paper-icon-button.js';
import type { PaperButton } from '../../paper-button/paper-button.js';
import type { PaperItem } from '../../paper-item/paper-item.js';
import type { PaperIconButton } from '../../paper-icon-button/paper-icon-button.js';
import type { PaperListbox } from '../paper-listbox.js';
import { count, equal, key, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

const items = (extra: string[] = []) =>
  ['Entrada', 'Enviados', 'Borradores'].map((name, i) => `<paper-item ${extra[i] ?? ''}>${name}</paper-item>`).join('');

async function mount(markup: string): Promise<PaperListbox> {
  const element = await mountElement<PaperListbox>('paper-listbox', markup);
  await ready(element);
  return element;
}

async function ready(element: PaperListbox): Promise<void> {
  await settle(element);
  // Los botones nativos no tienen `updateComplete`: `settle` no acabaría nunca.
  for (const item of element.items) if ('updateComplete' in item) await settle(item as PaperListbox);
  await wait(0);
}

const tabs = (element: PaperListbox) => element.items.map((item) => item.getAttribute('tabindex')).join(' ');
const active = (element: PaperListbox) => element.items.indexOf(document.activeElement as HTMLElement);
const press = (element: PaperListbox, value: string, init: KeyboardEventInit = {}) =>
  key(document.activeElement && element.contains(document.activeElement) ? document.activeElement : element, 'keydown', value, init);

test('role, aria-selected y un solo elemento tabulable', async () => {
  const element = await mount(`<paper-listbox>${items()}</paper-listbox>`);
  equal(element.getAttribute('role'), 'listbox', 'role');
  equal(element.hasAttribute('tabindex'), false, 'el contenedor no se tabula');
  equal(tabs(element), '0 -1 -1', 'tabindex');
  equal(element.items[0]!.getAttribute('aria-selected'), 'false', 'aria-selected');
});

test('el seleccionado es el tabulable y va en negrita', async () => {
  const element = await mount(`<paper-listbox selected="1">${items()}</paper-listbox>`);
  equal(tabs(element), '-1 0 -1', 'tabindex');
  equal(element.items[1]!.getAttribute('aria-selected'), 'true', 'aria-selected');
  equal(getComputedStyle(element.items[1]!).fontWeight, '700', 'negrita');
  element.selected = 2;
  equal(tabs(element), '-1 -1 0', 'cambia');
});

test('seleccionar por código no roba el foco', async () => {
  const element = await mount(`<paper-listbox>${items()}</paper-listbox>`);
  (document.activeElement as HTMLElement | null)?.blur();
  element.select(2);
  equal(element.contains(document.activeElement), false, 'foco');
});

test('click selecciona; Enter y Espacio también', async () => {
  const element = await mount(`<paper-listbox>${items()}</paper-listbox>`);
  element.items[1]!.click();
  equal(element.selected, 1, 'click');
  element.items[2]!.focus();
  key(element.items[2]!, 'keydown', 'Enter');
  equal(element.selected, 2, 'Enter');
  element.items[0]!.focus();
  key(element.items[0]!, 'keydown', ' ');
  key(element.items[0]!, 'keyup', ' ');
  equal(element.selected, 0, 'Espacio');
});

test('focus() va al tabulable', async () => {
  const element = await mount(`<paper-listbox selected="1">${items()}</paper-listbox>`);
  element.focus();
  equal(active(element), 1, 'activo');
});

test('flechas, Inicio y Fin dan la vuelta y saltan deshabilitados', async () => {
  const element = await mount(`<paper-listbox>${items(['', 'disabled'])}</paper-listbox>`);
  element.focus();
  const event = press(element, 'ArrowDown');
  equal(event.defaultPrevented, true, 'sin desplazar la página');
  equal(active(element), 2, 'salta el deshabilitado');
  press(element, 'ArrowDown');
  equal(active(element), 0, 'vuelta');
  press(element, 'ArrowUp');
  equal(active(element), 2, 'atrás');
  press(element, 'Home');
  equal(active(element), 0, 'Inicio');
  press(element, 'End');
  equal(active(element), 2, 'Fin');
  equal(tabs(element), '-1 -1 0', 'tabindex sigue al foco');
});

test('escribir salta al elemento que empieza así', async () => {
  const element = await mount(`<paper-listbox>${items()}</paper-listbox>`);
  element.focus();
  press(element, 'b');
  equal(active(element), 2, 'Borradores');
  await wait(1100);
  press(element, 'e');
  press(element, 'n');
  press(element, 'v');
  equal(active(element), 1, 'Enviados');
});

test('con Ctrl no hace nada y Escape quita el foco', async () => {
  const element = await mount(`<paper-listbox>${items()}</paper-listbox>`);
  element.focus();
  equal(press(element, 'ArrowDown', { ctrlKey: true }).defaultPrevented, false, 'Ctrl');
  equal(active(element), 0, 'quieto');
  press(element, 'Escape');
  equal(element.contains(document.activeElement), false, 'sin foco');
});

test('un elemento deshabilitado no se selecciona', async () => {
  const element = await mount(`<paper-listbox>${items(['disabled'])}</paper-listbox>`);
  equal(tabs(element), '-1 0 -1', 'el primero habilitado');
  element.select(0);
  equal(element.selected, undefined, 'sin selección');
});

test('deshabilitar el tabulable pasa el turno a otro', async () => {
  const element = await mount(`<paper-listbox>${items()}</paper-listbox>`);
  const first = element.items[0] as HTMLElement & { disabled: boolean };
  first.disabled = true;
  await ready(element);
  equal(tabs(element), '-1 0 -1', 'deshabilitado');
  first.disabled = false;
  await ready(element);
  equal(tabs(element), '0 -1 -1', 'recuperado');
});

test('multi', async () => {
  const element = await mount(`<paper-listbox multi>${items()}</paper-listbox>`);
  equal(element.getAttribute('aria-multiselectable'), 'true', 'aria');
  element.items[0]!.click();
  element.items[2]!.click();
  equal(element.selectedValues.join(), '0,2', 'valores');
  equal(element.items[2]!.getAttribute('aria-selected'), 'true', 'marcado');
  element.items[0]!.click();
  equal(element.selectedValues.join(), '2', 'quita');
});

test('cursor de mano en las filas, salvo con la lista deshabilitada', async () => {
  const element = await mount(`<paper-listbox>${items()}</paper-listbox>`);
  equal(getComputedStyle(element.items[0]!).cursor, 'pointer', 'activa');
  element.disabled = true;
  await settle(element);
  equal(getComputedStyle(element.items[0]!).cursor, 'default', 'deshabilitada');
});

test('disabled bloquea la lista', async () => {
  const element = await mount(`<paper-listbox disabled>${items()}</paper-listbox>`);
  equal(element.getAttribute('aria-disabled'), 'true', 'aria');
  equal(tabs(element), '-1 -1 -1', 'sin tabulación');
  element.items[1]!.click();
  equal(element.selected, undefined, 'sin selección');
});

test('elementos añadidos y botones nativos', async () => {
  const element = await mount('<paper-listbox><button class="paper-item" role="option">Uno</button></paper-listbox>');
  const added = document.createElement('button');
  added.textContent = 'Dos';
  const changes = count(element, 'items-changed');
  element.append(added);
  await wait(0);
  equal(changes(), 1, 'aviso');
  equal(tabs(element), '0 -1', 'tabindex');
  added.click();
  equal(element.selectedItem, added, 'seleccionado');
});

const row = (name: string, extra = '') =>
  `<paper-item><span slot="item-icon">★</span>${name}<paper-button slot="item-action" id="${name}">Abrir</paper-button>${extra}</paper-item>`;
const actions = (element: PaperListbox) => [...element.querySelectorAll<HTMLElement>('[slot="item-action"]')];
const actionTabs = (element: PaperListbox) => actions(element).map((a) => a.getAttribute('tabindex')).join(' ');

async function mountActions(markup: string): Promise<PaperListbox> {
  const element = await mount(markup);
  for (const action of actions(element)) if ('updateComplete' in action) await settle(action as PaperButton);
  await wait(0);
  return element;
}

const list = (attributes = '') => `<paper-listbox ${attributes}>${row('Alfa')}${row('Beta')}${row('Gama')}</paper-listbox>`;
const focused = () => (document.activeElement as HTMLElement).id || (document.activeElement as HTMLElement).textContent!.trim();

test('acciones: pulsarlas no selecciona la fila', async () => {
  const element = await mountActions(list());
  const activations = count(element, 'iron-activate');
  actions(element)[1]!.click();
  equal(element.selected, undefined, 'selección');
  equal(activations(), 0, 'iron-activate');
  element.items[1]!.shadowRoot!.querySelector<HTMLElement>('[part="content-action"]')!.click();
  equal(element.selected, undefined, 'zona de acciones (acción deshabilitada)');
  element.items[1]!.click();
  equal(element.selected, 1, 'la fila sí');
});

test('acciones: solo las de la fila tabulable entran en la tabulación', async () => {
  const element = await mountActions(list());
  equal(actionTabs(element), '0 -1 -1', 'inicial');
  element.items[2]!.focus();
  equal(actionTabs(element), '-1 -1 0', 'sigue al foco');
});

test('acciones: flecha derecha entra, izquierda y Escape vuelven', async () => {
  const two = `<paper-listbox>${row('Alfa', '<button slot="item-action" id="extra">x</button>')}${row('Beta')}</paper-listbox>`;
  const element = await mountActions(two);
  element.focus();
  press(element, 'ArrowRight');
  equal(focused(), 'Alfa', 'primera acción');
  press(element, 'ArrowRight');
  equal(focused(), 'extra', 'segunda');
  press(element, 'ArrowRight');
  equal(focused(), 'extra', 'no pasa del final');
  press(element, 'ArrowLeft');
  equal(focused(), 'Alfa', 'atrás');
  press(element, 'ArrowLeft');
  equal(active(element), 0, 'la fila');
  press(element, 'ArrowRight');
  press(element, 'Escape');
  equal(active(element), 0, 'Escape');
});

test('acciones: arriba y abajo cambian de fila; escribir no busca', async () => {
  const element = await mountActions(list());
  element.focus();
  press(element, 'ArrowRight');
  press(element, 'g');
  equal(focused(), 'Alfa', 'sin búsqueda');
  press(element, 'ArrowDown');
  equal(active(element), 1, 'fila siguiente');
});

test('acciones: en RTL las flechas se invierten', async () => {
  const element = await mountActions(list('dir="rtl"'));
  element.focus();
  press(element, 'ArrowLeft');
  equal(focused(), 'Alfa', 'entra');
  press(element, 'ArrowRight');
  equal(active(element), 0, 'vuelve');
});

test('acciones: la búsqueda ignora el texto del icono y del botón', async () => {
  const element = await mountActions(list());
  element.focus();
  press(element, 'g');
  equal(active(element), 2, 'Gama');
});

test('acciones: deshabilitadas y añadidas después', async () => {
  const element = await mountActions(list());
  const second = actions(element)[1] as PaperButton;
  second.disabled = true;
  await settle(second);
  element.items[1]!.focus();
  press(element, 'ArrowRight');
  equal(active(element), 1, 'se salta la deshabilitada');
  second.disabled = false;
  await settle(second);
  await wait(0);
  equal(second.getAttribute('tabindex'), '0', 'vuelve a la tabulación');
  const added = document.createElement('button');
  added.slot = 'item-action';
  element.items[0]!.append(added);
  await wait(0);
  equal(added.getAttribute('tabindex'), '-1', 'fuera, por ser de otra fila');
  element.items[0]!.focus();
  equal(added.hasAttribute('tabindex'), false, 'recupera el suyo');
});

test('acciones: paper-icon-button y lista deshabilitada', async () => {
  const markup = '<paper-listbox><paper-item>A<paper-icon-button slot="item-action" alt="x"></paper-icon-button></paper-item><paper-item>B<paper-icon-button slot="item-action" alt="y"></paper-icon-button></paper-item></paper-listbox>';
  const element = await mountActions(markup);
  equal(actionTabs(element), '0 -1', 'tabulación');
  element.disabled = true;
  await settle(element);
  equal(actionTabs(element), '0 0', 'sin gestión');
});

const both = (name: string, extra = '') =>
  `<paper-item><button slot="item-icon" id="ini-${name}">i</button>${name}<button slot="item-action" id="fin-${name}">f</button>${extra}</paper-item>`;

test('dos acciones: ninguna selecciona la fila', async () => {
  const element = await mountActions(`<paper-listbox>${both('Alfa')}${both('Beta')}</paper-listbox>`);
  const activations = count(element, 'iron-activate');
  element.querySelector<HTMLElement>('#ini-Beta')!.click();
  element.querySelector<HTMLElement>('#fin-Beta')!.click();
  equal(element.selected, undefined, 'selección');
  equal(activations(), 0, 'iron-activate');
});

test('dos acciones: las flechas siguen el orden en que se ven', async () => {
  const element = await mountActions(`<paper-listbox>${both('Alfa')}${both('Beta')}</paper-listbox>`);
  const tabbable = () => [...element.querySelectorAll('button')].map((b) => b.getAttribute('tabindex') ?? '0').join(' ');
  equal(tabbable(), '0 0 -1 -1', 'solo la fila tabulable');
  element.focus();
  press(element, 'ArrowLeft');
  equal(focused(), 'ini-Alfa', 'inicio');
  press(element, 'ArrowLeft');
  equal(focused(), 'ini-Alfa', 'no pasa del principio');
  press(element, 'ArrowRight');
  equal(active(element), 0, 'la fila');
  press(element, 'ArrowRight');
  equal(focused(), 'fin-Alfa', 'final');
  press(element, 'ArrowLeft');
  press(element, 'ArrowLeft');
  press(element, 'Escape');
  equal(active(element), 0, 'Escape desde el inicio');
  press(element, 'ArrowDown');
  equal(tabbable(), '-1 -1 0 0', 'sigue al foco');
});

test('dos acciones: en RTL y solo con acción al inicio', async () => {
  const markup = '<paper-listbox dir="rtl"><paper-item><paper-icon-button slot="item-icon" id="solo" alt="x"></paper-icon-button>Alfa</paper-item><paper-item><span slot="item-icon" id="adorno">★</span>Beta</paper-item></paper-listbox>';
  const element = await mountActions(markup);
  await settle(element.querySelector('paper-icon-button') as PaperIconButton);
  element.focus();
  press(element, 'ArrowRight');
  equal(focused(), 'solo', 'entra');
  press(element, 'ArrowLeft');
  equal(active(element), 0, 'vuelve');
  equal(element.querySelector('#adorno')!.hasAttribute('tabindex'), false, 'un adorno no se toca');
});

const rows = (attributes: string) =>
  `<paper-listbox>${['Alfa', 'Beta', 'Gama']
    .map((name) => `<paper-item ${attributes}><span class="text">${name}</span><button slot="item-action" id="fin-${name}">f</button></paper-item>`)
    .join('')}</paper-listbox>`;

test('deslizar una fila no la selecciona', async () => {
  const element = await mountActions(rows('swipe'));
  for (const item of element.items) await settle(item as PaperItem);
  const text = element.querySelector<HTMLElement>('.text')!;
  const move = (type: string, target: EventTarget, x: number) =>
    target.dispatchEvent(new PointerEvent(type, { button: 0, bubbles: true, composed: true, clientX: x, clientY: 10 }));
  move('pointerdown', text, 300);
  move('pointermove', window, 220);
  move('pointerup', window, 220);
  text.click();
  equal((element.items[0] as PaperItem).swiped, 'end', 'abierta');
  equal(element.selected, undefined, 'sin selección');
});

test('las flechas descubren las acciones de una fila swipe y Escape las guarda', async () => {
  const element = await mountActions(rows('swipe'));
  for (const item of element.items) await settle(item as PaperItem);
  const first = element.items[0] as PaperItem;
  element.focus();
  press(element, 'ArrowRight');
  equal(first.swiped, 'end', 'descubierta');
  press(element, 'ArrowLeft');
  equal(first.swiped, null, 'guardada');
  press(element, 'ArrowRight');
  press(element, 'Escape');
  equal(first.swiped, null, 'Escape');
  equal(active(element), 0, 'la fila conserva el foco');
});

test('una fila cerrada se salta y el foco pasa a la siguiente', async () => {
  const element = await mountActions(rows('dismissible'));
  for (const item of element.items) await settle(item as PaperItem);
  const [first, second] = element.items as PaperItem[];
  element.focus();
  press(element, 'Delete');
  await until(() => first!.dismissed, 'cierre');
  await wait(0);
  equal(active(element), 1, 'foco');
  equal(tabs(element), '-1 0 -1', 'tabulación');
  press(element, 'ArrowUp');
  equal(active(element), 2, 'da la vuelta sin pasar por la cerrada');
  press(element, 'a');
  equal(active(element), 2, 'la búsqueda no la encuentra');
  equal(actions(element)[0]!.getAttribute('tabindex'), '-1', 'sus acciones fuera');
  first!.dismissed = false;
  await settle(first!);
  second!.focus();
  press(element, 'ArrowUp');
  equal(active(element), 0, 'vuelve a recorrerse');
});

test('Enter en un botón dismiss cierra la fila sin seleccionarla y pasa el foco', async () => {
  const element = await mountActions(
    `<paper-listbox>${['Alfa', 'Beta']
      .map((name) => `<paper-item><span class="text">${name}</span><paper-button slot="item-action" dismiss>x</paper-button></paper-item>`)
      .join('')}</paper-listbox>`,
  );
  const activations = count(element, 'iron-activate');
  const first = element.items[0] as PaperItem;
  element.focus();
  press(element, 'ArrowRight');
  press(element, 'Enter');
  await until(() => first.dismissed, 'cierre');
  equal(active(element), 1, 'foco en la siguiente');
  equal(element.selected, undefined, 'selección');
  equal(activations(), 0, 'iron-activate');
});

test('al filtrar, un elemento oculto deja el orden de tabulación y no se recorre', async () => {
  const element = await mount(`<paper-listbox>${items()}</paper-listbox>`);
  const [first, second, third] = element.items as PaperItem[];
  first!.hidden = true;
  await wait(0);
  equal(tabs(element), '-1 0 -1', 'el primero visible es el tabulable');
  second!.focus();
  press(element, 'ArrowUp');
  equal(active(element), element.items.indexOf(third!), 'salta el oculto');
  first!.hidden = false;
  third!.blur();
  await wait(0);
  equal(element.items.filter((item) => item.getAttribute('tabindex') === '0').length, 1, 'uno tabulable');
});

test('required: sin elección no vale, enseña el mensaje y elegir lo corrige', async () => {
  const list = await mountElement<PaperListbox>(
    'paper-listbox',
    '<paper-listbox required error-message="Elige un cliente"><paper-item>Ana</paper-item><paper-item>Luis</paper-item></paper-listbox>',
  );
  const message = () => list.shadowRoot!.querySelector('.error')?.textContent ?? '';
  equal(`${list.invalid} ${message()}`, 'false ', 'al principio no se marca');
  equal(list.validate(), false, 'vacía no vale');
  await settle(list);
  equal(`${list.invalid} ${list.getAttribute('aria-invalid')} ${list.getAttribute('aria-required')} ${message()}`, 'true true true Elige un cliente', 'marcada');
  equal(getComputedStyle(list.shadowRoot!.querySelector('.error')!).color, 'rgb(221, 44, 0)', 'en rojo');
  (list.items[1] as HTMLElement).click();
  await settle(list);
  equal(`${list.invalid} ${list.hasAttribute('aria-invalid')} ${message()}`, 'false false ', 'elegir corrige');
  list.required = false;
  list.selected = undefined;
  await settle(list);
  equal(list.validate(), true, 'sin required, vacía vale');
});

test('required con multi: al menos uno; quitar el último vuelve a marcarla', async () => {
  const list = await mountElement<PaperListbox>(
    'paper-listbox',
    '<paper-listbox multi required><paper-item checkbox>Bolso</paper-item><paper-item checkbox>Cartera</paper-item></paper-listbox>',
  );
  equal(list.validate(), false, 'ninguno');
  (list.items[0] as HTMLElement).click();
  await settle(list);
  equal(`${list.invalid} ${list.selectedItems.length}`, 'false 1', 'uno basta');
  (list.items[0] as HTMLElement).click();
  await settle(list);
  equal(`${list.validate()} ${list.invalid}`, 'false true', 'otra vez vacía');
});

await run();
