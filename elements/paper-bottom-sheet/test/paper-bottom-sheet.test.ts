import '../paper-bottom-sheet.js';
import '../../paper-button/paper-button.js';
import '../../paper-listbox/paper-listbox.js';
import '../../paper-item/paper-item.js';
import '../../paper-input/paper-input.js';
import type { PaperBottomSheet } from '../paper-bottom-sheet.js';
import type { ClosingReason } from '../../iron-overlay-behavior/iron-overlay-behavior.js';
import { equal, fixture, run, settle, test, until, wait } from '../../test-support/harness.js';

const LIST = `<paper-listbox><paper-item dialog-confirm value="a">Uno</paper-item><paper-item dialog-confirm>Dos</paper-item></paper-listbox>`;

/** Se cumple con el próximo `iron-overlay-opened`: pedirlo antes de abrir. */
let nextOpen: Promise<unknown> = Promise.resolve();
const expectOpen = () => (nextOpen = new Promise((resolve) => fixture.addEventListener('iron-overlay-opened', resolve, { once: true })));

async function mount(markup: string): Promise<PaperBottomSheet> {
  expectOpen();
  fixture.innerHTML = markup;
  const sheet = fixture.querySelector('paper-bottom-sheet')!;
  await settle(sheet);
  return sheet;
}
const opened = async (_sheet: PaperBottomSheet) => {
  await nextOpen;
  await wait(0);
};
const open = async (sheet: PaperBottomSheet) => {
  expectOpen();
  sheet.open();
  await opened(sheet);
};
const closedOnce = (sheet: PaperBottomSheet) =>
  new Promise<ClosingReason>((resolve) => sheet.addEventListener('iron-overlay-closed', (event) => resolve((event as CustomEvent<ClosingReason>).detail), { once: true }));
const byId = (id: string) => document.getElementById(id)!;

test('for la abre: pegada abajo, centrada, con fondo oscuro, role dialog', async () => {
  const sheet = await mount(`<paper-button id="b">Abrir</paper-button><paper-bottom-sheet for="b">${LIST}</paper-bottom-sheet>`);
  equal(getComputedStyle(sheet).display, 'none', 'cerrada');
  expectOpen();
  byId('b').click();
  await opened(sheet);
  const box = sheet.getBoundingClientRect();
  equal(Math.round(box.bottom), innerHeight, 'abajo');
  equal(Math.round(box.width), Math.min(640, innerWidth), 'ancho hasta 640');
  equal(Math.round(box.left + box.width / 2), Math.round(innerWidth / 2), 'centrada');
  equal(`${sheet.withBackdrop} ${sheet.getAttribute('role')}`, 'true dialog', 'fondo y rol');
  equal(getComputedStyle(sheet.backdropElement).opacity !== '0', true, 'fondo visible');
});

test('una opción con dialog-confirm la cierra y su value es el resultado; sin value, su texto', async () => {
  const sheet = await mount(`<paper-bottom-sheet opened>${LIST}</paper-bottom-sheet>`);
  await opened(sheet);
  let reason = closedOnce(sheet);
  sheet.querySelector<HTMLElement>('paper-item')!.click();
  const first = await reason;
  equal(`${first.canceled} ${first['confirmed']} ${first['value']}`, 'false true a', 'con value');
  await open(sheet);
  reason = closedOnce(sheet);
  sheet.querySelectorAll<HTMLElement>('paper-item')[1]!.click();
  equal((await reason)['value'], 'Dos', 'con texto');
});

test('dismiss(valor) cierra con ese resultado; el de antes no se queda', async () => {
  const sheet = await mount(`<paper-bottom-sheet opened>${LIST}</paper-bottom-sheet>`);
  await opened(sheet);
  let reason = closedOnce(sheet);
  sheet.dismiss({ id: 7 });
  equal(JSON.stringify((await reason)['value']), '{"id":7}', 'valor');
  await open(sheet);
  reason = closedOnce(sheet);
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  const second = await reason;
  equal(`${second.canceled} ${'value' in second}`, 'true false', 'Escape cancela sin valor');
});

