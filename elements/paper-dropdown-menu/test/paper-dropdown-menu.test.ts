import '../paper-dropdown-menu.js';
import type { PaperInput } from '../../paper-input/paper-input.js';
import '../../paper-item/paper-item.js';
import '../../paper-listbox/paper-listbox.js';
import type { PaperListbox } from '../../paper-listbox/paper-listbox.js';
import type { PaperMenuButton } from '../../paper-menu-button/paper-menu-button.js';
import type { PaperDropdownMenu } from '../paper-dropdown-menu.js';
import type { PaperDropdownMenuLight } from '../paper-dropdown-menu-light.js';
import { count, equal, fixture, key, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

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
  const menu = await mountElement<PaperDropdownMenu>('paper-dropdown-menu', markup('paper-dropdown-menu', attributes, listbox));
  await ready(menu);
  await settle(field(menu));
  return menu;
};
const field = (menu: HTMLElement) => menu.shadowRoot!.querySelector('paper-input') as PaperInput;
const input = (menu: HTMLElement) => field(menu).nativeInput!;

test('muestra la selección previa', async () => {
  const menu = await mount('', 'selected="1"');
  await until(() => menu.value === 'Dos', 'valor');
  await settle(menu);
  await settle(field(menu));
  equal(menu.selectedItemLabel, 'Dos', 'etiqueta');
  equal(menu.selectedItem, item(menu, 1), 'elemento');
  equal(input(menu).value, 'Dos', 'campo');
});

test('elegir fija el valor, avisa y cierra', async () => {
  const menu = await mount();
  const values = count(menu, 'value-changed');
  const items = count(menu, 'selected-item-changed');
  await opened(menu, () => input(menu).click());
  await closed(menu, () => item(menu, 0).click());
  equal(menu.value, 'Uno', 'valor');
  equal(values(), 1, 'value-changed');
  equal(items(), 1, 'selected-item-changed');
  equal(menu.opened, false, 'cerrado');
});

test('el atributo label del elemento manda y deseleccionar vacía', async () => {
  const menu = await mount();
  list(menu).selected = 2;
  await until(() => menu.value === 'Tercera', 'etiqueta');
  list(menu).selected = undefined;
  await until(() => menu.value === '', 'vacío');
  equal(menu.selectedItem, null, 'sin elemento');
});

test('pulsar lo ya elegido también cierra', async () => {
  const menu = await mount('', 'selected="0"');
  await opened(menu, () => menu.open());
  await closed(menu, () => item(menu, 0).click());
});

test('el campo es un botón con lista y anuncia si está abierto', async () => {
  const menu = await mount();
  equal(input(menu).getAttribute('role'), 'button', 'papel');
  equal(input(menu).getAttribute('aria-haspopup'), 'listbox', 'popup');
  equal(input(menu).readOnly, true, 'solo lectura');
  equal(input(menu).getAttribute('aria-expanded'), 'false', 'cerrado');
  await opened(menu, () => menu.open());
  equal(input(menu).getAttribute('aria-expanded'), 'true', 'abierto');
  await closed(menu, () => menu.close());
  equal(menu.hasAttribute('role') || menu.hasAttribute('tabindex'), false, 'sin papel en el host');
});

test('focus() enfoca el campo', async () => {
  const menu = await mount();
  menu.focus();
  equal(document.activeElement, menu, 'host');
  equal(field(menu).shadowRoot!.activeElement, input(menu), 'campo');
  equal(menu.focused, true, 'focused');
});

test('flechas, Enter y Espacio abren; Escape cierra y devuelve el foco', async () => {
  const menu = await mount();
  menu.focus();
  for (const value of ['ArrowDown', 'ArrowUp', 'Enter']) {
    await opened(menu, () => key(input(menu), 'keydown', value));
    await closed(menu, () => escape(document.activeElement!));
    equal(document.activeElement, menu, `foco tras ${value}`);
  }
  key(input(menu), 'keydown', ' ');
  equal(menu.opened, false, 'espera a soltar');
  await opened(menu, () => key(input(menu), 'keyup', ' '));
  await closed(menu, () => escape(document.activeElement!));
});

test('Enter sobre un elemento lo elige sin reabrir', async () => {
  const menu = await mount();
  await opened(menu, () => menu.open());
  await closed(menu, () => key(item(menu, 1), 'keydown', 'Enter'));
  await wait(60);
  equal(menu.value, 'Dos', 'elegido');
  equal(menu.opened, false, 'cerrado');
});

test('click() sobre el propio elemento lo abre', async () => {
  const menu = await mount();
  await opened(menu, () => menu.click());
  await closed(menu, () => menu.close());
});

test('desplazamiento vertical: 8, -4 sin etiqueta flotante y el propio aunque sea 0', async () => {
  const menu = await mount();
  equal(button(menu).verticalOffset, 8, 'normal');
  menu.noLabelFloat = true;
  await settle(menu);
  equal(button(menu).verticalOffset, -4, 'sin flotar');
  menu.verticalOffset = 0;
  await settle(menu);
  equal(button(menu).verticalOffset, 0, 'cero');
  equal(button(menu).horizontalAlign, 'right', 'derecha');
});

test('deshabilitado no abre, también desde un fieldset', async () => {
  const menu = await mount('disabled');
  menu.open();
  menu.click();
  equal(menu.opened, false, 'cerrado');
  equal(input(menu).disabled, true, 'campo');
  fixture.innerHTML = `<form><fieldset disabled>${markup('paper-dropdown-menu', '', '')}</fieldset></form>`;
  const inside = fixture.querySelector('paper-dropdown-menu') as PaperDropdownMenu;
  await ready(inside);
  await wait(30);
  inside.open();
  equal(inside.opened, false, 'fieldset');
});

test('formulario: envía el valor, exige selección y reset vuelve al principio', async () => {
  fixture.innerHTML = `<form>${markup('paper-dropdown-menu', 'name="n" required error-message="Elige uno"', '')}</form>`;
  const form = fixture.querySelector('form')!;
  const menu = form.querySelector('paper-dropdown-menu') as PaperDropdownMenu;
  await ready(menu);
  await settle(field(menu));
  equal(menu.validate(), false, 'vacío');
  equal(menu.invalid, true, 'marcado');
  await settle(menu);
  await settle(field(menu));
  equal(field(menu).invalid, true, 'en el campo');
  list(menu).selected = 1;
  await until(() => menu.value === 'Dos', 'elegido');
  equal(new FormData(form).get('n'), 'Dos', 'enviado');
  equal(menu.validate(), true, 'válido');
  form.reset();
  await until(() => menu.value === '', 'restaurado');
});

test('asignar value no cambia la selección', async () => {
  const menu = await mount('', 'selected="0"');
  await until(() => menu.value === 'Uno', 'inicial');
  menu.value = 'Otro';
  await settle(menu);
  await settle(field(menu));
  equal(input(menu).value, 'Otro', 'campo');
  equal(menu.selectedItemLabel, 'Uno', 'etiqueta');
});

test('lleva la flecha y la onda sobre el campo', async () => {
  const menu = await mount();
  const icon = menu.shadowRoot!.querySelector('iron-icon')!;
  await until(() => Boolean(icon.shadowRoot!.querySelector('path')), 'icono');
  equal(menu.getRipple().parentElement!.className, 'dropdown-trigger', 'onda');
  equal(menu.shadowRoot!.querySelectorAll('paper-ripple').length, 1, 'una sola');
});

run();
