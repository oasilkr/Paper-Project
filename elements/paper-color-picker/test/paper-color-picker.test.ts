/** Pruebas de `paper-color-picker` en navegador. Se abren con `test/index.html`. */
import '../paper-color-picker.js';
import { parseColorHex, colorToHex, type PaperColorPicker } from '../paper-color-picker.js';
import type { PaperSlider } from '../../paper-slider/paper-slider.js';
import '../../paper-swatch-picker/paper-swatch-picker.js';
import { normalizeColor } from '../color-utils.js';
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
const wheel = (picker: PaperColorPicker) => picker.shadowRoot!.getElementById('wheel')!;
const channel = (picker: PaperColorPicker, id: string) => picker.shadowRoot!.querySelector<PaperSlider>(`paper-slider[data-channel="${id}"]`)!;
const channels = (picker: PaperColorPicker) => [...picker.shadowRoot!.querySelectorAll<PaperSlider>('paper-slider[data-channel]')];

/** Un canal cambiado como lo cambia una tecla: valor y `change`. */
async function setChannel(picker: PaperColorPicker, id: string, value: number): Promise<void> {
  const slider = channel(picker, id);
  slider.value = value;
  slider.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  await settle(picker);
}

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

test('admite cualquier color CSS, como paper-swatch-picker', async () => {
  fixture.innerHTML = '<form><paper-color-picker name="c" value="red"></paper-color-picker></form>';
  const picker = fixture.querySelector<PaperColorPicker>('paper-color-picker')!;
  await settle(picker);
  const sent = () => String(new FormData(fixture.querySelector('form')!).get('c'));
  equal(`${picker.hex} ${field(picker).value} ${sent()}`, '#ff0000 #ff0000 #ff0000', 'red');
  picker.value = 'rgb(0 128 0)';
  await settle(picker);
  equal(`${picker.hex} ${field(picker).value} ${sent()}`, '#008000 #008000 #008000', 'rgb()');
});

