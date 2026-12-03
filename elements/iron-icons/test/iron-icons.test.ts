import '../iron-icons.js';
import '../av-icons.js';
import '../communication-icons.js';
import '../device-icons.js';
import '../editor-icons.js';
import '../hardware-icons.js';
import '../image-icons.js';
import '../maps-icons.js';
import '../notification-icons.js';
import '../places-icons.js';
import '../social-icons.js';
import '../../paper-icon-button/paper-icon-button.js';
import type { IronIconsetSvg } from '../../iron-iconset-svg/iron-iconset-svg.js';
import type { IronIcon } from '../../iron-icon/iron-icon.js';
import { IronMeta } from '../../iron-meta/iron-meta.js';
import { equal, fixture, mountElement, run, settle, test, wait } from '../../test-support/harness.js';

const SIZES: Record<string, number> = {
  icons: 309, av: 80, communication: 50, device: 79, editor: 68, hardware: 48,
  image: 155, maps: 68, notification: 54, places: 19, social: 30,
};
const iconset = (name: string) => new IronMeta({ type: 'iconset' }).byKey(name) as IronIconsetSvg;

test('los once conjuntos, con 960 iconos', async () => {
  let total = 0;
  for (const [name, size] of Object.entries(SIZES)) {
    equal(iconset(name).getIconNames().length, size, name);
    total += size;
  }
  equal(total, 960, 'total');
});

test('los id de los iconos no entran en la página', async () => {
  for (const id of ['menu', 'search', 'filter', 'home', 'add', 'star']) {
    equal(document.getElementById(id), null, id);
  }
  equal(document.querySelectorAll('iron-iconset-svg').length, 0, 'conjuntos fuera del documento');
});

test('todos los iconos se dibujan y tienen forma', async () => {
  fixture.innerHTML = '';
  const target = document.createElement('div');
  target.style.cssText = 'width: 24px; height: 24px';
  fixture.append(target);
  const empty: string[] = [];
  for (const name of Object.keys(SIZES)) {
    for (const full of iconset(name).getIconNames()) {
      const svg = iconset(name).applyIcon(target, full.slice(name.length + 1))!;
      const box = (svg.firstElementChild as SVGGElement).getBBox();
      if (box.width <= 0 && box.height <= 0) empty.push(full);
    }
  }
  equal(empty.join(), '', 'sin forma');
});

test('iron-icon usa el conjunto por defecto y los demás', async () => {
  const element = await mountElement<IronIcon>('iron-icon', '<iron-icon icon="menu"></iron-icon>');
  await wait(0);
  equal(element.shadowRoot!.querySelectorAll('svg path').length > 0, true, 'icons');
  element.icon = 'maps:directions-bus';
  await settle(element);
  equal(element.shadowRoot!.querySelectorAll('svg').length, 1, 'maps');
});

test('paper-icon-button muestra un icono de verdad', async () => {
  const button = await mountElement<IronIcon>('paper-icon-button', '<paper-icon-button icon="favorite"></paper-icon-button>');
  const icon = button.shadowRoot!.querySelector('iron-icon')!;
  await settle(icon);
  const svg = icon.shadowRoot!.querySelector('svg')!;
  equal(svg.getBoundingClientRect().width, 24, 'ancho');
  equal(getComputedStyle(svg).fill, getComputedStyle(button).color, 'color');
});

await run();
