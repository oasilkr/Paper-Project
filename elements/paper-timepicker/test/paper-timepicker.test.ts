import '../paper-timepicker.js';
import '../../paper-dialog/paper-dialog.js';
import '../../paper-stepper/paper-stepper.js';
import type { PaperTimepicker } from '../paper-timepicker.js';
import type { PaperInput } from '../../paper-input/paper-input.js';
import type { PaperListbox } from '../../paper-listbox/paper-listbox.js';
import type { PaperRipple } from '../../paper-ripple/paper-ripple.js';
import type { PaperStepper } from '../../paper-stepper/paper-stepper.js';
import { formatTime, parseInterval, parseTime, timeOptions } from '../time-utils.js';
import { equal, fixture, run, settle, test, until, wait } from '../../test-support/harness.js';

async function mount(markup: string): Promise<PaperTimepicker> {
  fixture.innerHTML = markup;
  const picker = fixture.querySelector('paper-timepicker')!;
  await settle(picker);
  await settle(field(picker));
  return picker;
}
const field = (picker: PaperTimepicker) => picker.shadowRoot!.querySelector<PaperInput>('paper-input')!;
const list = (picker: PaperTimepicker) => picker.shadowRoot!.querySelector<PaperListbox>('paper-listbox')!;
const input = (picker: PaperTimepicker) => field(picker).shadowRoot!.querySelector('input')!;
const shown = (picker: PaperTimepicker) => String(field(picker).value ?? '');
/** Abierta y quieta: terminada la animación de apertura. */
const dropdownOpen = (picker: PaperTimepicker) =>
  until(() => {
    const dropdown = picker.shadowRoot!.querySelector('iron-dropdown') as unknown as HTMLElement & { opened: boolean; _animating?: boolean };
    return picker.opened && dropdown.opened && !dropdown._animating && dropdown.getAnimations({ subtree: true }).length === 0;
  }, 'lista abierta');

/** Escribe `text` en el campo y lo confirma como al salir de él. */
async function type(picker: PaperTimepicker, text: string): Promise<void> {
  const own = field(picker);
  own.value = text;
  own.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  await settle(picker);
}

const toggle = (picker: PaperTimepicker) => picker.shadowRoot!.querySelector<HTMLElement>('.toggle')!;
const ripple = (picker: PaperTimepicker) => picker.shadowRoot!.querySelector<PaperRipple>('.trigger paper-ripple')!;
const waves = (picker: PaperTimepicker) => ripple(picker).ripples.length;
const down = (target: Element) => target.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true, button: 0 }));
const up = () => window.dispatchEvent(new PointerEvent('pointerup'));

test('leer lo escrito', async () => {
  const read = (text: string) => {
    const time = parseTime(text);
    return time === null ? 'x' : `${Math.floor(time / 60)}:${time % 60}`;
  };
  const cases = ['14:30', '9', '1430', '930', '14.05', '14h30', '2:30 pm', '2 p. m.', '12 am', '12:15 PM', '7:5', '24:00', '13 pm', '12:60', 'hola', ''];
  equal(cases.map(read).join(' '), '14:30 9:0 14:30 9:30 14:5 14:30 14:30 14:0 0:0 12:15 7:5 x x x x x', 'formas');
});

test('intervalos y lista de opciones', async () => {
  const intervals = ['30', '15m', '1h', '1.5h', '1h30m', '45 min', '2 horas', '0', 'abc', '1h 30m'];
  equal(intervals.map((one) => parseInterval(one) ?? 'x').join(' '), '30 15 60 90 90 45 120 x x 90', 'intervalos');
  equal(timeOptions(30, null, null).length, 48, 'un día cada media hora');
  equal(timeOptions(15, 480, 540).join(','), '480,495,510,525,540', 'entre min y max');
  equal(timeOptions(30, null, null, [900, 420, 900]).join(','), '420,900', 'a mano, ordenadas y sin repetir');
  equal(`${formatTime(870, 'es')} ${formatTime(870, 'en-US')} ${formatTime(870, 'es', '12').replace(/\s/g, ' ')}`, '14:30 2:30 PM 2:30 p. m.', 'idioma');
});

