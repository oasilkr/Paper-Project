/** Pruebas de `paper-calendar`, `paper-date-picker` y `paper-date-picker-range` en navegador. Se abren con `test/index.html`. */
import '../paper-date-picker.js';
import '../paper-date-picker-range.js';
import '../../paper-tooltip/paper-tooltip.js';
import type { PaperDialog } from '../../paper-dialog/paper-dialog.js';
import type { PaperInput } from '../../paper-input/paper-input.js';
import type { PaperRipple } from '../../paper-ripple/paper-ripple.js';
import { firstDayOfWeek, parseDate, toIso, todayDate } from '../date-utils.js';
import type { CalendarPickDetail, PaperCalendar } from '../paper-calendar.js';
import type { PaperDatePicker } from '../paper-date-picker.js';
import type { PaperDatePickerRange } from '../paper-date-picker-range.js';
import { contrast, count, equal, fixture, key, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

const inside = <T extends Element = HTMLElement>(host: Element, selector: string) => host.shadowRoot!.querySelector(selector) as unknown as T;
const every = (host: Element, selector: string) => [...host.shadowRoot!.querySelectorAll<HTMLElement>(selector)];
const day = (calendar: Element, iso: string) => inside<HTMLButtonElement>(calendar, `[data-date="${iso}"]`);
const period = (calendar: Element) => inside(calendar, '.period').textContent!.trim();
const focusedDate = (calendar: Element) => (calendar.shadowRoot!.activeElement as HTMLElement | null)?.dataset['date'];
const today = () => toIso(todayDate());

async function calendar(attributes = ''): Promise<PaperCalendar> {
  const element = await mountElement<PaperCalendar>('paper-calendar', `<paper-calendar lang="es-ES" ${attributes}></paper-calendar>`);
  await wait(20);
  return element;
}

async function press(element: PaperCalendar, value: string, init: KeyboardEventInit = {}): Promise<void> {
  key(element.shadowRoot!.activeElement ?? inside(element, '.grid button[tabindex="0"]'), 'keydown', value, init);
  await settle(element);
  await wait(0);
}

async function click(element: PaperCalendar, target: HTMLElement): Promise<void> {
  target.click();
  await settle(element);
}

async function picker<T extends PaperDatePicker | PaperDatePickerRange = PaperDatePicker>(attributes = '', tag = 'paper-date-picker'): Promise<T> {
  const element = await mountElement<T>(tag, `<div style="width: 320px"><${tag} lang="es-ES" label="Fecha" no-animations ${attributes}></${tag}></div>`);
  await settle(field(element));
  await wait(20);
  return element;
}

const range = (attributes = '') => picker<PaperDatePickerRange>(attributes, 'paper-date-picker-range');
const field = (element: Element) => inside<PaperInput>(element, 'paper-input.field');
const text = (element: Element) => field(element).value as string;
const toggle = (element: Element) => inside(element, '.toggle');
const panel = (element: PaperDatePicker | PaperDatePickerRange) => element.calendar!;
const popup = (element: Element) => inside(element, '.popup');
const shown = (element: Element) => popup(element)?.getBoundingClientRect().height > 0;

async function open(element: PaperDatePicker | PaperDatePickerRange): Promise<PaperCalendar> {
  element.open();
  await until(() => shown(element) && Boolean(element.calendar?.shadowRoot?.activeElement), 'se abre con el foco en un día');
  await wait(30);
  return panel(element);
}

const closed = (element: Element) => until(() => !shown(element), 'se cierra');

async function closeNow(element: PaperDatePicker | PaperDatePickerRange): Promise<void> {
  await until(() => shown(element), 'se abre');
  element.close();
  await closed(element);
}

async function write(target: PaperInput, value: string): Promise<void> {
  await settle(target);
  const input = target.nativeInput as HTMLInputElement;
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
  await settle(target);
}

/* ------------------------------------------------------------------ fechas */

test('lee fechas escritas en el orden del idioma, con el mes en letra o en ISO', async () => {
  const read = (value: string, locale: string) => {
    const date = parseDate(value, locale);
    return date ? toIso(date) : 'nada';
  };
  equal(read('12/5/2020', 'es-ES'), '2020-05-12', 'día/mes');
  equal(read('5/12/2020', 'en-US'), '2020-05-12', 'mes/día');
  equal(read('4 de diciembre de 2026', 'es-ES'), '2026-12-04', 'en letra');
  equal(read('vie, 4 dic 2026', 'es-ES'), '2026-12-04', 'abreviado y con el día de la semana');
  equal(read('December 4, 2026', 'en-US'), '2026-12-04', 'en inglés');
  equal(read('4-12-26', 'es-ES'), '2026-12-04', 'año de dos cifras');
  equal(read('2026-12-04', 'en-US'), '2026-12-04', 'ISO');
  equal(read('4/12', 'es-ES'), `${new Date().getFullYear()}-12-04`, 'sin año');
  for (const wrong of ['31/2/2026', 'mañana', '4/12/2026x', '4', '4/13/2026']) equal(read(wrong, 'es-ES'), 'nada', wrong);
  equal(`${firstDayOfWeek('es-ES')} ${firstDayOfWeek('en-US')}`, '1 0', 'primer día de la semana');
});

test('lee fechas escritas solo con cifras, en el orden del idioma', async () => {
  const read = (value: string, locale = 'es-ES') => {
    const date = parseDate(value, locale);
    return date ? toIso(date) : 'nada';
  };
  equal(read('15061990'), '1990-06-15', 'ocho cifras');
  equal(read('150690'), '1990-06-15', 'seis: año de dos');
  equal(read('06151990', 'en-US'), '1990-06-15', 'mes delante');
  equal(read('19900615', 'ja-JP'), '1990-06-15', 'año delante');
  for (const wrong of ['31021990', '99999999', '1506199', '15061', '150619901']) equal(read(wrong), 'nada', wrong);
});

/* -------------------------------------------------------------- calendario */

test('calendario: el mes del valor, desde el lunes, con su nombre, y «Borrar» y «Hoy»', async () => {
  const element = await calendar('value="2020-05-12"');
  equal(period(element), 'may 2020', 'periodo');
  equal(every(element, '[role="columnheader"]').map((one) => one.textContent!.trim()).join(''), 'LMXJVSD', 'semana');
  equal(every(element, '.day').length, 31, 'solo los días del mes');
  equal(inside(element, '.month-name').textContent!.trim(), 'may', 'nombre en el hueco');
  equal(day(element, '2020-05-12').classList.contains('selected'), true, 'elegido');
  equal(every(element, '.footer paper-button').map((one) => one.textContent!.trim()).join(' '), 'Borrar Hoy', 'pie');
  equal(element.getBoundingClientRect().width, 304, 'ancho');
});

test('calendario: elegir un día avisa una vez con change, value-changed y paper-calendar-pick', async () => {
  const element = await calendar('value="2020-05-12"');
  const changes = count(element, 'change');
  const values = count(element, 'value-changed');
  let detail: CalendarPickDetail | undefined;
  element.addEventListener('paper-calendar-pick', (event) => (detail = (event as CustomEvent<CalendarPickDetail>).detail));
  await click(element, day(element, '2020-05-20'));
  equal(`${element.value} ${changes()} ${values()} ${detail!.source} ${detail!.complete}`, '2020-05-20 1 1 cell true', 'elegido');
  await click(element, day(element, '2020-05-20'));
  equal(changes(), 1, 'repetir no cambia');
});

test('calendario: «Hoy» va a hoy y lo elige; «Borrar» lo quita', async () => {
  const element = await calendar('value="2020-05-12"');
  const changes = count(element, 'change');
  await click(element, inside(element, '.today'));
  equal(element.value, today(), 'hoy');
  equal(day(element, today()).getAttribute('aria-current'), 'date', 'señalado');
  await click(element, inside(element, '.clear'));
  equal(`${element.value}|${changes()}`, '|2', 'vacío');
  element.noToday = true;
  element.noClear = true;
  await settle(element);
  equal(inside(element, '.footer'), null, 'sin pie');
});

test('calendario: flechas, Inicio, Fin y las páginas llevan el foco', async () => {
  const element = await calendar('value="2020-05-12"');
  element.focus();
  equal(focusedDate(element), '2020-05-12', 'entra en el elegido');
  const steps: Array<[string, KeyboardEventInit, string]> = [
    ['ArrowRight', {}, '2020-05-13'],
    ['ArrowDown', {}, '2020-05-20'],
    ['ArrowLeft', {}, '2020-05-19'],
    ['ArrowUp', {}, '2020-05-12'],
    ['Home', {}, '2020-05-01'],
    ['End', {}, '2020-05-31'],
    ['PageDown', {}, '2020-06-30'],
    ['PageUp', { altKey: true }, '2019-06-30'],
  ];
  for (const [value, init, expected] of steps) {
    await press(element, value, init);
    equal(focusedDate(element), expected, value);
  }
  equal(element.value, '2020-05-12', 'moverse no elige');
});

test('calendario: min y max quitan días y no dejan pasar de largo', async () => {
  const element = await calendar('value="2020-05-12" min="2020-05-10" max="2020-06-05"');
  equal(day(element, '2020-05-09').getAttribute('aria-disabled'), 'true', 'antes del mínimo');
  await click(element, day(element, '2020-05-09'));
  equal(element.value, '2020-05-12', 'no se elige');
  equal((inside(element, '.previous') as HTMLElement & { disabled: boolean }).disabled, true, 'no hay anterior');
  element.focus();
  await press(element, 'PageDown');
  await press(element, 'PageDown');
  equal(focusedDate(element), '2020-06-05', 'se queda en el máximo');
});

test('calendario: días de la semana, fechas sueltas y filtro propio', async () => {
  const element = await calendar('value="2020-05-12" disabled-weekdays="0 6" disabled-dates="2020-05-13"');
  element.dateFilter = (date) => date.getDate() !== 14;
  await settle(element);
  const off = ['2020-05-09', '2020-05-10', '2020-05-13', '2020-05-14'].map((iso) => day(element, iso).getAttribute('aria-disabled'));
  equal(off.join(' '), 'true true true true', 'no disponibles');
  equal(day(element, '2020-05-15').getAttribute('aria-disabled'), null, 'disponible');
});

test('calendario: del periodo a los años, de ahí a los meses y a los días', async () => {
  const element = await calendar('value="2020-05-12"');
  await click(element, inside(element, '.period'));
  equal(`${element.view} ${every(element, '.choice').length}`, 'multi-year 24', 'años');
  await click(element, inside(element, '[data-key="2027"]'));
  equal(`${element.view} ${every(element, '.choice').length} ${period(element)}`, 'year 12 2027', 'meses');
  await click(element, inside(element, '[data-key="1"]'));
  equal(`${element.view} ${element.activeDate}`, 'month 2027-02-12', 'días');
  equal(element.value, '2020-05-12', 'no se ha elegido');
});

test('calendario: el alto no cambia entre meses ni entre vistas', async () => {
  const element = await calendar('value="2020-05-12"');
  const height = () => Math.round(element.getBoundingClientRect().height);
  const first = height();
  for (const iso of ['2021-02-01', '2020-03-01']) {
    element.activeDate = iso;
    await settle(element);
    equal(height(), first, iso);
  }
  element.view = 'year';
  await settle(element);
  equal(height(), first, 'meses');
  element.view = 'multi-year';
  await settle(element);
  equal(height(), first, 'años');
});

test('calendario con intervalo: dos pulsaciones, vista previa y volver a empezar', async () => {
  const element = await calendar('range start-at="2020-05-01"');
  const changes = count(element, 'change');
  await click(element, day(element, '2020-05-10'));
  equal(`${element.start}|${element.end}|${element.value}|${changes()}`, '2020-05-10|||0', 'a medias');
  day(element, '2020-05-14').dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
  await settle(element);
  equal(day(element, '2020-05-12').parentElement!.classList.contains('preview'), true, 'vista previa');
  await click(element, day(element, '2020-05-14'));
  equal(`${element.value} ${changes()}`, '2020-05-10/2020-05-14 1', 'entero');
  await click(element, day(element, '2020-05-20'));
  await click(element, day(element, '2020-05-04'));
  equal(`${element.start}|${element.end}`, '2020-05-04|', 'antes del inicio, empieza otro');
});

test('calendario con intervalo: arrastrar lo marca, y arrastrar un extremo lo mueve', async () => {
  const element = await calendar('range start-at="2020-05-01"');
  const changes = count(element, 'change');
  const centre = (iso: string) => {
    const box = day(element, iso).getBoundingClientRect();
    return { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 };
  };
  const drag = async (from: string, to: string) => {
    element.scrollIntoView();
    day(element, from).dispatchEvent(new PointerEvent('pointerdown', { button: 0, pointerId: 5, bubbles: true, composed: true, ...centre(from) }));
    window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 5, ...centre(to) }));
    await settle(element);
    window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 5, ...centre(to) }));
    await settle(element);
    await wait(10);
  };
  await drag('2020-05-12', '2020-05-06');
  equal(`${element.value} ${changes()}`, '2020-05-06/2020-05-12 1', 'hacia atrás');
  await drag('2020-05-12', '2020-05-22');
  equal(element.value, '2020-05-06/2020-05-22', 'mueve el final');
  await drag('2020-05-06', '2020-05-08');
  equal(element.value, '2020-05-08/2020-05-22', 'mueve el inicio');
});

