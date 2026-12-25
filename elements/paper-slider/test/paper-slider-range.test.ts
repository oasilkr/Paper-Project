import { count, equal, fixture, key, mountElement, run, settle, test } from '../../test-support/harness.js';
import '../paper-slider-range.js';
import type { PaperSliderRange } from '../paper-slider-range.js';
import type { PaperInput } from '../../paper-input/paper-input.js';
import { at, press, still } from './pointer.js';

const mount = (attributes = '') =>
  mountElement<PaperSliderRange>('paper-slider-range', `<paper-slider-range aria-label="Precio" ${attributes}></paper-slider-range>`);

const inside = (element: PaperSliderRange, selector: string) => element.shadowRoot!.querySelector<HTMLElement>(selector)!;
const knob = (element: PaperSliderRange, side: 0 | 1) => inside(element, `#knob-${side}`);
const bar = (element: PaperSliderRange) => inside(element, '#sliderBar');
const pair = (element: PaperSliderRange) => `${element.valueStart} ${element.valueEnd}`;
const focused = (element: PaperSliderRange) => element.shadowRoot!.activeElement?.id;
const middle = (element: Element) => {
  const box = element.getBoundingClientRect();
  return box.left + box.width / 2;
};
function near(actual: number, expected: number, label: string, margin = 1.5): void {
  equal(Math.abs(actual - expected) <= margin, true, `${label} (${actual.toFixed(1)} / ${expected.toFixed(1)})`);
}

const fields = (element: PaperSliderRange) => [...element.shadowRoot!.querySelectorAll('paper-input')] as unknown as PaperInput[];
const native = (input: PaperInput) => input.shadowRoot!.querySelector('input')!;

async function type(element: PaperSliderRange, side: 0 | 1, value: string): Promise<void> {
  const input = fields(element)[side]!;
  await settle(input);
  native(input).value = value;
  native(input).dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  native(input).dispatchEvent(new Event('change', { bubbles: true }));
  await settle(element);
  await settle(input);
}

test('sin atributos abarca todo; los valores se ajustan y se ordenan', async () => {
  equal(pair(await mount()), '0 100', 'todo');
  const element = await mount('value-start="130" value-end="-5"');
  equal(pair(element), '0 100', 'ajustados');
  element.valueStart = 70;
  element.valueEnd = 30;
  equal(pair(element), '30 70', 'en orden');
  await settle(element);
  equal(element.getAttribute('value-start'), '30', 'atributo de inicio');
  equal(element.getAttribute('value-end'), '70', 'atributo de fin');
});

test('es un grupo con dos controles que dicen hasta dónde pueden ir', async () => {
  const element = await mount('value-start="20" value-end="60"');
  equal(element.getAttribute('role'), 'group', 'grupo');
  const [start, end] = [knob(element, 0), knob(element, 1)];
  equal(start.getAttribute('role'), 'slider', 'role');
  equal(start.getAttribute('aria-label'), 'Desde', 'nombre');
  equal(end.getAttribute('aria-label'), 'Hasta', 'nombre del fin');
  equal(`${start.getAttribute('aria-valuemin')} ${start.getAttribute('aria-valuenow')} ${start.getAttribute('aria-valuemax')}`, '0 20 60', 'inicio');
  equal(`${end.getAttribute('aria-valuemin')} ${end.getAttribute('aria-valuenow')} ${end.getAttribute('aria-valuemax')}`, '20 60 100', 'fin');
  near(middle(start), at(element, 0.2), 'bola de inicio');
  near(middle(end), at(element, 0.6), 'bola de fin');
  element.focus();
  equal(focused(element), 'knob-0', 'el foco va al primero');
});

test('las teclas mueven su control sin cruzar al otro y no salen', async () => {
  const element = await mount('value-start="40" value-end="42"');
  const changes = count(element, 'change');
  const outside = count(fixture, 'keydown');
  const start = knob(element, 0);
  const end = knob(element, 1);
  for (let i = 0; i < 3; i++) key(start, 'keydown', 'ArrowRight');
  equal(pair(element), '42 42', 'el inicio no pasa');
  equal(changes(), 2, 'sin change en el tope');
  key(end, 'keydown', 'ArrowLeft');
  equal(pair(element), '42 42', 'el fin tampoco');
  key(end, 'keydown', 'End');
  key(start, 'keydown', 'Home');
  equal(pair(element), '0 100', 'extremos');
  key(start, 'keydown', 'End');
  equal(pair(element), '100 100', 'Fin del inicio: hasta el otro');
  equal(outside(), 0, 'no burbujean');
});