test('value: HH:MM, se escribe en el idioma; value-changed avisa', async () => {
  const picker = await mount('<paper-timepicker label="Hora" value="09:05"></paper-timepicker>');
  equal(`${picker.value} ${shown(picker)}`, '09:05 9:05', 'inicial');
  let notified = '';
  picker.addEventListener('value-changed', (event) => (notified = (event as CustomEvent<{ value: string }>).detail.value));
  picker.value = '18:00';
  await settle(picker);
  equal(`${shown(picker)} ${notified}`, '18:00 18:00', 'desde fuera');
  picker.value = '25:00';
  await settle(picker);
  equal(`${picker.value}|${shown(picker)}`, '|', 'no válido: vacío');
  picker.setAttribute('value', '07:30');
  await settle(picker);
  equal(picker.value, '07:30', 'atributo');
});

test('escribir: se lee, se reescribe y avisa con input y change', async () => {
  const picker = await mount('<paper-timepicker></paper-timepicker>');
  const events: string[] = [];
  for (const type of ['input', 'change']) picker.addEventListener(type, () => events.push(type));
  await type(picker, '2:30 pm');
  equal(`${picker.value} ${shown(picker)} ${events.join(',')}`, '14:30 14:30 input,change', 'leído');
  await type(picker, 'mañana');
  equal(`${picker.value}|${shown(picker)}|${picker.problem}|${picker.validate()}`, '|mañana|badInput|false', 'no se entiende');
  await settle(picker);
  equal(field(picker).errorMessage, 'Hora no válida', 'mensaje');
  await type(picker, '');
  equal(`${picker.problem} ${picker.validate()}`, 'null true', 'vacío vale sin required');
});

test('min, max y required: problem, validate y los mensajes', async () => {
  const picker = await mount('<paper-timepicker min="08:00" max="18:00" required></paper-timepicker>');
  equal(`${picker.problem} ${picker.validate()}`, 'valueMissing false', 'obligatorio');
  await type(picker, '7:45');
  equal(`${picker.problem} ${field(picker).errorMessage}`, 'rangeUnderflow No antes de las 8:00', 'antes');
  await type(picker, '18:30');
  equal(`${picker.problem} ${field(picker).errorMessage}`, 'rangeOverflow No después de las 18:00', 'después');
  await type(picker, '12:00');
  equal(`${picker.problem} ${picker.invalid}`, 'null false', 'vale y se limpia');
  equal(`${picker.times[0]} ${picker.times.at(-1)} ${picker.times.length}`, '08:00 18:00 21', 'la lista, acotada');
});

test('la lista: se abre con el botón, marca la elegida y elegir cierra', async () => {
  const picker = await mount('<paper-timepicker value="09:30"></paper-timepicker>');
  picker.shadowRoot!.querySelector<HTMLElement>('.toggle')!.click();
  await dropdownOpen(picker);
  const options = list(picker);
  equal(`${options.items.length} ${options.selectedItem?.textContent}`, '48 9:30', 'opciones y elegida');
  const popup = picker.shadowRoot!.querySelector('.popup')!.getBoundingClientRect();
  const box = field(picker).getBoundingClientRect();
  equal(popup.top >= box.bottom - 1 || popup.bottom <= box.top + 1, true, 'junto al campo, sin taparlo');
  equal(popup.height <= 257, true, 'alto máximo');
  await until(() => {
    const item = options.selectedItem!.getBoundingClientRect();
    return item.top >= popup.top && item.bottom <= popup.bottom;
  }, 'la elegida, a la vista');
  const changes: string[] = [];
  picker.addEventListener('change', () => changes.push(picker.value));
  (options.items[22] as HTMLElement).click();
  await until(() => !picker.opened, 'cerrada');
  equal(`${picker.value} ${shown(picker)} ${changes.join()}`, '11:00 11:00 11:00', 'elegida');
});

