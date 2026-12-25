/** Pruebas de `paper-carousel`. */
import '../paper-carousel.js';
import type { PaperCarousel } from '../paper-carousel.js';
import '../../paper-page-indicator/paper-page-indicator.js';
import { equal, fixture, key, run, settle, test, until, wait } from '../../test-support/harness.js';

const cards = (count: number) => Array.from({ length: count }, (_, index) => `<div>Tarjeta ${index + 1}</div>`).join('');

async function mount(attributes = '', count = 8, width = 600) {
  fixture.innerHTML = `<div style="width:${width}px"><paper-carousel id="c" ${attributes}>${cards(count)}</paper-carousel></div>`;
  const carousel = fixture.querySelector<PaperCarousel>('paper-carousel')!;
  await settle(carousel);
  await wait(120);
  return carousel;
}

const widths = (carousel: PaperCarousel) => carousel.items.map((item) => Math.round(item.getBoundingClientRect().width));
const scroller = (carousel: PaperCarousel) => carousel.shadowRoot!.querySelector<HTMLElement>('#scroller')!;

test('multi-browse: grandes, uno mediano y uno pequeño; el resto escondido', async () => {
  const carousel = await mount();
  const [a, b, c, d, e] = widths(carousel);
  equal(`${a} ${b}`, '186 186', 'dos grandes');
  equal(c! < 186 && c! > 48 && d === 48, true, 'mediano y pequeño');
  equal(e, 0, 'el siguiente, escondido');
  equal(carousel.selected, 0, 'el primero elegido');
  const total = widths(carousel).reduce((sum, w, index) => sum + w + (w > 0 && index ? 8 : 0), 0);
  equal(total <= 600, true, 'caben en el ancho');
});

test('al deslizar, el elegido avanza y los tamaños cambian sin saltos', async () => {
  const carousel = await mount();
  const el = scroller(carousel);
  el.style.scrollSnapType = 'none';
  el.scrollLeft = 97;
  await wait(100);
  const middle = widths(carousel);
  equal(middle[0]! > 0 && middle[0]! < 186, true, 'el primero se encoge');
  el.scrollLeft = 194;
  el.style.scrollSnapType = '';
  await wait(60);
  await until(() => carousel.selected === 1, 'elige el segundo');
  const [a, b] = widths(carousel);
  equal(`${a} ${b}`, '0 186', 'el primero salió');
});

test('elegir desde fuera desliza hasta él; teclado y clic', async () => {
  const carousel = await mount();
  carousel.selectIndex(3);
  await until(() => Math.round(scroller(carousel).scrollLeft) === 3 * 194, 'desliza');
  equal(carousel.selected, 3, 'elegido');
  carousel.focus();
  key(carousel, 'keydown', 'ArrowLeft');
  await until(() => carousel.selected === 2, 'flecha atrás');
  key(carousel, 'keydown', 'End');
  await until(() => carousel.selected === 7, 'Fin');
  key(carousel, 'keydown', 'Home');
  await until(() => carousel.selected === 0, 'Inicio');
  (carousel.items[1] as HTMLElement).click();
  await until(() => carousel.selected === 1, 'clic en el segundo');
});

test('hero y hero-center: tamaños', async () => {
  const hero = await mount('layout="hero"');
  equal(widths(hero).slice(0, 3).join(), '544,48,0', 'uno muy grande y uno pequeño');
  const center = await mount('layout="hero-center"');
  const [a, b] = widths(center);
  equal(`${a! > 400} ${b}`, 'true 48', 'sin anterior, el grande va primero');
  center.selectIndex(1);
  await until(() => Math.round(scroller(center).scrollLeft) === 194, 'desliza');
  const [x, y, z] = widths(center);
  equal(`${x} ${y! > 400} ${z}`, '48 true 48', 'pequeño, grande, pequeño');
});