test('un change al soltar una franja, y lo que pasa entre las piezas no sale', async () => {
  for (const attributes of ['alpha', 'alpha color-wheel']) {
    const picker = await mount(`value="#ff8040" ${attributes}`);
    const [finals, ...inner] = ['change', 'value-change', 'immediate-value-change'].map((type) => count(fixture, type));
    for (const slider of picker.shadowRoot!.querySelectorAll<PaperSlider>('paper-slider')) {
      const before = finals!();
      slider.focus();
      key(slider.shadowRoot!.activeElement ?? slider, 'keydown', 'ArrowLeft');
      equal(finals!() - before, 1, `${attributes}: un change (${slider.getAttribute('aria-label')})`);
    }
    equal(inner.map((read) => read()).join(), '0,0', `${attributes}: avisos de los deslizadores`);
  }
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

test('color-wheel: la rueda y los canales, en lugar del área y las franjas', async () => {
  const picker = await mount('value="#102030" color-wheel alpha');
  const ids = ['area', 'hue', 'alpha', 'wheel', 'hexfield', 'preview'].filter((id) => picker.shadowRoot!.getElementById(id));
  equal(ids.join(), 'wheel,hexfield,preview', 'piezas');
  equal(channels(picker).map((one) => `${one.dataset['channel']}${one.value}/${one.max}`).join(' '), 'r16/255 g32/255 b48/255 v19/100 a100/100', 'canales');
  picker.alpha = false;
  await settle(picker);
  equal(channels(picker).map((one) => one.dataset['channel']).join(), 'r,g,b,v', 'sin alpha, sin opacidad');
  picker.colorWheel = false;
  await settle(picker);
  equal(`${wheel(picker)} ${area(picker) !== null}`, 'null true', 'y vuelta al área');
});

test('la rueda elige con el puntero: value-changed mientras se arrastra y un change al soltar', async () => {
  const picker = await mount('value="#ffffff" color-wheel');
  const [moves, finals] = [count(picker, 'value-changed'), count(picker, 'change')];
  const box = wheel(picker).getBoundingClientRect();
  const init: PointerEventInit = { button: 0, pointerId: 33, bubbles: true, composed: true, cancelable: true };
  wheel(picker).dispatchEvent(new PointerEvent('pointerdown', { ...init, clientX: box.right - 0.1, clientY: box.top + box.height / 2 }));
  equal(`${picker.value.startsWith('#80ff')} ${moves()} ${finals()}`, 'true 1 0', `a la derecha, 90° (${picker.value})`);
  window.dispatchEvent(new PointerEvent('pointermove', { ...init, pointerId: 34, clientX: box.left, clientY: box.top }));
  equal(moves(), 1, 'otro puntero no cuenta');
  window.dispatchEvent(new PointerEvent('pointermove', { ...init, clientX: box.left + box.width / 2, clientY: box.top - 50 }));
  equal(picker.value, '#ff0000', 'arriba, rojo; fuera de la rueda, el borde');
  window.dispatchEvent(new PointerEvent('pointerup', init));
  equal(`${moves()} ${finals()}`, '2 1', 'avisos');
  window.dispatchEvent(new PointerEvent('pointermove', { ...init, clientX: box.left, clientY: box.top }));
  equal(picker.value, '#ff0000', 'soltada');
});

test('la rueda con el teclado: el tono de cinco en cinco grados y la saturación de cinco en cinco por ciento', async () => {
  const picker = await mount('value="#ff0000" color-wheel');
  const finals = count(picker, 'change');
  picker.focus();
  equal(picker.shadowRoot!.activeElement?.id, 'wheel', 'focus() va a ella');
  key(wheel(picker), 'keydown', 'ArrowRight');
  equal(picker.value, '#ff1500', 'tono');
  key(wheel(picker), 'keydown', 'ArrowDown');
  equal(picker.value, '#ff210d', 'saturación');
  equal(finals(), 2, 'un change cada vez');
  await settle(picker);
  equal(`${wheel(picker).getAttribute('aria-label')}: ${wheel(picker).getAttribute('aria-valuetext')}`, 'Tono y saturación: Tono 5°, saturación 95 %', 'lo que se lee');
});

test('los canales componen el color; al bajar a negro no se pierden el tono ni la saturación', async () => {
  const picker = await mount('value="#102030" color-wheel alpha');
  const finals = count(picker, 'change');
  await setChannel(picker, 'r', 255);
  equal(picker.value, '#ff2030', 'rojo');
  await setChannel(picker, 'a', 50);
  equal(`${picker.value} ${channel(picker, 'a').value}`, '#ff203080 50', 'opacidad');
  equal(finals(), 2, 'un change cada vez');
  picker.value = '#ff8000';
  await settle(picker);
  await setChannel(picker, 'v', 0);
  equal(picker.value, '#000000', 'sin brillo');
  await setChannel(picker, 'v', 100);
  equal(picker.value, '#ff8000', 'vuelve');
  picker.value = '#ff0000';
  await settle(picker);
  const spot = thumb(picker).style.top;
  await setChannel(picker, 'r', 0);
  equal(`${picker.value} ${thumb(picker).style.top}`, `#000000 ${spot}`, 'por los canales, el punto de la rueda sigue en su sitio');
});

test('con brillo cero, elegir en la rueda repone el brillo', async () => {
  const picker = await mount('value="#000000" color-wheel');
  const spot = thumb(picker).style;
  equal(`${spot.left} ${spot.top}`, '50% 50%', 'un negro empieza en el centro');
  key(wheel(picker), 'keydown', 'ArrowUp');
  await settle(picker);
  equal(channel(picker, 'v').value, 100, 'brillo');
});

test('no-hex quita la muestra y el campo hexadecimal', async () => {
  const picker = await mount('value="#ff0000" no-hex');
  equal(`${picker.shadowRoot!.getElementById('preview')} ${field(picker)}`, 'null null', 'sin ellos');
  picker.noHex = false;
  await settle(picker);
  equal(field(picker).value, '#ff0000', 'con ellos');
});

test('los textos de la rueda y de los canales se cambian con atributos', async () => {
  const picker = await mount(
    'value="#ff0000" color-wheel alpha wheel-label="Hue and saturation" wheel-text="Hue {hue}°, saturation {saturation}%" red-label="Red" green-label="Green" blue-label="Blue" brightness-label="Brightness" alpha-label="Opacity"',
  );
  equal(`${wheel(picker).getAttribute('aria-label')}: ${wheel(picker).getAttribute('aria-valuetext')}`, 'Hue and saturation: Hue 0°, saturation 100%', 'rueda');
  equal(channels(picker).map((one) => one.getAttribute('aria-label')).join(), 'Red,Green,Blue,Brightness,Opacity', 'canales');
});

test('disabled: ni la rueda ni los canales se pueden usar', async () => {
  const picker = await mount('value="#ff0000" color-wheel alpha disabled');
  equal(`${channels(picker).every((one) => one.disabled)} ${wheel(picker).hasAttribute('tabindex')} ${wheel(picker).getAttribute('aria-disabled')}`, 'true false true', 'piezas');
  key(wheel(picker), 'keydown', 'ArrowRight');
  equal(picker.value, '#ff0000', 'ni con el teclado');
  const box = wheel(picker).getBoundingClientRect();
  wheel(picker).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true, button: 0, pointerId: 1, clientX: box.right - 1, clientY: box.top + box.height / 2 }));
  equal(picker.value, '#ff0000', 'ni con el puntero');
});