test('teclado: flecha abajo abre con el foco en la lista; Intro elige; Escape cierra', async () => {
  const picker = await mount('<paper-timepicker value="10:00"></paper-timepicker>');
  input(picker).focus();
  input(picker).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, composed: true }));
  await dropdownOpen(picker);
  const options = list(picker);
  await until(() => options.contains((picker.shadowRoot!.activeElement as Element | null) ?? null) || options.focusedItem !== null, 'foco en la lista');
  const focused = (options.focusedItem ?? options.selectedItem) as HTMLElement;
  equal(focused.textContent, '10:00', 'en la elegida');
  focused.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, composed: true }));
  await settle(options);
  const next = options.focusedItem as HTMLElement;
  equal(next.textContent, '10:30', 'baja');
  next.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true }));
  await until(() => !picker.opened, 'cerrada');
  equal(picker.value, '10:30', 'elegida con Intro');
  input(picker).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, composed: true }));
  await dropdownOpen(picker);
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  await until(() => !picker.opened, 'Escape cierra');
  equal(picker.value, '10:30', 'sin cambios');
});

test('sin hora, la lista empieza en la siguiente a la escrita; options e interval', async () => {
  const picker = await mount('<paper-timepicker options="07:00, 15:00, 23:00" value="14:00"></paper-timepicker>');
  picker.open();
  await dropdownOpen(picker);
  equal(list(picker).items.map((item) => item.textContent).join(' '), '7:00 15:00 23:00', 'a mano');
  equal(list(picker).selectedItem, null, 'ninguna elegida');
  picker.close();
  picker.removeAttribute('options');
  picker.interval = '2h';
  await settle(picker);
  picker.open();
  await dropdownOpen(picker);
  equal(list(picker).items.length, 12, 'cada 2 horas');
  picker.close();
});

test('un clic en el campo abre; no-open-on-click no; disabled y readonly no abren', async () => {
  const picker = await mount('<paper-timepicker></paper-timepicker>');
  input(picker).click();
  await dropdownOpen(picker);
  picker.close();
  await until(() => !picker.opened, 'cerrada');
  picker.noOpenOnClick = true;
  await settle(picker);
  input(picker).click();
  await wait(50);
  equal(picker.opened, false, 'no-open-on-click');
  for (const attribute of ['disabled', 'readonly']) {
    picker.toggleAttribute(attribute, true);
    await settle(picker);
    picker.open();
    equal(picker.opened, false, attribute);
    picker.toggleAttribute(attribute, false);
  }
});

test('el icono ondula todo el campo, como en paper-date-picker', async () => {
  for (const [attributes, top] of [['', 12], ['columns infinite', 12], ['no-label-float', 8]] as const) {
    const picker = await mount(`<paper-timepicker label="Hora" ${attributes}></paper-timepicker>`);
    const box = ripple(picker).getBoundingClientRect();
    const around = field(picker).getBoundingClientRect();
    equal(`${box.top - around.top} ${around.bottom - box.bottom} ${box.width === around.width}`, `${top} 8 true`, `${attributes}: sitio`);
    down(toggle(picker));
    equal(`${waves(picker)} ${toggle(picker).shadowRoot!.querySelectorAll('paper-ripple').length}`, '1 0', `${attributes}: el icono, sin onda propia`);
    up();
    await until(() => waves(picker) === 0, `${attributes}: se desvanece`);
    toggle(picker).click();
    equal(waves(picker), 1, `${attributes}: el icono con el teclado`);
    picker.close();
    await until(() => waves(picker) === 0, `${attributes}: se desvanece la del teclado`);
    input(picker).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, composed: true, cancelable: true }));
    equal(waves(picker), 1, `${attributes}: al abrir con la flecha`);
    picker.close();
  }
});

