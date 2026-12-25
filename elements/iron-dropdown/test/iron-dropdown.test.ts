import type { IronDropdown } from '../iron-dropdown.js';
import '../iron-dropdown.js';
import '../../neon-animation/fade-in-animation.js';
import '../../neon-animation/fade-out-animation.js';
import { count, equal, fixture, run, settle, test, until, wait } from '../../test-support/harness.js';

const CONTENT = '<div slot="dropdown-content" tabindex="0" style="width:120px;height:60px;background:#eee">Contenido</div>';
const mount = async (attributes = '', content = CONTENT) => {
  fixture.innerHTML = `<div id="anchor" style="position:fixed;left:200px;top:200px;width:80px;height:30px">
    <iron-dropdown ${attributes}>${content}</iron-dropdown></div>`;
  const dropdown = fixture.querySelector('iron-dropdown') as IronDropdown;
  await settle(dropdown);
  return dropdown;
};
const opened = async (dropdown: IronDropdown) => {
  const done = count(dropdown, 'iron-overlay-opened');
  dropdown.open();
  await until(() => done() === 1, 'abierto');
};
const closed = async (dropdown: IronDropdown, action: () => void = () => dropdown.close()) => {
  const done = count(dropdown, 'iron-overlay-closed');
  action();
  await until(() => done() === 1, 'cerrado');
};
const content = (dropdown: IronDropdown) => dropdown.containedElement!;
const wrapper = (dropdown: IronDropdown) => dropdown.shadowRoot!.getElementById('contentWrapper')!;
const near = (actual: number, expected: number, label: string) => {
  if (Math.abs(actual - expected) > 1.5) equal(actual, expected, label);
};
const FADE = (dropdown: IronDropdown, duration = 120) => {
  dropdown.openAnimationConfig = [{ name: 'fade-in-animation', timing: { duration } }];
  dropdown.closeAnimationConfig = { name: 'fade-out-animation', timing: { duration } };
};

test('empieza oculto y conoce su contenido', async () => {
  const dropdown = await mount();
  equal(getComputedStyle(dropdown).display, 'none', 'oculto');
  equal(content(dropdown).textContent, 'Contenido', 'contenido');
});

test('se abre arriba a la izquierda de quien lo contiene y enfoca el contenido', async () => {
  const dropdown = await mount();
  await opened(dropdown);
  const rect = content(dropdown).getBoundingClientRect();
  near(rect.left, 200, 'izquierda');
  near(rect.top, 200, 'arriba');
  equal(document.activeElement, content(dropdown), 'foco');
  equal(dropdown.getAttribute('horizontal-align'), 'left', 'atributo');
  await closed(dropdown);
});

test('horizontal-align right y vertical-align bottom', async () => {
  const dropdown = await mount('horizontal-align="right" vertical-align="bottom"');
  await opened(dropdown);
  const rect = content(dropdown).getBoundingClientRect();
  near(rect.right, 280, 'derecha');
  near(rect.bottom, 230, 'abajo');
  await closed(dropdown);
});

test('cambiar la alineación abierto lo recoloca', async () => {
  const dropdown = await mount();
  await opened(dropdown);
  dropdown.horizontalAlign = 'right';
  await until(() => Math.abs(content(dropdown).getBoundingClientRect().right - 280) < 2, 'recolocado');
  await closed(dropdown);
});

test('focusTarget recibe el foco en lugar del contenido', async () => {
  const dropdown = await mount('', '<div slot="dropdown-content"><button>Uno</button><button id="two">Dos</button></div>');
  dropdown.focusTarget = fixture.querySelector<HTMLElement>('#two')!;
  await opened(dropdown);
  equal((document.activeElement as HTMLElement).id, 'two', 'foco');
  await closed(dropdown);
});