test('pulsar su <label> lleva el foco al área, o a la rueda', async () => {
  for (const [attribute, id] of [['', 'area'], ['color-wheel', 'wheel']] as const) {
    fixture.innerHTML = `<label for="color">Color</label><paper-color-picker id="color" ${attribute}></paper-color-picker>`;
    const picker = fixture.querySelector<PaperColorPicker>('paper-color-picker')!;
    await settle(picker);
    fixture.querySelector('label')!.click();
    equal(picker.shadowRoot!.activeElement?.id, id, id);
  }
});

test('sin cambio de color no hay change: en el tope, al pulsar donde ya está o al escribir el mismo', async () => {
  const picker = await mount('value="red"');
  const finals = count(picker, 'change');
  key(area(picker), 'keydown', 'ArrowRight');
  equal(finals(), 0, 'una flecha en el tope');
  const box = area(picker).getBoundingClientRect();
  const init: PointerEventInit = { button: 0, pointerId: 5, bubbles: true, composed: true, cancelable: true, clientX: box.right, clientY: box.top };
  const press = (x: number) => area(picker).dispatchEvent(new PointerEvent('pointerdown', { ...init, clientX: x }));
  const release = () => window.dispatchEvent(new PointerEvent('pointerup', init));
  press(box.right);
  release();
  equal(finals(), 0, 'pulsar donde ya está');
  press(box.left);
  window.dispatchEvent(new PointerEvent('pointermove', init));
  release();
  equal(finals(), 0, 'ir y volver');
  field(picker).value = '#F00';
  field(picker).dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  equal(finals(), 0, 'escribir el mismo');
  picker.value = '#0000ff';
  await settle(picker);
  key(area(picker), 'keydown', 'ArrowRight');
  equal(finals(), 0, 'puesto por código');
  key(area(picker), 'keydown', 'ArrowLeft');
  equal(finals(), 1, 'y con cambio, uno');
});

test('el campo hexadecimal muestra siempre el color que vale', async () => {
  const picker = await mount('value="#ff0000"');
  for (const typed of ['#f00', 'FF0000', '#ff000080']) {
    field(picker).value = typed;
    field(picker).dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    await settle(picker);
    equal(`${field(picker).value} ${picker.value}`, '#ff0000 #ff0000', typed);
  }
});

test('una paleta dentro: elegir en ella cambia el color, y ella marca el del selector', async () => {
  fixture.innerHTML = '<paper-color-picker value="#009688cc" alpha><paper-swatch-picker inline storage-key="" color-list="#f44336 #009688 #3f51b5"></paper-swatch-picker></paper-color-picker>';
  const picker = fixture.querySelector<PaperColorPicker>('paper-color-picker')!;
  const palette = fixture.querySelector('paper-swatch-picker')!;
  const marked = () => palette.shadowRoot!.querySelector<HTMLElement>('.swatch[aria-selected="true"]')?.dataset['color'];
  await settle(picker);
  await settle(palette);
  equal(marked(), '#009688', 'marca el de partida, sin mirar la transparencia');
  const notices = ['value-changed', 'change'].map((type) => count(picker, type));
  const swatch = (color: string) => palette.shadowRoot!.querySelector<HTMLElement>(`.swatch[data-color="${color}"]`)!;
  swatch('#f44336').click();
  await settle(picker);
  equal(`${picker.value} ${field(picker).value}`, '#f44336 #f44336', 'elegido en la paleta');
  equal(notices.map((read) => read()).join(), '1,1', 'un aviso de cada');
  picker.value = '#3f51b5';
  await settle(picker);
  await settle(palette);
  equal(marked(), '#3f51b5', 'la paleta sigue al selector');
  equal(notices.map((read) => read()).join(), '1,1', 'sin avisos: no lo eligió nadie');
  key(area(picker), 'keydown', 'ArrowLeft', { shiftKey: true });
  await settle(picker);
  await settle(palette);
  equal(marked(), undefined, 'uno que no tiene');
  swatch('#3f51b5').click();
  await settle(picker);
  equal(picker.value, '#3f51b5', 'y se puede volver a él');
});

test('lee también los colores CSS de otros espacios; lo que no se puede saber no es un color', async () => {
  const read = (text: string) => normalizeColor(text);
  equal(read('color-mix(in srgb, red, blue)'), '#800080', 'color-mix()');
  equal(read('color(srgb 1 0.5 0)'), '#ff8000', 'color()');
  equal(read('oklch(1 0 0)'), '#ffffff', 'oklch()');
  equal(read('lab(0% 0 0 / 0.5)'), '#00000080', 'lab() con transparencia');
  equal(read('color(display-p3 1 0 0)'), '#ff0000', 'fuera de sRGB, el más parecido');
  equal(read('var(--no-existe)'), null, 'una variable');
  equal(read('#000'), '#000000', 'el negro sí');
  equal(read('black'), '#000000', 'y con su nombre');
});

await run();
