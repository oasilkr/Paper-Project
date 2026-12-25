import '../paper-dropdown-menu-light.js';
import '../../paper-item/paper-item.js';
import '../../paper-listbox/paper-listbox.js';
import type { PaperListbox } from '../../paper-listbox/paper-listbox.js';
import type { PaperMenuButton } from '../../paper-menu-button/paper-menu-button.js';
import type { PaperDropdownMenu } from '../paper-dropdown-menu.js';
import type { PaperDropdownMenuLight } from '../paper-dropdown-menu-light.js';
import { count, equal, fixture, key, mountElement, pointerDown, pointerUp, run, settle, test, until, wait } from '../../test-support/harness.js';

const ITEMS = '<paper-item>Uno</paper-item><paper-item>Dos</paper-item><paper-item label="Tercera">Tres</paper-item>';
const markup = (tag: string, attributes: string, listbox: string) =>
  `<${tag} label="Número" no-animations ${attributes}><paper-listbox slot="dropdown-content" ${listbox}>${ITEMS}</paper-listbox></${tag}>`;
const list = (menu: HTMLElement) => menu.querySelector('paper-listbox') as PaperListbox;
const item = (menu: HTMLElement, index: number) => menu.querySelectorAll<HTMLElement>('paper-item')[index]!;
const button = (menu: HTMLElement) => menu.shadowRoot!.querySelector('paper-menu-button') as PaperMenuButton;
const ready = async (menu: PaperDropdownMenu | PaperDropdownMenuLight) => {
  await settle(menu);
  await settle(list(menu));
  await settle(button(menu));
  await settle(button(menu).shadowRoot!.querySelector('iron-dropdown')!);
};
const opened = async (menu: HTMLElement, action: () => void) => {
  const done = count(menu, 'iron-overlay-opened');
  action();
  await until(() => done() === 1, 'abierto');
};
const closed = async (menu: HTMLElement, action: () => void) => {
  const done = count(menu, 'iron-overlay-closed');
  action();
  await until(() => done() === 1, 'cerrado');
};
const escape = (target: Element) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true, cancelable: true }));

const mount = async (attributes = '', listbox = '') => {
  const menu = await mountElement<PaperDropdownMenuLight>(
    'paper-dropdown-menu-light',
    markup('paper-dropdown-menu-light', attributes, listbox),
  );
  await ready(menu);
  return menu;
};
const part = (menu: HTMLElement, selector: string) => menu.shadowRoot!.querySelector<HTMLElement>(selector)!;
const trigger = (menu: HTMLElement) => part(menu, '.dropdown-trigger');
const text = (menu: HTMLElement) => part(menu, '#input').textContent;

test('mide 200 px y sin valor guarda el alto', async () => {
  const menu = await mount();
  equal(menu.getBoundingClientRect().width, 200, 'ancho');
  equal(text(menu), '\u00a0', 'espacio');
  equal(menu.hasContent, false, 'sin contenido');
  equal(part(menu, 'label').className, '', 'etiqueta abajo');
});

test('muestra la selección y sube la etiqueta', async () => {
  const menu = await mount('', 'selected="1"');
  await until(() => menu.value === 'Dos', 'valor');
  await settle(menu);
  equal(text(menu), 'Dos', 'texto');
  equal(part(menu, 'label').className, 'label-is-floating', 'flotante');
});

test('placeholder: sin valor se ve en su sitio, más claro, con el rótulo arriba', async () => {
  const menu = await mount('placeholder="Elija una"');
  equal(text(menu), 'Elija una', 'el texto');
  equal(part(menu, 'label').className, 'label-is-floating', 'el rótulo, arriba');
  equal(menu.value, '', 'no es un valor');
  const faint = getComputedStyle(part(menu, '#input')).color;
  list(menu).selected = 0;
  await until(() => text(menu) === 'Uno', 'al elegir, lo elegido');
  equal(getComputedStyle(part(menu, '#input')).color === faint, false, 'y con su color');
});

test('always-float-label y no-label-float', async () => {
  const menu = await mount('always-float-label');
  equal(part(menu, 'label').className, 'label-is-floating', 'siempre');
  const other = await mount('no-label-float', 'selected="0"');
  await until(() => other.value === 'Uno', 'valor');
  await settle(other);
  equal(part(other, 'label').className, 'label-is-hidden', 'oculta');
});