test('pulsar la barra mueve el control más cercano', async () => {
  const element = await mount('value-start="20" value-end="60"');
  const changes = count(element, 'change');
  press(bar(element), at(element, 0.3)).release();
  equal(pair(element), '30 60', 'el de inicio');
  equal(focused(element), 'knob-0', 'con su foco');
  press(bar(element), at(element, 0.9)).release();
  equal(pair(element), '30 90', 'el de fin');
  equal(focused(element), 'knob-1', 'con su foco');
  press(bar(element), at(element, 0.1)).release();
  equal(pair(element), '10 90', 'antes del inicio');
  equal(changes(), 3, 'un change por pulsación');
});

test('arrastrar un control: immediate mientras, value y change al soltar, sin cruzar', async () => {
  const element = await mount('value-start="20" value-end="60"');
  const changes = count(element, 'change');
  const immediate = count(element, 'immediate-value-change');
  const gesture = press(knob(element, 0), at(element, 0.2));
  gesture.move(at(element, 0.5));
  equal(element.immediateValueStart, 50, 'mientras');
  equal(element.valueStart, 20, 'value sin tocar');
  gesture.move(at(element, 0.95));
  equal(element.immediateValueStart, 60, 'se para en el otro');
  gesture.release();
  equal(pair(element), '60 60', 'al soltar');
  equal(changes(), 1, 'change');
  equal(immediate() > 0, true, 'immediate-value-change');
  equal(element.dragging, false, 'fin');
});

for (const [name, dx, expected, id] of [
  ['hacia la izquierda mueve el inicio', -0.3, '20 50', 'knob-0'],
  ['hacia la derecha mueve el fin', 0.3, '50 80', 'knob-1'],
] as const) {
  test(`con los dos en el mismo punto, arrastrar ${name}`, async () => {
    const element = await mount('value-start="50" value-end="50"');
    const gesture = press(knob(element, 1), at(element, 0.5));
    gesture.move(at(element, 0.5 + dx));
    equal(focused(element), id, 'foco');
    gesture.release();
    equal(pair(element), expected, 'tramo');
  });
}

test('de derecha a izquierda: bolas volteadas, flechas y pulsaciones con ellas', async () => {
  const element = await mount('dir="rtl" value-start="20" value-end="60"');
  near(middle(knob(element, 0)), at(element, 0.8), 'inicio a la derecha');
  key(knob(element, 0), 'keydown', 'ArrowLeft');
  equal(element.valueStart, 21, 'izquierda sube');
  press(bar(element), at(element, 0.1)).release();
  equal(pair(element), '21 90', 'pulsación');
});

test('deshabilitado: fuera de la tabulación y sin cambios', async () => {
  const element = await mount('disabled value-start="20" value-end="60"');
  equal(knob(element, 0).getAttribute('tabindex'), '-1', 'controles');
  equal(element.getAttribute('tabindex'), '-1', 'anfitrión');
  key(knob(element, 0), 'keydown', 'End');
  press(bar(element), at(element, 0.9)).release();
  equal(pair(element), '20 60', 'sin cambios');
  element.disabled = false;
  await settle(element);
  equal(knob(element, 0).getAttribute('tabindex'), '0', 'vuelven');
  equal(element.getAttribute('tabindex'), '0', 'y el anfitrión');
});

test('el halo sale en el control que tiene el foco', async () => {
  const element = await mount('focus-halo value-start="20" value-end="60"');
  const halo = () => [0, 1].map((side) => knob(element, side as 0 | 1).classList.contains('halo')).join(' ');
  press(knob(element, 1), at(element, 0.6)).release();
  await settle(element);
  equal(halo(), 'false true', 'el pulsado');
  knob(element, 0).focus();
  await settle(element);
  equal(halo(), 'true false', 'el otro');
  element.noink = true;
  press(knob(element, 0), at(element, 0.2)).release();
  await settle(element);
  equal(halo(), 'false false', 'noink: con el puntero, no');
  knob(element, 0).blur();
  knob(element, 0).focus({ focusVisible: true } as FocusOptions);
  await settle(element);
  equal(halo(), 'true false', 'noink: con el teclado, sí');
  element.noink = false;
  element.focusHalo = false;
  knob(element, 0).blur();
  press(knob(element, 1), at(element, 0.6)).release();
  await settle(element);
  equal(halo(), 'false false', 'de serie, pulsar no lo muestra');
});

