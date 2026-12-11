/** Pruebas de `paper-side-sheet`. */
import '../paper-side-sheet.js';
import type { PaperSideSheet } from '../paper-side-sheet.js';
import '../../paper-button/paper-button.js';
import { equal, fixture, key, run, settle, test, wait } from '../../test-support/harness.js';

const page = (attributes = '', content = '<p>Contenido</p>') => `<div id="fila" style="display:flex;width:900px;height:400px">
  <main id="cuerpo" style="flex:1">Cuerpo</main>
  <paper-side-sheet id="hoja" headline="Filtros" ${attributes}>${content}</paper-side-sheet></div><paper-button id="abrir">Abrir</paper-button>`;

async function mount(attributes = '', content?: string) {
  fixture.innerHTML = page(attributes, content);
  const sheet = fixture.querySelector<PaperSideSheet>('paper-side-sheet')!;
  await settle(sheet);
  await wait(300);
  return sheet;
}

const w = (element: Element) => Math.round(element.getBoundingClientRect().width);
const part = (sheet: PaperSideSheet, selector: string) => sheet.shadowRoot!.querySelector<HTMLElement>(selector)!;

test('estándar: cerrada no ocupa sitio; abierta estrecha el cuerpo y cerrada lo devuelve', async () => {
  const sheet = await mount();
  const body = fixture.querySelector('#cuerpo')!;
  equal(`${w(sheet)} ${w(body)}`, '0 900', 'cerrada');
  equal(part(sheet, '#sheet').hasAttribute('inert'), true, 'inerte cerrada');
  sheet.open();
  await wait(400);
  equal(`${w(sheet)} ${w(body)}`, '360 540', 'abierta');
  equal(part(sheet, 'h2').textContent!.trim(), 'Filtros', 'titular');
  sheet.close();
  await wait(400);
  equal(w(body), 900, 'cerrada otra vez');
});

test('el botón de cerrar, volver y las acciones; dialog-dismiss cierra', async () => {
  const sheet = await mount('opened back', '<p>x</p><paper-button slot="actions" dialog-dismiss id="no">Cancelar</paper-button><paper-button slot="actions" id="si">Aplicar</paper-button>');
  let back = 0;
  sheet.addEventListener('side-sheet-back', () => back++);
  part(sheet, 'paper-icon-button:not(#close)').click();
  equal(back, 1, 'volver avisa');
  equal(part(sheet, 'footer').classList.contains('has-actions'), true, 'con acciones');
  fixture.querySelector<HTMLElement>('#si')!.click();
  equal(sheet.opened, true, 'una acción normal no cierra');
  fixture.querySelector<HTMLElement>('#no')!.click();
  equal(sheet.opened, false, 'dialog-dismiss cierra');
  sheet.open();
  await settle(sheet);
  part(sheet, '#close').click();
  equal(sheet.opened, false, 'el botón cierra');
  const plain = await mount('opened no-close-button');
  equal(!!plain.shadowRoot!.querySelector('#close'), false, 'sin botón de cerrar');
});

test('for: el botón la abre y la cierra, con aria-expanded', async () => {
  const sheet = await mount('for="abrir"');
  const button = fixture.querySelector<HTMLElement>('#abrir')!;
  button.click();
  await settle(sheet);
  equal(`${sheet.opened} ${button.getAttribute('aria-expanded')}`, 'true true', 'abre');
  button.click();
  await settle(sheet);
  equal(`${sheet.opened} ${button.getAttribute('aria-expanded')}`, 'false false', 'cierra');
});

test('modal: encima del contenido sin moverlo, con capa; la capa y Escape cierran; el foco vuelve', async () => {
  const sheet = await mount('modal');
  const body = fixture.querySelector('#cuerpo')!;
  const button = fixture.querySelector<HTMLElement>('#abrir')!;
  button.focus();
  sheet.open();
  await wait(400);
  equal(`${w(body)} ${w(part(sheet, '#sheet'))} ${part(sheet, '#sheet').getAttribute('role')}`, '900 360 dialog', 'sin mover el cuerpo');
  equal(!!part(sheet, '#scrim'), true, 'con capa');
  const rect = part(sheet, '#sheet').getBoundingClientRect();
  equal(Math.round(rect.right), innerWidth, 'pegada al borde del final');
  equal(sheet.matches(':focus-within') || sheet.shadowRoot!.activeElement !== null, true, 'el foco entra');
  part(sheet, '#scrim').click();
  await wait(50);
  equal(sheet.opened, false, 'la capa cierra');
  equal(document.activeElement === button, true, 'el foco vuelve');
  sheet.open();
  await wait(100);
  key(part(sheet, '#close'), 'keydown', 'Escape');
  equal(sheet.opened, false, 'Escape cierra');
});

test('modal-below: modal con ventanas estrechas, estándar con las anchas', async () => {
  const sheet = await mount(`modal-below="${innerWidth + 200}" opened`);
  await wait(100);
  equal(`${sheet.isModal} ${sheet.hasAttribute('modal-active')}`, 'true true', 'estrecha: modal');
  sheet.modalBelow = innerWidth - 200;
  await settle(sheet);
  await wait(50);
  equal(`${sheet.isModal} ${sheet.hasAttribute('modal-active')}`, 'false false', 'ancha: estándar');
});

test('align start: modal pegada al borde del inicio; el contenido se desplaza por dentro', async () => {
  const sheet = await mount('modal align="start" opened', `<div style="height:2000px">alto</div>`);
  await wait(300);
  equal(Math.round(part(sheet, '#sheet').getBoundingClientRect().left), 0, 'a la izquierda');
  const content = part(sheet, '#content');
  equal(content.scrollHeight > content.clientHeight && content.scrollWidth <= content.clientWidth, true, 'solo vertical');
});

run();
