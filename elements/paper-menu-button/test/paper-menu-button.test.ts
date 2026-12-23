import type { PaperMenuButton } from '../paper-menu-button.js';
import '../paper-menu-button.js';
import '../../paper-button/paper-button.js';
import '../../paper-item/paper-item.js';
import '../../paper-listbox/paper-listbox.js';
import type { IronDropdown } from '../../iron-dropdown/iron-dropdown.js';
import type { PaperListbox } from '../../paper-listbox/paper-listbox.js';
import { count, equal, fixture, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

const mount = async (attributes = 'no-animations', listbox = '') => {
  const menu = await mountElement<PaperMenuButton>(
    'paper-menu-button',
    `<paper-menu-button ${attributes} style="position:fixed;left:100px;top:100px">
       <paper-button slot="dropdown-trigger">Menú</paper-button>
       <paper-listbox slot="dropdown-content" ${listbox}>
         <paper-item>Uno</paper-item><paper-item>Dos</paper-item><paper-item>Tres</paper-item>
       </paper-listbox>
     </paper-menu-button>`,
  );
  await settle(list(menu));
  await settle(dropdown(menu));
  return menu;
};
const trigger = (menu: PaperMenuButton) => menu.querySelector<HTMLElement>('paper-button')!;
const list = (menu: PaperMenuButton) => menu.querySelector('paper-listbox') as PaperListbox;
const item = (menu: PaperMenuButton, index: number) => menu.querySelectorAll<HTMLElement>('paper-item')[index]!;
const dropdown = (menu: PaperMenuButton) => menu.shadowRoot!.querySelector('iron-dropdown') as IronDropdown;
const panel = (menu: PaperMenuButton) => menu.shadowRoot!.querySelector<HTMLElement>('.dropdown-content')!;
const opened = async (menu: PaperMenuButton, action: () => void = () => trigger(menu).click()) => {
  const done = count(menu, 'iron-overlay-opened');
  action();
  await until(() => done() === 1, 'abierto');
};
const closed = async (menu: PaperMenuButton, action: () => void) => {
  const done = count(menu, 'iron-overlay-closed');
  action();
  await until(() => done() === 1, 'cerrado');
};
const escape = () => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

test('el disparador abre el menú y le da el foco', async () => {
  const menu = await mount();
  await opened(menu);
  equal(menu.opened, true, 'abierto');
  equal(list(menu).contains(document.activeElement), true, 'foco en la lista');
  await closed(menu, escape);
});

test('el disparador lleva aria-haspopup y aria-expanded', async () => {
  const menu = await mount();
  equal(menu.getAttribute('role'), 'group', 'papel');
  equal(trigger(menu).getAttribute('aria-haspopup'), 'true', 'popup');
  equal(trigger(menu).getAttribute('aria-expanded'), 'false', 'cerrado');
  await opened(menu);
  equal(trigger(menu).getAttribute('aria-expanded'), 'true', 'abierto');
  await closed(menu, escape);
  equal(trigger(menu).getAttribute('aria-expanded'), 'false', 'otra vez');
});

test('el menú se llama como el disparador, salvo que traiga su nombre', async () => {
  const names = (menu: PaperMenuButton) => (list(menu) as Element & { ariaLabelledByElements?: readonly Element[] | null }).ariaLabelledByElements ?? [];
  const menu = await mount();
  await opened(menu);
  equal(names(menu)[0], trigger(menu), 'como el disparador');
  await closed(menu, escape);
  const own = await mount('no-animations', 'aria-label="Colores"');
  await opened(own);
  equal(names(own).length, 0, 'el suyo');
  await closed(own, escape);
  const box = await mountElement<PaperMenuButton>('paper-menu-button', '<paper-menu-button no-animations><paper-button slot="dropdown-trigger">M</paper-button><div slot="dropdown-content" tabindex="-1">x</div></paper-menu-button>');
  await opened(box);
  equal(box.querySelector('div')!.hasAttribute('aria-labelledby'), false, 'una caja sin papel no lleva nombre');
  await closed(box, escape);
});

test('otro clic en el disparador lo cierra sin cancelarlo', async () => {
  const menu = await mount();
  await opened(menu);
  const canceled = count(menu, 'iron-overlay-canceled');
  await closed(menu, () => trigger(menu).click());
  equal(menu.opened, false, 'cerrado');
  equal(canceled(), 1, 'se intentó cancelar');
  equal(dropdown(menu).canceled, false, 'se evitó');
});

test('un clic fuera lo cierra', async () => {
  const menu = await mount();
  await opened(menu);
  await closed(menu, () => document.body.click());
  equal(menu.opened, false, 'cerrado');
});

test('Escape lo cierra y devuelve el foco al disparador', async () => {
  const menu = await mount();
  trigger(menu).focus();
  await opened(menu);
  await closed(menu, escape);
  equal(document.activeElement, trigger(menu), 'foco');
});

test('elegir cierra el menú', async () => {
  const menu = await mount();
  await opened(menu);
  await closed(menu, () => item(menu, 1).click());
  equal(String(list(menu).selected), '1', 'elegido');
});

test('ignore-select lo deja abierto', async () => {
  const menu = await mount('no-animations ignore-select');
  await opened(menu);
  item(menu, 1).click();
  await wait(60);
  equal(menu.opened, true, 'abierto');
  await closed(menu, escape);
});

test('close-on-activate cierra al pulsar lo ya elegido', async () => {
  const menu = await mount('no-animations', 'selected="1"');
  await opened(menu);
  item(menu, 1).click();
  await wait(60);
  equal(menu.opened, true, 'sin el atributo sigue abierto');
  menu.closeOnActivate = true;
  await closed(menu, () => item(menu, 1).click());
});

test('deshabilitado no abre; deshabilitar lo cierra', async () => {
  const menu = await mount('no-animations disabled');
  menu.open();
  trigger(menu).click();
  equal(menu.opened, false, 'cerrado');
  menu.disabled = false;
  await settle(menu);
  await opened(menu);
  await closed(menu, () => (menu.disabled = true));
  equal(menu.getAttribute('aria-disabled'), 'true', 'aria');
});

test('avisa de apertura y cierre una vez, y opened-changed no sale del elemento', async () => {
  const menu = await mount();
  const open = count(menu, 'paper-dropdown-open');
  const close = count(menu, 'paper-dropdown-close');
  const own = count(menu, 'opened-changed');
  const outer = count(fixture, 'opened-changed');
  await opened(menu);
  await closed(menu, () => menu.close());
  equal(open(), 1, 'apertura');
  equal(close(), 1, 'cierre');
  equal(own(), 2, 'propios');
  equal(outer(), 0, 'no burbujea');
});

test('se coloca respecto del elemento y respeta vertical-offset="0"', async () => {
  const menu = await mount();
  await opened(menu);
  const base = panel(menu).getBoundingClientRect().top;
  const left = panel(menu).getBoundingClientRect().left;
  equal(Math.round(left), 100, 'izquierda');
  await closed(menu, () => menu.close());
  menu.verticalOffset = 40;
  await settle(menu);
  await settle(dropdown(menu));
  await opened(menu, () => menu.open());
  equal(Math.round(panel(menu).getBoundingClientRect().top - base), 40, 'desplazado');
  await closed(menu, () => menu.close());
  menu.verticalOffset = 0;
  await settle(menu);
  await settle(dropdown(menu));
  await opened(menu, () => menu.open());
  equal(Math.round(panel(menu).getBoundingClientRect().top), Math.round(base), 'cero');
  await closed(menu, () => menu.close());
});

test('si su contenido cambia de tamaño con el menú abierto, el desplegable se ajusta solo', async () => {
  for (const attributes of ['no-animations', '']) {
    const menu = await mountElement<PaperMenuButton>(
      'paper-menu-button',
      `<paper-menu-button ${attributes} vertical-align="bottom" style="position:fixed;left:100px;top:300px">
         <paper-button slot="dropdown-trigger">Avisos</paper-button>
         <div slot="dropdown-content" style="width:200px"><p style="margin:0;height:60px">Uno</p></div>
       </paper-menu-button>`,
    );
    await settle(dropdown(menu));
    const content = menu.querySelector<HTMLElement>('div')!;
    const add = () => content.insertAdjacentHTML('beforeend', '<p style="margin:0;height:60px">Otro</p>');
    const size = () => `${panel(menu).clientHeight} de ${panel(menu).scrollHeight}`;
    const bottom = () => Math.round(panel(menu).getBoundingClientRect().bottom);

    // Lo que llega mientras se abre también cuenta.
    await opened(menu, () => {
      menu.open();
      requestAnimationFrame(() => requestAnimationFrame(add));
    });
    await until(() => size() === '120 de 120', `lo que llega al abrirse cabe (${attributes})`);
    const edge = bottom();
    add();
    await until(() => size() === '180 de 180', `crece con el contenido (${attributes})`);
    equal(bottom(), edge, `y sigue alineado abajo (${attributes})`);
    content.lastElementChild!.remove();
    content.lastElementChild!.remove();
    await until(() => size() === '60 de 60' && bottom() === edge, `encoge con él, alineado abajo (${attributes})`);
    await closed(menu, () => menu.close());
  }
});

test('abre y cierra con las animaciones de neon-animation', async () => {
  const menu = await mount('');
  const done = count(menu, 'iron-overlay-opened');
  trigger(menu).click();
  await until(() => panel(menu).getAnimations().length === 3, 'tres al abrir');
  equal(done(), 0, 'aún no');
  await until(() => done() === 1, 'abierto');
  equal(panel(menu).getAnimations().length, 0, 'sin restos');
  const gone = count(menu, 'iron-overlay-closed');
  menu.close();
  await until(() => panel(menu).getAnimations().length === 3, 'tres al cerrar');
  await until(() => gone() === 1, 'cerrado');
});

test('animation elige el efecto sin importar nada, y none lo quita', async () => {
  const menu = await mount('animation="scale" horizontal-align="right"');
  const running = () => panel(menu).getAnimations();
  const open = async (check: () => Promise<void> | void) => {
    const done = count(menu, 'iron-overlay-opened');
    trigger(menu).click();
    await check();
    await until(() => done() === 1, 'abierto');
    await closed(menu, escape);
  };
  await open(async () => {
    await until(() => running().length === 1, 'animando');
    const frames = (running()[0]!.effect as KeyframeEffect).getKeyframes();
    equal(frames[0]!.transform, 'scale(0)', 'efecto');
    equal(panel(menu).style.transformOrigin.startsWith('100%'), true, 'desde la esquina alineada');
  });
  menu.animation = 'slide-down';
  await settle(menu);
  await settle(dropdown(menu));
  await open(() => until(() => running().length === 2, 'deslizar y fundir'));
  menu.animation = 'none';
  await settle(menu);
  await settle(dropdown(menu));
  await open(() => equal(running().length, 0, 'nada en marcha'));
});

run();