test('el disparador se anuncia como el de paper-dropdown-menu: su rótulo, su valor y si está abierto', async () => {
  const menu = await mount('error-message="Elige uno"', 'selected="0"');
  equal(trigger(menu).getAttribute('role'), 'combobox', 'papel: un botón no diría que es obligatorio');
  const spoken = [...trigger(menu).children].filter((child) => child.getAttribute('aria-hidden') !== 'true').map((child) => child.textContent!.trim()).join('');
  equal(spoken, 'Uno', 'su valor es solo lo elegido');
  equal(menu.shadowRoot!.getElementById(trigger(menu).getAttribute('aria-labelledby')!)?.textContent, 'Número', 'nombre');
  equal(trigger(menu).hasAttribute('aria-describedby'), false, 'sin error');
  menu.invalid = true;
  await settle(menu);
  equal(menu.shadowRoot!.getElementById(trigger(menu).getAttribute('aria-describedby')!)?.textContent, 'Elige uno', 'con error');
  equal(trigger(menu).getAttribute('tabindex'), '0', 'tabindex');
  equal(trigger(menu).getAttribute('aria-haspopup'), 'listbox', 'popup');
  await opened(menu, () => trigger(menu).click());
  equal(trigger(menu).getAttribute('aria-expanded'), 'true', 'abierto');
  await closed(menu, () => item(menu, 1).click());
  equal(trigger(menu).getAttribute('aria-expanded'), 'false', 'cerrado');
  equal(menu.value, 'Dos', 'elegido');
});

test('teclado: abre, cierra y devuelve el foco', async () => {
  const menu = await mount();
  menu.focus();
  equal(menu.shadowRoot!.activeElement, trigger(menu), 'foco');
  await opened(menu, () => key(trigger(menu), 'keydown', 'ArrowDown'));
  await closed(menu, () => escape(document.activeElement!));
  equal(menu.shadowRoot!.activeElement, trigger(menu), 'devuelto');
});

test('la onda sale del disparador, no del menú', async () => {
  const menu = await mount();
  await opened(menu, () => menu.open());
  pointerDown(item(menu, 0));
  pointerUp();
  const before = menu.hasRipple() ? menu.getRipple().ripples.length : 0;
  equal(before, 0, 'sin onda desde el menú');
  await closed(menu, () => menu.close());
  // Como un puntero real, el evento cruza el shadow root.
  trigger(menu).dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true, composed: true }));
  equal(menu.getRipple().ripples.length, 1, 'onda del disparador');
  pointerUp();
});

test('deshabilitado sale del tabulador y no abre', async () => {
  const menu = await mount('disabled');
  equal(trigger(menu).getAttribute('tabindex'), '-1', 'tabindex');
  equal(trigger(menu).getAttribute('aria-disabled'), 'true', 'aria');
  menu.open();
  equal(menu.opened, false, 'cerrado');
  menu.disabled = false;
  await settle(menu);
  await wait(30);
  equal(trigger(menu).getAttribute('tabindex'), '0', 'vuelve');
});

test('required sin valor: validate marca el error', async () => {
  const menu = await mount('required error-message="Elige uno"');
  equal(getComputedStyle(part(menu, '.error')).visibility, 'hidden', 'oculto');
  equal(menu.validate(), false, 'no válido');
  equal(getComputedStyle(part(menu, '.error')).visibility, 'visible', 'visible');
  equal(part(menu, '.error').textContent, 'Elige uno', 'texto');
});

test('formulario: envía el valor elegido', async () => {
  fixture.innerHTML = `<form>${markup('paper-dropdown-menu-light', 'name="n"', 'selected="2"')}</form>`;
  const form = fixture.querySelector('form')!;
  const menu = form.querySelector('paper-dropdown-menu-light') as PaperDropdownMenuLight;
  await ready(menu);
  await until(() => menu.value === 'Tercera', 'valor');
  equal(new FormData(form).get('n'), 'Tercera', 'enviado');
});

test('el error abre su sitio y lo devuelve; el campo no se mueve', async () => {
  const menu = await mount('error-message="Falta"');
  const plain = menu.offsetHeight;
  const line = () => Math.round(part(menu, 'iron-icon').getBoundingClientRect().top - menu.getBoundingClientRect().top);
  const before = line();
  menu.invalid = true;
  await until(() => menu.offsetHeight === plain + 20, 'crece un renglón');
  equal(line(), before, 'la flecha');
  equal(trigger(menu).getAttribute('aria-describedby'), 'error', 'lo describe');
  equal(part(menu, '#error').getBoundingClientRect().bottom <= menu.getBoundingClientRect().bottom, true, 'dentro de su caja');
  menu.invalid = false;
  await until(() => menu.offsetHeight === plain, 'vuelve a su alto');
});

run();