test('uncontained y full-screen: ancho natural y uno por pantalla', async () => {
  fixture.innerHTML = `<div style="width:300px"><paper-carousel layout="uncontained" snap>
    <div style="width:120px">A</div><div style="width:200px">B</div><div style="width:90px">C</div><div style="width:150px">D</div></paper-carousel></div>`;
  const plain = fixture.querySelector<PaperCarousel>('paper-carousel')!;
  await settle(plain);
  await wait(100);
  equal(widths(plain).join(), '120,200,90,150', 'anchos naturales');
  equal(scroller(plain).scrollWidth > scroller(plain).clientWidth, true, 'se desliza');
  fixture.innerHTML = `<div style="height:240px;width:300px"><paper-carousel layout="full-screen">${cards(3)}</paper-carousel></div>`;
  const tall = fixture.querySelector<PaperCarousel>('paper-carousel')!;
  await settle(tall);
  await wait(100);
  const first = tall.items[0]!.getBoundingClientRect();
  equal(`${Math.round(first.width)} ${Math.round(first.height)}`, '300 240', 'uno por pantalla');
  scroller(tall).scrollTop = 240;
  await until(() => tall.selected === 1, 'elige el segundo al bajar');
});

test('paper-page-indicator for= lo sigue en las dos direcciones; accesibilidad', async () => {
  fixture.innerHTML = `<div style="width:558px"><paper-carousel id="c">${cards(5)}</paper-carousel><paper-page-indicator for="c"></paper-page-indicator></div>`;
  const carousel = fixture.querySelector<PaperCarousel>('paper-carousel')!;
  const dots = fixture.querySelector('paper-page-indicator')!;
  await settle(carousel);
  await settle(dots);
  await wait(150);
  equal(carousel.getAttribute('role'), 'region', 'región');
  equal(carousel.items[1]!.getAttribute('aria-label'), '2 de 5', 'etiqueta de cada uno');
  const dot = () => (dots as unknown as { selectedIndex: number }).selectedIndex;
  equal(dot(), 0, 'indicador en el primero');
  carousel.selectIndex(3);
  await until(() => dot() === 3, 'el indicador sigue');
  (dots as unknown as { go(i: number): void }).go(1);
  await until(() => carousel.selected === 1, 'el carrusel sigue');
});

test('la rueda pasa un elemento por gesto; en los extremos es de la página; no-wheel y wheel-trap', async () => {
  const carousel = await mount('', 4);
  const spin = (deltaY: number) => {
    const event = new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true });
    carousel.items[0]!.dispatchEvent(event);
    return event.defaultPrevented;
  };
  equal(spin(80), true, 'la toma');
  await until(() => carousel.selected === 1, 'pasa uno');
  spin(80);
  spin(80);
  await wait(0);
  equal(carousel.selected, 1, 'el mismo gesto no pasa otro');
  await wait(500);
  equal(spin(-80), true, 'otro gesto, hacia atrás');
  await until(() => carousel.selected === 0, 'vuelve');
  await wait(500);
  equal(spin(-80), false, 'en el primero, la rueda es de la página');
  carousel.wheelTrap = true;
  await wait(500);
  equal(spin(-80), true, 'con wheel-trap, no');
  carousel.wheelTrap = false;
  carousel.noWheel = true;
  await settle(carousel);
  await wait(500);
  equal(spin(80), false, 'con no-wheel, nada');
});

test('la zona que recorta sobresale para la sombra: el elemento mide el 100% y nada recorta su borde', async () => {
  const carousel = await mount();
  const own = carousel.getBoundingClientRect();
  const item = carousel.items[0]!.getBoundingClientRect();
  equal(`${Math.round(item.top - own.top)} ${Math.round(own.bottom - item.bottom)}`, '0 0', 'el elemento ocupa el alto del carrusel');
  const clip = scroller(carousel).getBoundingClientRect();
  equal(`${Math.round(own.top - clip.top)} ${Math.round(clip.bottom - own.bottom)}`, '12 12', 'la zona que recorta sobra 12 px arriba y abajo');
  const stage = carousel.shadowRoot!.querySelector('#stage') as HTMLElement;
  equal(getComputedStyle(stage).overflow, 'visible', 'el escenario no recorta');
  carousel.style.setProperty('--paper-carousel-shadow-space', '0px');
  await wait(80);
  const flat = scroller(carousel).getBoundingClientRect();
  equal(`${Math.round(own.top - flat.top)} ${Math.round(flat.bottom - own.bottom)}`, '0 0', 'con 0, sin margen');
});

