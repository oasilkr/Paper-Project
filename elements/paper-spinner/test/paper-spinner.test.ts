import type { PaperSpinner } from '../paper-spinner.js';
import type { PaperSpinnerLite } from '../paper-spinner-lite.js';
import '../paper-spinner.js';
import '../paper-spinner-lite.js';
import { paperSpinnerVariants } from '../paper-spinner-variants.js';
import { count, equal, fixture, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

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

test('seconds lo detiene solo y avisa una vez', async () => {
  const done = count(fixture, 'paper-spinner-done');
  const element = await mount('active seconds="0.3"');
  await wait(100);
  equal(element.active, true, 'aún gira');
  equal(done(), 0, 'sin aviso');
  await until(() => !element.active, 'detenido');
  equal(element.hasAttribute('active'), false, 'atributo');
  equal(done(), 1, 'un aviso');
  await wait(400);
  equal(done(), 1, 'solo uno');
});

test('sin un seconds mayor que 0 no se detiene', async () => {
  for (const value of ['', 'seconds="0"', 'seconds="-1"', 'seconds="pronto"', 'seconds="Infinity"', 'seconds="1e12"']) {
    const element = await lite(`active ${value}`);
    await wait(60);
    equal(element.active, true, value || 'sin atributo');
  }
});

test('pararlo antes cancela la cuenta, y cada activación empieza de nuevo', async () => {
  const done = count(fixture, 'paper-spinner-done');
  const element = await mount('active seconds="0.4"');
  await wait(250);
  element.active = false;
  element.active = true;
  await wait(250);
  equal(element.active, true, 'cuenta nueva');
  element.active = false;
  await wait(300);
  equal(done(), 0, 'sin aviso');
});

test('cambiar o quitar seconds reajusta la cuenta', async () => {
  const element = await mount('active seconds="60"');
  element.setAttribute('seconds', '0.2');
  equal(element.seconds, 0.2, 'propiedad');
  await until(() => !element.active, 'detenido');
  element.seconds = 0.2;
  element.active = true;
  element.removeAttribute('seconds');
  await wait(350);
  equal(element.active, true, 'sin cuenta');
});

test('fuera de la página la cuenta espera', async () => {
  const element = await mount('active seconds="0.3"');
  element.remove();
  await wait(450);
  equal(element.active, true, 'en pausa');
  fixture.append(element);
  await until(() => !element.active, 'detenido al volver');
});

test('for: pulsar el botón lo arranca y seconds lo para, sin script', async () => {
  fixture.innerHTML = '<paper-spinner for="go" seconds="0.2"></paper-spinner><button id="go" type="button"><span>Cargar</span></button><button id="other" type="button">Otro</button>';
  const element = fixture.querySelector('paper-spinner')!;
  await settle(element);
  fixture.querySelector<HTMLElement>('#other')!.click();
  equal(element.active, false, 'otro botón no');
  fixture.querySelector('span')!.click();
  equal(element.active, true, 'arranca');
  await until(() => !element.active, 'se para');
});

test('for ignora un disparador deshabilitado o un clic cancelado', async () => {
  fixture.innerHTML = '<paper-spinner-lite for="go"></paper-spinner-lite><div id="go" aria-disabled="true">Cargar</div>';
  const element = fixture.querySelector('paper-spinner-lite')!;
  const trigger = fixture.querySelector<HTMLElement>('#go')!;
  await settle(element);
  trigger.click();
  equal(element.active, false, 'deshabilitado');
  trigger.removeAttribute('aria-disabled');
  const cancel = (event: Event) => event.preventDefault();
  trigger.addEventListener('click', cancel);
  trigger.click();
  equal(element.active, false, 'cancelado');
  trigger.removeEventListener('click', cancel);
  trigger.click();
  equal(element.active, true, 'activo');
});

test('for funciona dentro de un shadow root y deja de escuchar al quitarlo', async () => {
  fixture.innerHTML = '<div></div><button id="go" type="button">Fuera</button>';
  const root = fixture.querySelector('div')!.attachShadow({ mode: 'open' });
  root.innerHTML = '<button id="go" type="button">Dentro</button><paper-spinner-lite for="go"></paper-spinner-lite>';
  const element = root.querySelector('paper-spinner-lite')!;
  await settle(element);
  fixture.querySelector<HTMLElement>('#go')!.click();
  equal(element.active, false, 'el de fuera no');
  const inner = root.querySelector('button')!;
  inner.click();
  equal(element.active, true, 'el de dentro');
  element.active = false;
  element.remove();
  inner.click();
  equal(element.active, false, 'quitado');
});

const shape = (element: Element) => element.shadowRoot!.querySelector<HTMLElement>('.shape');
const piece = (element: Element, selector = 'span') => getComputedStyle(element.shadowRoot!.querySelector(selector)!);

test('cada variante dibuja su forma, se mueve activa y se oculta inactiva', async () => {
  equal(paperSpinnerVariants.join(), 'ring,dual,comet,dots,bounce,bars', 'lista');
  const parts: Record<string, number> = { ring: 2, dual: 1, comet: 1, dots: 8, bounce: 3, bars: 4 };
  for (const name of paperSpinnerVariants) {
    const element = await lite(`variant="${name}"`);
    equal(element.shadowRoot!.querySelectorAll('.shape > span').length, parts[name], `${name}: piezas`);
    equal(layers(element).length, 0, `${name}: sin capas`);
    equal(getComputedStyle(container(element)).opacity, '0', `${name}: oculta`);
    equal(element.shadowRoot!.getAnimations().length, 0, `${name}: quieta`);
    element.active = true;
    await settle(element);
    equal(getComputedStyle(container(element)).opacity, '1', `${name}: visible`);
    equal(element.shadowRoot!.getAnimations().length > 0, true, `${name}: en marcha`);
    equal(animation(element), 'none', `${name}: el contenedor no gira`);
    equal(element.getBoundingClientRect().width, 28, `${name}: ancho`);
  }
});

test('ring: aro tenue y un cuarto de color que da la vuelta', async () => {
  const element = await lite('active variant="ring" style="--paper-spinner-color:rgb(184, 144, 47)"');
  const track = piece(element, '.track');
  const arc = piece(element, '.arc');
  equal(track.opacity, '0.25', 'tenue');
  equal(track.borderLeftColor, 'rgb(184, 144, 47)', 'mismo color');
  equal(arc.borderTopColor, 'rgb(184, 144, 47)', 'tramo');
  equal(arc.borderLeftColor, 'rgba(0, 0, 0, 0)', 'resto transparente');
  equal(arc.animationName, 'variant-turn', 'gira');
  equal(track.animationName, 'none', 'el aro no');
  element.style.cssText += ';--paper-spinner-track-color:rgb(1, 2, 3);--paper-spinner-track-opacity:1;--paper-spinner-stroke-width:6px;--paper-spinner-duration:2s';
  equal(track.borderLeftColor, 'rgb(1, 2, 3)', 'aro propio');
  equal(track.opacity, '1', 'opaco');
  equal(arc.borderTopWidth, '6px', 'grosor');
  equal(arc.animationDuration, '2s', 'duración');
});

test('una variante se desvanece, para, y se puede cambiar', async () => {
  const element = await lite('active variant="bars"');
  element.active = false;
  await settle(element);
  equal(animation(element), 'fade-out', 'desvaneciendo');
  await until(() => animation(element) === 'none', 'parado');
  equal(getComputedStyle(container(element)).opacity, '0', 'invisible');
  element.variant = 'dots';
  element.active = true;
  await settle(element);
  equal(shape(element)!.classList.contains('dots'), true, 'cambiada');
  element.variant = 'inventada';
  await settle(element);
  equal(shape(element), null, 'desconocida');
  equal(layers(element).length, 1, 'vuelve el original');
  equal(animation(element), 'container-rotate', 'gira');
});

test('en paper-spinner las variantes alternan los cuatro colores', async () => {
  const element = await mount('active variant="ring"');
  const node = shape(element)!;
  equal(getComputedStyle(node).animationName, 'variant-colors', 'alterna');
  const [colorsAnimation] = node.getAnimations();
  colorsAnimation!.pause();
  const at = (fraction: number) => {
    colorsAnimation!.currentTime = 5332 * fraction;
    return piece(element, '.arc').borderTopColor;
  };
  equal([at(0.1), at(0.35), at(0.6), at(0.85)].join(';'), 'rgb(66, 133, 244);rgb(219, 68, 55);rgb(244, 180, 0);rgb(15, 157, 88)', 'colores');
});

test('una variante también admite seconds y for', async () => {
  fixture.innerHTML = '<paper-spinner-lite variant="comet" for="go" seconds="0.2"></paper-spinner-lite><button id="go" type="button">Ir</button>';
  const element = fixture.querySelector('paper-spinner-lite')!;
  await settle(element);
  fixture.querySelector('button')!.click();
  equal(element.active, true, 'arranca');
  await until(() => !element.active, 'se para');
});

run();
