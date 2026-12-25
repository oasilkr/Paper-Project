/** Pruebas de `paper-side-sheet`. */
import '../paper-side-sheet.js';
import type { PaperSideSheet } from '../paper-side-sheet.js';
import '../../paper-button/paper-button.js';
import '../../paper-input/paper-input.js';
import { equal, fixture, key, run, settle, test, until, wait } from '../../test-support/harness.js';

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

type Named = Element & { ariaLabelledByElements?: readonly Element[] | null };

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
  // Sin contar la barra de desplazamiento, si el sistema la deja siempre a la vista.
  equal(Math.round(rect.right), document.documentElement.clientWidth, 'pegada al borde del final');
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

const deepActive = (): Element => {
  let active = document.activeElement!;
  while (active.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active;
};
const tab = (shiftKey = false) => key(deepActive(), 'keydown', 'Tab', { shiftKey });

test('modal: Tab da la vuelta desde el último, aunque no sea el botón de cerrar', async () => {
  const sheet = await mount('modal', '<button id="uno">Uno</button><button id="dos" slot="actions">Dos</button>');
  sheet.open();
  await wait(400);
  equal(document.activeElement?.id, 'uno', 'al abrir, el foco va al contenido y no a cerrar');
  fixture.querySelector<HTMLElement>('#dos')!.focus();
  equal(tab().defaultPrevented, true, 'retenido');
  equal(deepActive().id, 'close', 'vuelve al primero de la hoja');
  tab(true);
  equal(document.activeElement?.id, 'dos', 'Mayús+Tab desde el primero va al último');
});

test('modal: Tab no sale desde un paper-input al final', async () => {
  const sheet = await mount('modal no-close-button', '<button id="uno">Uno</button><paper-input id="campo" label="Nombre"></paper-input>');
  sheet.open();
  await wait(400);
  fixture.querySelector<HTMLElement>('#campo')!.focus();
  equal(tab().defaultPrevented, true, 'retenido');
  equal(document.activeElement?.id, 'uno', 'vuelve al primero');
});

test('modal: Tab no sale si detrás solo hay contenido inert', async () => {
  const sheet = await mount('modal no-close-button', '<button id="uno">Uno</button><button id="dos">Dos</button><div inert><button>No</button></div>');
  sheet.open();
  await wait(400);
  fixture.querySelector<HTMLElement>('#dos')!.focus();
  equal(tab().defaultPrevented, true, 'retenido');
  equal(document.activeElement?.id, 'uno', 'vuelve al primero');
});

test('modal: Tab no sale de una hoja sin nada que enfocar', async () => {
  const sheet = await mount('modal no-close-button', '<p>Texto</p>');
  sheet.open();
  await wait(400);
  equal(deepActive().id, 'sheet', 'el foco está en la hoja');
  equal(tab().defaultPrevented, true, 'retenido');
});

test('sin titular no deja un título vacío, y el nombre es su aria-label', async () => {
  const sheet = await mount('modal opened');
  const look = () => {
    const box = part(sheet, '#sheet');
    return `${box.getAttribute('aria-label')} ${box.getAttribute('aria-labelledby')} ${part(sheet, 'h2').getAttribute('role')}`;
  };
  equal(look(), 'null headline null', 'con titular');
  sheet.headline = '';
  sheet.setAttribute('aria-label', 'Opciones');
  await settle(sheet);
  equal(look(), 'Opciones null none', 'sin él');
  sheet.insertAdjacentHTML('beforeend', '<b slot="headline">Otros</b>');
  await wait(30);
  await settle(sheet);
  equal(look(), 'null headline null', 'el de slot="headline" también vale');
});

test('con mucho texto y nada que enfocar, Tab llega al contenido para desplazarlo', async () => {
  const sheet = await mount('modal opened', '<p style="height: 2000px">alto</p>');
  const content = part(sheet, '#content');
  const look = () => `${content.getAttribute('tabindex')} ${content.getAttribute('role')} ${(content as Named).ariaLabelledByElements?.[0]?.id}`;
  equal(look(), '0 group headline', 'es una parada, con el nombre de la hoja');
  const text = sheet.querySelector('p')!;
  text.innerHTML = '<a href="#x">un enlace</a>';
  await wait(60);
  equal(look(), 'null null undefined', 'con algo dentro no hace falta');
  text.textContent = 'alto';
  await wait(60);
  equal(look(), '0 group headline', 'otra vez');
  text.style.height = '20px';
  await wait(60);
  equal(look(), 'null null undefined', 'cabe entero');
});

test('align elige el borde de la hoja, no la alineación del texto', async () => {
  for (const attributes of ['opened', 'opened align="start"', 'modal opened']) {
    const sheet = await mount(attributes);
    equal(getComputedStyle(sheet.querySelector('p')!).textAlign, 'start', attributes);
  }
});

test('estándar: cerrada con el foco dentro, el foco vuelve a quien la abre; si estaba fuera, no se mueve', async () => {
  fixture.innerHTML = '<button id="abre">Abrir</button><button id="otro">Otro</button><paper-side-sheet for="abre" headline="Filtros"></paper-side-sheet>';
  const sheet = fixture.querySelector('paper-side-sheet')!;
  await settle(sheet);
  sheet.open();
  await settle(sheet);
  const close = sheet.shadowRoot!.querySelector<HTMLElement>('#close')!;
  close.focus();
  close.click();
  await settle(sheet);
  await until(() => document.activeElement?.id === 'abre', 'vuelve');
  sheet.open();
  await settle(sheet);
  fixture.querySelector<HTMLElement>('#otro')!.focus();
  sheet.close();
  await settle(sheet);
  await new Promise(requestAnimationFrame);
  equal(document.activeElement?.id, 'otro', 'se queda');
});

test('estándar sin for: el foco vuelve a donde estaba antes de entrar en ella', async () => {
  fixture.innerHTML = '<button id="antes">Antes</button><paper-side-sheet opened headline="Filtros"></paper-side-sheet>';
  const sheet = fixture.querySelector('paper-side-sheet')!;
  await settle(sheet);
  fixture.querySelector<HTMLElement>('#antes')!.focus();
  const close = sheet.shadowRoot!.querySelector<HTMLElement>('#close')!;
  close.focus();
  close.click();
  await until(() => document.activeElement?.id === 'antes', 'vuelve');
});

run();