const ripples = (element: Element) => every(element, 'paper-ripple') as unknown as PaperRipple[];
const pointer = (target: Element, type: string, at: EventTarget = target) => {
  const box = target.getBoundingClientRect();
  at.dispatchEvent(
    new PointerEvent(type, { bubbles: true, composed: true, button: 0, pointerId: 1, clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 }),
  );
};

test('calendario: la onda se crea al pulsar un día, solo en ese día, y se quita al acabar', async () => {
  const element = await calendar('value="2026-12-04"');
  equal(ripples(element).length, 0, 'recién creado no hay ninguna');
  pointer(day(element, '2026-12-10'), 'pointerdown');
  const [ripple] = ripples(element);
  equal(`${ripples(element).length} ${ripple!.parentElement === day(element, '2026-12-10')}`, '1 true', 'la del día pulsado');
  equal(`${ripple!.ripples.length} ${ripple!.center} ${ripple!.className}`, '1 true circle', 'con su onda, redonda y desde el centro');
  pointer(day(element, '2026-12-10'), 'pointerup', window);
  day(element, '2026-12-10').click();
  await settle(element);
  equal(`${element.value} ${ripple!.isConnected}`, '2026-12-10 true', 'elegir el día no la corta');
  await until(() => ripples(element).length === 0, 'se quita sola');
});

