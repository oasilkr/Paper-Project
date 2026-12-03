import '../iron-icon.js';
import type { IronIcon, IronIconset } from '../iron-icon.js';
import { IronMeta } from '../../iron-meta/iron-meta.js';
import { equal, mountElement, run, settle, test, until } from '../../test-support/harness.js';

/** Conjunto de prueba: pinta una marca con el nombre pedido. */
function register(key: string): IronIconset {
  const iconset: IronIconset = {
    applyIcon(element, name, theme) {
      this.removeIcon(element);
      const mark = document.createElement('b');
      mark.textContent = `${key}:${name}${theme ? `@${theme}` : ''}`;
      element.shadowRoot!.append(mark);
    },
    removeIcon(element) {
      element.shadowRoot!.querySelector('b')?.remove();
    },
  };
  new IronMeta({ type: 'iconset', key, value: iconset });
  window.dispatchEvent(new CustomEvent('iron-iconset-added'));
  return iconset;
}

register('icons');
register('fruit');

const mount = (markup: string) => mountElement<IronIcon>('iron-icon', markup);
const marks = (element: IronIcon) => [...element.shadowRoot!.querySelectorAll('b')].map((b) => b.textContent).join();
const image = (element: IronIcon) => element.shadowRoot!.querySelector('img');

test('mide 24px y rellena con el color del texto', async () => {
  const element = await mount('<iron-icon icon="menu" style="color: rgb(1, 2, 3)"></iron-icon>');
  const box = element.getBoundingClientRect();
  equal(`${box.width}x${box.height}`, '24x24', 'tamaño');
  equal(getComputedStyle(element).fill, 'rgb(1, 2, 3)', 'relleno');
  equal(getComputedStyle(element).display, 'inline-flex', 'display');
});

test('variables de tamaño y color, y hidden', async () => {
  const element = await mount(
    '<iron-icon icon="menu" style="--iron-icon-width: 48px; --iron-icon-height: 32px; --iron-icon-fill-color: rgb(4, 5, 6)"></iron-icon>',
  );
  equal(element.getBoundingClientRect().width, 48, 'ancho');
  equal(element.getBoundingClientRect().height, 32, 'alto');
  equal(getComputedStyle(element).fill, 'rgb(4, 5, 6)', 'relleno');
  element.hidden = true;
  equal(getComputedStyle(element).display, 'none', 'oculto');
});

test('sin conjunto usa "icons"; con prefijo, el indicado; pasa theme', async () => {
  const element = await mount('<iron-icon icon="menu"></iron-icon>');
  equal(marks(element), 'icons:menu', 'por defecto');
  element.icon = 'fruit:cherry';
  element.theme = 'dark';
  await settle(element);
  equal(marks(element), 'fruit:cherry@dark', 'otro conjunto');
});

test('un conjunto que se registra después', async () => {
  const element = await mount('<iron-icon icon="tarde:x"></iron-icon>');
  equal(marks(element), '', 'aún no');
  register('tarde');
  equal(marks(element), 'tarde:x', 'al registrarse');
});

test('pasar a un conjunto desconocido o quitar icon lo borra', async () => {
  const element = await mount('<iron-icon icon="menu"></iron-icon>');
  element.icon = 'no-existe:x';
  await settle(element);
  equal(marks(element), '', 'desconocido');
  element.icon = 'menu';
  await settle(element);
  element.removeAttribute('icon');
  await settle(element);
  equal(marks(element), '', 'sin icon');
});

test('src pone una imagen decorativa', async () => {
  const element = await mount('<iron-icon src="/elements/demo-assets/coffee.svg"></iron-icon>');
  const img = image(element)!;
  equal(img.getAttribute('src'), '/elements/demo-assets/coffee.svg', 'src');
  equal(img.alt, '', 'alt');
  equal(img.draggable, false, 'arrastre');
  await until(() => img.complete, 'carga');
  equal(Math.round(img.getBoundingClientRect().width), 24, 'ancho');
});

test('icon gana a src, y se puede alternar', async () => {
  const element = await mount('<iron-icon icon="menu" src="/elements/demo-assets/coffee.svg"></iron-icon>');
  equal(image(element), null, 'sin imagen');
  element.icon = '';
  await settle(element);
  equal(marks(element), '', 'sin icono');
  equal(image(element) !== null, true, 'imagen');
  element.icon = 'star';
  await settle(element);
  equal(marks(element), 'icons:star', 'vuelve el icono');
  equal(image(element), null, 'sin imagen otra vez');
});

await run();