test('el texto también hace la onda, porque abre la lista; escribir, no', async () => {
  const picker = await mount('<paper-timepicker label="Hora"><paper-icon-button slot="suffix" icon="icons:clear"></paper-icon-button></paper-timepicker>');
  down(input(picker));
  equal(waves(picker), 1, 'al pulsar el texto');
  up();
  await until(() => waves(picker) === 0, 'se desvanece');
  input(picker).click();
  await dropdownOpen(picker);
  down(input(picker));
  equal(waves(picker), 0, 'ya abierta, pulsar es para escribir');
  up();
  picker.close();
  const extra = picker.querySelector('paper-icon-button')!;
  await settle(extra);
  down(extra);
  equal(waves(picker), 0, 'otro botón tiene la suya');
  up();
  const decorated = await mount('<paper-timepicker label="Hora"><iron-icon slot="prefix" icon="icons:alarm"></iron-icon></paper-timepicker>');
  const icon = decorated.querySelector('iron-icon') as HTMLElement;
  down(icon);
  icon.click();
  equal(`${waves(decorated)} ${decorated.opened}`, '0 false', 'un icono de adorno no abre ni la hace');
  up();
  const typed = await mount('<paper-timepicker label="Hora" no-open-on-click></paper-timepicker>');
  down(input(typed));
  equal(waves(typed), 0, 'con no-open-on-click el texto no abre');
  up();
  down(toggle(typed));
  equal(waves(typed), 1, 'y el icono, sí');
  up();
});

test('sin onda con noink, readonly o disabled', async () => {
  for (const attribute of ['noink', 'readonly', 'disabled']) {
    const picker = await mount(`<paper-timepicker label="Hora" ${attribute}></paper-timepicker>`);
    for (const target of [toggle(picker), input(picker)]) {
      down(target);
      equal(waves(picker), 0, attribute);
      up();
    }
  }
});

test('hour-cycle y locale', async () => {
  const picker = await mount('<paper-timepicker value="19:00" hour-cycle="12"></paper-timepicker>');
  equal(shown(picker).replace(/\s/g, ' '), '7:00 p. m.', '12 horas');
  picker.locale = 'en-US';
  picker.hourCycle = undefined;
  await settle(picker);
  equal(shown(picker).replace(/\s/g, ' '), '7:00 PM', 'inglés');
  await type(picker, '8:15 am');
  equal(picker.value, '08:15', 'lee a. m.');
});

test('en un formulario: envía value con name, valida y se reinicia', async () => {
  fixture.innerHTML = '<form><paper-timepicker name="hora" value="08:00" required></paper-timepicker></form>';
  const form = fixture.querySelector('form')!;
  const picker = form.querySelector('paper-timepicker')!;
  await settle(picker);
  equal(new FormData(form).get('hora'), '08:00', 'enviado');
  picker.value = '';
  await settle(picker);
  equal(`${form.checkValidity()} ${picker.validity.valueMissing}`, 'false true', 'no válido');
  form.reset();
  await settle(picker);
  equal(picker.value, '08:00', 'reiniciado');
});

const columns = (picker: PaperTimepicker) => [...picker.shadowRoot!.querySelectorAll<PaperListbox>('paper-listbox.column')];
const firsts = (picker: PaperTimepicker) => columns(picker).map((column) => column.items.slice(0, 3).map((item) => item.textContent).join(' ')).join(' | ');

/** Lo que se ve entero en la columna. */
const visible = (column: PaperListbox) => {
  const box = column.getBoundingClientRect();
  return column.items
    .filter((item) => {
      const own = item.getBoundingClientRect();
      return own.top >= box.top - 1 && own.bottom <= box.bottom + 1;
    })
    .map((item) => item.textContent)
    .join(' ');
};

test('columns: en orden, con lo elegido arriba; la hora pasa a los minutos, el minuto cierra', async () => {
  const picker = await mount('<paper-timepicker columns value="22:31"></paper-timepicker>');
  picker.shadowRoot!.querySelector<HTMLElement>('.toggle')!.click();
  await dropdownOpen(picker);
  equal(firsts(picker), '00 01 02 | 00 01 02', 'en su orden');
  equal(columns(picker).map((column) => `${column.items.length}:${visible(column).split(' ')[0]}`).join(' '), '24:17 60:31', 'tantas como hay; lo elegido arriba o lo más arriba posible');
  (columns(picker)[1]!.items[40] as HTMLElement).click();
  await until(() => !picker.opened, 'cierra');
  equal(picker.value, '22:40', 'minuto');
});