test('mientras se arrastra, el halo sigue al control arrastrado', async () => {
  const element = await mount('value-start="20" value-end="60"');
  const halo = () => [0, 1].map((side) => knob(element, side as 0 | 1).classList.contains('halo')).join(' ');
  const gesture = press(knob(element, 0), at(element, 0.2), { pointerType: 'touch' });
  gesture.move(at(element, 0.4));
  await settle(element);
  equal(halo(), 'true false', 'el del inicio');
  gesture.release();
  knob(element, 0).blur();
  await settle(element);
  equal(halo(), 'false false', 'al soltar');
  const other = press(bar(element), at(element, 0.9));
  other.move(at(element, 0.8));
  await settle(element);
  equal(halo(), 'false true', 'desde la barra, el del fin');
  other.release();
  element.noink = true;
  const quiet = press(knob(element, 0), at(element, 0.4));
  quiet.move(at(element, 0.3));
  await settle(element);
  equal(halo(), 'false false', 'noink');
  quiet.release();
});

test('pin muestra el globo del control pulsado', async () => {
  const element = await mount('pin value-start="20" value-end="60"');
  const scale = (side: 0 | 1) =>
    new DOMMatrix(getComputedStyle(knob(element, side).firstElementChild!, '::after').transform).a;
  const gesture = press(knob(element, 1), at(element, 0.6));
  await settle(element);
  await still(element);
  equal(scale(1), 1, 'el pulsado');
  equal(scale(0), 0, 'el otro no');
  gesture.release();
});

test('avisa de cada extremo y emite value-change', async () => {
  const element = await mount('value-start="20" value-end="60"');
  const start = count(element, 'value-start-changed');
  const end = count(element, 'value-end-changed');
  const values = count(element, 'value-change');
  const changes = count(element, 'change');
  element.valueStart = 30;
  equal(`${start()} ${end()} ${values()} ${changes()}`, '1 0 1 0', 'al asignar');
});

test('con snaps hay marcas', async () => {
  const element = await mount('snaps max="10" max-markers="10"');
  equal(element.shadowRoot!.querySelectorAll('.slider-marker').length, 10, 'marcas');
});

test('editable: un campo por extremo, que no cruza al otro', async () => {
  const element = await mount('editable max="500" value-start="150" value-end="300"');
  const [start, end] = fields(element);
  await settle(start!);
  await settle(end!);
  equal(`${native(start!).value} ${native(end!).value}`, '150 300', 'muestran');
  for (const input of [start!, end!]) equal(native(input).scrollWidth <= native(input).clientWidth, true, 'caben');
  const changes = count(fixture, 'change');
  await type(element, 0, '400');
  equal(pair(element), '300 300', 'hasta el otro');
  equal(native(fields(element)[0]!).value, '300', 'el campo lo dice');
  await type(element, 1, '450');
  equal(pair(element), '300 450', 'el fin');
  equal(changes(), 2, 'un change cada vez');
});

test('en un formulario envía los dos, se restaura y obedece al fieldset', async () => {
  const element = await mountElement<PaperSliderRange>(
    'paper-slider-range',
    '<form><fieldset><paper-slider-range name="precio" value-start="10" value-end="90"></paper-slider-range></fieldset></form>',
  );
  const form = fixture.querySelector('form')!;
  const sent = () => new FormData(form).getAll('precio').join(' ');
  equal(sent(), '10 90', 'los dos');
  element.valueEnd = 50;
  equal(sent(), '10 50', 'nuevo');
  form.reset();
  equal(pair(element), '10 90', 'restaurado');
  fixture.querySelector('fieldset')!.disabled = true;
  await settle(element);
  equal(sent(), '', 'deshabilitado');
  equal(knob(element, 0).getAttribute('tabindex'), '-1', 'sin tabulación');
});