test('calendario: onda con Intro y Espacio, no con las flechas; también en los meses y en los años', async () => {
  const element = await calendar('value="2026-12-04"');
  element.focus();
  await press(element, 'ArrowRight');
  equal(ripples(element).length, 0, 'moverse no la hace');
  key(day(element, '2026-12-05'), 'keydown', ' ');
  equal(ripples(element).map((one) => one.ripples.length).join(), '1', 'Espacio');
  key(day(element, '2026-12-05'), 'keyup', ' ');
  await until(() => ripples(element).length === 0, 'se quita sola');
  element.view = 'year';
  await settle(element);
  equal(ripples(element).length, 0, 'los meses, sin ondas');
  pointer(inside(element, '.choice'), 'pointerdown');
  equal(`${ripples(element).map((one) => one.ripples.length).join()} ${ripples(element)[0]!.center}`, '1 false', 'desde donde se pulsa');
  pointer(inside(element, '.choice'), 'pointerup', window);
});

test('calendario: sin onda en un día que no se puede elegir ni con readonly', async () => {
  const element = await calendar('value="2026-12-04" max="2026-12-20"');
  pointer(day(element, '2026-12-10'), 'pointerdown');
  equal(ripples(element).length, 1, 'uno que sí');
  // El mismo botón pasa a ser un día fuera de los límites antes de que la onda acabe.
  const button = day(element, '2026-12-10');
  element.max = '2026-12-08';
  await settle(element);
  pointer(button, 'pointerup', window);
  pointer(button, 'pointerdown');
  equal(ripples(element).length, 0, 'ya no');
  pointer(day(element, '2026-12-15'), 'pointerdown');
  equal(ripples(element).length, 0, 'pasado el límite');
  element.readonly = true;
  await settle(element);
  pointer(day(element, '2026-12-04'), 'pointerdown');
  equal(ripples(element).length, 0, 'solo lectura');
});