test('columns infinite: en círculo desde lo elegido; la hora pasa a los minutos, el minuto cierra', async () => {
  const picker = await mount('<paper-timepicker columns infinite value="22:31"></paper-timepicker>');
  picker.shadowRoot!.querySelector<HTMLElement>('.toggle')!.click();
  await dropdownOpen(picker);
  equal(firsts(picker), '22 23 00 | 31 32 33', 'empiezan en lo elegido');
  equal(columns(picker).map((column) => `${column.items.length}:${column.selectedItem?.textContent}`).join(' '), '72:22 180:31', 'tres copias; elegidas');
  equal(visible(columns(picker)[0]!).split(' ').slice(0, 3).join(' '), '22 23 00', 'lo elegido arriba');
  const events: string[] = [];
  picker.addEventListener('change', () => events.push(picker.value));
  (columns(picker)[0]!.items[3] as HTMLElement).click();
  await until(() => picker.shadowRoot!.activeElement?.textContent === '31', 'foco en los minutos');
  equal(`${picker.value} ${picker.opened} ${firsts(picker)}`, '01:31 true 22 23 00 | 31 32 33', 'cambia la hora; no se reordena');
  (columns(picker)[1]!.items[3] as HTMLElement).click();
  await until(() => !picker.opened, 'cierra');
  equal(`${picker.value} ${shown(picker)} ${events.join()}`, '01:34 1:34 01:31,01:34', 'hora y minuto');
});

test('columns infinite: la rueda y las flechas no llegan al final', async () => {
  const picker = await mount('<paper-timepicker columns infinite value="10:00"></paper-timepicker>');
  input(picker).focus();
  input(picker).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, composed: true }));
  await dropdownOpen(picker);
  const hours = columns(picker)[0]!;
  for (let i = 0; i < 8; i++) {
    hours.scrollTop += 300;
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  }
  // 2400 px son 66,7 filas de 36: la primera entera es la 10 + 67 = 77, que en un día son las 5.
  equal(visible(hours).split(' ')[0], '05', 'la rueda sigue en círculo');
  const active = () => picker.shadowRoot!.activeElement as HTMLElement;
  hours.selectedItem!.focus();
  for (let i = 0; i < 30; i++) {
    active().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, composed: true }));
    await wait(0);
  }
  equal(`${active().textContent} ${active().dataset['copy']}`, '04 1', 'flecha arriba 30 veces desde las 10; en la copia del medio');
  active().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true }));
  await until(() => picker.value === '04:00', 'elegida con Intro');
  picker.close();
  await until(() => !picker.opened, 'cerrada');
});

test('columns: flechas izquierda y derecha cambian de columna; 12 horas y minute-step', async () => {
  const picker = await mount('<paper-timepicker columns infinite hour-cycle="12" minute-step="15" value="19:40"></paper-timepicker>');
  input(picker).focus();
  input(picker).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, composed: true }));
  await dropdownOpen(picker);
  equal(firsts(picker).replace(/\s/g, ' '), '7 8 9 | 45 00 15 | a. m. p. m.', 'tres columnas; minutos de 15 en 15');
  equal(columns(picker).map((column) => column.selectedItem?.textContent?.replace(/\s/g, ' ') ?? '-').join(' '), '7 - p. m.', '40 no está en la lista');
  const active = () => picker.shadowRoot!.activeElement as HTMLElement;
  await until(() => active()?.textContent === '7', 'foco en la hora');
  active().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, composed: true }));
  equal(active().textContent, '45', 'a los minutos');
  active().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, composed: true }));
  equal(active().textContent!.replace(/\s/g, ' '), 'p. m.', 'a a. m. y p. m.');
  active().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, composed: true }));
  equal(active().textContent, '7', 'vuelve a la primera');
  active().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, composed: true }));
  (columns(picker)[2]!.items[0] as HTMLElement).click();
  await until(() => !picker.opened, 'la última columna cierra');
  equal(picker.value, '07:40', 'a. m.');
});

