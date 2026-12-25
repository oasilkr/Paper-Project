import { contrast, count, equal, fixture, key, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';
import '../paper-swatch-picker.js';
import type { PaperSwatchPicker, SwatchPickerLabels } from '../paper-swatch-picker.js';
import type { PaperColorPicker } from '../../paper-color-picker/paper-color-picker.js';
import type { PaperSlider } from '../../paper-slider/paper-slider.js';
import type { PaperInput } from '../../paper-input/paper-input.js';

let used = 0;
const keys: string[] = [];
const freshKey = () => {
  const name = `prueba-muestras-${Date.now()}-${++used}`;
  keys.push(name);
  return name;
};

async function ready(element: PaperSwatchPicker): Promise<void> {
  await wait(40);
  await settle(element);
}

async function mount(attributes = '', storage = freshKey()): Promise<PaperSwatchPicker> {
  const element = await mountElement<PaperSwatchPicker>(
    'paper-swatch-picker',
    `<paper-swatch-picker storage-key="${storage}" ${attributes}></paper-swatch-picker>`,
  );
  await ready(element);
  return element;
}
const panel = (attributes = '', storage?: string) => mount(`inline ${attributes}`, storage);

const all = (element: PaperSwatchPicker, selector: string) => [...element.shadowRoot!.querySelectorAll<HTMLElement>(selector)];
const one = <T extends Element = HTMLElement>(element: PaperSwatchPicker, selector: string) =>
  element.shadowRoot!.querySelector(selector) as unknown as T;
const swatch = (element: PaperSwatchPicker, color: string) => one(element, `.swatch[data-color="${color}"]`);
const focused = (element: PaperSwatchPicker) => element.shadowRoot!.activeElement as HTMLElement | null;
const footer = (element: PaperSwatchPicker) => `${one(element, '.chosen-name').textContent} ${one(element, '.code').textContent!.trim()}`;
/** La vista «Personalizado», y lo de dentro de ella. */
const custom = (element: PaperSwatchPicker) => one<PaperColorPicker>(element, 'paper-color-picker');
const inCustom = <T extends Element = HTMLElement>(element: PaperSwatchPicker, selector: string) =>
  custom(element).shadowRoot!.querySelector(selector) as unknown as T;
const slider = (element: PaperSwatchPicker, channel: string) => inCustom<PaperSlider>(element, `paper-slider[data-channel="${channel}"]`);

async function channel(element: PaperSwatchPicker, id: string, value: number): Promise<void> {
  const control = slider(element, id);
  control.value = value;
  control.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  await ready(element);
}

async function opened(element: PaperSwatchPicker): Promise<void> {
  element.open();
  await until(() => element.opened && (one(element, '.panel')?.getBoundingClientRect().height ?? 0) > 100, 'abierto');
  await wait(400);
}

test('de serie: un botón cerrado, sin color y sin panel dibujado', async () => {
  const element = await mount();
  equal(element.color, undefined, 'color');
  equal(element.opened, false, 'cerrado');
  equal(element.getAttribute('tabindex'), '0', 'alcanzable');
  equal(one(element, '.panel'), null, 'sin panel');
  equal(one(element, '#trigger').getAttribute('aria-label'), 'Elegir color', 'nombre');
});

test('de serie no hay título; heading lo pone', async () => {
  const element = await panel('');
  equal(one(element, '.header'), null, 'sin cabecera');
  equal(one(element, '.footer #manage') !== null, true, 'la gestión, en el pie');
  element.heading = 'Color del pincel';
  await ready(element);
  equal(one(element, '.title').textContent, 'Color del pincel', 'título');
  equal(one(element, '.header #manage') !== null && one(element, '.footer #manage') === null, true, 'la gestión, junto a él');
  equal(one(element, '.panel').getAttribute('aria-label'), 'Color del pincel', 'nombre del panel');
  element.createPalette('Marca');
  await ready(element);
  equal(one(element, '.title') !== null && one(element, 'paper-dropdown-menu') !== null, true, 'título y elección');
  const named = await panel('heading="Fondo" no-palettes');
  equal(one(named, '.title').textContent, 'Fondo', 'por atributo');
});

test('el color se admite en cualquier forma CSS y se guarda en hexadecimal', async () => {
  const element = await mount('color="#F44336"');
  const changes = count(element, 'color-changed');
  equal(element.color, '#f44336', 'minúsculas');
  element.color = 'red';
  equal(element.color, '#ff0000', 'nombre');
  element.color = 'rgba(0, 0, 255, 0.5)';
  equal(element.color, '#0000ff80', 'con transparencia');
  element.color = '#0f0';
  equal(element.color, '#00ff00', 'corto');
  element.color = 'no es un color';
  equal(element.color, undefined, 'inválido');
  equal(changes(), 4, 'avisos');
});

test('el botón toma el color y su nombre lo dice', async () => {
  const element = await mount('color="#009688" label="Fondo"');
  const trigger = one(element, '#trigger');
  equal(trigger.style.color, 'rgb(0, 150, 136)', 'color');
  equal(trigger.getAttribute('aria-label'), 'Fondo: Verde azulado 500', 'nombre');
});

test('la cuadrícula: una fila por color, catorce columnas y cuadros sin redondeo', async () => {
  const element = await panel('color="#f44336"');
  equal(all(element, '.row').length, 19, 'filas');
  equal(all(element, '.swatch').length, 16 * 14 + 3 * 10, 'muestras');
  const first = swatch(element, '#ffebee');
  const box = first.getBoundingClientRect();
  equal(`${Math.round(box.width)}x${Math.round(box.height)}`, '20x20', 'cuadrado');
  equal(getComputedStyle(first).borderRadius, '0px', 'sin redondeo');
  equal(Math.round(swatch(element, '#ffcdd2').getBoundingClientRect().left - box.left), 20, 'pegados');
  equal(swatch(element, '#f44336').getAttribute('aria-selected'), 'true', 'marcado');
  equal(footer(element), 'Rojo 500 #F44336', 'pie');
});

test('el tamaño y el redondeo salen de variables', async () => {
  const element = await panel('style="--paper-swatch-picker-color-size: 28px; --paper-swatch-picker-color-radius: 50%"');
  const first = swatch(element, '#ffebee');
  equal(Math.round(first.getBoundingClientRect().width), 28, 'tamaño');
  equal(getComputedStyle(first).borderRadius, '50%', 'redondeo');
});

test('con pocas columnas, unas muestras grandes no ensanchan el panel', async () => {
  const element = await panel('views="grid" column-count="3" color-list="red lime blue" style="--paper-swatch-picker-color-size: 40px"');
  equal(element.offsetWidth, 312, 'el ancho de siempre');
});

test('elegir desde el botón: cambia, avisa una vez y se cierra', async () => {
  const element = await mount('no-palettes');
  const changes = count(element, 'change');
  const seen: string[] = [];
  element.addEventListener('color-picker-selected', (event) => seen.push((event as CustomEvent).detail.color));
  await opened(element);
  swatch(element, '#2196f3').click();
  equal(element.color, '#2196f3', 'color');
  equal(seen.join(), '#2196f3', 'aviso');
  equal(changes(), 1, 'change');
  await until(() => !element.opened, 'cerrado');
});

test('con keep-open sigue abierto: se ve el código, se copia y se vuelve a elegir', async () => {
  const element = await mount('keep-open no-palettes');
  const changes = count(element, 'change');
  await opened(element);
  swatch(element, '#2196f3').click();
  await wait(60);
  equal(`${element.opened} ${footer(element)}`, 'true Azul 500 #2196F3', 'abierto, con el código a la vista');
  equal((one(element, '#copy') as HTMLElement & { disabled: boolean }).disabled, false, 'se puede copiar');
  swatch(element, '#4caf50').click();
  await wait(60);
  equal(`${element.opened} ${element.color} ${changes()}`, 'true #4caf50 2', 'otra elección');
  element.close();
});

test('fijo en la página no se cierra', async () => {
  const element = await panel('');
  swatch(element, '#2196f3').click();
  await ready(element);
  equal(`${element.color} ${one(element, '.panel') !== null}`, '#2196f3 true', 'sigue ahí');
});

test('si abajo no cabe se abre hacia arriba, y a media ventana se corre: nunca sale recortado', async () => {
  // Diez filas: cabe en la ventana, pero no en media.
  const colors = Array.from({ length: 20 }, (_, i) => `#0000${10 + i}`);
  const element = await mount(`no-palettes no-values views="grid" column-count="2" color-list='${JSON.stringify(colors)}'`);
  for (const [place, top] of [['arriba', 0], ['en medio', innerHeight / 2 - 20], ['abajo', innerHeight - 40]] as const) {
    element.style.cssText = `position: fixed; left: 0; top: ${top}px`;
    await opened(element);
    const popup = one(element, '#popup');
    const box = popup.getBoundingClientRect();
    equal(box.height > innerHeight / 2, true, `${place}: ${box.height} px son más de media ventana`);
    equal(popup.scrollHeight - popup.clientHeight, 0, `${place}: sin barra`);
    equal(box.top >= 0 && box.bottom <= innerHeight, true, `${place}: dentro de la ventana, de ${box.top} a ${box.bottom}`);
    element.close();
    await until(() => !element.opened, 'cerrado');
    await wait(400);
  }
});

test('al abrir, el foco va al color elegido', async () => {
  const element = await mount('color="#4caf50"');
  element.focus();
  await opened(element);
  equal(focused(element)?.dataset['name'], 'Verde 500', 'foco');
  equal(all(element, '.swatch[tabindex="0"]').length, 1, 'una sola parada');
  element.close();
});

test('sin color, se entra con el teclado por la primera muestra', async () => {
  for (const view of ['grid', 'list']) {
    const element = await panel(`view="${view}"`);
    const stops = all(element, '.swatch[tabindex="0"]').map((one) => one.dataset['color']);
    equal(stops.join(' '), '#ffebee', `${view}: una parada`);
  }
  const element = await mount();
  await opened(element);
  equal(focused(element)?.dataset['color'], '#ffebee', 'al abrir, el foco');
  element.close();
});

test('las cuatro flechas recorren la cuadrícula y no salen de ella', async () => {
  const element = await panel('color="#ffebee"');
  const outside = count(fixture, 'keydown');
  const press = async (value: string, init: KeyboardEventInit = {}) => {
    key(focused(element)!, 'keydown', value, init);
    await wait(10);
    return focused(element)!.dataset['name'];
  };
  swatch(element, '#ffebee').focus();
  equal(await press('ArrowRight'), 'Rojo 100', 'derecha');
  equal(await press('ArrowDown'), 'Rosa 100', 'abajo');
  equal(await press('ArrowLeft'), 'Rosa 50', 'izquierda');
  equal(await press('ArrowUp'), 'Rojo 50', 'arriba');
  equal(await press('ArrowUp'), 'Rojo 50', 'en el borde');
  equal(await press('ArrowLeft'), 'Rojo 50', 'en el principio');
  equal(await press('End'), 'Rojo A700', 'fin de fila');
  equal(await press('ArrowRight'), 'Rosa 50', 'pasa a la siguiente');
  equal(await press('End', { ctrlKey: true }), 'Gris azulado 900', 'último');
  equal(await press('Home', { ctrlKey: true }), 'Rojo 50', 'primero');
  equal(outside(), 0, 'no burbujean');
  equal(key(focused(element)!, 'keydown', 'Escape').defaultPrevented, false, 'Escape no es suyo');
  equal(outside(), 1, 'y sale');
});

test('bajar desde los acentos salta las filas que no los tienen', async () => {
  const element = await panel('color="#dd2c00"');
  swatch(element, '#dd2c00').focus();
  key(focused(element)!, 'keydown', 'ArrowDown');
  await wait(10);
  equal(focused(element)!.dataset['name'], 'Naranja oscuro A700', 'se queda: debajo no hay');
  key(focused(element)!, 'keydown', 'ArrowUp');
  await wait(10);
  equal(focused(element)!.dataset['name'], 'Naranja A700', 'arriba sí');
});

test('color-list y column-count: cada columna es un color y sus tonos', async () => {
  const element = await panel(
    `column-count="2" views="grid" color-list='["#100000", "#200000", "#300000", "#000010", "#000020", "#000030"]'`,
  );
  const rows = all(element, '.row').map((row) => [...row.querySelectorAll<HTMLElement>('.swatch')].map((s) => s.dataset['color']).join());
  equal(rows.join(' | '), '#100000,#000010 | #200000,#000020 | #300000,#000030', 'columnas');
  equal(element.currentPalette.name, 'Colores', 'paleta');
});

test('color-list también separado por espacios, comas o punto y coma, con cualquier color CSS', async () => {
  const element = await panel('views="grid"');
  const colors = () => all(element, '.swatch').map((s) => s.dataset['color']).join(' ');
  for (const list of ['red blue rgb(0, 128, 0)', 'red, blue, rgb(0 128 0)', 'red;blue;hsl(120, 100%, 25.1%)']) {
    element.setAttribute('color-list', list);
    await ready(element);
    equal(colors(), '#ff0000 #0000ff #008000', list);
  }
});

test('color-list admite una matriz; si cambia y no hay color propio, vale el primero', async () => {
  const element = await panel('views="grid" column-count="5"');
  element.colorList = ['#65a5f2', '#83be54', 'red'];
  await ready(element);
  equal(all(element, '.row').length, 1, 'una fila');
  equal(swatch(element, '#ff0000') !== null, true, 'normalizados');
  element.color = '#123456';
  element.colorList = ['#222222', '#333333'];
  await ready(element);
  equal(element.color, '#222222', 'el primero');
});

test('views quita vistas; con una sola no hay pestañas', async () => {
  const element = await panel('views="list custom"');
  equal(all(element, 'paper-tab').map((tab) => tab.textContent).join(), 'Lista,Personalizado', 'pestañas');
  equal(element.view, 'list', 'la primera');
  element.view = 'grid';
  equal(element.view, 'list', 'la que no hay no vale');
  element.views = 'custom';
  await ready(element);
  equal(one(element, 'paper-tabs'), null, 'sin pestañas');
  equal(inCustom(element, '#wheel') !== null, true, 'la rueda');
});

test('las pestañas cambian de vista sin avisar fuera', async () => {
  const element = await panel();
  const leaked = ['iron-select', 'iron-activate', 'change', 'iron-items-changed'].map((type) => count(fixture, type));
  all(element, 'paper-tab')[1]!.click();
  await ready(element);
  equal(element.view, 'list', 'lista');
  equal(element.getAttribute('view'), 'list', 'atributo');
  equal(leaked.map((total) => total()).join(), '0,0,0,0', 'nada sale');
});

test('la lista: grupos con nombre que se pliegan', async () => {
  const element = await panel('view="list"');
  const names = all(element, '.group-name');
  equal(names.length, 19, 'grupos');
  equal(names[0]!.textContent!.trim(), 'Rojo', 'nombre');
  const collapse = () => all(element, 'iron-collapse')[0] as HTMLElement & { opened: boolean; transitioning: boolean };
  names[0]!.click();
  await ready(element);
  equal(collapse().opened, false, 'plegado');
  equal(names[0]!.getAttribute('aria-expanded'), 'false', 'lo dice');
  await until(() => !collapse().transitioning, 'fin');
  equal(swatch(element, '#ffebee').getBoundingClientRect().height, 0, 'no se ve');
  equal(one(element, '.swatch[tabindex="0"]').dataset['name'], 'Rosa 50', 'la parada pasa al siguiente');
  names[0]!.click();
  await ready(element);
  equal(collapse().opened, true, 'desplegado');
});

test('la lista se desplaza y empieza a la vista del color elegido', async () => {
  const element = await panel('view="list" color="#607d8b"');
  await wait(80);
  const scroller = one(element, '.scroller');
  equal(scroller.offsetHeight, 280, 'alto');
  equal(scroller.scrollHeight > 600, true, 'hay más');
  equal(scroller.scrollTop > 0, true, 'desplazada');
  const chosen = swatch(element, '#607d8b').getBoundingClientRect();
  const box = scroller.getBoundingClientRect();
  equal(chosen.top >= box.top && chosen.bottom <= box.bottom + 1, true, 'a la vista');
  equal(window.scrollY, 0, 'la página no se mueve');
});

test('el tirador cambia el alto con el teclado, dentro de sus topes', async () => {
  const element = await panel('view="list"');
  const grip = one(element, '.grip');
  const scroller = () => one(element, '.scroller');
  const press = async (value: string) => {
    key(grip, 'keydown', value);
    await ready(element);
    return scroller().offsetHeight;
  };
  equal(grip.getAttribute('role'), 'separator', 'papel');
  equal(grip.getAttribute('aria-valuenow'), '280', 'dice su valor desde el principio');
  equal(await press('ArrowDown'), 304, 'crece');
  equal(await press('ArrowUp'), 280, 'encoge');
  equal(await press('Home'), 96, 'mínimo');
  equal(await press('ArrowUp'), 96, 'tope');
  equal(await press('End'), scroller().scrollHeight, 'todo el contenido');
  await wait(60);
  equal(grip.getAttribute('aria-valuenow'), String(scroller().offsetHeight), 'valor');
});

test('en el desplegable, al abrirse se ve el color elegido y el tirador dice su valor', async () => {
  const element = await mount('view="list"');
  for (const color of ['#ffebee', '#263238']) {
    element.color = color;
    await opened(element);
    const box = one(element, '.scroller').getBoundingClientRect();
    const chosen = one(element, '.swatch[aria-selected="true"]').getBoundingClientRect();
    equal(chosen.top >= box.top && chosen.bottom <= box.bottom + 1, true, color);
    equal(one(element, '.grip').getAttribute('aria-valuenow'), String(box.height), 'valor');
    element.close();
    await wait(400);
  }
});

test('las pestañas se leen bien, elegidas o no: 4,5 a 1', async () => {
  const element = await panel();
  const ratios = all(element, 'paper-tab').map((tab) => contrast(tab.shadowRoot!.querySelector('.tab-content')!));
  equal(ratios.filter((ratio) => ratio < 4.5).map((ratio) => ratio.toFixed(2)).join(), '', 'poco contraste');
});

test('el tirador se arrastra y avisa con iron-resize', async () => {
  const element = await panel('view="list"');
  await wait(100);
  const grip = one(element, '.grip');
  const resizes = count(element, 'iron-resize');
  const init: PointerEventInit = { button: 0, pointerId: 31, bubbles: true, composed: true, cancelable: true, clientY: 100 };
  grip.dispatchEvent(new PointerEvent('pointerdown', init));
  window.dispatchEvent(new PointerEvent('pointermove', { ...init, clientY: 160 }));
  window.dispatchEvent(new PointerEvent('pointerup', init));
  await ready(element);
  await wait(60);
  equal(one(element, '.scroller').offsetHeight, 340, 'alto');
  equal(resizes() > 0, true, 'aviso');
  window.dispatchEvent(new PointerEvent('pointermove', { ...init, clientY: 300 }));
  await ready(element);
  equal(one(element, '.scroller').offsetHeight, 340, 'soltado');
});

test('el tirador: un segundo dedo releva al primero', async () => {
  const element = await panel('view="list"');
  await wait(100);
  const grip = one(element, '.grip');
  const send = async (type: string, pointerId: number, clientY: number) => {
    const init: PointerEventInit = { button: 0, pointerId, clientY, bubbles: true, composed: true, cancelable: true };
    (type === 'pointerdown' ? grip : window).dispatchEvent(new PointerEvent(type, init));
    await ready(element);
    return one(element, '.scroller').offsetHeight;
  };
  await send('pointerdown', 41, 100);
  await send('pointerdown', 42, 200);
  equal(await send('pointermove', 41, 160), 280, 'el primero ya no lo mueve');
  equal(await send('pointermove', 42, 230), 310, 'el segundo, sí');
  await send('pointerup', 41, 160);
  equal(grip.classList.contains('dragging'), true, 'sigue el segundo');
  await send('pointerup', 42, 230);
  equal(grip.classList.contains('dragging'), false, 'soltado');
});

test('personalizado es un paper-color-picker con la rueda, y sus avisos no salen', async () => {
  const element = await panel('view="custom" color="#ff203080"');
  const inside = custom(element);
  equal(`${inside.colorWheel} ${inside.noHex} ${inside.alpha} ${inside.value}`, 'true true true #ff203080', 'montado así');
  equal(all(element, '[role="slider"], paper-slider').length, 0, 'sin otra rueda ni otros canales');
  const leaked = ['value-changed', 'value-change', 'immediate-value-change'].map((type) => count(fixture, type));
  await channel(element, 'g', 200);
  equal(element.color, '#ffc83080', 'color');
  equal(leaked.map((read) => read()).join(), '0,0,0', 'avisos');
  element.color = '#00ff00';
  await ready(element);
  equal(inside.value, '#00ff00', 'sigue al color');
});

test('personalizado: los canales componen el color y avisan', async () => {
  const element = await panel('view="custom" color="#102030"');
  const changes = count(element, 'change');
  equal(['r', 'g', 'b', 'v', 'a'].map((id) => slider(element, id).value).join(), '16,32,48,19,100', 'valores');
  await channel(element, 'r', 255);
  equal(element.color, '#ff2030', 'rojo');
  await channel(element, 'a', 50);
  equal(element.color, '#ff203080', 'opacidad');
  equal(slider(element, 'a').value, 50, 'se mantiene');
  equal(footer(element), 'Personalizado #FF2030 · 50 %', 'pie');
  equal(changes(), 2, 'un change cada vez');
});

test('con brillo cero no se pierden el tono ni la saturación', async () => {
  const element = await panel('view="custom" color="#ff8000"');
  await channel(element, 'v', 0);
  equal(element.color, '#000000', 'negro');
  await channel(element, 'v', 100);
  equal(element.color, '#ff8000', 'vuelve');
});

test('personalizado sin color parte del blanco, pero no lo elige ni avisa', async () => {
  const element = document.createElement('paper-swatch-picker');
  element.setAttribute('storage-key', '');
  element.setAttribute('view', 'custom');
  element.setAttribute('name', 'color');
  element.inline = true;
  const notices = ['color-changed', 'change', 'color-picker-selected'].map((type) => count(element, type));
  const form = document.createElement('form');
  form.append(element);
  fixture.replaceChildren(form);
  await ready(element);
  equal(custom(element).value, '#ffffff', 'la rueda, en blanco');
  equal(element.color, undefined, 'sin color');
  equal(new FormData(form).get('color'), null, 'no envía nada');
  equal(notices.map((read) => read()).join(), '0,0,0', 'avisos');
  // Pulsar en el blanco del centro sí es elegirlo.
  const wheel = inCustom(element, '#wheel');
  const box = wheel.getBoundingClientRect();
  const init: PointerEventInit = { button: 0, pointerId: 8, bubbles: true, composed: true, cancelable: true, clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 };
  for (const type of ['pointerdown', 'pointerup', 'click']) wheel.dispatchEvent(new PointerEvent(type, init));
  await ready(element);
  equal(`${element.color} ${notices.map((read) => read()).join()}`, '#ffffff 1,1,1', 'elegido');
});

test('con no-alpha un color translúcido no cambia hasta que se edita', async () => {
  const element = await panel('view="custom" no-alpha color="#e91e6380"');
  equal(element.color, '#e91e6380', 'al dibujarse');
  element.view = 'grid';
  await ready(element);
  element.view = 'custom';
  await ready(element);
  equal(element.color, '#e91e6380', 'al volver a la vista');
  await channel(element, 'g', 200);
  equal(element.color, '#e9c863', 'editado, opaco');
});

test('no-alpha quita la opacidad', async () => {
  const element = await panel('view="custom" no-alpha');
  equal(custom(element).shadowRoot!.querySelectorAll('paper-slider').length, 4, 'canales');
});

test('la rueda elige con el puntero y con las flechas', async () => {
  const element = await panel('view="custom"');
  const wheel = inCustom(element, '#wheel');
  const changes = count(element, 'change');
  const box = wheel.getBoundingClientRect();
  const init: PointerEventInit = { button: 0, pointerId: 33, bubbles: true, composed: true, cancelable: true };
  const middle = box.top + box.height / 2;
  wheel.dispatchEvent(new PointerEvent('pointerdown', { ...init, clientX: box.right - 0.1, clientY: middle }));
  equal(changes(), 0, 'sin change mientras se arrastra');
  equal(element.color!.startsWith('#80ff'), true, `a la derecha, 90° (${element.color})`);
  window.dispatchEvent(new PointerEvent('pointermove', { ...init, clientX: box.left + box.width / 2, clientY: box.top }));
  window.dispatchEvent(new PointerEvent('pointerup', init));
  equal(element.color, '#ff0000', 'arriba, rojo');
  equal(changes(), 1, 'change al soltar');
  await ready(element);
  key(wheel, 'keydown', 'ArrowRight');
  equal(element.color, '#ff1500', 'tono');
  key(wheel, 'keydown', 'ArrowDown');
  equal(element.color, '#ff210d', 'saturación');
});

test('guardar sin paletas propias crea una, que otro selector ve', async () => {
  const storage = freshKey();
  const element = await panel('color="#123456"', storage);
  element.insertAdjacentHTML('afterend', `<paper-swatch-picker inline storage-key="${storage}"></paper-swatch-picker>`);
  const other = fixture.querySelectorAll('paper-swatch-picker')[1] as PaperSwatchPicker;
  await ready(other);
  one(element, '#save').click();
  await ready(element);
  equal(element.palettes.map((p) => p.name).join(), 'Colores,Mi paleta', 'creada');
  equal(element.palette, 'default', 'sin cambiar de vista');
  equal(one(element, '.code').textContent!.trim(), 'Guardado en «Mi paleta»', 'aviso');
  await ready(other);
  equal(other.palettes.length, 2, 'compartida');
  const stored = JSON.parse(localStorage.getItem(storage)!);
  equal(stored.palettes[0].groups[0].colors[0].color, '#123456', 'en localStorage');
  equal(stored.palettes[0].groups[0].colors[0].name, undefined, 'sin nombre inventado');
});

test('en una paleta propia se quita con el botón o con Supr', async () => {
  const element = await panel();
  element.createPalette('Marca');
  for (const color of ['#111111', '#222222', '#333333']) {
    element.color = color;
    element.saveColor();
  }
  await ready(element);
  equal(all(element, '.swatch').length, 3, 'tres');
  one(element, '#remove').click();
  await ready(element);
  equal(all(element, '.swatch').length, 2, 'dos');
  equal(one(element, '#save') !== null, true, 'vuelve a poder guardarse');
  swatch(element, '#111111').focus();
  key(focused(element)!, 'keydown', 'Delete');
  await ready(element);
  await wait(20);
  equal(all(element, '.swatch').map((s) => s.dataset['color']).join(), '#222222', 'queda');
  equal(focused(element)?.dataset['color'], '#222222', 'el foco sigue');
});

test('en la de serie no se quita nada', async () => {
  const element = await panel('color="#f44336"');
  swatch(element, '#f44336').focus();
  key(focused(element)!, 'keydown', 'Delete');
  await ready(element);
  equal(all(element, '.swatch').length, 254, 'enteras');
});

test('crear, duplicar, renombrar y eliminar', async () => {
  const storage = freshKey();
  const element = await panel('', storage);
  const seen: unknown[] = [];
  element.addEventListener('palette-changed', (event) => seen.push((event as CustomEvent).detail.value));
  element.duplicatePalette();
  await ready(element);
  equal(element.currentPalette.name, 'Colores (copia)', 'copia');
  equal(element.currentPalette.groups.length, 19, 'con sus grupos');
  equal(element.renamePalette('  Mía  '), true, 'renombrada');
  equal(element.currentPalette.name, 'Mía', 'nombre');
  equal(element.renamePalette('   '), false, 'vacío no');
  element.createPalette();
  await ready(element);
  equal(element.currentPalette.name, 'Paleta 1', 'numerada');
  equal(one(element, '.empty') !== null, true, 'vacía');
  equal(element.deletePalette(), true, 'eliminada');
  equal(element.palette, 'default', 'vuelve a la de serie');
  equal(element.deletePalette(), false, 'esa no');
  equal(JSON.parse(localStorage.getItem(storage)!).palettes.length, 1, 'guardado');
  equal(seen.length, 3, 'avisos');
});

async function manage(element: PaperSwatchPicker, action: string): Promise<void> {
  const menu = one<HTMLElement & { open(): void; opened: boolean }>(element, '#manage');
  menu.open();
  await wait(350);
  one(element, `[data-action="${action}"]`).click();
  await wait(450);
  await ready(element);
}

test('desde el menú: renombrar con Intro y eliminar confirmando', async () => {
  const element = await panel();
  await manage(element, 'create');
  const input = () => one<PaperInput>(element, '#rename');
  equal(input() !== null, true, 'editor');
  input().value = 'Equipo';
  key(input(), 'keydown', 'Enter');
  await ready(element);
  equal(element.currentPalette.name, 'Equipo', 'nombre');
  equal(one(element, 'paper-dropdown-menu') !== null, true, 'vuelve la elección');
  await manage(element, 'delete');
  equal(one(element, '.question').textContent, '¿Eliminar «Equipo»?', 'pregunta');
  one(element, '#cancel').click();
  await ready(element);
  equal(element.currentPalette.name, 'Equipo', 'cancelado');
  await manage(element, 'delete');
  one(element, '#accept').click();
  await ready(element);
  equal(element.palettes.length, 1, 'eliminada');
});

test('Escape al renombrar o al confirmar cancela eso, y no cierra el panel', async () => {
  const element = await mount('color="#f44336"');
  await opened(element);
  element.createPalette('Equipo');
  await ready(element);
  for (const action of ['rename', 'delete']) {
    await manage(element, action);
    const field = one(element, action === 'rename' ? '#rename' : '#cancel');
    equal(field !== null, true, `${action}: editor`);
    key(field, 'keydown', 'Escape');
    await ready(element);
    equal(one(element, '#rename, #cancel'), null, `${action}: cancelado`);
    equal(element.opened, true, `${action}: el panel sigue`);
  }
  equal(element.currentPalette.name, 'Equipo', 'sin tocar');
  element.palette = 'default';
  await ready(element);
  key(swatch(element, '#f44336'), 'keydown', 'Escape');
  await until(() => !element.opened, 'sin nada que cancelar, lo cierra');
});

test('elegir otra paleta en la lista de arriba', async () => {
  const element = await panel();
  element.createPalette('Marca');
  element.palette = 'default';
  await ready(element);
  const chooser = one<HTMLElement & { open(): void; value: string }>(element, 'paper-dropdown-menu');
  await until(() => chooser.value === 'Colores', 'rótulo');
  chooser.open();
  await wait(350);
  all(element, 'paper-dropdown-menu paper-item')[1]!.click();
  await wait(350);
  await ready(element);
  equal(element.currentPalette.name, 'Marca', 'cambiada');
});

test('palette-name cambia el nombre de la paleta de serie, también con color-list', async () => {
  const element = await panel('palette-name="Marca"');
  element.createPalette('Otra');
  element.palette = 'default';
  await ready(element);
  const chooser = one<HTMLElement & { value: string }>(element, 'paper-dropdown-menu');
  await until(() => chooser.value === 'Marca', 'rótulo');
  element.colorList = ['#112233', '#445566'];
  await ready(element);
  equal(`${element.currentPalette.name} ${element.currentPalette.groups[0]!.colors.length}`, 'Marca 2', 'con lista propia');
  element.paletteName = '';
  await ready(element);
  // La lista de paletas se rehace con cada cambio de nombres.
  await until(() => one<HTMLElement & { value: string }>(element, 'paper-dropdown-menu').value === 'Colores', 'el de serie');
});

test('lo guardado estropeado se ignora sin romper nada', async () => {
  const storage = freshKey();
  localStorage.setItem(storage, '{"palettes":[{"id":"a","name":"A","groups":[{"colors":[{"color":"red;x:y"},{"color":"#abcdef"}]}]},{"name":"sin id"},5]}');
  const element = await panel('palette="a" views="grid"', storage);
  equal(element.palettes.length, 2, 'solo la válida');
  equal(all(element, '.swatch').map((s) => s.dataset['color']).join(), '#abcdef', 'solo colores');
  const broken = freshKey();
  localStorage.setItem(broken, 'no es json');
  const other = await panel('', broken);
  equal(other.palettes.length, 1, 'vacío');
});

test('con storage-key vacío no se guarda', async () => {
  const element = await panel('color="#123456"', '');
  const before = localStorage.length;
  element.saveColor();
  await ready(element);
  equal(element.palettes.length, 2, 'en memoria');
  equal(localStorage.length, before, 'sin guardar');
});

test('no-palette-editing quita la gestión y no-palettes también la elección', async () => {
  const storage = freshKey();
  const full = await panel('color="#123456"', storage);
  full.saveColor();
  const limited = await panel('no-palette-editing color="#123456"', storage);
  equal(one(limited, '#manage'), null, 'sin menú');
  equal(one(limited, '#save'), null, 'sin guardar');
  equal(one(limited, 'paper-dropdown-menu') !== null, true, 'elige');
  const none = await panel('no-palettes color="#123456"', storage);
  equal(one(none, 'paper-dropdown-menu'), null, 'sin elección');
  equal(none.palettes.length, 1, 'solo la de serie');
});

test('copiar pone el código en el portapapeles', async () => {
  const element = await panel('color="#abcdef"');
  const original = navigator.clipboard.writeText;
  const command = document.execCommand;
  let copied = '';
  navigator.clipboard.writeText = async (text: string) => void (copied = text);
  try {
    equal(await element.copy(), true, 'hecho');
    equal(copied, '#ABCDEF', 'texto');
    navigator.clipboard.writeText = async () => Promise.reject(new Error('no'));
    // La orden `copy` de reserva: se imita el aviso que lanza el navegador.
    let kept = '';
    document.execCommand = () => {
      const clipboardData = new DataTransfer();
      document.body.dispatchEvent(new ClipboardEvent('copy', { clipboardData, bubbles: true, composed: true }));
      kept = clipboardData.getData('text/plain');
      return true;
    };
    equal(`${await element.copy()} ${kept}`, 'true #ABCDEF', 'sin permiso, de reserva');
    document.execCommand = () => false;
    equal(await element.copy(), false, 'sin ninguna de las dos');
    await ready(element);
    equal(footer(element).endsWith('No se copió'), true, 'lo dice');
  } finally {
    navigator.clipboard.writeText = original;
    document.execCommand = command;
  }
});

const values = (element: PaperSwatchPicker) => one<HTMLElement & { opened: boolean }>(element, '.values');
const codes = (element: PaperSwatchPicker) => all(element, '.codes paper-input').map((input) => (input as PaperInput).value).join(' | ');
const size = (element: PaperSwatchPicker) => `${one(element, '.panel').offsetWidth}×${one(element, '.panel').offsetHeight}`;

async function unfold(element: PaperSwatchPicker): Promise<void> {
  const open = !values(element).opened;
  // Al terminar la animación y no a los tantos milisegundos: con el equipo cargado tarda más.
  let settled = false;
  values(element).addEventListener(`paper-expansion-panel-${open ? 'opened' : 'closed'}`, () => (settled = true), { once: true });
  values(element).shadowRoot!.querySelector('button')!.click();
  const panelOf = () => one(element, '.panel');
  await until(() => settled && panelOf().classList.contains('valued') === open && values(element).opened === open, open ? 'despliega' : 'pliega');
  await wait(50);
}

test('los valores del color: HEX, RGB, CMYK, HSV y HSL, al día', async () => {
  const element = await panel('color="#f44336"');
  equal(values(element).opened, false, 'plegados de entrada');
  equal(codes(element), '#F44336 | 244, 67, 54 | 0%, 73%, 78%, 4% | 4°, 78%, 96% | 4°, 90%, 58%', 'rojo');
  element.color = '#000000';
  await ready(element);
  equal(codes(element), '#000000 | 0, 0, 0 | 0%, 0%, 0%, 100% | 0°, 0%, 0% | 0°, 0%, 0%', 'negro');
  element.color = '#ffffff80';
  await ready(element);
  equal(codes(element), '#FFFFFF80 | 255, 255, 255 | 0%, 0%, 0%, 0% | 0°, 0%, 100% | 0°, 0%, 100%', 'blanco a medias');
  element.color = null as unknown as string;
  await ready(element);
  equal(codes(element), ' |  |  |  | ', 'sin color');
});

test('desplegar los valores no cambia el tamaño: ceden los colores', async () => {
  for (const view of ['grid', 'list', 'custom']) {
    const element = await panel(`view="${view}" color="#455a64"`);
    const before = size(element);
    const colors = one(element, '.panel > .body').offsetHeight;
    await unfold(element);
    equal(size(element), before, `${view}: desplegados`);
    equal(one(element, '.panel > .body').offsetHeight < colors, true, `${view}: los colores ceden`);
    for (const input of all(element, '.codes paper-input')) {
      const native = (input as PaperInput).nativeInput as HTMLInputElement;
      equal(native.scrollWidth <= native.clientWidth, true, `${view}: ${input.className} entero`);
    }
    if (view !== 'custom') {
      const box = one(element, view === 'list' ? '.scroller' : '.panel > .body').getBoundingClientRect();
      const chosen = one(element, '.swatch[aria-selected="true"]').getBoundingClientRect();
      equal(chosen.top >= box.top - 1 && chosen.bottom <= box.bottom + 1, true, `${view}: el elegido a la vista`);
    }
    await unfold(element);
    equal(`${size(element)} ${one(element, '.panel').getAttribute('style') || ''}`, `${before} `, `${view}: plegados`);
  }
});

test('los valores se copian en HEX, y no-values los quita', async () => {
  const element = await panel('color="#abcdef"');
  const original = navigator.clipboard.writeText;
  let copied = '';
  navigator.clipboard.writeText = async (text: string) => void (copied = text);
  try {
    one(element, '.codes .hex paper-icon-button').click();
    await until(() => copied !== '', 'copiado');
    equal(copied, '#ABCDEF', 'el HEX');
  } finally {
    navigator.clipboard.writeText = original;
  }
  const without = await panel('no-values');
  equal(one(without, '.values'), null, 'sin acordeón');
});

test('sus valores no avisan fuera ni pliegan un acordeón que lo envuelva', async () => {
  await import('../../paper-expansion-panel/paper-accordion.js');
  await mountElement('paper-accordion', `<paper-accordion><paper-expansion-panel heading="Color" opened><paper-swatch-picker inline storage-key="" color="#009688"></paper-swatch-picker></paper-expansion-panel></paper-accordion>`);
  const outer = fixture.querySelector('paper-expansion-panel')!;
  const element = fixture.querySelector('paper-swatch-picker')!;
  await ready(element);
  await wait(300);
  const heard = ['paper-expansion-panel-opened', 'paper-expansion-panel-closed', 'change'].map((type) => count(fixture, type));
  await unfold(element);
  await unfold(element);
  equal(`${outer.opened} ${heard.map((times) => times()).join()}`, 'true 0,0,0', 'todo queda dentro');
});

test('en un formulario envía el color, se restaura y obedece al fieldset', async () => {
  const element = await mountElement<PaperSwatchPicker>(
    'paper-swatch-picker',
    '<form><fieldset><paper-swatch-picker name="color" color="#111111" storage-key=""></paper-swatch-picker></fieldset></form>',
  );
  await ready(element);
  const form = fixture.querySelector('form')!;
  const sent = () => new FormData(form).getAll('color').join();
  equal(sent(), '#111111', 'inicial');
  element.color = '#222222';
  equal(sent(), '#222222', 'nuevo');
  form.reset();
  equal(element.color, '#111111', 'restaurado');
  fixture.querySelector('fieldset')!.disabled = true;
  await ready(element);
  equal(sent(), '', 'deshabilitado');
  element.open();
  await wait(60);
  equal(element.opened, false, 'no abre');
});

test('deshabilitado y fijo: el panel no responde', async () => {
  const element = await panel('disabled');
  equal(one(element, '.panel').hasAttribute('inert'), true, 'inerte');
  equal(element.getAttribute('aria-disabled'), 'true', 'lo dice');
  element.disabled = false;
  await ready(element);
  equal(one(element, '.panel').hasAttribute('inert'), false, 'vuelve');
  equal(element.hasAttribute('tabindex'), false, 'sin parada de más');
});

/** Lo que se lee en el panel: textos, rótulos y avisos, sin códigos ni números. */
const words = (element: PaperSwatchPicker): string[] => {
  const found: string[] = [];
  for (const node of all(element, '*')) {
    if (node.localName === 'style') continue;
    for (const name of ['aria-label', 'aria-valuetext', 'title', 'alt', 'label', 'heading']) found.push(node.getAttribute(name) ?? '');
    for (const child of node.childNodes) if (child instanceof Text) found.push(child.data);
  }
  found.push(one<Element & { alt?: string }>(element, '#trigger')?.alt ?? '');
  return [...new Set(found.map((text) => text.trim()).filter((text) => /[a-z\u00c0-\u024f]{2}/i.test(text) && !/^(#?[0-9A-F]{6,8}( · \d+ %)?|HEX|RGB|CMYK|HSV|HSL)$/.test(text)))];
};
/** Pasa por todas las pantallas y junta lo que se lee. */
async function tour(element: PaperSwatchPicker): Promise<string> {
  const read: string[] = [];
  const look = async () => {
    await ready(element);
    read.push(...words(element));
  };
  element.color = undefined;
  await look();
  element.color = '#123456';
  for (const view of ['grid', 'list', 'custom'] as const) {
    element.view = view;
    await look();
  }
  element.view = 'grid';
  element.saveColor();
  await look();
  element.saveColor();
  await look();
  element.palette = element.palettes[1]!.id;
  element.view = 'list';
  await look();
  element.duplicatePalette();
  element.duplicatePalette();
  await look();
  element.createPalette();
  await look();
  for (const editor of ['rename', 'delete'] as const) {
    element._editor = editor;
    await look();
  }
  return [...new Set(read)].join('\n');
}

test('labels cambia todos los textos: no queda ninguno fijo', async () => {
  const names = [
    'choose', 'picker', 'grid', 'list', 'custom', 'rename', 'cancel', 'save', 'delete', 'confirmDelete', 'palette', 'manage', 'newPalette',
    'duplicate', 'renameItem', 'listHeight', 'empty', 'red', 'green', 'blue', 'brightness', 'opacity', 'wheel', 'wheelValue', 'noColor',
    'customColor', 'copy', 'copyHex', 'copied', 'notCopied', 'saveColor', 'saveColorHint', 'removeColor', 'removeColorHint', 'saved',
    'alreadySaved', 'notSaved', 'duplicated', 'values', 'colors', 'savedColors', 'ownPalette', 'numberedPalette', 'copyName',
  ] as const;
  const labels = { ...Object.fromEntries(names.map((name) => [name, `§${name}`])), hues: Array.from({ length: 19 }, (_, i) => `§hue${i}`) } as unknown as SwatchPickerLabels;
  labels.saved = '§saved {name}';
  labels.copyName = '§copyName {name}';
  for (const attributes of ['inline', '']) {
    const element = await mount(attributes);
    element.labels = labels;
    if (!attributes) element.open();
    const read = (await tour(element)).split('\n');
    equal(read.filter((text) => !text.startsWith('§')).join(' | '), '', `${attributes || 'desplegado'}: fijos`);
  }
});

test('el idioma sale de lang o de locale: en inglés no queda español; labels manda', async () => {
  const spanish = /[áéíóúñ¿«]|\b(de|el|la|color(es)?|paleta|lista|rojo|azul|copiar|guardar|sin)\b(?!s)/i;
  fixture.innerHTML = `<div lang="en"><paper-swatch-picker inline storage-key="${freshKey()}"></paper-swatch-picker></div>`;
  const element = fixture.querySelector<PaperSwatchPicker>('paper-swatch-picker')!;
  await ready(element);
  const read = (await tour(element)).split('\n').filter((text) => !/\bcolor\b/i.test(text) || /[áéíóúñ¿«]/.test(text));
  equal(read.filter((text) => spanish.test(text)).join(' | '), '', 'en inglés');
  element.color = '#f44336';
  await ready(element);
  equal(one(element, '.chosen-name').textContent, 'Red 500', 'el nombre del color');
  element.locale = 'es';
  await ready(element);
  equal(one(element, '.chosen-name').textContent, 'Rojo 500', 'locale manda sobre lang');
  element.labels = { noColor: 'Nada' };
  element.color = undefined;
  await ready(element);
  equal(one(element, '.chosen-name').textContent, 'Nada', 'y labels sobre los dos');
});

test('no descarga nada de los selectores de fecha: el idioma lo elige una función común', async () => {
  const loaded = performance.getEntriesByType('resource').map((entry) => entry.name);
  equal(loaded.some((name) => name.includes('/iron-behaviors/')), true, 'se ve lo que se descarga');
  equal(loaded.filter((name) => name.includes('/paper-date-picker/')).length, 0, 'archivos de los selectores de fecha');
});

await run();
for (const name of keys) localStorage.removeItem(name);
