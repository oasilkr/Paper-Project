import '../paper-dropdown-menu-multi.js';
import type { PaperDropdownMenuMulti } from '../paper-dropdown-menu-multi.js';
import type { PaperInput } from '../../paper-input/paper-input.js';
import '../../paper-item/paper-item.js';
import { PaperListbox } from '../../paper-listbox/paper-listbox.js';
import type { PaperMenuButton } from '../../paper-menu-button/paper-menu-button.js';
import { count, equal, fixture, key, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

const ITEMS = ['Blanco', 'Rojo', 'Azul', 'Verde'].map((name) => `<paper-item>${name}</paper-item>`).join('');
const markup = (attributes = '', listbox = '', items = ITEMS) =>
  `<paper-dropdown-menu-multi label="Colores" no-animations ${attributes}><paper-listbox slot="dropdown-content" ${listbox}>${items}</paper-listbox></paper-dropdown-menu-multi>`;

const list = (menu: HTMLElement) => menu.querySelector('paper-listbox') as PaperListbox;
const rows = (menu: HTMLElement) => [...menu.querySelectorAll('paper-item')];
const row = (menu: HTMLElement, index: number) => rows(menu)[index]!;
const button = (menu: HTMLElement) => menu.shadowRoot!.querySelector('paper-menu-button') as PaperMenuButton;
const field = (menu: HTMLElement) => menu.shadowRoot!.querySelector('paper-input') as PaperInput;
const input = (menu: HTMLElement) => field(menu).nativeInput!;
const container = (menu: HTMLElement) => field(menu).shadowRoot!.querySelector('paper-input-container')!;
const inner = (menu: HTMLElement, selector: string) => container(menu).shadowRoot!.querySelector<HTMLElement>(selector);
const check = (item: HTMLElement) => item.shadowRoot!.querySelector<HTMLElement>('[part="checkbox"]');

const ready = async (menu: PaperDropdownMenuMulti) => {
  await settle(menu);
  await settle(button(menu));
  await settle(button(menu).shadowRoot!.querySelector('iron-dropdown')!);
  await settle(field(menu));
  await settle(container(menu));
  for (const item of rows(menu)) await settle(item);
};
const mount = async (attributes = '', listbox = '', items = ITEMS) => {
  const menu = await mountElement<PaperDropdownMenuMulti>('paper-dropdown-menu-multi', markup(attributes, listbox, items));
  await ready(menu);
  return menu;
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

test('pone multi en la lista y casilla en cada fila', async () => {
  const menu = await mount();
  equal(list(menu).multi, true, 'multi');
  equal(list(menu).getAttribute('aria-multiselectable'), 'true', 'aria');
  equal(rows(menu).every((item) => item.hasAttribute('checkbox') && check(item) !== null), true, 'casillas');
  equal(row(menu, 0).getAttribute('aria-selected'), 'false', 'sin elegir');
});

test('muestra la selección inicial en el orden de la lista', async () => {
  const menu = await mount('', 'selected-values="[2,0]"');
  await until(() => menu.value === 'Blanco, Azul', 'valor');
  equal(menu.selectedItems.length, 2, 'elementos');
  equal(menu.selectedItems[0], row(menu, 0), 'primero');
  equal(menu.selectedItem, row(menu, 0), 'selectedItem');
  equal(menu.selectedItemLabels.join('|'), 'Blanco|Azul', 'textos');
  equal(menu.selectedItemLabel, 'Blanco, Azul', 'texto');
  await settle(menu);
  await settle(field(menu));
  equal(input(menu).value, 'Blanco, Azul', 'campo');
});

test('cada clic marca o desmarca, emite un change y el menú sigue abierto', async () => {
  const menu = await mount();
  const changes = count(menu, 'change');
  const values = count(menu, 'value-changed');
  await opened(menu, () => input(menu).click());
  const closes = count(menu, 'iron-overlay-closed');
  row(menu, 3).click();
  row(menu, 1).click();
  equal(menu.value, 'Rojo, Verde', 'dos');
  row(menu, 3).click();
  equal(menu.value, 'Rojo', 'uno');
  row(menu, 1).click();
  equal(menu.value, '', 'ninguno');
  equal(menu.selectedItem, null, 'sin elemento');
  await wait(80);
  equal(menu.opened, true, 'abierto');
  equal(closes(), 0, 'sin cierres');
  equal(changes(), 4, 'change');
  equal(values(), 4, 'value-changed');
});

test('cambiar la selección por programa no emite change', async () => {
  const menu = await mount();
  const changes = count(menu, 'change');
  const items = count(menu, 'selected-items-changed');
  list(menu).selectedValues = [1, 2];
  equal(menu.value, 'Rojo, Azul', 'valor');
  list(menu).select(2);
  equal(menu.value, 'Rojo', 'uno menos');
  equal(changes(), 0, 'sin change');
  equal(items() > 0, true, 'selected-items-changed');
});

test('un iron-activate cancelado no cambia nada ni deja pendiente el change', async () => {
  const menu = await mount();
  const changes = count(menu, 'change');
  list(menu).addEventListener('iron-activate', (event) => event.preventDefault(), { once: true });
  row(menu, 0).click();
  await wait(0);
  list(menu).selectedValues = [1];
  equal(changes(), 0, 'sin change');
});

test('Enter y Espacio marcan sin cerrar; Escape cierra y devuelve el foco', async () => {
  const menu = await mount();
  menu.focus();
  await opened(menu, () => key(input(menu), 'keydown', 'ArrowDown'));
  await until(() => document.activeElement === row(menu, 0), 'foco en la lista');
  key(row(menu, 0), 'keydown', 'Enter');
  key(row(menu, 0), 'keydown', 'ArrowDown');
  key(row(menu, 1), 'keydown', ' ');
  key(row(menu, 1), 'keyup', ' ');
  equal(menu.value, 'Blanco, Rojo', 'valor');
  equal(menu.opened, true, 'abierto');
  await closed(menu, () => key(document.activeElement!, 'keydown', 'Escape'));
  equal(document.activeElement, menu, 'foco');
});

test('Tab cierra el menú sin anular la tecla', async () => {
  const menu = await mount();
  await opened(menu, () => menu.open());
  let event!: KeyboardEvent;
  await closed(menu, () => (event = key(row(menu, 0), 'keydown', 'Tab')));
  equal(event.defaultPrevented, false, 'sigue su camino');
});

test('un clic fuera cierra', async () => {
  const menu = await mount();
  await opened(menu, () => menu.open());
  await closed(menu, () => document.body.click());
});

test('un clic en el campo abre y otro cierra', async () => {
  const menu = await mount();
  await opened(menu, () => input(menu).click());
  await closed(menu, () => input(menu).click());
});

test('la casilla es un paper-checkbox al final y se marca en índigo', async () => {
  const menu = await mount('style="--paper-checkbox-animation-duration:0s"', 'selected-values="[0]"');
  await opened(menu, () => menu.open());
  const on = check(row(menu, 0))!;
  const off = check(row(menu, 1))!;
  equal(on.localName, 'paper-checkbox', 'nuestro paper-checkbox');
  const box = (element: HTMLElement) => getComputedStyle(element.shadowRoot!.querySelector('#checkbox')!);
  equal(box(on).backgroundColor, 'rgb(63, 81, 181)', 'marcada');
  equal(box(off).backgroundColor, 'rgba(0, 0, 0, 0)', 'vacía');
  equal(box(off).borderTopColor, 'rgb(33, 33, 33)', 'borde');
  equal(Math.round(off.getBoundingClientRect().width), 18, 'tamaño');
  const item = row(menu, 1).getBoundingClientRect();
  equal(Math.round(item.right - off.getBoundingClientRect().right), 16, 'al final');
  equal(on.closest('[inert]') !== null, true, 'inerte: ni foco ni lector');
  await closed(menu, () => menu.close());
});

test('el menú se abre debajo del campo y mide al menos lo mismo', async () => {
  fixture.style.width = '400px';
  try {
    const menu = await mount('style="width:300px"');
    await opened(menu, () => menu.open());
    const own = menu.getBoundingClientRect();
    const content = list(menu).getBoundingClientRect();
    const line = field(menu).getBoundingClientRect().bottom;
    equal(content.top >= line - 8, true, `debajo: ${content.top} / ${line}`);
    equal(content.width >= own.width - 0.5, true, `ancho: ${content.width} / ${own.width}`);
    await closed(menu, () => menu.close());
  } finally {
    fixture.style.width = '';
  }
});

test('un texto largo se recorta con puntos suspensivos', async () => {
  const menu = await mount('', 'selected-values="[0,1,2,3]"');
  await until(() => menu.value === 'Blanco, Rojo, Azul, Verde', 'valor');
  await settle(field(menu));
  equal(getComputedStyle(input(menu)).textOverflow, 'ellipsis', 'recorte');
});

test('formulario: una entrada por elegido; sin name, nada', async () => {
  fixture.innerHTML = `<form>${markup('name="color"', 'selected-values="[0,2]"')}${markup('', 'selected-values="[1]"')}</form>`;
  const form = fixture.querySelector('form')!;
  const [menu] = [...form.querySelectorAll('paper-dropdown-menu-multi')] as PaperDropdownMenuMulti[];
  await ready(menu!);
  await until(() => menu!.value === 'Blanco, Azul', 'valor');
  equal(String(new URLSearchParams(new FormData(form) as unknown as Record<string, string>)), 'color=Blanco&color=Azul', 'envío');
  menu!.name = 'tono';
  await settle(menu!);
  equal(JSON.stringify([...new FormData(form)]), '[["tono","Blanco"],["tono","Azul"]]', 'nombre nuevo');
});

test('dos elegidos con el mismo texto se envían los dos', async () => {
  fixture.innerHTML = `<form>${markup('name="n"', '', '<paper-item>A</paper-item><paper-item>A</paper-item>')}</form>`;
  const form = fixture.querySelector('form')!;
  const menu = form.querySelector('paper-dropdown-menu-multi')!;
  await ready(menu);
  list(menu).selectedValues = [0];
  list(menu).selectedValues = [0, 1];
  equal(menu.value, 'A, A', 'valor');
  equal(new FormData(form).getAll('n').length, 2, 'dos');
});

test('required pide al menos uno; reset vuelve a la selección inicial', async () => {
  fixture.innerHTML = `<form>${markup('name="c" required error-message="Elige"')}${markup('name="d"', 'selected-values="[1]"')}</form>`;
  const form = fixture.querySelector('form')!;
  const [a, b] = [...form.querySelectorAll('paper-dropdown-menu-multi')] as PaperDropdownMenuMulti[];
  await ready(a!);
  await ready(b!);
  equal(form.checkValidity(), false, 'falta');
  equal(a!.invalid, true, 'marcado');
  list(a!).selectedValues = [3];
  equal(a!.validate(), true, 'válido');
  equal(form.checkValidity(), true, 'formulario');
  list(b!).selectedValues = [0, 2];
  form.reset();
  equal(a!.value, '', 'vacío');
  equal(b!.value, 'Rojo', 'inicial');
});

test('restaura el estado por los textos', async () => {
  const menu = await mount('name="c"');
  menu.formStateRestoreCallback('["Azul","Verde"]');
  equal(menu.value, 'Azul, Verde', 'valor');
});

test('con attr-for-selected, selected-values lleva los valores', async () => {
  const menu = await mount(
    '',
    `attr-for-selected="data-v" selected-values='["r","b"]'`,
    '<paper-item data-v="b">Blanco</paper-item><paper-item data-v="r">Rojo</paper-item>',
  );
  await until(() => menu.value === 'Blanco, Rojo', 'valor');
  menu.formStateRestoreCallback('["Rojo"]');
  equal(JSON.stringify(list(menu).selectedValues), '["r"]', 'restaurado');
});

test('las filas añadidas reciben casilla y quitar una elegida actualiza el valor', async () => {
  const menu = await mount('', 'selected-values="[0,1]"');
  await until(() => menu.value === 'Blanco, Rojo', 'inicial');
  const extra = document.createElement('paper-item');
  extra.textContent = 'Naranja';
  list(menu).append(extra);
  await until(() => extra.hasAttribute('checkbox'), 'casilla');
  const first = row(menu, 0);
  first.remove();
  await until(() => !first.hasAttribute('checkbox'), 'la retirada queda limpia');
  equal(menu.selectedItems.includes(first), false, 'fuera');
});

test('si cambia el texto de una elegida, el campo también', async () => {
  const menu = await mount('', 'selected-values="[0, 1]"');
  await until(() => menu.selectedItemLabels.length === 2, 'dos');
  menu.selectedItems[1]!.textContent = 'Otro';
  await until(() => menu.selectedItemLabels[1] === 'Otro', 'su texto');
  equal(menu.value.endsWith(', Otro'), true, 'el valor');
});

test('al cambiar de lista, la anterior queda como estaba', async () => {
  const menu = await mount('', 'selected-values="[0]"', '<paper-item>Uno</paper-item><paper-item checkbox>Dos</paper-item>');
  const old = list(menu);
  const [one, two] = rows(menu);
  old.remove();
  await until(() => !old.hasAttribute('multi'), 'sin multi');
  equal(one!.hasAttribute('checkbox'), false, 'quitada');
  equal(two!.hasAttribute('checkbox'), true, 'la propia sigue');
  equal(menu.value, '', 'sin valor');
});

test('una lista con multi propio lo conserva', async () => {
  const menu = await mount('', 'multi');
  const old = list(menu);
  old.remove();
  await wait(30);
  equal(old.hasAttribute('multi'), true, 'multi');
});

test('admite una lista que se registra después', async () => {
  const menu = await mountElement<PaperDropdownMenuMulti>(
    'paper-dropdown-menu-multi',
    '<paper-dropdown-menu-multi label="L"><x-late-list slot="dropdown-content" selected-values="[1]"><paper-item>A</paper-item><paper-item>B</paper-item></x-late-list></paper-dropdown-menu-multi>',
  );
  customElements.define('x-late-list', class extends PaperListbox {});
  await until(() => menu.value === 'B', 'valor');
  equal(menu.querySelector('paper-item')!.hasAttribute('checkbox'), true, 'casilla');
});

test('el menú normal no pone casillas', async () => {
  await import('../paper-dropdown-menu.js');
  fixture.innerHTML = `<paper-dropdown-menu label="N"><paper-listbox slot="dropdown-content" selected="0">${ITEMS}</paper-listbox></paper-dropdown-menu>`;
  const menu = fixture.querySelector('paper-dropdown-menu')!;
  await settle(menu);
  await wait(30);
  equal(rows(menu).some((item) => item.hasAttribute('checkbox')), false, 'sin casillas');
});

test('outlined: el campo es el paper-input con borde, con el rótulo sobre él', async () => {
  const menu = await mount('outlined');
  equal(field(menu).outlined, true, 'nuestro paper-input, con borde');
  const box = inner(menu, '.input-wrapper')!;
  equal(box.classList.contains('floating'), false, 'rótulo dentro');
  equal(input(menu).getAttribute('role'), 'combobox', 'papel');
  equal(input(menu).getAttribute('aria-haspopup'), 'listbox', 'popup');
  equal(input(menu).getAttribute('aria-labelledby'), 'label', 'nombre');
  list(menu).selectedValues = [0, 1];
  await ready(menu);
  equal(box.classList.contains('floating'), true, 'rótulo arriba');
  equal(input(menu).value, 'Blanco, Rojo', 'texto');
  await wait(300);
  const label = field(menu).shadowRoot!.querySelector('label')!;
  const range = document.createRange();
  range.selectNodeContents(label);
  const text = range.getBoundingClientRect();
  const frame = box.getBoundingClientRect();
  const own = label.getBoundingClientRect();
  const legend = inner(menu, 'legend span')!.getBoundingClientRect();
  equal(Math.abs(own.top + own.height / 2 - frame.top) <= 1, true, `sobre el borde: ${own.top - frame.top}`);
  equal(Math.abs(legend.width - 8 - text.width) <= 1.5, true, `hueco a medida: ${legend.width} / ${text.width}`);
  equal(Math.round(text.left - menu.getBoundingClientRect().left), 12, 'a 12px del borde');
});

test('outlined: la altura del texto coincide con la del subrayado', async () => {
  fixture.innerHTML = markup('', 'selected-values="[0]"') + markup('outlined', 'selected-values="[0]"');
  const [line, boxed] = [...fixture.querySelectorAll('paper-dropdown-menu-multi')] as PaperDropdownMenuMulti[];
  await ready(line!);
  await ready(boxed!);
  const middle = (menu: HTMLElement) => {
    const box = input(menu).getBoundingClientRect();
    return box.top + box.height / 2 - menu.getBoundingClientRect().top;
  };
  equal(Math.abs(middle(line!) - middle(boxed!)) <= 1, true, `${middle(line!)} / ${middle(boxed!)}`);
  // 12px delante del texto y 8px detrás del icono, que se separa 4px.
  equal(boxed!.offsetWidth - line!.offsetWidth, 24, 'ancho');
  equal(boxed!.offsetHeight, 72, 'alto');
});

test('outlined: abre, anuncia aria-expanded, recibe el foco y muestra el error', async () => {
  const menu = await mount('outlined required error-message="Elige"');
  menu.focus();
  equal(menu.shadowRoot!.activeElement, field(menu), 'foco en el campo');
  equal(field(menu).shadowRoot!.activeElement, input(menu), 'en su input');
  await settle(container(menu));
  const frame = inner(menu, 'fieldset')!;
  equal(getComputedStyle(frame).borderTopColor, 'rgb(63, 81, 181)', 'borde índigo');
  equal(getComputedStyle(frame).borderTopWidth, '2px', 'borde grueso');
  await opened(menu, () => key(input(menu), 'keydown', 'Enter'));
  await settle(menu);
  equal(input(menu).getAttribute('aria-expanded'), 'true', 'abierto');
  await closed(menu, () => menu.close());
  await settle(menu);
  equal(input(menu).getAttribute('aria-expanded'), 'false', 'cerrado');
  equal(menu.validate(), false, 'no válido');
  await ready(menu);
  const error = field(menu).shadowRoot!.querySelector('paper-input-error')!;
  equal(error.textContent, 'Elige', 'error');
  equal(Math.round(error.getBoundingClientRect().left - menu.getBoundingClientRect().left), 12, 'error a 12px');
  equal(getComputedStyle(frame).borderTopColor, 'rgb(221, 44, 0)', 'borde rojo');
  equal(input(menu).getAttribute('aria-invalid'), 'true', 'aria-invalid');
});

test('outlined sin leyenda: el borde no sobresale y el texto queda centrado', async () => {
  fixture.innerHTML =
    markup('no-label-float', 'selected-values="[0]"') +
    markup('outlined no-label-float', 'selected-values="[0]"') +
    '<paper-dropdown-menu-multi outlined><paper-listbox slot="dropdown-content"><paper-item>A</paper-item></paper-listbox></paper-dropdown-menu-multi>';
  const [line, ...boxed] = [...fixture.querySelectorAll('paper-dropdown-menu-multi')] as PaperDropdownMenuMulti[];
  for (const menu of [line!, ...boxed]) await ready(menu);
  const rect = (menu: HTMLElement, selector: string) => inner(menu, selector)!.getBoundingClientRect();
  for (const menu of boxed) {
    equal(inner(menu, 'legend'), null, 'sin leyenda');
    equal(Math.round(rect(menu, 'fieldset').top - rect(menu, '.input-wrapper').top), 0, 'borde');
    const frame = rect(menu, 'fieldset');
    const text = input(menu).getBoundingClientRect();
    equal(Math.abs(text.top + text.height / 2 - (frame.top + frame.height / 2)) <= 1, true, 'centrado');
  }
  equal(boxed[0]!.offsetHeight, 48, 'sin hueco arriba');
  const middle = (menu: HTMLElement) => {
    const box = input(menu).getBoundingClientRect();
    return box.top + box.height / 2 - menu.getBoundingClientRect().top;
  };
  equal(Math.abs(middle(line!) - middle(boxed[0]!)) <= 1, true, `a la altura del subrayado: ${middle(line!)} / ${middle(boxed[0]!)}`);
});

test('quitar outlined vuelve al campo subrayado con aria-expanded', async () => {
  const menu = await mount('outlined', 'selected-values="[1]"');
  menu.outlined = false;
  await ready(menu);
  equal(inner(menu, 'fieldset'), null, 'sin borde');
  await until(() => field(menu).nativeInput!.getAttribute('aria-expanded') === 'false', 'aria-expanded');
  equal(field(menu).nativeInput!.value, 'Rojo', 'valor');
});

test('si no cabe debajo, el menú se abre encima del campo, no al lado', async () => {
  const menu = await mount();
  menu.style.cssText = 'position: fixed; left: 250px; width: 200px; top: 330px';
  await opened(menu, () => menu.open());
  const box = field(menu).getBoundingClientRect();
  await until(() => Math.abs(list(menu).getBoundingClientRect().left - box.left) < 2, 'en su misma columna');
  const { top, bottom } = list(menu).getBoundingClientRect();
  equal(top >= 0 && bottom <= box.top + 8, true, `encima: de ${top} a ${bottom}, y el campo en ${box.top}`);
  await closed(menu, () => menu.close());
});

run();