test('calendario centrado: mes y año entre las flechas, meses vecinos y franja continua', async () => {
  const element = await calendar('range centered solid-range show-adjacent value="2026-04-05/2026-04-10"');
  equal(period(element), 'abril 2026', 'con el año');
  equal(every(element, '.day').length, 42, 'seis semanas');
  equal(day(element, '2026-03-30').classList.contains('outside'), true, 'del mes anterior');
  const cell = (iso: string) => day(element, iso).parentElement!.classList;
  equal(cell('2026-04-05').contains('cap-start') && cell('2026-04-05').contains('cap-end'), true, 'fin de semana redondeado');
  equal(cell('2026-04-06').contains('cap-start'), true, 'principio de semana');
  equal(cell('2026-04-08').contains('cap-start') || cell('2026-04-08').contains('cap-end'), false, 'en medio, sin redondeo');
});

test('los días de los meses vecinos se leen bien: 4,5 a 1; en un intervalo, como los demás', async () => {
  const element = await calendar('range show-adjacent value="2026-04-05/2026-05-02"');
  const ratio = contrast(day(element, '2026-03-30').querySelector('span')!);
  equal(ratio >= 4.5, true, ratio.toFixed(2));
  const color = (iso: string) => getComputedStyle(day(element, iso)).color;
  equal(day(element, '2026-05-01').classList.contains('outside'), true, 'del mes siguiente');
  equal(color('2026-05-01'), color('2026-04-20'), 'dentro de la franja');
});

test('calendario plegable: el tirador deja solo la semana', async () => {
  const element = await calendar('collapsible show-adjacent value="2020-05-12"');
  const changes = count(element, 'compact-changed');
  const handle = inside(element, '.handle');
  await click(element, handle);
  equal(`${element.compact} ${every(element, '.day').length} ${changes()}`, 'true 7 1', 'plegado');
  await click(element, inside(element, '.next'));
  equal(every(element, '.day')[0]!.dataset['date'], '2020-05-18', 'avanza una semana');
  key(handle, 'keydown', 'ArrowDown');
  await settle(element);
  equal(`${element.compact} ${handle.getAttribute('aria-expanded')}`, 'false true', 'desplegado');
});

/* ------------------------------------------------------------------- campo */

test('campo: escribe la fecha en el idioma, y con format en letra', async () => {
  const element = await picker('value="2020-05-12"');
  equal(text(element), '12/5/2020', 'numérica');
  element.format = 'long';
  await settle(element);
  equal(text(element), '12 de mayo de 2020', 'larga');
  element.format = undefined;
  element.locale = 'en-US';
  element.value = '2020-05-13';
  await settle(element);
  equal(text(element), '5/13/2020', 'en inglés');
  equal(toIso(new Date(Date.UTC(2020, 4, 13))), element.value, 'valor ISO');
});

test('campo: el botón no lo hace más alto que un paper-input', async () => {
  const element = await mountElement<PaperDatePicker>('paper-date-picker', '<div style="width:320px"><paper-date-picker label="a"></paper-date-picker><paper-input label="b"></paper-input></div>');
  await wait(30);
  const other = fixture.querySelector('paper-input')!;
  equal(Math.round(element.getBoundingClientRect().height), Math.round(other.getBoundingClientRect().height), 'alto');
});