test('Escape y un clic fuera la cierran; modal no', async () => {
  const sheet = await mount(`<paper-bottom-sheet opened>${LIST}</paper-bottom-sheet>`);
  await opened(sheet);
  document.body.click();
  await until(() => !sheet.opened, 'clic fuera');
  sheet.modal = true;
  await settle(sheet);
  await open(sheet);
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  document.body.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
  await wait(50);
  equal(sheet.opened, true, 'modal sigue abierta');
});

test('no-backdrop quita el fondo; no-restore-focus no devuelve el foco', async () => {
  const sheet = await mount(`<paper-button id="b">Abrir</paper-button><paper-bottom-sheet for="b" no-backdrop no-restore-focus>${LIST}</paper-bottom-sheet>`);
  equal(`${sheet.withBackdrop} ${sheet.restoreFocusOnClose}`, 'false false', 'propiedades');
  sheet.noBackdrop = false;
  await settle(sheet);
  equal(sheet.withBackdrop, true, 'vuelve el fondo');
});

test('el foco entra y vuelve a quien la abrió', async () => {
  const sheet = await mount(`<paper-button id="b">Abrir</paper-button><paper-bottom-sheet for="b"><paper-input label="Nombre" autofocus></paper-input></paper-bottom-sheet>`);
  byId('b').focus();
  expectOpen();
  byId('b').click();
  await opened(sheet);
  await until(() => sheet.contains(document.activeElement), 'foco dentro');
  sheet.close();
  await until(() => document.activeElement === byId('b'), 'foco de vuelta');
});

test('sube deslizándose; no-animation aparece sin moverse', async () => {
  const sheet = await mount(`<paper-bottom-sheet>${LIST}</paper-bottom-sheet>`);
  expectOpen();
  sheet.open();
  await until(() => sheet.getAnimations().length === 1, 'se mueve');
  await opened(sheet);
  sheet.close();
  await until(() => getComputedStyle(sheet).display === 'none', 'cerrada al terminar');
  sheet.noAnimation = true;
  await settle(sheet);
  await open(sheet);
  equal(sheet.getAnimations().length, 0, 'quieta');
  sheet.close();
});

test('larga: no pasa del 80 % del alto y se desplaza dentro', async () => {
  const rows = Array.from({ length: 60 }, (_, i) => `<paper-item>Fila ${i}</paper-item>`).join('');
  const sheet = await mount(`<paper-bottom-sheet opened no-animation><paper-listbox>${rows}</paper-listbox></paper-bottom-sheet>`);
  await opened(sheet);
  equal(sheet.getBoundingClientRect().height <= innerHeight * 0.8 + 1, true, 'alto');
  equal(sheet.scrollHeight > sheet.clientHeight, true, 'se desplaza');
  equal(Math.round(sheet.getBoundingClientRect().bottom), innerHeight, 'abajo');
  sheet.close();
});

test('la lista va a todo el ancho; el título y los botones como en paper-dialog', async () => {
  const sheet = await mount(`<paper-bottom-sheet opened no-animation><h2>Título</h2>${LIST}<div class="buttons"><paper-button dialog-dismiss>No</paper-button></div></paper-bottom-sheet>`);
  await opened(sheet);
  const list = sheet.querySelector('paper-listbox')!.getBoundingClientRect();
  equal(Math.round(list.width), Math.round(sheet.getBoundingClientRect().width), 'lista');
  equal(getComputedStyle(sheet.querySelector('h2')!).paddingLeft, '24px', 'título');
  equal(getComputedStyle(sheet.querySelector('.buttons')!).justifyContent, 'flex-end', 'botones');
  sheet.close();
});

test('si no cabe y dentro no hay nada que enfocar, se vuelve a ella con Tab', async () => {
  const sheet = await mount('<paper-bottom-sheet no-backdrop no-animation aria-label="Aviso"><div style="height:3000px">Texto</div></paper-bottom-sheet>');
  await open(sheet);
  await until(() => sheet.getAttribute('tabindex') === '0', 'es una parada');
  equal(sheet.getAttribute('role'), 'dialog', 'sin dejar de ser un diálogo');
  sheet.insertAdjacentHTML('beforeend', '<button>Uno</button>');
  await until(() => sheet.getAttribute('tabindex') === '-1', 'con un botón, la parada es él');
  sheet.innerHTML = 'Texto corto';
  await wait(60);
  equal(sheet.getAttribute('tabindex'), '-1', 'si cabe, tampoco');
});

run();
