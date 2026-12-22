/** Pruebas de `paper-color-picker` en navegador. Se abren con `test/index.html`. */
import '../paper-color-picker.js';
import { parseColorHex, colorToHex, type PaperColorPicker } from '../paper-color-picker.js';
import { count, equal, fixture, key, run, settle, test, wait } from '../../test-support/harness.js';

const mount = async (attributes = '') => {
  fixture.innerHTML = `<paper-color-picker ${attributes}></paper-color-picker>`;
  const picker = fixture.querySelector<PaperColorPicker>('paper-color-picker')!;
  await settle(picker);
  await wait(30);
  return picker;
};
const area = (picker: PaperColorPicker) => picker.shadowRoot!.getElementById('area')!;
const thumb = (picker: PaperColorPicker) => picker.shadowRoot!.getElementById('thumb')!;
const field = (picker: PaperColorPicker) => picker.shadowRoot!.getElementById('hexfield') as HTMLElement & { value: string };

test('conversión: del hexadecimal a color y vuelta, con #rgb y alfa', async () => {
  for (const hex of ['#3f51b5', '#ff0000', '#000000', '#ffffff', '#12ab9c']) equal(colorToHex(parseColorHex(hex)!), hex, hex);
  equal(colorToHex(parseColorHex('#f80')!), '#ff8800', '#rgb');
  equal(colorToHex(parseColorHex('00ff00')!), '#00ff00', 'sin #');
  equal(colorToHex(parseColorHex('#ff000080')!), '#ff000080', 'con alfa');
  equal(parseColorHex('azul'), null, 'no es un color');
  equal(parseColorHex('#12'), null, 'corto');
  const red = parseColorHex('#ff0000')!;
  equal(`${red.h} ${red.s} ${red.v}`, '0 1 1', 'rojo puro');
});

test('el valor de serie y el que se da: el hexadecimal, el área y el tono lo reflejan', async () => {
  const picker = await mount('value="#ff0000"');
  equal(`${picker.value} ${field(picker).value}`, '#ff0000 #ff0000', 'hexadecimal');
  equal(thumb(picker).style.left + thumb(picker).style.top, '100%0%', 'esquina de arriba a la derecha');
  picker.value = '#0000ff';
  await settle(picker);
  equal(area(picker).style.getPropertyValue('--_hue'), '240', 'tono azul');
  picker.value = 'esto no es un color';
  await settle(picker);
  equal(picker.value, '#0000ff', 'lo que no es un color se ignora');
});

test('arrastrar en el área cambia saturación y brillo, con value-changed y un change al soltar', async () => {
  const picker = await mount('value="#ff0000"');
  const box = area(picker).getBoundingClientRect();
  const changes = count(picker, 'value-changed');
  const finals = count(picker, 'change');
  const at = (x: number, y: number, type: string) =>
    area(picker).dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, pointerId: 1, button: 0, clientX: box.left + box.width * x, clientY: box.top + box.height * y }));
  at(0, 0, 'pointerdown');
  equal(picker.value, '#ffffff', 'arriba a la izquierda es blanco');
  at(1, 1, 'pointermove');
  equal(picker.value, '#000000', 'abajo es negro');
  at(0.5, 0.5, 'pointermove');
  at(0.5, 0.5, 'pointerup');
  equal(`${changes() >= 3} ${finals()}`, 'true 1', 'avisos');
  equal(/^#[0-9a-f]{6}$/.test(picker.value), true, 'un color');
});

test('teclado en el área: flechas de uno en uno por ciento, con Mayúsculas de diez en diez', async () => {
  const picker = await mount('value="#ff0000"');
  const before = parseColorHex(picker.value)!;
  key(area(picker), 'keydown', 'ArrowLeft', { shiftKey: true });
  equal(Math.round(parseColorHex(picker.value)!.s * 100), 90, 'saturación -10');
  key(area(picker), 'keydown', 'ArrowDown');
  equal(Math.round(parseColorHex(picker.value)!.v * 100), 99, 'brillo -1');
  equal(before.s, 1, 'partía de saturación 1');
});

