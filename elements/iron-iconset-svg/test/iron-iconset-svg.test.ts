import '../iron-iconset-svg.js';
import '../../iron-icon/iron-icon.js';
import type { IronIconsetSvg } from '../iron-iconset-svg.js';
import type { IronIcon } from '../../iron-icon/iron-icon.js';
import { IronMeta } from '../../iron-meta/iron-meta.js';
import { equal, fixture, run, settle, test, until, wait } from '../../test-support/harness.js';

const set = (name: string, attributes = '', icons = '<g id="a"><path d="M0 0h24v24H0z"></path></g>') =>
  `<iron-iconset-svg name="${name}" ${attributes}><svg><defs>${icons}</defs></svg></iron-iconset-svg>`;

async function mount(markup: string): Promise<{ iconset: IronIconsetSvg; icon: IronIcon }> {
  fixture.innerHTML = markup;
  const iconset = fixture.querySelector('iron-iconset-svg')!;
  const icon = fixture.querySelector('iron-icon')!;
  await settle(iconset);
  if (icon) await settle(icon);
  await wait(0);
  return { iconset, icon };
}

// `:scope >` no encuentra nada sobre un shadow root: se miran los hijos.
const svgs = (element: Element) => [...(element.shadowRoot ?? element).children].filter((child) => child.localName === 'svg');
const svg = (element: Element) => svgs(element)[0] as SVGSVGElement | undefined;
const registered = (name: string) => new IronMeta({ type: 'iconset' }).byKey(name);

test('se registra, queda oculto e iron-icon lo dibuja', async () => {
  const { iconset, icon } = await mount(`${set('uno')}<iron-icon icon="uno:a"></iron-icon>`);
  equal(registered('uno'), iconset, 'registro');
  equal(getComputedStyle(iconset).display, 'none', 'oculto');
  equal(svg(icon)!.getAttribute('viewBox'), '0 0 24 24', 'viewBox');
  equal(svg(icon)!.getAttribute('focusable'), 'false', 'focusable');
  equal(svg(icon)!.getBoundingClientRect().width, 24, 'ancho');
  equal(getComputedStyle(svg(icon)!).pointerEvents, 'none', 'puntero');
});

test('copia sin id y deja intacto el original', async () => {
  const { iconset, icon } = await mount(`${set('dos')}<iron-icon icon="dos:a"></iron-icon>`);
  equal(svg(icon)!.querySelector('g')!.hasAttribute('id'), false, 'copia');
  equal(iconset.querySelector('g')!.id, 'a', 'original');
});

test('size y viewBox propio', async () => {
  const icons = '<g id="a"></g><g id="b" viewBox="0 0 100 50"></g>';
  const { iconset, icon } = await mount(`${set('tres', 'size="48"', icons)}<iron-icon icon="tres:a"></iron-icon>`);
  equal(svg(icon)!.getAttribute('viewBox'), '0 0 48 48', 'de size');
  iconset.applyIcon(icon, 'b');
  equal(svg(icon)!.getAttribute('viewBox'), '0 0 100 50', 'propio');
});

test('un icono usado antes de que exista su conjunto', async () => {
  fixture.innerHTML = '<iron-icon icon="luego:a"></iron-icon>';
  const icon = fixture.querySelector('iron-icon')!;
  await settle(icon);
  equal(svgs(icon).length, 0, 'aún no');
  fixture.insertAdjacentHTML('beforeend', set('luego'));
  await until(() => svgs(icon).length === 1, 'aparece');
});

test('cambiar o quitar el icono no deja restos', async () => {
  const icons = '<g id="a"></g><g id="b"><circle r="1"></circle></g>';
  const { icon } = await mount(`${set('cuatro', '', icons)}${set('cinco')}<iron-icon icon="cuatro:a"></iron-icon>`);
  icon.icon = 'cuatro:b';
  await settle(icon);
  equal(svgs(icon).length, 1, 'uno');
  equal(svg(icon)!.querySelectorAll('circle').length, 1, 'el nuevo');
  icon.icon = 'cinco:a';
  await settle(icon);
  equal(svgs(icon).length, 1, 'otro conjunto');
  icon.icon = 'cinco:no-existe';
  await settle(icon);
  equal(svgs(icon).length, 0, 'id desconocido');
});

test('getIconNames, y los iconos añadidos después', async () => {
  const { iconset, icon } = await mount(`${set('seis')}<iron-icon icon="seis:a"></iron-icon>`);
  iconset.querySelector('defs')!.insertAdjacentHTML('beforeend', '<g id="b"></g>');
  icon.icon = 'seis:b';
  await settle(icon);
  equal(svgs(icon).length, 1, 'nuevo');
  equal(iconset.getIconNames().join(), 'seis:a,seis:b', 'nombres');
});

test('cambiar name quita el registro anterior', async () => {
  const { iconset } = await mount(set('siete'));
  iconset.name = 'ocho';
  await settle(iconset);
  equal(registered('siete'), undefined, 'anterior');
  equal(registered('ocho'), iconset, 'nuevo');
});

test('applyIcon sobre un elemento sin shadow root', async () => {
  const { iconset } = await mount(`${set('nueve')}<div><span>x</span></div>`);
  const target = fixture.querySelector('div')!;
  const added = iconset.applyIcon(target, 'a');
  equal(target.firstElementChild, added, 'al principio');
  iconset.removeIcon(target);
  equal(svgs(target).length, 0, 'quitado');
});

test('rtl-mirroring solo refleja lo marcado, en RTL', async () => {
  const icons = '<g id="m" mirror-in-rtl></g><g id="n"></g>';
  const { iconset } = await mount(`${set('rtl', 'rtl-mirroring', icons)}<div dir="rtl"></div><div></div>`);
  const [right, left] = fixture.querySelectorAll('div');
  equal(iconset.applyIcon(right!, 'm')!.style.transform, 'scale(-1, 1)', 'reflejado');
  equal(iconset.applyIcon(right!, 'n')!.style.transform, '', 'sin marca');
  equal(iconset.applyIcon(left!, 'm')!.style.transform, '', 'en LTR');
  iconset.rtlMirroring = false;
  equal(iconset.applyIcon(right!, 'm')!.style.transform, '', 'desactivado');
});

test('use-global-rtl-attribute mira html o body', async () => {
  const { iconset } = await mount(`${set('global', 'rtl-mirroring use-global-rtl-attribute', '<g id="m" mirror-in-rtl></g>')}<div></div>`);
  const target = fixture.querySelector('div')!;
  document.body.setAttribute('dir', 'rtl');
  const mirrored = iconset.applyIcon(target, 'm')!.style.transform;
  document.body.removeAttribute('dir');
  equal(mirrored, 'scale(-1, 1)', 'reflejado');
});

test('cambiar el conjunto redibuja los iconos que ya lo usan', async () => {
  const { iconset, icon } = await mount(`${set('vivo', '', '<g id="m" mirror-in-rtl></g>')}<div dir="rtl"><iron-icon icon="vivo:m"></iron-icon></div>`);
  const svg = () => icon.shadowRoot!.querySelector('svg');
  await until(() => svg(), 'dibujado');
  equal(svg()!.style.transform, '', 'sin reflejar');
  iconset.rtlMirroring = true;
  await until(() => svg()!.style.transform === 'scale(-1, 1)', 'reflejado');
  iconset.size = 48;
  await until(() => svg()!.getAttribute('viewBox') === '0 0 48 48', 'a su nuevo tamaño');
});

await run();
