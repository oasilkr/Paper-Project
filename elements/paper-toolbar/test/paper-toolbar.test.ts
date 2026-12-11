import type { PaperToolbar } from '../paper-toolbar.js';
import '../paper-toolbar.js';
import '../../paper-icon-button/paper-icon-button.js';
import '../../paper-progress/paper-progress.js';
import '../../iron-icons/iron-icons.js';
import '../../paper-checkbox/paper-checkbox.js';
import '../../paper-dropdown-menu/paper-dropdown-menu-multi.js';
import '../../paper-input/paper-input.js';
import '../../paper-item/paper-item.js';
import '../../paper-listbox/paper-listbox.js';
import '../../paper-radio-button/paper-radio-button.js';
import '../../paper-toggle-button/paper-toggle-button.js';
import { count, equal, fixture, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

const button = (icon: string, slot = 'top', extra = '') => `<paper-icon-button slot="${slot}" icon="${icon}" ${extra}></paper-icon-button>`;
const title = (text = 'Título', slot = 'top') => `<span slot="${slot}" class="title">${text}</span>`;

const mount = async (content = title(), attributes = '', style = 'width:700px') => {
  const element = await mountElement<PaperToolbar>('paper-toolbar', `<paper-toolbar ${attributes} style="${style}">${content}</paper-toolbar>`);
  await until(() => [...element.querySelectorAll('.title')].every((one) => element.hasAttribute('aria-labelledby') && !!one), 'lista');
  return element;
};
const bar = (toolbar: PaperToolbar, name: 'top' | 'middle' | 'bottom') => toolbar.shadowRoot!.getElementById(`${name}Bar`)!;
const box = (toolbar: PaperToolbar, element: Element) => {
  const a = element.getBoundingClientRect();
  const b = toolbar.getBoundingClientRect();
  return { left: Math.round(a.left - b.left), top: Math.round(a.top - b.top), width: Math.round(a.width), right: Math.round(b.right - a.right), bottom: Math.round(b.bottom - a.bottom) };
};
const height = (toolbar: PaperToolbar) => toolbar.getBoundingClientRect().height;
const small = () => matchMedia('(max-width: 600px)').matches;
const one = () => (small() ? 56 : 64);

test('papel, colores y altura por omisión', async () => {
  const toolbar = await mount();
  equal(toolbar.getAttribute('role'), 'toolbar', 'papel');
  equal(getComputedStyle(toolbar).backgroundColor, 'rgb(63, 81, 181)', 'índigo');
  equal(getComputedStyle(toolbar).color, 'rgb(255, 255, 255)', 'blanco');
  equal(height(toolbar), one(), 'alto');
});

test('colores y alturas con variables', async () => {
  const toolbar = await mount(title(), '', 'width:700px;--paper-toolbar-background:rgb(1,2,3);--paper-toolbar-color:rgb(4,5,6);--paper-toolbar-height:80px;--paper-toolbar-sm-height:80px');
  equal(getComputedStyle(toolbar).backgroundColor, 'rgb(1, 2, 3)', 'fondo');
  equal(getComputedStyle(toolbar).color, 'rgb(4, 5, 6)', 'texto');
  equal(height(toolbar), 80, 'alto');
  equal(bar(toolbar, 'top').getBoundingClientRect().height, 80, 'barra');
});

test('medium-tall y tall doblan y triplican la altura y colocan las tres barras', async () => {
  const toolbar = await mount(title('A') + title('B', 'middle') + title('C', 'bottom'), 'class="tall"');
  equal(height(toolbar), one() * 3, 'tall');
  equal([...toolbar.querySelectorAll('.title')].map((element) => Math.floor(box(toolbar, element).top / one())).join(), '0,1,2', 'filas');
  toolbar.className = 'medium-tall';
  equal(height(toolbar), one() * 2, 'medium-tall');
  equal(bar(toolbar, 'middle').getBoundingClientRect().top, bar(toolbar, 'bottom').getBoundingClientRect().top, 'se solapan');
  toolbar.className = '';
  equal(bar(toolbar, 'middle').getBoundingClientRect().top, toolbar.getBoundingClientRect().top, 'sin clase, arriba');
});

test('animate anima el cambio de altura', async () => {
  const toolbar = await mount(title(), 'class="animate"');
  equal(getComputedStyle(toolbar).transitionProperty, 'height', 'propiedad');
  equal(getComputedStyle(toolbar).transitionDuration, '0.18s', 'duración');
});

test('el título queda alineado a 72 px sin botón y a 80 px tras el de menú', async () => {
  const plain = await mount();
  const text = plain.querySelector('.title')!;
  equal(box(plain, text).left, 72, 'sin botón');
  equal(getComputedStyle(text).fontSize, '20px', 'letra');
  const menu = await mount(button('menu') + title() + button('refresh'));
  await until(() => menu.querySelector('.title')!.hasAttribute('data-after-icon-button'), 'marcado');
  equal(box(menu, menu.querySelector('.title')!).left, 16 + 40 + 24, 'tras menú');
  equal(box(menu, menu.querySelector('[icon=refresh]')!).right, 16, 'acción a la derecha');
  const back = await mount(button('arrow-back') + title());
  equal(box(back, back.querySelector('.title')!).left, 56, 'tras otro botón');
  const prefixed = await mount(button('icons:menu') + title());
  equal(box(prefixed, prefixed.querySelector('.title')!).left, 80, 'icons:menu');
});

test('el margen sigue a los cambios', async () => {
  const toolbar = await mount(title());
  const text = toolbar.querySelector('.title')!;
  text.insertAdjacentHTML('beforebegin', button('menu'));
  await until(() => box(toolbar, text).left === 80, 'con botón');
  toolbar.querySelector('paper-icon-button')!.remove();
  await until(() => box(toolbar, text).left === 72, 'sin botón');
});

test('un título largo se recorta con puntos suspensivos y no empuja las acciones', async () => {
  const toolbar = await mount(button('menu') + title('Un título muy largo '.repeat(10)) + button('refresh'), '', 'width:300px');
  const text = toolbar.querySelector<HTMLElement>('.title')!;
  equal(getComputedStyle(text).textOverflow, 'ellipsis', 'puntos');
  equal(text.scrollWidth > text.clientWidth, true, 'recortado');
  equal(box(toolbar, toolbar.querySelector('[icon=refresh]')!).right, 16, 'acción');
});

test('justify, middle-justify y bottom-justify', async () => {
  const item = (slot: string) => `<span slot="${slot}">a</span><span slot="${slot}">b</span>`;
  const toolbar = await mountElement<PaperToolbar>('paper-toolbar', `<paper-toolbar class="tall" style="width:700px">${item('top')}${item('middle')}${item('bottom')}</paper-toolbar>`);
  const check = async (value: PaperToolbar['justify'], expected: string) => {
    toolbar.justify = toolbar.middleJustify = toolbar.bottomJustify = value;
    await settle(toolbar);
    for (const name of ['top', 'middle', 'bottom'] as const) equal(getComputedStyle(bar(toolbar, name)).justifyContent, expected, `${name} ${value}`);
  };
  await check('start', 'flex-start');
  await check('center', 'center');
  await check('end', 'flex-end');
  await check('around', 'space-around');
  await check('justified', 'space-between');
  await check('', 'normal');
});

test('fit ocupa el ancho al pie de su sección', async () => {
  const toolbar = await mount(
    title() + title('Abajo', 'middle') + '<paper-progress slot="middle" class="fit" value="60"></paper-progress>',
    'class="medium-tall"',
  );
  const progress = toolbar.querySelector('paper-progress')!;
  await settle(progress);
  const rect = box(toolbar, progress);
  equal([rect.left, rect.width, rect.bottom].join(), '0,700,0', 'colocado');
});

test('el puntero llega a los botones de cualquier barra y atraviesa el título', async () => {
  const toolbar = await mount(button('menu') + title() + button('add', 'bottom'), 'class="tall"');
  const at = (element: Element) => {
    const rect = element.getBoundingClientRect();
    return document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
  };
  for (const element of toolbar.querySelectorAll('paper-icon-button')) {
    await settle(element);
    equal(at(element), element, element.getAttribute('icon')!);
  }
  equal(at(toolbar.querySelector('.title')!), toolbar, 'título');
  const clicks = count(toolbar.querySelector('paper-icon-button')!, 'click');
  (at(toolbar.querySelector('paper-icon-button')!) as HTMLElement).click();
  equal(clicks(), 1, 'clic');
});

test('los títulos de las tres barras dan nombre a la barra', async () => {
  const toolbar = await mount(title('A') + '<span slot="middle" class="title" id="mio">B</span>' + title('C', 'bottom'));
  const ids = [...toolbar.querySelectorAll('.title')].map((element) => element.id);
  equal(ids[1], 'mio', 'respeta el id');
  equal(ids.every(Boolean) && new Set(ids).size === 3, true, 'ids distintos');
  equal(toolbar.getAttribute('aria-labelledby'), ids.join(' '), 'nombre');
});

test('el nombre sigue a los títulos y no pisa el que ya traiga', async () => {
  const toolbar = await mount();
  const text = toolbar.querySelector('.title')!;
  text.classList.remove('title');
  await until(() => !toolbar.hasAttribute('aria-labelledby'), 'quitado');
  text.classList.add('title');
  await until(() => toolbar.getAttribute('aria-labelledby') === text.id, 'de vuelta');
  const named = await mountElement<PaperToolbar>('paper-toolbar', `<paper-toolbar aria-label="Principal">${title()}</paper-toolbar>`);
  await settle(named);
  equal(named.hasAttribute('aria-labelledby'), false, 'respetado');
});

test('el contenido sin slot no se muestra', async () => {
  fixture.innerHTML = '<paper-toolbar><span>suelto</span></paper-toolbar>';
  const toolbar = fixture.querySelector('paper-toolbar')!;
  await settle(toolbar);
  equal(toolbar.querySelector('span')!.getBoundingClientRect().width, 0, 'oculto');
});

test('hasta 600 px de ancho de ventana cada barra mide 56 px', async () => {
  // La consulta de medios depende de la ventana: la demostración en un marco estrecho.
  fixture.innerHTML = '<iframe src="../demo/index.html" style="width:400px;height:300px;border:0"></iframe>';
  const frame = fixture.querySelector('iframe')!;
  const heights = () =>
    ['paper-toolbar:not([class])', 'paper-toolbar.medium-tall', 'paper-toolbar.tall']
      .map((selector) => frame.contentDocument?.querySelector(`${selector}:defined`)?.getBoundingClientRect().height)
      .join();
  await until(() => heights() === '56,112,168', 'estrecha');
  frame.style.width = '700px';
  await until(() => heights() === '64,128,192', 'ancha');
});

const ready = async (element: Element) => {
  for (let pass = 0; pass < 2; pass++) {
    for (const child of element.querySelectorAll('*')) if ('updateComplete' in child) await settle(child as PaperToolbar);
  }
};
const part = (element: Element, selector: string) => getComputedStyle(element.shadowRoot!.querySelector(selector)!);
const white = 'rgb(255, 255, 255)';
const indigo = 'rgb(63, 81, 181)';

test('los controles puestos en la barra toman su color de texto', async () => {
  const toolbar = await mount(
    '<paper-toggle-button slot="top" checked></paper-toggle-button><paper-checkbox slot="top" checked></paper-checkbox>' +
      '<paper-radio-button slot="top" checked></paper-radio-button><paper-progress slot="top" value="50"></paper-progress>' +
      '<div slot="top"><paper-checkbox id="wrapped" checked></paper-checkbox></div>',
  );
  await ready(toolbar);
  await wait(250);
  const at = (selector: string) => toolbar.querySelector(selector)!;
  equal(part(at('paper-toggle-button'), '.toggle-button').backgroundColor, white, 'botón del interruptor');
  equal(part(at('paper-checkbox'), '#checkbox').backgroundColor, white, 'casilla');
  equal(part(at('paper-checkbox'), '#checkmark').borderRightColor, indigo, 'marca');
  equal(part(at('paper-radio-button'), '#onRadio').backgroundColor, white, 'opción');
  equal(part(at('paper-progress'), '#primaryProgress').backgroundColor, 'rgb(255, 64, 129)', 'progreso en el acento');
  equal(part(at('#wrapped'), '#checkbox').backgroundColor, white, 'dentro de un envoltorio');
});

test('los controles siguen el color propio de la barra y una regla de la página les gana', async () => {
  fixture.innerHTML = `<style>#mine paper-checkbox { --paper-checkbox-checked-color: rgb(255, 0, 0); }</style>
    <paper-toolbar id="mine" style="width:700px;--paper-toolbar-color:rgb(1,2,3)"><paper-toggle-button slot="top" checked></paper-toggle-button><paper-checkbox slot="top" checked></paper-checkbox></paper-toolbar>`;
  await ready(fixture);
  await wait(250);
  equal(part(fixture.querySelector('paper-toggle-button')!, '.toggle-button').backgroundColor, 'rgb(1, 2, 3)', 'color de la barra');
  equal(part(fixture.querySelector('paper-checkbox')!, '#checkbox').backgroundColor, 'rgb(255, 0, 0)', 'regla propia');
});

test('un menú abierto desde la barra conserva sus colores', async () => {
  const toolbar = await mount(
    '<paper-dropdown-menu-multi slot="top" label="C" no-animations><paper-listbox slot="dropdown-content" selected-values="[0]"><paper-item>Uno</paper-item></paper-listbox></paper-dropdown-menu-multi>',
  );
  await ready(toolbar);
  const item = toolbar.querySelector('paper-item')!;
  await until(() => item.hasAttribute('checkbox'), 'casillas');
  await settle(item);
  await wait(250);
  equal(getComputedStyle(item).color, 'rgb(33, 33, 33)', 'texto de la opción');
  equal(part(item.shadowRoot!.querySelector('paper-checkbox')!, '#checkbox').backgroundColor, indigo, 'casilla de la opción');
});

test('los controles de la barra quedan separados y fit sigue de lado a lado', async () => {
  const toolbar = await mount(
    '<paper-checkbox slot="top">a</paper-checkbox><paper-checkbox slot="top">b</paper-checkbox><paper-input slot="top" label="c"></paper-input><paper-progress slot="top" class="fit"></paper-progress>',
  );
  await ready(toolbar);
  const [first, second] = toolbar.querySelectorAll('paper-checkbox');
  equal(Math.round(second!.getBoundingClientRect().left - first!.getBoundingClientRect().right), 16, 'separación');
  equal(getComputedStyle(toolbar.querySelector('paper-input')!).marginLeft, '8px', 'campo');
  equal(getComputedStyle(toolbar.querySelector('paper-progress')!).marginLeft, '0px', 'fit');
});

test('dir="rtl": el título, el botón de menú y las acciones se reflejan', async () => {
  const plain = await mount(title(), 'dir="rtl"');
  equal(box(plain, plain.querySelector('.title')!).right, 72, 'título a 72 px del borde de la derecha');
  const menu = await mount(button('menu') + title() + button('refresh'), 'dir="rtl"');
  await until(() => menu.querySelector('.title')!.hasAttribute('data-after-icon-button'), 'marcado');
  equal(box(menu, menu.querySelector('.title')!).right, 16 + 40 + 24, 'tras el menú, a su izquierda');
  equal(box(menu, menu.querySelector('[icon=refresh]')!).left, 16, 'acción a la izquierda');
  equal(box(menu, menu.querySelector('[icon=menu]')!).right, 16, 'menú a la derecha');
  const tall = await mount(title('Grande', 'bottom'), 'class="tall" dir="rtl"');
  equal(box(tall, bar(tall, 'bottom')).left + box(tall, bar(tall, 'bottom')).right, 0, 'las barras de abajo ocupan todo el ancho');
});

run();