test('campo: lo escrito cambia el valor y avisa una vez', async () => {
  const element = await picker();
  const changes = count(fixture, 'change');
  const inputs = count(fixture, 'input');
  await write(field(element), '4 dic 2026');
  equal(`${element.value} ${text(element)} ${changes()} ${inputs()}`, '2026-12-04 4/12/2026 1 1', 'leído');
  await write(field(element), '');
  equal(`${element.value}|${changes()}`, '|2', 'borrado');
});

test('campo: lo que no se entiende se queda a la vista y marca el error', async () => {
  const element = await picker('auto-validate');
  await write(field(element), '31/2/2026');
  await settle(element);
  equal(`${element.value}|${text(element)}|${element.problem}|${element.invalid}`, '|31/2/2026|badInput|true', 'estado');
  equal(field(element).errorMessage, 'Fecha no válida', 'mensaje');
  await write(field(element), '28/2/2026');
  await settle(element);
  equal(`${element.value} ${element.invalid}`, '2026-02-28 false', 'corregido');
});

test('campo: fuera de min y max conserva la fecha y dice por qué no vale', async () => {
  const element = await picker('auto-validate min="2026-03-01" max="2026-03-31"');
  await write(field(element), '1/4/2026');
  await settle(element);
  equal(`${element.value} ${element.problem} ${element.invalid}`, '2026-04-01 rangeOverflow true', 'posterior');
  equal(field(element).errorMessage, 'No puede ser posterior al 31/3/2026', 'mensaje');
});

test('desplegable: se abre con el botón, elegir cierra y el foco vuelve', async () => {
  const element = await picker('value="2020-05-12"');
  const changes = count(fixture, 'change');
  let bubbled = 0;
  fixture.addEventListener('opened-changed', () => bubbled++);
  toggle(element).focus();
  toggle(element).click();
  await until(() => shown(element) && focusedDate(panel(element)) === '2020-05-12', 'abierto en el día elegido');
  equal(toggle(element).getAttribute('aria-expanded'), 'true', 'anunciado');
  await wait(50);
  day(panel(element), '2020-05-20').click();
  await closed(element);
  equal(`${element.value} ${text(element)} ${changes()} ${element.opened}`, '2020-05-20 20/5/2020 1 false', 'elegido');
  equal(bubbled, 0, 'lo del panel no sale');
  await until(() => element.shadowRoot!.activeElement === toggle(element), 'foco en el botón');
});

test('desplegable: Alt+Abajo abre desde el campo; Escape cierra sin cambiar', async () => {
  const element = await picker('value="2020-05-12"');
  const input = field(element).nativeInput as HTMLInputElement;
  input.focus();
  key(input, 'keydown', 'ArrowDown', { altKey: true });
  await until(() => shown(element) && Boolean(panel(element)?.shadowRoot!.activeElement), 'abierto');
  await press(panel(element), 'ArrowRight');
  key(panel(element).shadowRoot!.activeElement!, 'keydown', 'Escape');
  await closed(element);
  equal(element.value, '2020-05-12', 'sin cambios');
});

test('desplegable: «Hoy» y «Borrar» eligen y cierran', async () => {
  const element = await picker('value="2020-05-12"');
  let calendarInside = await open(element);
  inside(calendarInside, '.today').click();
  await closed(element);
  equal(element.value, today(), 'hoy');
  calendarInside = await open(element);
  inside(calendarInside, '.clear').click();
  await closed(element);
  equal(`${element.value}|${text(element)}`, '|', 'vacío');
});

test('desplegable con keep-open sigue abierto', async () => {
  const element = await picker('keep-open value="2020-05-12"');
  const calendarInside = await open(element);
  day(calendarInside, '2020-05-20').click();
  await settle(element);
  await wait(60);
  equal(`${element.value} ${element.opened} ${shown(element)}`, '2020-05-20 true true', 'abierto');
  element.close();
  await closed(element);
});

test('con confirm solo cambia al aceptar', async () => {
  const element = await picker('confirm value="2020-05-12"');
  const changes = count(fixture, 'change');
  let calendarInside = await open(element);
  day(calendarInside, '2020-05-20').click();
  await settle(element);
  equal(`${element.value} ${element.opened}`, '2020-05-12 true', 'pendiente');
  inside(element, '.cancel').click();
  await closed(element);
  equal(`${element.value} ${changes()}`, '2020-05-12 0', 'cancelado');
  calendarInside = await open(element);
  equal(calendarInside.value, '2020-05-12', 'se descartó');
  day(calendarInside, '2020-05-21').click();
  inside(element, '.accept').click();
  await closed(element);
  equal(`${element.value} ${changes()}`, '2020-05-21 1', 'aceptado');
});

