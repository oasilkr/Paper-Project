/** Pruebas de `paper-card` en navegador. Se abren con `test/index.html`. */
import '../paper-card.js';
import type { PaperCard } from '../paper-card.js';
import { equal, mountElement, run, settle, test } from '../../test-support/harness.js';

const IMAGE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"/>')}`;

const mount = (markup = '<paper-card></paper-card>') => mountElement<PaperCard>('paper-card', markup);
const title = (card: PaperCard) => card.shadowRoot!.querySelector<HTMLElement>('.title-text')!;
const image = (card: PaperCard) => card.shadowRoot!.querySelector('iron-image')!;

test('por defecto: elevación 1 con sombra de 2dp, fondo blanco, sin cabecera', async () => {
  const card = await mount();
  const style = getComputedStyle(card);
  equal(card.getAttribute('elevation'), '1', 'elevation');
  equal(style.boxShadow.includes('0px 2px 2px 0px'), true, 'sombra');
  equal(style.backgroundColor, 'rgb(255, 255, 255)', 'fondo');
  equal(style.display, 'inline-block', 'display');
  equal(style.borderRadius, '2px', 'radio');
  equal(card.hasAttribute('role'), false, 'role');
  equal(card.hasAttribute('aria-label'), false, 'aria-label');
  equal(getComputedStyle(title(card)).display, 'none', 'título');
  equal(getComputedStyle(image(card)).display, 'none', 'imagen');
});

test('elevation: 0 sin sombra y 5 con la de 16dp', async () => {
  const card = await mount('<paper-card elevation="0"></paper-card>');
  equal(getComputedStyle(card).boxShadow, 'none', '0');
  card.elevation = 5;
  await settle(card);
  equal(getComputedStyle(card).boxShadow.includes('0px 16px 24px 2px'), true, '5');
});

test('heading: título, role y aria-label que se mantienen al día', async () => {
  const card = await mount('<paper-card heading="Viajes"></paper-card>');
  equal(title(card).textContent!.trim(), 'Viajes', 'título');
  equal(getComputedStyle(title(card)).fontSize, '24px', 'tamaño');
  equal(card.getAttribute('role'), 'group', 'role');
  equal(card.getAttribute('aria-label'), 'Viajes', 'aria-label');
  card.setAttribute('heading', 'Casas');
  await settle(card);
  equal(card.getAttribute('aria-label'), 'Casas', 'actualizado por atributo');
  card.heading = 'Cafés';
  await settle(card);
  equal(card.getAttribute('aria-label'), 'Cafés', 'actualizado por propiedad');
  card.heading = '';
  await settle(card);
  equal(card.hasAttribute('aria-label'), false, 'retirado');
  equal(card.hasAttribute('role'), false, 'role retirado');
});

test('heading asignado por código en una tarjeta ya creada', async () => {
  const card = await mount();
  card.heading = 'Nuevo';
  await settle(card);
  equal(card.getAttribute('aria-label'), 'Nuevo', 'aria-label');
});

test('role y aria-label ajenos se conservan', async () => {
  const card = await mount('<paper-card heading="A" role="region" aria-label="Mío"></paper-card>');
  card.heading = 'B';
  await settle(card);
  equal(card.getAttribute('aria-label'), 'Mío', 'aria-label');
  card.heading = '';
  await settle(card);
  equal(card.getAttribute('role'), 'region', 'role');
});

test('image: usa iron-image, la muestra y pone el título encima', async () => {
  const card = await mount(`<paper-card heading="Foto" alt="Paisaje" image='${IMAGE}' style="width: 200px"></paper-card>`);
  const picture = image(card);
  await settle(picture);
  equal(getComputedStyle(picture).display, 'block', 'visible');
  equal(picture.getAttribute('aria-hidden'), 'false', 'aria-hidden');
  equal(picture.src, IMAGE, 'src');
  equal(picture.alt, 'Paisaje', 'alt');
  equal(picture.offsetWidth, 200, 'ancho completo');
  equal(getComputedStyle(title(card)).position, 'absolute', 'título encima');
  card.image = '';
  await settle(card);
  equal(getComputedStyle(picture).display, 'none', 'oculta sin imagen');
  equal(getComputedStyle(title(card)).position, 'static', 'título normal');
});

test('opciones de imagen llegan a iron-image', async () => {
  const card = await mount('<paper-card preload-image fade-image placeholder-image="p.png"></paper-card>');
  const picture = image(card);
  equal(picture.preload, true, 'preload');
  equal(picture.fade, true, 'fade');
  equal(picture.placeholder, 'p.png', 'placeholder');
});

test('variables de color de fondo y de título', async () => {
  const card = await mount('<paper-card heading="x" style="--primary-background-color: rgb(1, 2, 3)"></paper-card>');
  equal(getComputedStyle(card).backgroundColor, 'rgb(1, 2, 3)', '--primary-background-color');
  card.style.setProperty('--paper-card-background-color', 'rgb(4, 5, 6)');
  card.style.setProperty('--paper-card-header-color', 'rgb(7, 8, 9)');
  equal(getComputedStyle(card).backgroundColor, 'rgb(4, 5, 6)', '--paper-card-background-color');
  equal(getComputedStyle(title(card)).color, 'rgb(7, 8, 9)', '--paper-card-header-color');
});

test('.card-content y .card-actions reciben el estilo original', async () => {
  const card = await mount('<paper-card><div class="card-content">a</div><div class="card-actions">b</div></paper-card>');
  const content = getComputedStyle(card.querySelector('.card-content')!);
  const actions = getComputedStyle(card.querySelector('.card-actions')!);
  equal(content.paddingTop, '16px', 'contenido');
  equal(actions.padding, '5px 16px', 'acciones');
  equal(actions.borderTop, '1px solid rgb(232, 232, 232)', 'borde');
});

test('las partes header, title e image se estilizan desde fuera', async () => {
  const card = await mount(`<style>
      paper-card::part(title) { font-size: 40px; }
      paper-card::part(header) { background-color: rgb(9, 9, 9); }
      paper-card::part(image) { opacity: 0.5; }
    </style><paper-card heading="x" image='${IMAGE}'></paper-card>`);
  equal(getComputedStyle(title(card)).fontSize, '40px', 'title');
  equal(getComputedStyle(card.shadowRoot!.querySelector('.header')!).backgroundColor, 'rgb(9, 9, 9)', 'header');
  equal(getComputedStyle(image(card)).opacity, '0.5', 'image');
});

test('animated-shadow anima la sombra', async () => {
  const card = await mount();
  equal(getComputedStyle(card).transitionDuration, '0s', 'sin animación');
  card.animatedShadow = true;
  await settle(card);
  equal(card.hasAttribute('animated'), true, 'animated');
  equal(getComputedStyle(card).transitionProperty, 'box-shadow', 'propiedad');
  equal(getComputedStyle(card).transitionDuration, '0.28s', 'duración');
});

test('hidden la oculta', async () => {
  const card = await mount('<paper-card hidden></paper-card>');
  equal(getComputedStyle(card).display, 'none', 'display');
});

await run();
