/** Pruebas de `iron-image` en navegador. Se abren con `test/index.html`. */
import '../iron-image.js';
import type { IronImage } from '../iron-image.js';
import { count, equal, fixture, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

const svg = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"><rect width="40" height="20" fill="${color}"/></svg>`)}`;
const OK = svg('red');
const OTHER = svg('blue');
const BAD = 'data:image/png;base64,AAAA';

const mount = (attributes = '') => mountElement<IronImage>('iron-image', `<iron-image ${attributes}></iron-image>`);
const part = <T extends HTMLElement = HTMLElement>(image: IronImage, id: string) =>
  image.shadowRoot!.getElementById(id) as T;
const img = (image: IronImage) => part<HTMLImageElement>(image, 'img');

function changes(target: EventTarget, type: string): boolean[] {
  const values: boolean[] = [];
  target.addEventListener(type, (event) => values.push((event as CustomEvent<{ value: boolean }>).detail.value));
  return values;
}

async function load(image: IronImage, src: string): Promise<void> {
  image.src = src;
  await until(() => image.loaded || image.error, 'carga');
  await settle(image);
}

test('sin src: nada cargando y sin atributo src en la imagen', async () => {
  const image = await mount();
  equal(image.loading, false, 'loading');
  equal(image.loaded, false, 'loaded');
  equal(image.error, false, 'error');
  equal(img(image).hasAttribute('src'), false, 'src');
  equal(getComputedStyle(image).display, 'inline-block', 'display');
  equal(getComputedStyle(part(image, 'placeholder')).display, 'none', 'placeholder');
});

test('carga correcta: loading, loaded y sus eventos', async () => {
  const image = await mount();
  const loading = changes(image, 'loading-changed');
  const loaded = changes(image, 'loaded-changed');
  const outside = count(fixture, 'loaded-changed');
  await load(image, OK);
  equal(image.loaded, true, 'loaded');
  equal(image.loading, false, 'loading');
  equal(loading.join(), 'true,false', 'loading-changed');
  equal(loaded.join(), 'true', 'loaded-changed');
  equal(outside(), 0, 'no burbujea');
  equal(img(image).naturalWidth, 40, 'imagen real');
});

test('error: se marca, se retira src y se avisa', async () => {
  const image = await mount();
  const errors = changes(image, 'error-changed');
  await load(image, BAD);
  equal(image.error, true, 'error');
  equal(image.loaded, false, 'loaded');
  equal(img(image).hasAttribute('src'), false, 'src retirado');
  await load(image, OK);
  equal(image.error, false, 'se recupera');
  equal(errors.join(), 'true,false', 'error-changed');
});

test('vaciar src reinicia el estado', async () => {
  const image = await mount();
  await load(image, OK);
  image.src = '';
  await settle(image);
  equal(image.loaded, false, 'loaded');
  equal(img(image).hasAttribute('src'), false, 'src');
});

test('cambiar de src antes de cargar: solo cuenta la última', async () => {
  const image = await mount();
  image.src = BAD;
  await settle(image);
  await load(image, OTHER);
  await wait(200);
  equal(image.loaded, true, 'loaded');
  equal(image.error, false, 'error de la anterior ignorado');
  equal(img(image).src, OTHER, 'src');
});

test('prevent-load no pide la imagen hasta quitarlo', async () => {
  const image = await mount(`prevent-load src='${OK}'`);
  await wait(100);
  equal(img(image).hasAttribute('src'), false, 'sin petición');
  equal(image.loading, false, 'loading');
  image.preventLoad = false;
  await until(() => image.loaded, 'carga');
});

test('sizing: pinta el fondo, oculta la imagen y aplica position', async () => {
  const image = await mount('sizing="cover" position="top left" style="width: 60px; height: 30px"');
  await load(image, OK);
  const sized = part(image, 'sizedImgDiv');
  const style = getComputedStyle(sized);
  equal(style.display, 'block', 'fondo visible');
  equal(getComputedStyle(img(image)).display, 'none', 'img oculta');
  equal(style.backgroundSize, 'cover', 'size');
  equal(style.backgroundPosition, '0% 0%', 'position');
  equal(style.backgroundRepeat, 'no-repeat', 'repeat');
  equal(style.backgroundImage.startsWith('url("data:image/svg+xml'), true, 'imagen');
});

test('accesibilidad del modo sizing: alt, alt vacío y nombre de archivo', async () => {
  const image = await mount('sizing="contain" prevent-load src="carpeta/foto.png?v=2"');
  const sized = part(image, 'sizedImgDiv');
  equal(sized.getAttribute('aria-label'), 'foto.png', 'nombre de archivo');
  image.alt = 'Un gato';
  await settle(image);
  equal(sized.getAttribute('aria-label'), 'Un gato', 'alt');
  equal(img(image).alt, 'Un gato', 'alt de img');
  image.alt = '';
  await settle(image);
  equal(sized.getAttribute('aria-hidden'), 'true', 'decorativa');
  const empty = part(await mount('sizing="contain"'), 'sizedImgDiv');
  equal(`${empty.getAttribute('aria-hidden')} ${empty.getAttribute('role')}`, 'true null', 'sin imagen todavía: nada que nombrar');
});

test('preload: la imagen provisional se ve al cargar y desaparece después', async () => {
  const image = await mount(`preload prevent-load placeholder='${OTHER}' src='${OK}'`);
  const holder = part(image, 'placeholder');
  equal(getComputedStyle(holder).display, 'block', 'visible');
  equal(getComputedStyle(holder).backgroundImage.startsWith('url('), true, 'fondo');
  image.preventLoad = false;
  await until(() => image.loaded, 'carga');
  await settle(image);
  equal(getComputedStyle(holder).display, 'none', 'oculta');
});

test('preload con fade: se desvanece en lugar de ocultarse', async () => {
  const image = await mount('preload fade');
  await load(image, OK);
  const holder = part(image, 'placeholder');
  equal(holder.classList.contains('faded-out'), true, 'faded-out');
  equal(getComputedStyle(holder).transitionDuration, '0.5s', 'transición');
});

test('width y height admiten números y medidas CSS', async () => {
  const image = await mount('width="80" height="50%"');
  equal(image.style.width, '80px', 'width');
  equal(image.style.height, '50%', 'height');
  image.width = 12;
  await settle(image);
  equal(image.style.width, '12px', 'número por propiedad');
});

test('--iron-image-width dimensiona la imagen', async () => {
  const image = await mount('style="--iron-image-width: 90px"');
  await load(image, OK);
  equal(getComputedStyle(img(image)).width, '90px', 'width');
});

await run();
