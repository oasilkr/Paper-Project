import '../paper-item.js';
import '../paper-icon-item.js';
import '../../paper-button/paper-button.js';
import type { PaperButton } from '../../paper-button/paper-button.js';
import type { PaperItem } from '../paper-item.js';
import type { PaperItemDismissEvent } from '../paper-item-swipe.js';
import { count, equal, fixture, key, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

const ROW = (attributes = 'swipe', extra = '') =>
  `<paper-item ${attributes} toggles elevation="1"><paper-button slot="item-icon" id="ini">Aceptar</paper-button><span class="text">Reunión</span><paper-button slot="item-action" id="fin">Rechazar</paper-button>${extra}</paper-item>`;
const MOTION = 260;

async function mount(markup: string): Promise<PaperItem> {
  fixture.style.width = '360px';
  const element = await mountElement<PaperItem>('paper-item', markup);
  for (const row of fixture.querySelectorAll('paper-item')) await settle(row);
  for (const button of fixture.querySelectorAll('paper-button')) await settle(button as PaperButton);
  await wait(0);
  for (const row of fixture.querySelectorAll('paper-item')) await settle(row);
  return element;
}

const box = (element: Element) => element.getBoundingClientRect();
const find = (element: Element, selector: string) => element.querySelector<HTMLElement>(selector)!;
const surface = (element: Element) => element.shadowRoot!.querySelector<HTMLElement>('.surface')!;
const inside = (row: Element, child: Element) => box(child).left >= box(row).left - 1 && box(child).right <= box(row).right + 1;
const outside = (row: Element, child: Element) => box(child).right <= box(row).left + 1 || box(child).left >= box(row).right - 1;
const shift = (element: Element) => Number(/-?[\d.]+/.exec(surface(element).style.transform)?.[0] ?? 0);

const pointer = (type: string, target: EventTarget, x: number, y: number) =>
  target.dispatchEvent(new PointerEvent(type, { button: 0, bubbles: true, composed: true, clientX: x, clientY: y }));

/** Pulsa en `from`, arrastra y, salvo que se pida otra cosa, suelta. */
function drag(row: Element, dx: number, { dy = 0, from = find(row, '.text'), end = 'pointerup' } = {}) {
  const x = 500;
  const y = 100;
  pointer('pointerdown', from, x, y);
  pointer('pointermove', window, x + dx / 2, y + dy / 2);
  pointer('pointermove', window, x + dx, y + dy);
  if (end) pointer(end, window, x + dx, y + dy);
}

test('sin swipe ni dismissible la fila no cambia ni se mueve', async () => {
  const element = await mount(ROW(''));
  equal(getComputedStyle(surface(element)).display, 'contents', 'sin caja');
  equal(inside(element, find(element, '#fin')), true, 'acciones a la vista');
  drag(element, 200);
  equal(surface(element).style.transform, '', 'quieta');
  equal(element.dismissed, false, 'sin cerrar');
});

test('las filas que se deslizan muestran la mano abierta; sus acciones se pulsan', async () => {
  await mount(ROW('') + ROW('swipe') + ROW('dismissible'));
  const rows = [...fixture.querySelectorAll('paper-item')];
  equal(rows.map((row) => getComputedStyle(row).cursor).join(' '), 'pointer grab grab', 'filas');
  equal(rows.map((row) => getComputedStyle(find(row, '.text')).cursor).join(' '), 'pointer grab grab', 'su texto');
  equal(getComputedStyle(find(rows[2]!, '#fin')).cursor, 'pointer', 'su botón');
});

test('swipe: las acciones quedan escondidas y el texto usa el ancho', async () => {
  const element = await mount(ROW());
  equal(outside(element, find(element, '#ini')), true, 'inicio');
  equal(outside(element, find(element, '#fin')), true, 'final');
  equal(Math.round(box(find(element, '.text')).left - box(element).left), 16, 'texto');
  equal(getComputedStyle(element).overflowX, 'clip', 'recorte');
  equal(getComputedStyle(element).touchAction, 'pan-y', 'el dedo sigue desplazando');
  equal(getComputedStyle(element).userSelect, 'none', 'sin selección de texto');
});

test('menos de 8px es un clic normal', async () => {
  const element = await mount(ROW());
  drag(element, 5);
  equal(shift(element), 0, 'sin moverse');
  find(element, '.text').click();
  equal(element.active, true, 'el clic cuenta');
});

test('arrastre corto: vuelve a su sitio', async () => {
  const element = await mount(ROW());
  drag(element, 20);
  equal(element.swiped, null, 'cerrada');
  equal(surface(element).style.transform, '', 'en su sitio');
});

test('parcial a la derecha descubre el inicio; a la izquierda, el final', async () => {
  const element = await mount(ROW());
  drag(element, 70);
  equal(element.swiped, 'start', 'inicio');
  equal(element.getAttribute('swiped'), 'start', 'atributo');
  await wait(MOTION);
  equal(inside(element, find(element, '#ini')), true, 'visible');
  equal(outside(element, find(element, '#fin')), true, 'el otro no');
  element.closeSwipe();
  drag(element, -80);
  equal(element.swiped, 'end', 'final');
  await wait(MOTION);
  equal(inside(element, find(element, '#fin')), true, 'visible');
});

test('solo swipe: no pasa del ancho de las acciones ni se cierra', async () => {
  const element = await mount(ROW());
  drag(element, -900, { end: '' });
  const width = element.shadowRoot!.querySelector<HTMLElement>('.content-action')!.offsetWidth;
  equal(shift(element), -width, 'tope');
  pointer('pointerup', window, 0, 100);
  await wait(MOTION);
  equal(element.dismissed, false, 'sigue');
  equal(element.swiped, 'end', 'abierta');
});

test('sin acción en un lado no se mueve hacia él', async () => {
  const element = await mount('<paper-item swipe><span class="text">T</span><paper-button slot="item-action">Ir</paper-button></paper-item>');
  drag(element, 120);
  equal(element.swiped, null, 'cerrada');
  equal(shift(element), 0, 'quieta');
});

test('un icono al inicio sigue en la tarjeta', async () => {
  const element = await mount('<paper-item swipe><span slot="item-icon" class="adorno">★</span><span class="text">T</span><paper-button slot="item-action">Ir</paper-button></paper-item>');
  equal(inside(element, find(element, '.adorno')), true, 'visible');
  equal(Math.round(box(find(element, '.text')).left - box(element).left), 72, 'texto');
});

test('el clic que sigue a un arrastre no activa ni se propaga', async () => {
  const element = await mount(ROW());
  const clicks = count(fixture, 'click');
  drag(element, 70);
  find(element, '.text').click();
  equal(element.active, false, 'sin activar');
  equal(clicks(), 0, 'sin propagar');
  equal(element.swiped, 'start', 'sigue abierta');
});

test('un clic en la tarjeta abierta la cierra sin activarla', async () => {
  const element = await mount(ROW());
  element.openSwipe('end');
  find(element, '.text').click();
  equal(element.swiped, null, 'cerrada');
  equal(element.active, false, 'sin activar');
  find(element, '.text').click();
  equal(element.active, true, 'el siguiente sí');
});

test('la acción descubierta recibe su clic y no activa la fila', async () => {
  const element = await mount(ROW());
  element.openSwipe('end');
  const clicks = count(find(element, '#fin'), 'click');
  find(element, '#fin').click();
  element.shadowRoot!.querySelector<HTMLElement>('.content-action')!.click();
  equal(clicks(), 1, 'botón');
  equal(element.active, false, 'sin activar');
  element.closeSwipe();
  element.openSwipe('start');
  element.shadowRoot!.querySelector<HTMLElement>('.content-icon')!.click();
  equal(element.active, false, 'la zona del inicio tampoco');
});

test('en vertical no se mueve; pointercancel deshace', async () => {
  const element = await mount(ROW('swipe dismissible'));
  drag(element, 30, { dy: 80 });
  equal(shift(element), 0, 'vertical');
  drag(element, 300, { end: 'pointercancel' });
  await wait(MOTION);
  equal(element.dismissed, false, 'sin cerrar');
  equal(shift(element), 0, 'en su sitio');
});

test('arrastrar desde un botón no mueve la fila', async () => {
  const element = await mount(ROW('dismissible'));
  drag(element, 300, { from: find(element, '#fin') });
  equal(shift(element), 0, 'quieta');
});

test('solo hay una abierta; se cierra con clic fuera o Escape', async () => {
  const first = await mount(ROW() + ROW().replace('id="ini"', '').replace('id="fin"', ''));
  const second = fixture.querySelectorAll('paper-item')[1]!;
  first.openSwipe('end');
  second.openSwipe('end');
  equal(first.swiped, null, 'se cierra la primera');
  pointer('pointerdown', document.body, 0, 0);
  equal(second.swiped, null, 'clic fuera');
  second.openSwipe('start');
  key(document.body, 'keydown', 'Escape');
  equal(second.swiped, null, 'Escape fuera');
  second.openSwipe('start');
  const escape = key(second, 'keydown', 'Escape');
  equal(second.swiped, null, 'Escape en la fila');
  equal(escape.defaultPrevented, true, 'consumido');
});

test('el foco en una acción la descubre y al volver a la fila se cierra', async () => {
  const element = await mount(ROW());
  element.focus();
  find(element, '#fin').focus();
  equal(element.swiped, 'end', 'final');
  find(element, '#ini').focus();
  equal(element.swiped, 'start', 'inicio');
  element.focus();
  equal(element.swiped, null, 'cerrada');
});

test('deshabilitada no se desliza; quitar swipe la cierra', async () => {
  const element = await mount(ROW());
  element.openSwipe('end');
  element.swipe = false;
  await settle(element);
  equal(element.swiped, null, 'sin swipe');
  equal(shift(element), 0, 'en su sitio');
  element.swipe = true;
  element.disabled = true;
  await settle(element);
  equal(element.openSwipe('end'), false, 'deshabilitada');
  drag(element, -90);
  equal(element.swiped, null, 'sin arrastre');
});

test('en RTL los lados se invierten', async () => {
  const element = await mount(ROW('swipe dir="rtl"'));
  drag(element, -70);
  equal(element.swiped, 'start', 'inicio hacia la izquierda');
  equal(shift(element) < 0, true, 'sentido');
  await wait(MOTION);
  equal(inside(element, find(element, '#ini')), true, 'visible');
});

test('paper-icon-item también se desliza', async () => {
  await mount(`<paper-item></paper-item>${ROW().replaceAll('paper-item', 'paper-icon-item')}`);
  const element = fixture.querySelector('paper-icon-item')!;
  await settle(element);
  drag(element, -80);
  equal(element.swiped, 'end', 'abierta');
});

test('dismissible solo: acciones a la vista; menos de la mitad vuelve', async () => {
  const element = await mount(ROW('dismissible'));
  equal(inside(element, find(element, '#fin')), true, 'a la vista');
  drag(element, 150);
  await wait(MOTION);
  equal(element.dismissed, false, 'sigue');
  equal(element.swiped, null, 'sin lados');
  equal(shift(element), 0, 'en su sitio');
});

test('al cerrarse se vuelve translúcida poco a poco; descubriendo acciones, no', async () => {
  const plain = await mount(ROW('dismissible') + ROW('swipe dismissible'));
  const [alone, both] = [...fixture.querySelectorAll('paper-item')] as [PaperItem, PaperItem];
  const faded = (row: Element, dx: number) => {
    drag(row, dx, { end: '' });
    const value = Number(surface(row).style.opacity || 1);
    pointer('pointercancel', window, 500, 100);
    return value;
  };
  const steps = [-40, -120, -200, -300].map((dx) => faded(alone, dx));
  equal(steps.every((value, i) => value < (steps[i - 1] ?? 1)), true, `cada vez más: ${steps}`);
  equal(steps[0]! > 0.8, true, 'sin saltos');
  equal(faded(both, -40), 1, 'con las acciones a la vista, entera');
  equal(faded(both, -250) < 1, true, 'pasadas, empieza');
  equal(surface(plain).style.opacity, '', 'al soltar, entera');
});

test('dismissible: más de la mitad la cierra, con aviso y sentido', async () => {
  const element = await mount(ROW('dismissible'));
  const seen: string[] = [];
  element.addEventListener('paper-item-dismiss', (event) => seen.push(`antes ${(event as PaperItemDismissEvent).detail.direction}`));
  element.addEventListener('paper-item-dismissed', () => seen.push('después'));
  drag(element, -250, { end: '' });
  pointer('pointerup', window, 0, 100);
  await until(() => seen.length === 2, 'eventos');
  equal(seen.join(), 'antes left,después', 'orden');
  equal(element.dismissed, true, 'cerrada');
  equal(element.isConnected, true, 'sigue en el documento');
  equal(getComputedStyle(element).display, 'none', 'oculta');
  element.dismissed = false;
  await settle(element);
  equal(getComputedStyle(element).display, 'flex', 'vuelve');
  equal(surface(element).style.transform, '', 'en su sitio');
  equal(Math.round(box(element).height), 48, 'altura');
});

test('dismissible: cancelar el aviso la conserva', async () => {
  const element = await mount(ROW('dismissible'));
  element.addEventListener('paper-item-dismiss', (event) => event.preventDefault());
  const done = count(element, 'paper-item-dismissed');
  drag(element, 300);
  await wait(MOTION);
  equal(element.dismissed, false, 'sigue');
  equal(done(), 0, 'sin segundo evento');
  equal(shift(element), 0, 'en su sitio');
});

test('con las dos opciones: parcial abre y completo cierra', async () => {
  const element = await mount(ROW('swipe dismissible'));
  drag(element, -80);
  equal(element.swiped, 'end', 'parcial');
  equal(element.dismissed, false, 'sin cerrar');
  const done = count(element, 'paper-item-dismissed');
  drag(element, -200);
  await until(() => done() === 1, 'cierre');
  equal(element.dismissed, true, 'cerrada');
  equal(element.swiped, null, 'sin lado');
});

test('Supr y Retroceso cierran solo las filas dismissible', async () => {
  const element = await mount(ROW('dismissible') + ROW('dismissible') + ROW('swipe'));
  const [first, second, third] = fixture.querySelectorAll('paper-item');
  key(find(element, '#fin'), 'keydown', 'Delete');
  await wait(MOTION);
  equal(first!.dismissed, false, 'desde una acción no');
  key(first!, 'keydown', 'Delete');
  key(second!, 'keydown', 'Backspace');
  key(third!, 'keydown', 'Delete');
  await until(() => first!.dismissed && second!.dismissed, 'cierre');
  equal(third!.dismissed, false, 'sin dismissible');
});

test('al cerrar la fila con foco, pasa a la siguiente', async () => {
  await mount(ROW('dismissible') + ROW('dismissible'));
  const [first, second] = fixture.querySelectorAll('paper-item');
  first!.focus();
  await first!.dismiss();
  equal(document.activeElement, second, 'siguiente');
  await second!.dismiss();
  equal(document.activeElement, document.body, 'ninguna');
});

const CLOSABLE = (attributes = '', extra = 'dismiss') =>
  `<paper-item ${attributes} toggles elevation="1"><span class="text">Aviso</span><paper-button slot="item-action" id="cerrar" ${extra}>Cerrar</paper-button></paper-item>`;

test('una acción con dismiss cierra la fila sin dismissible ni script', async () => {
  const element = await mount(CLOSABLE());
  const seen: string[] = [];
  element.addEventListener('paper-item-dismiss', (event) => seen.push(`antes ${(event as PaperItemDismissEvent).detail.direction}`));
  element.addEventListener('paper-item-dismissed', () => seen.push('después'));
  find(element, '#cerrar').click();
  await until(() => seen.length === 2, 'eventos');
  equal(seen.join(), 'antes null,después', 'orden');
  equal(element.dismissed, true, 'cerrada');
  equal(element.active, false, 'no activa la fila');
  element.dismissed = false;
  await settle(element);
  equal(Math.round(box(element).height), 48, 'vuelve entera');
});

test('sin dismiss, o fuera de las acciones, no cierra', async () => {
  const element = await mount('<paper-item><span class="text" dismiss>Texto</span><paper-button slot="item-action" id="otra">Otra</paper-button></paper-item>');
  find(element, '#otra').click();
  find(element, '.text').click();
  await wait(MOTION);
  equal(element.dismissed, false, 'sigue');
});

test('preventDefault en el clic o en el aviso la conserva', async () => {
  const element = await mount(CLOSABLE());
  const keep = (event: Event) => event.preventDefault();
  find(element, '#cerrar').addEventListener('click', keep);
  find(element, '#cerrar').click();
  await wait(MOTION);
  equal(element.dismissed, false, 'por el clic');
  find(element, '#cerrar').removeEventListener('click', keep);
  element.addEventListener('paper-item-dismiss', keep);
  find(element, '#cerrar').click();
  await wait(MOTION);
  equal(element.dismissed, false, 'por el aviso');
});

test('un botón de cerrar o una fila deshabilitados no cierran', async () => {
  const element = await mount(CLOSABLE('', 'dismiss disabled'));
  find(element, '#cerrar').click();
  await wait(MOTION);
  equal(element.dismissed, false, 'botón');
  const row = await mount(CLOSABLE('disabled'));
  find(row, '#cerrar').click();
  await wait(MOTION);
  equal(row.dismissed, false, 'fila');
});

test('dismiss vale al inicio y en un botón envuelto', async () => {
  await mount(
    '<paper-item><paper-button slot="item-icon" id="uno" dismiss>X</paper-button>A</paper-item>' +
      '<paper-item>B<span slot="item-action"><button id="dos" dismiss>X</button></span></paper-item>',
  );
  const [first, second] = fixture.querySelectorAll('paper-item');
  find(first!, '#uno').click();
  find(second!, '#dos').click();
  await until(() => first!.dismissed && second!.dismissed, 'cierre');
});

test('en una fila swipe, la acción descubierta la cierra', async () => {
  const element = await mount(CLOSABLE('swipe'));
  element.openSwipe('end');
  find(element, '#cerrar').click();
  await until(() => element.dismissed, 'cierre');
  equal(element.swiped, null, 'sin lado');
  equal(surface(element).style.transform, '', 'en su sitio');
});

await run();
