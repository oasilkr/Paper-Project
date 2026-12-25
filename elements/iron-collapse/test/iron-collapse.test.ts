import { count, equal, fixture, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';
import '../iron-collapse.js';
import type { IronCollapse } from '../iron-collapse.js';
import '../../paper-button/paper-button.js';

const CONTENT = '<div style="height: 100px; width: 160px">contenido</div>';

const mount = (attributes = '', before = '') =>
  mountElement<IronCollapse>(
    'iron-collapse',
    `${before}<iron-collapse ${attributes} style="--iron-collapse-transition-duration: 80ms">${CONTENT}</iron-collapse>`,
  );

const shown = (element: IronCollapse) => getComputedStyle(element).display !== 'none';
const done = (element: IronCollapse) => until(() => !element.transitioning, 'fin de la transición');

test('cerrado de serie: no se ve y lo dice', async () => {
  const element = await mount();
  equal(shown(element), false, 'oculto');
  equal(element.getAttribute('role'), 'group', 'papel');
  equal(element.getAttribute('aria-hidden'), 'true', 'aria-hidden');
  equal(element.classList.contains('iron-collapse-closed'), true, 'clase');
});

test('con opened se ve al conectarse, sin animar', async () => {
  const element = await mount('opened');
  equal(element.transitioning, false, 'quieto');
  equal(element.offsetHeight, 100, 'alto');
  equal(element.getAttribute('aria-hidden'), 'false', 'aria-hidden');
  equal(element.classList.contains('iron-collapse-opened'), true, 'clase');
});

test('abrir y cerrar anima y avisa', async () => {
  const element = await mount();
  const opened = count(element, 'opened-changed');
  const moving = count(element, 'transitioning-changed');
  element.toggle();
  equal(element.transitioning, true, 'en marcha');
  await wait(30);
  equal(element.offsetHeight > 0 && element.offsetHeight < 100, true, `a medias (${element.offsetHeight})`);
  await done(element);
  equal(element.offsetHeight, 100, 'abierto');
  equal(element.style.maxHeight, '', 'sin tope');
  element.hide();
  await done(element);
  equal(shown(element), false, 'cerrado');
  equal(element.style.maxHeight, '0px', 'tope');
  equal(`${opened()} ${moving()}`, '2 4', 'avisos');
});

test('cambiar de idea a medias acaba bien', async () => {
  const element = await mount();
  element.show();
  await wait(30);
  element.hide();
  await wait(30);
  element.show();
  await done(element);
  await wait(120);
  equal(element.offsetHeight, 100, 'abierto');
  equal(element.classList.contains('iron-collapse-opened'), true, 'clase');
});

test('no-animation y duración cero terminan al momento', async () => {
  const element = await mount('no-animation');
  element.show();
  equal(`${element.transitioning} ${element.offsetHeight}`, 'false 100', 'sin animación');
  element.noAnimation = false;
  element.style.setProperty('--iron-collapse-transition-duration', '0ms');
  element.hide();
  equal(`${element.transitioning} ${shown(element)}`, 'false false', 'duración cero');
});

test('dentro de algo oculto no se queda a medias', async () => {
  const element = await mount();
  fixture.style.display = 'none';
  element.show();
  equal(element.transitioning, false, 'terminado');
  fixture.style.display = '';
  equal(element.offsetHeight, 100, 'abierto');
});

test('horizontal anima el ancho', async () => {
  const element = await mount('horizontal');
  element.style.width = 'fit-content';
  element.show();
  equal(element.dimension, 'width', 'dimensión');
  equal(element.style.transitionProperty, 'max-width', 'propiedad');
  await done(element);
  equal(element.offsetWidth, 160, 'ancho');
});

test('emite iron-resize al terminar, no en cada cuadro', async () => {
  const element = await mount();
  await wait(60);
  const resizes = count(element, 'iron-resize');
  element.show();
  await done(element);
  await wait(100);
  equal(resizes(), 1, 'uno');
});

test('trigger lo alterna sin escribir JavaScript y describe el estado', async () => {
  const element = await mount('trigger="mas" no-animation', '<paper-button id="mas">Más</paper-button>');
  const button = fixture.querySelector('paper-button')!;
  await settle(element);
  equal(button.getAttribute('aria-expanded'), 'false', 'cerrado');
  equal(button.getAttribute('aria-controls'), element.id, 'controla');
  button.click();
  equal(element.opened, true, 'abre');
  equal(button.getAttribute('aria-expanded'), 'true', 'abierto');
  button.click();
  equal(element.opened, false, 'cierra');
  element.trigger = undefined;
  await settle(element);
  equal(button.hasAttribute('aria-expanded'), false, 'sin rastro');
  button.click();
  equal(element.opened, false, 'ya no manda');
});

test('trigger: uno que llega después también dice si está abierto', async () => {
  const element = await mount('trigger="tarde" no-animation', '<div id="sitio"></div>');
  await settle(element);
  const place = fixture.querySelector('#sitio')!;
  place.innerHTML = '<paper-button id="tarde">Más</paper-button>';
  const button = place.querySelector('paper-button')!;
  await until(() => button.getAttribute('aria-expanded') === 'false', 'lo dice');
  equal(button.getAttribute('aria-controls'), element.id, 'y qué controla');
  button.click();
  equal(`${element.opened} ${button.getAttribute('aria-expanded')}`, 'true true', 'y lo abre');
});

test('al quitarlo y volverlo a poner conserva el estado', async () => {
  const element = await mount('opened no-animation');
  element.remove();
  element.opened = false;
  element.opened = true;
  fixture.append(element);
  await settle(element);
  equal(element.offsetHeight, 100, 'abierto');
});

await run();
