import type { PaperSpinner } from '../paper-spinner.js';
import type { PaperSpinnerLite } from '../paper-spinner-lite.js';
import '../paper-spinner.js';
import '../paper-spinner-lite.js';
import { equal, fixture, mountElement, run, settle, test, until } from '../../test-support/harness.js';

const mount = (attributes = '') =>
  mountElement<PaperSpinner>('paper-spinner', `<paper-spinner ${attributes}></paper-spinner>`);
const lite = (attributes = '') =>
  mountElement<PaperSpinnerLite>('paper-spinner-lite', `<paper-spinner-lite ${attributes}></paper-spinner-lite>`);
const container = (element: Element) => element.shadowRoot!.getElementById('spinnerContainer')!;
const layers = (element: Element) => [...element.shadowRoot!.querySelectorAll<HTMLElement>('.spinner-layer')];
const colors = (element: Element) => layers(element).map((layer) => getComputedStyle(layer).color);
const animation = (element: Element) => getComputedStyle(container(element)).animationName;

test('inactivo: 28 px, invisible y oculto a los lectores', async () => {
  const element = await mount();
  equal(element.active, false, 'active');
  equal(element.getBoundingClientRect().width, 28, 'ancho');
  equal(element.getBoundingClientRect().height, 28, 'alto');
  equal(element.getAttribute('role'), 'progressbar', 'papel');
  equal(element.getAttribute('aria-hidden'), 'true', 'oculto');
  equal(getComputedStyle(layers(element)[0]!).opacity, '0', 'sin dibujo');
  equal(animation(element), 'none', 'quieto');
});

test('active gira, se refleja y se anuncia', async () => {
  const element = await mount();
  element.active = true;
  equal(element.hasAttribute('active'), true, 'reflejado en el acto');
  await settle(element);
  equal(element.hasAttribute('aria-hidden'), false, 'visible');
  equal(element.getAttribute('aria-label'), 'loading', 'nombre');
  equal(animation(element), 'container-rotate', 'giro');
  equal(getComputedStyle(layers(element)[1]!).animationName, 'fill-unfill-rotate, layer-2-fade-in-out', 'capa');
});

test('al desactivar se desvanece y luego para', async () => {
  const element = await mount('active');
  element.removeAttribute('active');
  await settle(element);
  equal(element.active, false, 'active');
  equal(animation(element), 'container-rotate, fade-out', 'desvaneciendo');
  equal(element.getAttribute('aria-hidden'), 'true', 'ya oculto');
  await until(() => animation(element) === 'none', 'parado');
});

test('reactivar mientras se desvanece vuelve a girar', async () => {
  const element = await mount('active');
  element.active = false;
  await settle(element);
  element.active = true;
  await settle(element);
  equal(animation(element), 'container-rotate', 'sin desvanecido');
  equal(container(element).className, 'active', 'clases');
});

test('nunca activado no se desvanece', async () => {
  const element = await mount();
  element.active = false;
  await settle(element);
  equal(container(element).className, '', 'clases');
});

test('alt da el nombre, y vacío lo vuelve decorativo', async () => {
  const element = await mount('active alt="Cargando contactos"');
  equal(element.getAttribute('aria-label'), 'Cargando contactos', 'nombre');
  element.alt = '';
  await settle(element);
  equal(element.getAttribute('aria-hidden'), 'true', 'decorativo');
  equal(element.hasAttribute('aria-label'), false, 'sin nombre');
  element.alt = 'Guardando';
  await settle(element);
  equal(element.getAttribute('aria-label'), 'Guardando', 'nuevo');
  equal(element.hasAttribute('aria-hidden'), false, 'visible');
});

test('alt no descubre un indicador inactivo', async () => {
  const element = await mount();
  element.alt = 'Guardando';
  await settle(element);
  equal(element.getAttribute('aria-hidden'), 'true', 'oculto');
});

test('respeta el aria-label de la página, salvo que se dé alt', async () => {
  const element = await mount('active aria-label="mío"');
  equal(element.getAttribute('aria-label'), 'mío', 'igual');
  element.alt = 'otro';
  await settle(element);
  equal(element.getAttribute('aria-label'), 'otro', 'alt manda');
});

test('cuatro colores por omisión y propios', async () => {
  const element = await mount('active');
  equal(colors(element).join(';'), 'rgb(66, 133, 244);rgb(219, 68, 55);rgb(244, 180, 0);rgb(15, 157, 88)', 'originales');
  element.style.cssText = [1, 2, 3, 4].map((n) => `--paper-spinner-layer-${n}-color:rgb(${n},0,0)`).join(';');
  equal(colors(element).join(';'), 'rgb(1, 0, 0);rgb(2, 0, 0);rgb(3, 0, 0);rgb(4, 0, 0)', 'propios');
});

test('grosor y tamaño propios', async () => {
  const element = await mount('active style="width:56px;height:56px;--paper-spinner-stroke-width:6px"');
  const circle = element.shadowRoot!.querySelector<HTMLElement>('.circle')!;
  equal(getComputedStyle(circle).borderTopWidth, '6px', 'grosor');
  equal(container(element).offsetWidth, 56, 'tamaño');
});

test('lite: una sola capa, azul o del color pedido', async () => {
  const element = await lite('active');
  equal(layers(element).length, 1, 'capas');
  equal(colors(element)[0], 'rgb(66, 133, 244)', 'azul');
  equal(getComputedStyle(layers(element)[0]!).opacity, '1', 'visible');
  element.style.setProperty('--paper-spinner-color', 'rgb(63, 81, 181)');
  equal(colors(element)[0], 'rgb(63, 81, 181)', 'propio');
});

test('active puesto antes de definir el atributo en la página', async () => {
  const element = document.createElement('paper-spinner-lite');
  element.active = true;
  fixture.replaceChildren(element);
  await settle(element);
  equal(element.hasAttribute('active'), true, 'reflejado');
  equal(animation(element), 'container-rotate', 'gira');
});

test('las dos mitades del círculo encajan sin hueco ni desplazamiento', async () => {
  for (const create of [mount, lite]) {
    const element: Element = await create('style="width:84px;height:84px"');
    for (const layer of layers(element)) {
      const [left, right] = [...layer.querySelectorAll<HTMLElement>('.circle-clipper')];
      equal(left!.offsetLeft, 0, 'izquierda');
      equal(left!.offsetWidth, 42, 'media anchura');
      equal(right!.offsetLeft, 42, 'derecha, pegada a la otra');
      equal(right!.offsetWidth, 42, 'la otra mitad');
      equal(left!.offsetTop, 0, 'arriba');
      equal(right!.offsetTop, 0, 'a la misma altura');
      equal(left!.offsetHeight, 84, 'alto completo');
    }
  }
});

run();
