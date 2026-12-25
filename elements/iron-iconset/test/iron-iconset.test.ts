/** Pruebas de `iron-iconset` en navegador. Se abren con `test/index.html`. */
import '../iron-iconset.js';
import '../../iron-icon/iron-icon.js';
import '../../paper-icon-button/paper-icon-button.js';
import type { IronIconsetElement as IronIconset } from '../iron-iconset.js';
import { IronMeta } from '../../iron-meta/iron-meta.js';
import { equal, fixture, mountElement, run, settle, test, until } from '../../test-support/harness.js';

const SET = `<iron-iconset name="t" src="/elements/demo-assets/iconset-shapes.svg" width="96" size="24" icons="a b c d e f g h">
  <property theme="rojo" offset-x="0" offset-y="48"></property></iron-iconset>`;

test('se registra con su nombre, no se ve y avisa', async () => {
  let added: unknown;
  window.addEventListener('iron-iconset-added', (event) => (added = (event as CustomEvent).detail), { once: true });
  const set = await mountElement<IronIconset>('iron-iconset', SET);
  await until(() => added === set, 'iron-iconset-added');
  equal(new IronMeta({ type: 'iconset' }).byKey('t'), set, 'en iron-meta');
  equal(getComputedStyle(set).display, 'none', 'invisible');
  equal(set.iconNames.join(), 't:a,t:b,t:c,t:d,t:e,t:f,t:g,t:h', 'nombres');
});

test('applyIcon: posición por nombre o número, en filas, y con tema', async () => {
  const set = await mountElement<IronIconset>('iron-iconset', SET);
  const box = document.createElement('div');
  set.applyIcon(box, 'b');
  equal(`${box.style.backgroundPosition} ${box.style.width} ${box.style.height} ${box.getAttribute('role')}`, '-24px 0px 24px 24px null', 'b');
  set.applyIcon(box, 'f');
  equal(box.style.backgroundPosition, '-24px -24px', 'segunda fila');
  set.applyIcon(box, 5, 'rojo');
  equal(box.style.backgroundPosition, '-24px -72px', 'por número y con tema');
  set.applyIcon(box, 'a', undefined, 2);
  equal(`${box.style.backgroundPosition} ${box.style.backgroundSize} ${box.style.width}`, '0px 0px 192px auto 48px', 'escala');
  set.removeIcon(box);
  equal(`${box.style.backgroundImage}|${box.style.width}`, '|', 'quitado');
  box.setAttribute('aria-label', 'Letra a');
  set.applyIcon(box, 'a');
  equal(box.getAttribute('role'), 'img', 'con nombre es una imagen; sin él, un adorno');
});

test('iron-icon y paper-icon-button lo usan', async () => {
  await mountElement<IronIconset>(
    'iron-iconset',
    `${SET}<iron-icon icon="t:c"></iron-icon><iron-icon icon="t:c" theme="rojo"></iron-icon><paper-icon-button icon="t:d"></paper-icon-button>`,
  );
  const [plain, red] = fixture.querySelectorAll('iron-icon') as unknown as HTMLElement[];
  await until(() => Boolean(plain!.style.backgroundImage), 'icono puesto');
  equal(plain!.style.backgroundPosition, '-48px 0px', 'c');
  equal(red!.style.backgroundPosition, '-48px -48px', 'c en rojo');
  const button = fixture.querySelector('paper-icon-button')!;
  await settle(button as never);
  const inner = button.shadowRoot!.querySelector('iron-icon') as HTMLElement;
  await until(() => inner.style.backgroundPosition === '-72px 0px', 'en el botón');
  equal(Math.round(inner.getBoundingClientRect().width), 24, 'del tamaño del botón');
});

test('cambiar de icono quita el anterior; un nombre que no existe no pone nada', async () => {
  await mountElement<IronIconset>('iron-iconset', `${SET}<iron-icon icon="t:a"></iron-icon>`);
  const icon = fixture.querySelector('iron-icon') as HTMLElement & { icon: string };
  await until(() => Boolean(icon.style.backgroundImage), 'puesto');
  icon.icon = 't:zzz';
  await settle(icon as never);
  equal(icon.style.backgroundImage, '', 'sin icono');
});

test('al salir de la página deja de estar registrado', async () => {
  const set = await mountElement<IronIconset>('iron-iconset', SET.replace('name="t"', 'name="fuera"'));
  set.remove();
  equal(new IronMeta({ type: 'iconset' }).byKey('fuera'), undefined, 'fuera');
});

test('cambiar el conjunto redibuja los iconos que ya lo usan', async () => {
  fixture.innerHTML = `${SET}<iron-icon icon="t:b"></iron-icon>`;
  const set = fixture.querySelector('iron-iconset')!;
  const icon = fixture.querySelector('iron-icon')!;
  await until(() => icon.style.backgroundPosition === '-24px 0px', 'dibujado');
  set.size = 48;
  await until(() => icon.style.width === '48px' && icon.style.backgroundPosition === '-48px 0px', 'a su nuevo tamaño');
  set.size = 24;
  set.icons = 'b a';
  await until(() => icon.style.backgroundPosition === '0px 0px', 'en su nuevo sitio');
});

await run();