test('Escape cierra también si se abrió con el ratón, con el foco en el botón o en el campo', async () => {
  const picker = await mount('<paper-timepicker value="10:00"></paper-timepicker>');
  for (const [name, from] of [['botón', toggle(picker)], ['campo', input(picker)]] as const) {
    from.focus();
    from.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, detail: 1 }));
    await dropdownOpen(picker);
    from.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true, cancelable: true }));
    await wait(60);
    equal(picker.opened, false, name);
    await until(() => getComputedStyle(picker.shadowRoot!.querySelector('iron-dropdown')!).display === 'none', `${name}: quitada`);
  }
});

test('keep-open: elegir no cierra, en lista y en columnas; Escape sí', async () => {
  const picker = await mount('<paper-timepicker keep-open value="10:00"></paper-timepicker>');
  picker.open();
  await dropdownOpen(picker);
  (list(picker).items[23] as HTMLElement).click();
  await wait(60);
  equal(`${picker.value} ${picker.opened}`, '11:30 true', 'lista: elegida y abierta');
  (list(picker).items[24] as HTMLElement).click();
  await wait(60);
  equal(`${picker.value} ${picker.opened} ${list(picker).selectedItem?.textContent}`, '12:00 true 12:00', 'se puede seguir eligiendo');
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  await until(() => !picker.opened, 'Escape cierra');
  picker.columns = true;
  picker.infinite = true;
  picker.value = '08:15';
  await settle(picker);
  picker.open();
  await dropdownOpen(picker);
  (columns(picker)[1]!.items[1] as HTMLElement).click();
  await wait(60);
  equal(`${picker.value} ${picker.opened}`, '08:16 true', 'columnas: el minuto no cierra');
  picker.close();
  await until(() => !picker.opened, 'cerrada');
});

test('lego: dentro de un paper-stepper linear cuenta como campo del paso', async () => {
  fixture.innerHTML = `<paper-stepper linear>
    <paper-step label="Hora"><paper-timepicker required></paper-timepicker></paper-step>
    <paper-step label="Fin">Fin</paper-step>
  </paper-stepper>`;
  const stepper = fixture.querySelector<PaperStepper>('paper-stepper')!;
  const picker = fixture.querySelector('paper-timepicker')!;
  await settle(stepper);
  await settle(picker);
  equal(stepper.next(), false, 'sin hora no avanza');
  equal(picker.invalid, true, 'marcado');
  await type(picker, '9:00');
  equal(stepper.next(), true, 'con hora avanza');
});

test('lego: en un paper-dialog la lista se abre encima y Escape no cierra el diálogo', async () => {
  fixture.innerHTML = '<paper-dialog opened><paper-timepicker value="12:00"></paper-timepicker></paper-dialog>';
  const dialog = fixture.querySelector('paper-dialog')!;
  const picker = dialog.querySelector('paper-timepicker')!;
  await settle(dialog);
  await settle(picker);
  await until(() => getComputedStyle(dialog).display !== 'none', 'diálogo abierto');
  picker.open();
  await dropdownOpen(picker);
  const popup = picker.shadowRoot!.querySelector('.popup')!;
  const point = popup.getBoundingClientRect();
  const top = picker.shadowRoot!.elementFromPoint(point.left + 20, point.top + 20);
  equal(Boolean(top && popup.contains(top)), true, 'la lista, por encima');
  (list(picker).selectedItem as HTMLElement).focus();
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  await until(() => !picker.opened, 'la lista se cierra');
  equal(dialog.opened, true, 'el diálogo sigue');
});

test('no descarga nada de los selectores de fecha: el idioma lo elige una función común', async () => {
  const loaded = performance.getEntriesByType('resource').map((entry) => entry.name);
  equal(loaded.some((name) => name.includes('/iron-behaviors/')), true, 'se ve lo que se descarga');
  equal(loaded.filter((name) => name.includes('/paper-date-picker/')).length, 0, 'archivos de los selectores de fecha');
});