const effects = (node: Element) =>
  node.getAnimations().map((one) => {
    const { delay, duration } = one.effect!.getTiming();
    return `${delay}+${duration}`;
  }).join(' ');
const MENU_OPEN = '100+200 100+150 100+275';
const MENU_CLOSE = '0+150 100+50 0+200';

/** Sin `no-animations`, para ver cómo se abre. */
async function animated(attributes = '', tag = 'paper-date-picker'): Promise<PaperDatePicker> {
  const element = await mountElement<PaperDatePicker>(tag, `<div style="width: 320px"><${tag} lang="es-ES" label="Fecha" ${attributes}></${tag}></div>`);
  await settle(field(element));
  await wait(20);
  return element;
}

test('se abre y se cierra con la animación de los menús', async () => {
  for (const tag of ['paper-date-picker', 'paper-date-picker-range']) {
    const element = await animated('', tag);
    element.open();
    await until(() => Boolean(popup(element)) && popup(element).getAnimations().length > 0, `${tag}: se anima`);
    equal(effects(popup(element)), MENU_OPEN, `${tag}: al abrir`);
    const content = popup(element).firstElementChild as HTMLElement;
    const width = content.offsetWidth;
    for (const one of popup(element).getAnimations()) {
      one.pause();
      one.currentTime = 100;
    }
    equal(`${popup(element).offsetWidth < width} ${content.offsetWidth === width}`, 'true true', `${tag}: se descubre sin estrecharse`);
    for (const one of popup(element).getAnimations()) one.play();
    await until(() => popup(element).getAnimations().length === 0, `${tag}: termina`);
    element.close();
    await until(() => popup(element).getAnimations().length > 0, `${tag}: se anima al cerrar`);
    equal(effects(popup(element)), MENU_CLOSE, `${tag}: al cerrar`);
    await closed(element);
  }
});

test('modal: el diálogo se abre como un menú y después deja de recortar', async () => {
  const element = await animated('modal');
  element.open();
  const dialog = () => inside<PaperDialog>(element, 'paper-dialog');
  await until(() => Boolean(dialog()) && dialog().getAnimations().length > 0, 'se anima');
  equal(`${effects(dialog())} ${dialog().style.overflow}`, `${MENU_OPEN} hidden`, 'al abrir');
  await until(() => dialog().style.overflow === '', 'abierto, sin recortar');
  element.close();
  await until(() => dialog().getAnimations().length > 0, 'se anima al cerrar');
  equal(`${effects(dialog())} ${dialog().style.overflow}`, `${MENU_CLOSE} hidden`, 'al cerrar');
  await until(() => getComputedStyle(dialog()).display === 'none', 'se cierra');
});

test('animation pone otro efecto y no-animations lo quita', async () => {
  const other = await animated('animation="fade"');
  other.open();
  await until(() => Boolean(popup(other)) && popup(other).getAnimations().length > 0, 'se anima');
  equal(effects(popup(other)) === MENU_OPEN, false, 'no es la de los menús');
  other.close();
  await closed(other);
  const still = await picker();
  await open(still);
  equal(popup(still).getAnimations().length, 0, 'sin animación');
});

const waves = (element: Element) => inside<PaperRipple>(element, '.trigger paper-ripple').ripples.length;
const down = (target: Element) => target.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true, button: 0 }));
const up = () => window.dispatchEvent(new PointerEvent('pointerup'));

test('el icono ondula todo el campo, como en paper-dropdown-menu; escribir, no', async () => {
  for (const tag of ['paper-date-picker', 'paper-date-picker-range']) {
    const element = await picker('', tag);
    const ripple = inside<PaperRipple>(element, '.trigger paper-ripple');
    const box = ripple.getBoundingClientRect();
    const around = field(element).getBoundingClientRect();
    equal(`${box.top - around.top} ${around.bottom - box.bottom} ${box.width === around.width}`, '12 8 true', `${tag}: sitio`);
    down(field(element).nativeInput as HTMLElement);
    key(field(element).nativeInput as HTMLElement, 'keydown', ' ');
    equal(waves(element), 0, `${tag}: pulsar el texto y escribir`);
    up();
    down(toggle(element));
    equal(`${waves(element)} ${toggle(element).shadowRoot!.querySelectorAll('paper-ripple').length}`, '1 0', `${tag}: el icono, sin onda propia`);
    up();
    await until(() => waves(element) === 0, `${tag}: se desvanece`);
    toggle(element).click();
    equal(waves(element), 1, `${tag}: el icono con el teclado`);
    await closeNow(element);
    await until(() => waves(element) === 0, `${tag}: se desvanece la del teclado`);
    const extra = document.createElement('paper-icon-button');
    extra.slot = 'suffix';
    element.append(extra);
    await settle(extra);
    down(extra);
    equal(waves(element), 0, `${tag}: otro botón tiene la suya`);
    up();
    key(field(element).nativeInput as HTMLElement, 'keydown', 'ArrowDown', { altKey: true });
    equal(waves(element), 1, `${tag}: al abrir con Alt+Abajo`);
    await closeNow(element);
  }
});