test('el hexadecimal escrito se acepta (también #rgb); uno malo se descarta', async () => {
  const picker = await mount('value="#ff0000"');
  const finals = count(picker, 'change');
  field(picker).value = '#0f0';
  field(picker).dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  await settle(picker);
  equal(`${picker.value} ${finals()}`, '#00ff00 1', 'aceptado');
  field(picker).value = 'zzz';
  field(picker).dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  await settle(picker);
  equal(`${picker.value} ${field(picker).value}`, '#00ff00 #00ff00', 'se vuelve al anterior');
});

test('alpha: la franja de transparencia y el valor de ocho cifras', async () => {
  const picker = await mount('value="#e91e63cc" alpha');
  equal(`${picker.value} ${!!picker.shadowRoot!.getElementById('alpha')}`, '#e91e63cc true', 'con transparencia');
  equal(field(picker).value, '#e91e63cc', 'el campo la lleva');
  const sans = await mount('value="#e91e63cc"');
  equal(`${sans.shadowRoot!.getElementById('alpha')} ${field(sans).value}`, 'null #e91e63', 'sin alpha, opaco');
});

test('el tono cambia con la franja; un gris no pierde su tono', async () => {
  const picker = await mount('value="#ff0000"');
  const hue = picker.shadowRoot!.getElementById('hue') as HTMLElement & { value: number };
  hue.value = 120;
  hue.dispatchEvent(new CustomEvent('value-change', { bubbles: true }));
  await settle(picker);
  equal(Math.round(parseColorHex(picker.value)!.h), 120, 'verde');
  picker.value = '#808080';
  await settle(picker);
  equal(area(picker).style.getPropertyValue('--_hue'), '120', 'el gris mantiene el tono del área');
});

test('en un formulario envía el color que se ve, con transparencia solo si hay `alpha`', async () => {
  fixture.innerHTML = '<form><paper-color-picker name="c" value="#f008"></paper-color-picker></form>';
  const picker = fixture.querySelector<PaperColorPicker>('paper-color-picker')!;
  await settle(picker);
  const sent = () => String(new FormData(fixture.querySelector('form')!).get('c'));
  equal(sent(), '#ff0000', 'sin alpha, opaco');
  picker.alpha = true;
  await settle(picker);
  equal(sent(), '#ff000088', 'con alpha');
  picker.value = 'esto no es un color';
  equal(sent(), '#ff000088', 'lo que no es un color no se envía');
  await settle(picker);
  key(area(picker), 'keydown', 'ArrowDown');
  await settle(picker);
  equal(sent(), picker.value, 'lo elegido a mano');
});

test('disabled: ni el área, ni las franjas, ni el campo, ni lo de dentro se pueden usar', async () => {
  fixture.innerHTML = '<paper-color-picker disabled alpha value="#ff0000"><button>x</button></paper-color-picker>';
  const picker = fixture.querySelector<PaperColorPicker>('paper-color-picker')!;
  await settle(picker);
  await wait(30);
  const parts = ['hue', 'alpha', 'hexfield'].map((id) => (picker.shadowRoot!.getElementById(id) as HTMLElement & { disabled: boolean }).disabled);
  equal(`${parts.join()} ${area(picker).hasAttribute('tabindex')} ${area(picker).getAttribute('aria-disabled')}`, 'true,true,true false true', 'piezas');
  picker.querySelector('button')!.focus();
  equal(document.activeElement === picker.querySelector('button'), false, 'lo de dentro');
  key(area(picker), 'keydown', 'ArrowLeft');
  equal(picker.value, '#ff0000', 'ni con el teclado');
  picker.disabled = false;
  await settle(picker);
  equal(`${area(picker).getAttribute('tabindex')} ${picker.getAttribute('aria-disabled')}`, '0 false', 'habilitado');
});

await run();