test('las animaciones retrasan los avisos y marcan el contenido', async () => {
  const dropdown = await mount();
  FADE(dropdown);
  const done = count(dropdown, 'iron-overlay-opened');
  dropdown.open();
  await until(() => content(dropdown).getAnimations().length === 1, 'animando');
  equal(done(), 0, 'aún no');
  equal(wrapper(dropdown).classList.contains('animating'), true, 'clase');
  await until(() => done() === 1, 'abierto');
  equal(wrapper(dropdown).classList.contains('animating'), false, 'sin clase');
  const gone = count(dropdown, 'iron-overlay-closed');
  dropdown.close();
  await until(() => content(dropdown).getAnimations().length === 1, 'cerrando');
  equal(getComputedStyle(dropdown).display !== 'none', true, 'visible mientras cierra');
  await until(() => gone() === 1, 'cerrado');
  equal(getComputedStyle(dropdown).display, 'none', 'oculto');
});

test('reabrir a mitad del cierre deja una sola apertura', async () => {
  const dropdown = await mount();
  FADE(dropdown);
  await opened(dropdown);
  const gone = count(dropdown, 'iron-overlay-closed');
  dropdown.close();
  await until(() => content(dropdown).getAnimations().length === 1, 'cerrando');
  await opened(dropdown);
  await wait(200);
  equal(gone(), 0, 'no llegó a cerrarse');
  equal(getComputedStyle(dropdown).display !== 'none', true, 'visible');
  dropdown.noAnimations = true;
  await closed(dropdown);
});

test('no-animations abre sin animar', async () => {
  const dropdown = await mount('no-animations');
  FADE(dropdown, 5000);
  await opened(dropdown);
  equal(content(dropdown).getAnimations().length, 0, 'sin animaciones');
  await closed(dropdown);
});

test('deshabilitado no llega a abrirse', async () => {
  const dropdown = await mount('disabled');
  const states: boolean[] = [];
  dropdown.addEventListener('opened-changed', (event) => states.push((event as CustomEvent).detail.value));
  dropdown.open();
  await until(() => states.length === 2, 'avisos');
  equal(states.join(), 'true,false', 'orden');
  equal(dropdown.opened, false, 'cerrado');
  equal(dropdown.getAttribute('aria-disabled'), 'true', 'aria');
});

test('bloquea el desplazamiento salvo que se permita o se pida otra cosa', async () => {
  const dropdown = await mount();
  equal(dropdown.scrollAction, 'lock', 'por omisión');
  dropdown.allowOutsideScroll = true;
  equal(dropdown.scrollAction, 'refit', 'permitido');
  dropdown.allowOutsideScroll = false;
  equal(dropdown.scrollAction, 'lock', 'otra vez');
  const other = await mount('scroll-action="cancel" allow-outside-scroll');
  equal(other.scrollAction, 'cancel', 'atributo propio');
});

test('un clic fuera lo cancela y Escape también', async () => {
  const dropdown = await mount();
  await opened(dropdown);
  await closed(dropdown, () => document.body.click());
  equal(dropdown.canceled, true, 'cancelado');
  await opened(dropdown);
  await closed(dropdown, () => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
});

test('el contenido puede llegar por un slot reenviado', async () => {
  fixture.innerHTML = '<div id="host"><p slot="x">Reenviado</p></div>';
  const host = fixture.querySelector('#host')!;
  host.attachShadow({ mode: 'open' }).innerHTML =
    '<iron-dropdown><slot name="x" slot="dropdown-content"></slot></iron-dropdown>';
  const dropdown = host.shadowRoot!.querySelector('iron-dropdown') as IronDropdown;
  await settle(dropdown);
  equal(dropdown.containedElement?.textContent, 'Reenviado', 'contenido');
});

test('abierto, si aquello de lo que cuelga cambia de alto, lo sigue', async () => {
  const dropdown = await mount('no-overlap');
  await opened(dropdown);
  const anchor = document.getElementById('anchor')!;
  near(content(dropdown).getBoundingClientRect().top, 230, 'debajo');
  anchor.style.height = '50px';
  await until(() => Math.abs(content(dropdown).getBoundingClientRect().top - 250) < 1.5, 'baja con él');
  anchor.style.height = '30px';
  await until(() => Math.abs(content(dropdown).getBoundingClientRect().top - 230) < 1.5, 'y sube');
  await closed(dropdown);
});

run();