test('con no-typing el texto abre el calendario y también hace la onda', async () => {
  const element = await picker('no-typing');
  down(field(element).nativeInput as HTMLElement);
  equal(waves(element), 1, 'al pulsar');
  up();
});

test('sin onda con noink, readonly, disabled o no-calendar', async () => {
  for (const attribute of ['noink', 'readonly', 'disabled', 'no-calendar']) {
    const element = await picker(attribute);
    down(toggle(element));
    equal(waves(element), 0, attribute);
    up();
  }
});

test('modal: el calendario va en un diálogo con fondo', async () => {
  const element = await picker('modal value="2020-05-12"');
  const calendarInside = await open(element);
  const dialog = inside<PaperDialog>(element, 'paper-dialog');
  equal(dialog.withBackdrop, true, 'fondo');
  equal(Math.round(popup(element).getBoundingClientRect().width), 304, 'sin márgenes de texto');
  day(calendarInside, '2020-05-20').click();
  await closed(element);
  equal(element.value, '2020-05-20', 'elegido');
});

test('no-typing abre al pulsar el campo; readonly y disabled no abren', async () => {
  const element = await picker('no-typing');
  const input = field(element).nativeInput as HTMLInputElement;
  equal(input.readOnly, true, 'no se escribe');
  input.click();
  await until(() => element.opened && shown(element), 'abierto');
  element.close();
  await closed(element);
  for (const attribute of ['readonly', 'disabled', 'no-calendar']) {
    const other = await picker(attribute);
    other.open();
    await wait(30);
    equal(`${other.opened} ${(toggle(other) as HTMLElement & { disabled: boolean }).disabled}`, 'false true', attribute);
  }
});

test('en un formulario envía el valor, exige la fecha y se restablece', async () => {
  await mountElement<PaperDatePicker>('paper-date-picker', '<form><paper-date-picker name="llegada" label="Llegada" required auto-validate></paper-date-picker></form>');
  const form = fixture.querySelector('form')!;
  const element = fixture.querySelector('paper-date-picker')!;
  await wait(30);
  equal(`${form.checkValidity()} ${element.validity.valueMissing} ${element.invalid}`, 'false true true', 'falta');
  element.value = '2026-12-04';
  await settle(element);
  equal(`${form.checkValidity()} ${new FormData(form).get('llegada')}`, 'true 2026-12-04', 'enviado');
  form.reset();
  await settle(element);
  equal(`${element.value}|${element.invalid}`, '|false', 'restablecido');
});

/* --------------------------------------------------------------- intervalo */

test('intervalo: valor inicio/final, escrito y leído en el campo', async () => {
  const element = await range('value="2026-04-05/2026-04-10"');
  equal(`${element.start} ${element.end}`, '2026-04-05 2026-04-10', 'extremos');
  equal(text(element), '5/4/2026 – 10/4/2026', 'campo');
  await write(field(element), '1/5/2026 - 8/5/2026');
  equal(element.value, '2026-05-01/2026-05-08', 'con guion');
  await write(field(element), '2 de junio a 9 de junio de 2026');
  equal(element.end, '2026-06-09', 'en letra');
});

test('intervalo: incompleto o al revés no vale', async () => {
  const element = await range('auto-validate');
  await write(field(element), '5/4/2026');
  equal(`${element.value}|${element.problem}|${element.invalid}`, '|incomplete|true', 'falta el final');
  await write(field(element), '10/4/2026 – 5/4/2026');
  equal(element.problem, 'reversed', 'al revés');
});

test('intervalo: dos pulsaciones en el panel lo completan y cierran', async () => {
  const element = await range('value="2026-04-05/2026-04-10"');
  const changes = count(fixture, 'change');
  const calendarInside = await open(element);
  day(calendarInside, '2026-04-14').click();
  await settle(element);
  equal(`${element.opened} ${changes()} ${element.start}|${element.end}`, 'true 0 2026-04-14|', 'a medias');
  day(calendarInside, '2026-04-17').click();
  await closed(element);
  equal(`${element.value} ${changes()}`, '2026-04-14/2026-04-17 1', 'entero');
});

async function card(attributes = ''): Promise<PaperDatePickerRange> {
  const element = await mountElement<PaperDatePickerRange>('paper-date-picker-range', `<paper-date-picker-range lang="es-ES" inline ${attributes}></paper-date-picker-range>`);
  await settle(element.calendar!);
  for (const each of every(element, '.summary paper-input')) await settle(each as PaperInput);
  await wait(30);
  return element;
}

const side = (element: Element, name: 'start' | 'end') => inside<PaperInput>(element, `.summary .${name}`);

test('panel fijo: las dos fechas arriba, el calendario y el tirador', async () => {
  const element = await card('value="2026-04-05/2026-04-10"');
  equal(`${side(element, 'start').value} ${side(element, 'end').value}`, '05/04/2026 10/04/2026', 'fechas');
  equal(period(element.calendar!), 'abril 2026', 'mes y año');
  equal(Math.round(element.getBoundingClientRect().width), 320, 'ancho');
  element.open();
  equal(element.opened, false, 'no se despliega');
});

