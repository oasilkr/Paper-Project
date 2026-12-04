import { count, equal, fixture, key, mountElement, pointerDown, pointerUp, run, settle, test, until, wait } from '../../test-support/harness.js';
import '../../paper-item/paper-item.js';
import '../paper-toggle-button.js';
import type { PaperToggleButton } from '../paper-toggle-button.js';

const mount = (attributes = '') =>
  mountElement<PaperToggleButton>('paper-toggle-button', `<paper-toggle-button ${attributes}>Wifi</paper-toggle-button>`);

const part = (element: PaperToggleButton, name: string) => element.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`)!;
const style = (element: PaperToggleButton, name: string) => getComputedStyle(part(element, name));
const still = '--paper-toggle-button-test: 1';

/** Sin transiciones, para leer colores y posiciones finales. */
function freeze(element: PaperToggleButton): void {
  for (const name of ['bar', 'button']) part(element, name).style.transition = 'none';
}

const offset = (element: PaperToggleButton) => {
  const value = style(element, 'button').transform;
  return value === 'none' ? 0 : new DOMMatrix(value).m41;
};

/** Arrastre completo con puntero, desde el botón. */
function drag(element: PaperToggleButton, ...moves: number[]) {
  const box = part(element, 'button').getBoundingClientRect();
  const x = box.left + 10;
  const y = box.top + 10;
  const init = { button: 0, pointerId: 7, bubbles: true, composed: true, clientY: y };
  part(element, 'button').dispatchEvent(new PointerEvent('pointerdown', { ...init, clientX: x }));
  for (const dx of moves) window.dispatchEvent(new PointerEvent('pointermove', { ...init, clientX: x + dx }));
  return {
    release(type = 'pointerup') {
      window.dispatchEvent(new PointerEvent(type, { ...init, clientX: x + (moves.at(-1) ?? 0) }));
    },
  };
}

test('papel de botón, enfocable y aria-pressed según el estado', async () => {
  const element = await mount();
  equal(element.getAttribute('role'), 'button', 'role');
  equal(element.getAttribute('tabindex'), '0', 'tabindex');
  equal(element.getAttribute('aria-pressed'), 'false', 'apagado');
  element.checked = true;
  await settle(element);
  equal(element.getAttribute('aria-pressed'), 'true', 'encendido');
  equal(element.hasAttribute('checked'), true, 'atributo');
});

test('el clic lo cambia y emite change; asignar checked no', async () => {
  const element = await mount();
  const changes = count(element, 'change');
  const all = count(element, 'iron-change');
  element.click();
  equal(element.checked, true, 'encendido');
  element.click();
  equal(element.checked, false, 'apagado');
  equal(changes(), 2, 'change');
  element.checked = true;
  equal(changes(), 2, 'sin change al asignar');
  equal(all(), 3, 'iron-change');
});

test('Espacio y Enter lo cambian', async () => {
  const element = await mount();
  const changes = count(element, 'change');
  key(element, 'keydown', ' ');
  equal(element.checked, false, 'aún no');
  key(element, 'keyup', ' ');
  equal(element.checked, true, 'Espacio');
  key(element, 'keydown', 'Enter');
  equal(element.checked, false, 'Enter');
  equal(changes(), 2, 'change');
});

test('deshabilitado no cambia ni se arrastra', async () => {
  const element = await mount('disabled');
  element.click();
  key(element, 'keydown', 'Enter');
  const gesture = drag(element, 20);
  gesture.release();
  equal(element.checked, false, 'igual');
  equal(element.getAttribute('aria-disabled'), 'true', 'aria-disabled');
});

test('medidas: pista 36×14, botón 20×20 y 16px de recorrido', async () => {
  const element = await mount();
  freeze(element);
  const bar = part(element, 'bar').getBoundingClientRect();
  const button = part(element, 'button').getBoundingClientRect();
  equal(Math.round(bar.width), 36, 'pista ancho');
  equal(Math.round(bar.height), 14, 'pista alto');
  equal(Math.round(button.width), 20, 'botón ancho');
  equal(Math.round(button.top - bar.top), -3, 'sobresale');
  equal(offset(element), 0, 'apagado');
  element.checked = true;
  await settle(element);
  equal(offset(element), 16, 'encendido');
  equal(style(element, 'label').paddingLeft, '8px', 'separación');
});

test('colores por defecto: apagado, encendido, deshabilitado y no válido', async () => {
  const element = await mount();
  freeze(element);
  equal(style(element, 'bar').backgroundColor, 'rgb(0, 0, 0)', 'pista');
  equal(style(element, 'bar').opacity, '0.4', 'opacidad');
  equal(style(element, 'button').backgroundColor, 'rgb(250, 250, 250)', 'botón');
  element.checked = true;
  await settle(element);
  equal(style(element, 'bar').backgroundColor, 'rgb(63, 81, 181)', 'pista índigo');
  equal(style(element, 'bar').opacity, '0.5', 'opacidad encendido');
  equal(style(element, 'button').backgroundColor, 'rgb(63, 81, 181)', 'botón índigo');
  element.disabled = true;
  await settle(element);
  equal(style(element, 'bar').opacity, '0.12', 'pista deshabilitada');
  equal(style(element, 'button').backgroundColor, 'rgb(189, 189, 189)', 'botón deshabilitado');
  element.disabled = false;
  element.checked = false;
  element.invalid = true;
  await settle(element);
  equal(style(element, 'bar').backgroundColor, 'rgb(221, 44, 0)', 'pista roja');
  equal(style(element, 'button').backgroundColor, 'rgb(221, 44, 0)', 'botón rojo');
});

test('variables propias y partes desde fuera', async () => {
  const sheet = document.createElement('style');
  sheet.textContent = 'paper-toggle-button::part(label){font-size:20px}paper-toggle-button[checked]::part(bar){border-radius:3px}';
  document.head.append(sheet);
  try {
    const element = await mount(
      `style="${still};--paper-toggle-button-checked-bar-color:rgb(1,2,3);--paper-toggle-button-checked-button-color:rgb(4,5,6);--paper-toggle-button-label-color:rgb(7,8,9);--paper-toggle-button-label-spacing:2px"`,
    );
    freeze(element);
    element.checked = true;
    await settle(element);
    equal(style(element, 'bar').backgroundColor, 'rgb(1, 2, 3)', 'pista');
    equal(style(element, 'button').backgroundColor, 'rgb(4, 5, 6)', 'botón');
    equal(style(element, 'label').color, 'rgb(7, 8, 9)', 'etiqueta');
    equal(style(element, 'label').paddingLeft, '2px', 'separación');
    equal(style(element, 'label').fontSize, '20px', 'parte label');
    equal(style(element, 'bar').borderTopLeftRadius, '3px', 'parte bar encendido');
  } finally {
    sheet.remove();
  }
});

test('de derecha a izquierda, la separación queda entre pista y etiqueta', async () => {
  const element = await mount('dir="rtl"');
  const bar = part(element, 'bar').getBoundingClientRect();
  equal(style(element, 'label').paddingRight, '8px', 'separación');
  equal(part(element, 'label').getBoundingClientRect().right <= bar.left, true, 'orden');
});

test('ocupa solo su contenido y va en línea, como la casilla', async () => {
  fixture.innerHTML = '<paper-toggle-button>Uno</paper-toggle-button><paper-toggle-button>Dos</paper-toggle-button>';
  const [one, two] = [...fixture.querySelectorAll('paper-toggle-button')] as [PaperToggleButton, PaperToggleButton];
  await settle(one);
  await settle(two);
  equal(one.getBoundingClientRect().width < fixture.getBoundingClientRect().width / 2, true, 'ancho');
  equal(two.getBoundingClientRect().left >= one.getBoundingClientRect().right, true, 'a continuación');
  equal(two.getBoundingClientRect().top, one.getBoundingClientRect().top, 'misma línea');
  equal(getComputedStyle(one).cursor, 'pointer', 'cursor');
});

test('sin contenido no reserva sitio para la etiqueta; al ponerlo, sí', async () => {
  const element = await mountElement<PaperToggleButton>('paper-toggle-button', '<paper-toggle-button aria-label="Wifi"></paper-toggle-button>');
  equal(Math.round(element.getBoundingClientRect().width), 38, 'solo la pista');
  element.textContent = 'Wifi';
  await until(() => style(element, 'label').paddingLeft === '8px', 'separación al llegar el texto');
});

test('al final de una fila: el clic y el arrastre son suyos', async () => {
  fixture.innerHTML = '<paper-item dismissible><span>Wifi</span><paper-toggle-button slot="item-action" aria-label="Wifi"></paper-toggle-button></paper-item>';
  const row = fixture.querySelector('paper-item')!;
  const element = fixture.querySelector('paper-toggle-button')!;
  await settle(element);
  await settle(row);
  const gesture = drag(element, 10, 40);
  equal(row.shadowRoot!.querySelector('.surface')!.classList.contains('dragging'), false, 'la fila no se arrastra');
  gesture.release();
  await wait(5);
  equal(element.checked, true, 'el interruptor sí');
  element.click();
  equal(element.checked, false, 'clic');
  equal(row.dismissed, false, 'la fila sigue');
});

test('arrastrar pasado de la mitad lo enciende, con un solo change', async () => {
  const element = await mount();
  const changes = count(element, 'change');
  const gesture = drag(element, 6, 12, 30);
  equal(element.checked, true, 'encendido mientras se arrastra');
  equal(part(element, 'button').classList.contains('dragging'), true, 'sin transición');
  equal(part(element, 'button').style.transform.startsWith('translate3d(18px'), true, 'tope: media pista');
  gesture.release();
  element.click(); // El clic con el que el navegador cierra el gesto.
  equal(element.checked, true, 'el clic no lo deshace');
  equal(changes(), 1, 'change');
  equal(part(element, 'button').style.transform, '', 'sin estilo suelto');
  equal(part(element, 'button').classList.contains('dragging'), false, 'con transición');
  await wait(5);
  element.click();
  equal(element.checked, false, 'después, el clic vuelve a funcionar');
});

test('arrastrar hacia atrás lo apaga; sin pasar la mitad queda como estaba', async () => {
  const element = await mount('checked');
  const short = drag(element, -6);
  equal(element.checked, true, 'sigue');
  equal(part(element, 'button').style.transform.startsWith('translate3d(12px'), true, 'sigue al puntero');
  short.release();
  await wait(5);
  equal(element.checked, true, 'sigue al soltar');
  const long = drag(element, -6, -15);
  equal(element.checked, false, 'apagado');
  long.release();
});

test('ida y vuelta sin soltar emite change en cada cruce', async () => {
  const element = await mount();
  const changes = count(element, 'change');
  const gesture = drag(element, 15, 2, 15);
  gesture.release();
  equal(element.checked, true, 'final');
  equal(changes(), 3, 'tres cruces');
});

test('un movimiento corto sigue siendo un clic', async () => {
  const element = await mount();
  const gesture = drag(element, 3);
  gesture.release();
  element.click();
  equal(element.checked, true, 'clic');
});

test('pointercancel y la desconexión dejan el botón limpio', async () => {
  const element = await mount();
  const cancelled = drag(element, 8);
  cancelled.release('pointercancel');
  equal(part(element, 'button').style.transform, '', 'cancelado');
  await wait(5);
  drag(element, 8);
  const button = part(element, 'button');
  element.remove();
  equal(button.style.transform, '', 'desconectado');
  const changes = count(element, 'change');
  window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 7, clientX: 500 }));
  equal(changes(), 0, 'ya no escucha');
});

test('la onda: en el botón, de 48px, centrada y que se desplaza al centro', async () => {
  const element = await mount();
  equal(element.hasRipple(), false, 'sin onda al principio');
  pointerDown(element);
  pointerUp();
  const ripple = element.getRipple();
  equal(ripple.parentElement?.id, 'toggleButton', 'contenedor');
  equal(ripple.getAttribute('part'), 'ink', 'parte');
  equal(ripple.recenters, true, 'recenters');
  equal(ripple.center, false, 'no fija en el centro');
  equal(ripple.classList.contains('circle'), true, 'circular');
  const ink = ripple.getBoundingClientRect();
  const box = part(element, 'button').getBoundingClientRect();
  equal(Math.round(ink.width), 48, 'ancho');
  equal(Math.abs(ink.left + ink.width / 2 - (box.left + box.width / 2)) < 0.5, true, 'centrada');
});

test('la onda cambia de color al encender y noink la quita', async () => {
  const element = await mount();
  const ripple = element.getRipple();
  equal(getComputedStyle(ripple).color, 'rgb(33, 33, 33)', 'apagado');
  element.checked = true;
  await settle(element);
  equal(getComputedStyle(ripple).color, 'rgb(63, 81, 181)', 'encendido');
  element.noink = true;
  pointerDown(element);
  equal(ripple.ripples.length, 0, 'sin ondas');
  pointerUp();
});

test('el foco de teclado mantiene la onda', async () => {
  const element = await mount();
  element.focus({ focusVisible: true } as FocusOptions);
  await until(() => element.hasRipple() && element.getRipple().holdDown, 'mantenida');
  element.blur();
  await until(() => !element.getRipple().holdDown, 'suelta');
});

test('formulario: envía solo encendido, restaura y valida required', async () => {
  fixture.innerHTML = `<form><paper-toggle-button name="a">A</paper-toggle-button>
    <paper-toggle-button name="b" value="si" checked>B</paper-toggle-button>
    <paper-toggle-button name="c" required>C</paper-toggle-button></form>`;
  const form = fixture.querySelector('form')!;
  const [a, b, c] = [...form.querySelectorAll('paper-toggle-button')] as PaperToggleButton[];
  await settle(c!);
  equal(JSON.stringify([...new FormData(form)]), '[["b","si"]]', 'inicial');
  equal(form.checkValidity(), false, 'falta c');
  equal(c!.invalid, true, 'marcado');
  a!.click();
  b!.click();
  c!.click();
  equal(JSON.stringify([...new FormData(form)]), '[["a","on"],["c","on"]]', 'cambiado');
  equal(form.checkValidity(), true, 'válido');
  form.reset();
  equal(a!.checked, false, 'a');
  equal(b!.checked, true, 'b');
});

run();