test('si no cabe debajo, se abre encima del campo, no al lado; también en columnas', async () => {
  for (const attributes of ['', 'columns']) {
    const picker = await mount(`<div style="position: fixed; left: 200px; top: 330px; width: 200px"><paper-timepicker ${attributes} value="09:30"></paper-timepicker></div>`);
    picker.open();
    await dropdownOpen(picker);
    const popup = picker.shadowRoot!.querySelector('.popup')!.getBoundingClientRect();
    const box = field(picker).getBoundingClientRect();
    equal(Math.abs(popup.bottom - box.top) < 2, true, `${attributes || 'lista'}: pegado por arriba (${popup.bottom} y ${box.top})`);
    equal(Math.abs(popup.left - box.left) < 2, true, `${attributes || 'lista'}: a su misma altura (${popup.left} y ${box.left})`);
    picker.close();
    await until(() => !picker.opened, 'cerrada');
  }
});

test('flecha abajo tras escribir: el foco va a la hora escrita, no a la de antes', async () => {
  const picker = await mount('<paper-timepicker value="08:00"></paper-timepicker>');
  input(picker).focus();
  field(picker).value = '14:10';
  input(picker).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, composed: true }));
  await dropdownOpen(picker);
  await until(() => list(picker).contains(picker.shadowRoot!.activeElement), 'foco en la lista');
  equal(`${picker.value} ${picker.shadowRoot!.activeElement!.textContent}`, '14:10 14:30', 'la siguiente');
  picker.close();
});

test('min y max acotan también options', async () => {
  const picker = await mount('<paper-timepicker options="07:00, 09:00, 12:00" min="08:00" max="10:00"></paper-timepicker>');
  equal(picker.times.join(), '09:00', 'la que vale');
});

/** Los valores que se pueden elegir en cada columna: el primero y el último. */
const enabled = (picker: PaperTimepicker) =>
  columns(picker)
    .map((column) => column.items.filter((item) => !(item as HTMLElement & { disabled: boolean }).disabled).map((item) => item.textContent!.trim().replace(/\s/g, ' ')))
    .map((texts) => `${texts[0]}-${texts.at(-1)}`)
    .join(' ');

test('columns: min y max deshabilitan lo que queda fuera', async () => {
  const picker = await mount('<paper-timepicker columns keep-open min="08:30" max="18:00" minute-step="15" value="10:45"></paper-timepicker>');
  picker.open();
  await dropdownOpen(picker);
  equal(enabled(picker), '08-18 00-45', 'las horas, y todos los minutos de las 10');
  const hour = (text: string) => columns(picker)[0]!.items.find((item) => item.textContent === text) as HTMLElement;
  hour('18').click();
  await settle(picker);
  equal(`${picker.value} ${enabled(picker)}`, '18:00 08-18 00-00', 'a las 18, solo en punto: se queda en lo que vale');
  hour('08').click();
  await settle(picker);
  equal(`${picker.value} ${enabled(picker)}`, '08:30 08-18 30-45', 'a las 8, desde y media');
  hour('07').click();
  await settle(picker);
  equal(picker.value, '08:30', 'fuera, no se elige');
  picker.close();
});

test('columns: en 12 horas, min y max cuentan la mitad del día', async () => {
  const picker = await mount('<paper-timepicker columns keep-open hour-cycle="12" min="09:00" max="13:30" value="10:00"></paper-timepicker>');
  picker.open();
  await dropdownOpen(picker);
  equal(enabled(picker), '9-11 00-59 a. m.-p. m.', 'por la mañana');
  (columns(picker)[2]!.items[1] as HTMLElement).click();
  await settle(picker);
  equal(`${picker.value} ${enabled(picker)}`, '13:30 12-1 00-30 a. m.-p. m.', 'por la tarde: lo más cerca que vale');
  picker.close();
});

test('columns: sin hora y ahora fuera de los límites, se empieza dentro', async () => {
  const now = new Date().getHours();
  const [min, max] = now < 12 ? ['14:00', '16:00'] : ['06:00', '08:00'];
  const picker = await mount(`<paper-timepicker columns keep-open min="${min}" max="${max}"></paper-timepicker>`);
  input(picker).focus();
  input(picker).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, composed: true }));
  await dropdownOpen(picker);
  await until(() => picker.shadowRoot!.activeElement?.textContent === min!.slice(0, 2), 'foco en la primera que vale');
  picker.close();
});

run();