test('panel fijo: escribir una fecha lleva el calendario; el error se queda en su campo', async () => {
  const element = await card('value="2026-04-05/2026-04-10"');
  const changes = count(element, 'change');
  await write(side(element, 'end'), '20/5/2026');
  await settle(element);
  equal(`${element.value} ${changes()}`, '2026-04-05/2026-05-20 1', 'cambiado');
  equal(element.calendar!.activeDate, '2026-05-20', 'a la vista');
  await write(side(element, 'start'), 'ayer');
  await settle(element);
  equal(`${side(element, 'start').value} ${side(element, 'start').invalid} ${element.problem}`, 'ayer true badInput', 'error');
  day(element.calendar!, '2026-05-04').click();
  await settle(element);
  await settle(side(element, 'start'));
  equal(`${side(element, 'start').value} ${side(element, 'start').invalid}`, '04/05/2026 false', 'al elegir se limpia');
});

test('panel fijo: «•••» pone un intervalo preparado', async () => {
  const element = await card('presets=\'[{"label":"Primer trimestre","start":"2026-01-01","end":"2026-03-31"}]\'');
  const changes = count(element, 'change');
  const menu = inside(element, '.more');
  menu.querySelector<HTMLElement>('paper-icon-button')!.click();
  await wait(60);
  menu.querySelector<HTMLElement>('paper-item')!.click();
  await settle(element);
  await wait(60);
  equal(`${element.value} ${changes()}`, '2026-01-01/2026-03-31 1', 'puesto');
  equal(element.calendar!.activeDate, '2026-03-31', 'a la vista');
  element.noPresets = true;
  await settle(element);
  equal(inside(element, '.more'), null, 'sin menú');
});

test('panel fijo: plegar refleja compact y avisa', async () => {
  const element = await card('value="2026-04-05/2026-04-10"');
  const changes = count(element, 'compact-changed');
  inside(element.calendar!, '.handle').click();
  await settle(element);
  await settle(element.calendar!);
  equal(`${element.compact} ${element.hasAttribute('compact')} ${changes()} ${every(element.calendar!, '.day').length}`, 'true true 1 7', 'plegado');
});

test('intervalo en un formulario', async () => {
  await mountElement<PaperDatePickerRange>('paper-date-picker-range', '<form><paper-date-picker-range name="v" required></paper-date-picker-range></form>');
  const form = fixture.querySelector('form')!;
  const element = fixture.querySelector('paper-date-picker-range')!;
  await wait(30);
  equal(element.validity.valueMissing, true, 'falta');
  element.value = '2026-04-05/2026-04-10';
  await settle(element);
  equal(`${form.checkValidity()} ${new FormData(form).get('v')}`, 'true 2026-04-05/2026-04-10', 'enviado');
});

test('si no cabe debajo y sí encima, se abre encima del campo, no al lado', async () => {
  const element = await picker();
  const box = element.parentElement!;
  box.style.cssText = 'position: fixed; left: 100px; width: 250px; bottom: 4px';
  // Más bajo que el de verdad: en la ventana de las pruebas no cabría.
  (await open(element)).style.cssText = 'height: 250px; overflow: hidden';
  element.close();
  await closed(element);
  await open(element);
  const area = popup(element).getBoundingClientRect();
  const own = field(element).getBoundingClientRect();
  equal(own.top >= area.height, true, `cabe encima: ${own.top} y ${area.height}`);
  equal(`${Math.abs(area.bottom - own.top) < 2} ${Math.abs(area.left - own.left) < 2}`, 'true true', `pegado por arriba (${area.bottom} y ${own.top}) y a su misma altura (${area.left} y ${own.left})`);
  element.close();
  await closed(element);
});

test('calendario: si un botón de paso se queda sin sitio, el foco pasa al contrario, y sin él, al día', async () => {
  const element = await calendar('value="2026-05-14" min="2026-05-02" max="2026-06-20"');
  const next = inside(element, '.next');
  next.focus();
  next.click();
  await settle(element);
  await until(() => element.shadowRoot!.activeElement?.matches('.previous'), 'el contrario');
  element.min = '2026-06-01';
  await settle(element);
  await until(() => focusedDate(element) === element.activeDate, 'el día');
});

test('campo: Alt+Abajo tras escribir lleva a la fecha escrita, no a la de antes', async () => {
  const element = await picker('value="2026-05-14"');
  const input = field(element).nativeInput!;
  input.focus();
  field(element).value = '3/8/2026';
  key(input, 'keydown', 'ArrowDown', { altKey: true });
  await until(() => shown(element), 'abierto');
  await until(() => focusedDate(panel(element)) === '2026-08-03', 'el foco, en ella');
  equal(element.value, '2026-08-03', 'y es el valor');
  element.close();
  await closed(element);
});

run();