test('la barra es un paper-progress que pinta el tramo elegido', async () => {
  const element = await mount('value-start="20" value-end="60"');
  const bar = element.shadowRoot!.querySelector('paper-progress')!;
  equal(bar.localName, 'paper-progress', 'nuestro paper-progress');
  equal(bar.getAttribute('aria-hidden'), 'true', 'lo anuncian los botones');
  const track = bar.shadowRoot!.querySelector('#progressContainer')!.getBoundingClientRect();
  const active = () => bar.shadowRoot!.querySelector('#primaryProgress')!.getBoundingClientRect();
  const host = element.getBoundingClientRect();
  equal(`${Math.round(track.left - host.left)} ${Math.round(track.top - host.top)} ${Math.round(track.width)} ${track.height}`, '16 15 168 2', 'pista');
  equal(Math.round((active().left - track.left) * 10) / 10, 33.6, 'el tramo empieza en value-start');
  equal(Math.round(active().width * 10) / 10, 67.2, 'y acaba en value-end');
  equal(getComputedStyle(bar.shadowRoot!.querySelector('#progressContainer')!).backgroundColor, 'rgb(189, 189, 189)', 'gris');
  equal(getComputedStyle(bar.shadowRoot!.querySelector('#primaryProgress')!).backgroundColor, 'rgb(63, 81, 181)', 'índigo');
  element.valueStart = 40;
  await settle(element);
  await settle(bar);
  equal(Math.round((active().left - track.left) * 10) / 10, 67.2, 'sigue a value-start');
  element.disabled = true;
  await settle(element);
  await settle(bar);
  equal(getComputedStyle(bar.shadowRoot!.querySelector('#primaryProgress')!).backgroundColor, 'rgb(189, 189, 189)', 'deshabilitada');
});

test('la parte active es el tramo y las variables de paper-slider le llegan', async () => {
  const element = await mount('value-start="20" value-end="60" style="--paper-slider-active-color: rgb(230, 81, 0); --paper-slider-container-color: rgb(255, 224, 178)"');
  const sheet = document.createElement('style');
  sheet.textContent = 'paper-slider-range::part(active){opacity:0.5}';
  document.head.append(sheet);
  try {
    const bar = element.shadowRoot!.querySelector('paper-progress')!;
    const primary = getComputedStyle(bar.shadowRoot!.querySelector('#primaryProgress')!);
    equal(primary.opacity, '0.5', '::part(active)');
    equal(primary.backgroundColor, 'rgb(230, 81, 0)', 'color del tramo');
    equal(getComputedStyle(bar.shadowRoot!.querySelector('#progressContainer')!).backgroundColor, 'rgb(255, 224, 178)', 'color de la pista');
  } finally {
    sheet.remove();
  }
});

test('al restablecer el formulario, o volver a la página, las bolas van a su sitio', async () => {
  const element = await mountElement<PaperSliderRange>(
    'paper-slider-range',
    '<form><paper-slider-range name="precio" value-start="10" value-end="90"></paper-slider-range></form>',
  );
  const places = () => [knob(element, 0), knob(element, 1)].map((one) => one.style.left).join(' ');
  element.valueStart = 40;
  element.valueEnd = 50;
  await settle(element);
  equal(places(), '40% 50%', 'movidas');
  fixture.querySelector('form')!.reset();
  await settle(element);
  equal(places(), '10% 90%', 'restablecido');
  equal(element.getAttribute('value-start'), '10', 'y el atributo');
  const state = new FormData();
  state.append('precio', '20');
  state.append('precio', '30');
  element.formStateRestoreCallback(state);
  await settle(element);
  equal(places(), '20% 30%', 'recuperado por el navegador');
});

test('sin escalones, las teclas mueven una centésima del intervalo', async () => {
  const element = await mount('step="0" max="1" value-start="0.2" value-end="0.8"');
  key(knob(element, 0), 'keydown', 'ArrowRight');
  equal(element.valueStart.toFixed(4), '0.2100', 'sube');
  key(knob(element, 1), 'keydown', 'ArrowDown');
  equal(element.valueEnd.toFixed(4), '0.7900', 'baja');
});

await run();