test('las etiquetas «n de total» se ponen al día al añadir, quitar o reordenar; la del autor se respeta', async () => {
  const carousel = await mount('', 2);
  const labels = () => carousel.items.map((item) => item.getAttribute('aria-label')).join(' | ');
  carousel.insertAdjacentHTML('beforeend', '<div aria-label="Oferta">Tarjeta 3</div>');
  await until(() => carousel.items.length === 3, 'añadida');
  equal(labels(), '1 de 3 | 2 de 3 | Oferta', 'al añadir');
  carousel.append(carousel.items[0]!);
  await until(() => carousel.items[2]!.textContent === 'Tarjeta 1', 'reordenada');
  equal(labels(), '1 de 3 | Oferta | 3 de 3', 'al reordenar');
  carousel.items[0]!.remove();
  await until(() => carousel.items.length === 2, 'quitada');
  equal(labels(), 'Oferta | 2 de 2', 'al quitar');
  carousel.items[1]!.setAttribute('aria-label', 'Portada');
  carousel.insertAdjacentHTML('beforeend', '<div>Tarjeta 4</div>');
  await until(() => carousel.items.length === 3, 'otra más');
  equal(labels(), 'Oferta | Portada | 3 de 3', 'la que cambia el autor');
});

test('un giro de rueda largo no devuelve la elección al anterior mientras se desliza', async () => {
  const carousel = await mount('', 4);
  const seen: unknown[] = [];
  carousel.addEventListener('selected-changed', () => seen.push(carousel.selected));
  for (let n = 0; n < 40; n++) {
    carousel.items[0]!.dispatchEvent(new WheelEvent('wheel', { deltaY: 80, bubbles: true, cancelable: true }));
    await wait(10);
  }
  equal(seen.join(), '1', 'pasa una vez');
});

test('los textos siguen el idioma y labels los cambia, sin tocar los del autor', async () => {
  fixture.innerHTML = `<div lang="en"><paper-carousel><div>1</div><div aria-label="Mía">2</div></paper-carousel></div>`;
  const carousel = fixture.querySelector<PaperCarousel>('paper-carousel')!;
  await settle(carousel);
  const read = () =>
    [carousel, ...carousel.items].map((one) => `${one.getAttribute('aria-roledescription')}:${one.getAttribute('aria-label')}`).join();
  equal(read(), 'carousel:null,slide:1 of 2,slide:Mía', 'en inglés');
  carousel.locale = 'es';
  await settle(carousel);
  equal(read(), 'carrusel:null,elemento:1 de 2,elemento:Mía', 'en español');
  carousel.labels = { carousel: 'galería', position: '{index}/{total}' };
  await settle(carousel);
  equal(read(), 'galería:null,elemento:1/2,elemento:Mía', 'con labels');
});

test('no descarga nada de los selectores de fecha: el idioma lo elige una función común', async () => {
  const loaded = performance.getEntriesByType('resource').map((entry) => entry.name);
  equal(loaded.some((name) => name.includes('/iron-behaviors/')), true, 'se ve lo que se descarga');
  equal(loaded.filter((name) => name.includes('/paper-date-picker/')).length, 0, 'archivos de los selectores de fecha');
});

test('una sola parada de Tab: lo que se desliza por dentro no es otra', async () => {
  const carousel = await mount();
  // Los navegadores dan una parada, sin nombre, a lo que se desplaza sin nada que enfocar.
  equal(scroller(carousel).getAttribute('tabindex'), '-1', 'fuera de la tabulación');
  scroller(carousel).focus();
  equal(`${document.activeElement === carousel} ${carousel.shadowRoot!.activeElement}`, 'true null', 'al pulsar dentro, el foco es del carrusel');
});

test('un enlace, una imagen o lo que ya traiga su papel sigue siendo lo que es', async () => {
  fixture.innerHTML = `<paper-carousel aria-label="Fotos"><a href="#uno">Uno</a><img alt="El puerto" src="data:,"><div role="article">Tres</div><div>Cuatro</div></paper-carousel>`;
  const carousel = fixture.querySelector('paper-carousel')!;
  await settle(carousel);
  await wait(100);
  const said = [...carousel.children].map((item) => `${item.getAttribute('role')} ${item.getAttribute('aria-label')} ${item.getAttribute('aria-roledescription')}`);
  equal(said.join('|'), 'null null null|null null null|article null null|group 4 de 4 elemento', 'papel y nombre');
});

run();
