/** Las piezas de la colección, unas dentro de otras. */
import type { LitElement } from 'lit';
import '../../app-layout/app-layout.js';
import '../../app-route/app-route.js';
import '../../iron-collapse/iron-collapse.js';
import '../../iron-form/iron-form.js';
import '../../iron-icons/iron-icons.js';
import '../../iron-filter/iron-filter.js';
import '../../iron-sort/iron-sort.js';
import '../../iron-group/iron-group.js';
import '../../iron-paginate/iron-paginate.js';
import '../../iron-cache/iron-cache.js';
import '../../iron-ajax/iron-ajax.js';
import '../../iron-image/iron-image.js';
import '../../iron-swipeable-container/iron-swipeable-container.js';
import '../../neon-animation/neon-animated-pages.js';
import '../../neon-animation/neon-animatable.js';
import '../../paper-badge/paper-badge.js';
import '../../paper-button/paper-button.js';
import '../../paper-card/paper-card.js';
import '../../paper-checkbox/paper-checkbox.js';
import '../../paper-date-picker/paper-date-picker.js';
import '../../paper-date-picker/paper-date-picker-range.js';
import '../../paper-dialog/paper-dialog.js';
import '../../paper-bottom-sheet/paper-bottom-sheet.js';
import '../../paper-divider/paper-divider.js';
import '../../paper-stepper/paper-stepper.js';
import '../../paper-timepicker/paper-timepicker.js';
import '../../paper-autocomplete/paper-autocomplete.js';
import '../../paper-country-picker/paper-country-picker.js';
import '../../paper-chip/paper-chip.js';
import '../../paper-page-indicator/paper-page-indicator.js';
import '../../paper-table/paper-table.js';
import '../../paper-card-stack/paper-card-stack.js';
import '../../iron-pages/iron-pages.js';
import '../../paper-dialog-scrollable/paper-dialog-scrollable.js';
import '../../paper-dropdown-menu/paper-dropdown-menu.js';
import '../../paper-dropdown-menu/paper-dropdown-menu-light.js';
import '../../paper-dropdown-menu/paper-dropdown-menu-multi.js';
import '../../paper-expansion-panel/paper-accordion.js';
import '../../paper-icon-button/paper-icon-button.js';
import '../../paper-fab/paper-fab.js';
import '../../paper-input/paper-input.js';
import '../../paper-input/paper-textarea.js';
import '../../paper-item/paper-icon-item.js';
import '../../paper-item/paper-item.js';
import type { PaperItem } from '../../paper-item/paper-item.js';
import '../../paper-listbox/paper-listbox.js';
import '../../paper-menu-button/paper-menu-button.js';
import '../../paper-progress/paper-progress.js';
import '../../paper-radio-button/paper-radio-button.js';
import '../../paper-radio-group/paper-radio-group.js';
import '../../paper-slider/paper-slider.js';
import '../../paper-slider/paper-slider-range.js';
import '../../paper-spinner/paper-spinner.js';
import '../../paper-spinner/paper-spinner-lite.js';
import '../../paper-swatch-picker/paper-swatch-picker.js';
import '../../paper-tabs/paper-tabs.js';
import '../../paper-toast/paper-toast.js';
import '../../paper-toggle-button/paper-toggle-button.js';
import '../../paper-toolbar/paper-toolbar.js';
import '../../paper-tooltip/paper-tooltip.js';
import type { AppDrawer } from '../../app-layout/app-drawer.js';
import type { AppHeader } from '../../app-layout/app-header.js';
import type { IronCollapse } from '../../iron-collapse/iron-collapse.js';
import type { PaperCalendar } from '../../paper-date-picker/paper-calendar.js';
import type { PaperDatePicker } from '../../paper-date-picker/paper-date-picker.js';
import type { PaperExpansionPanel } from '../../paper-expansion-panel/paper-expansion-panel.js';
import type { PaperSwatchPicker } from '../../paper-swatch-picker/paper-swatch-picker.js';
import type { PaperDialog } from '../../paper-dialog/paper-dialog.js';
import type { PaperDropdownMenu } from '../../paper-dropdown-menu/paper-dropdown-menu.js';
import type { PaperListbox } from '../../paper-listbox/paper-listbox.js';
import type { PaperMenuButton } from '../../paper-menu-button/paper-menu-button.js';
import type { PaperSlider } from '../../paper-slider/paper-slider.js';
import type { PaperSliderRange } from '../../paper-slider/paper-slider-range.js';
import type { PaperToast } from '../../paper-toast/paper-toast.js';
import type { PaperBottomSheet } from '../../paper-bottom-sheet/paper-bottom-sheet.js';
import type { PaperStepper } from '../../paper-stepper/paper-stepper.js';
import type { PaperTimepicker } from '../../paper-timepicker/paper-timepicker.js';
import type { PaperAutocomplete } from '../../paper-autocomplete/paper-autocomplete.js';
import type { PaperTooltip } from '../../paper-tooltip/paper-tooltip.js';
import '../../paper-avatar/paper-avatar.js';
import '../../paper-segmented-button/paper-segmented-button.js';
import '../../paper-segment/paper-segment.js';
import '../../paper-snackbar/paper-snackbar.js';
import '../../paper-menu/paper-menu.js';
import '../../paper-tree/paper-tree.js';
import '../../paper-tree-node/paper-tree-node.js';
import '../../paper-color-picker/paper-color-picker.js';
import type { PaperMenu } from '../../paper-menu/paper-menu.js';
import type { PaperSnackbar } from '../../paper-snackbar/paper-snackbar.js';
import type { PaperTree } from '../../paper-tree/paper-tree.js';
import type { PaperColorPicker } from '../../paper-color-picker/paper-color-picker.js';
import type { PaperSegmentedButton } from '../../paper-segmented-button/paper-segmented-button.js';
import type { PaperPageIndicator } from '../../paper-page-indicator/paper-page-indicator.js';
import type { PaperTable } from '../../paper-table/paper-table.js';
import type { PaperRow } from '../../paper-table/paper-row.js';
import type { PaperCardStack } from '../../paper-card-stack/paper-card-stack.js';
import type { IronPages } from '../../iron-pages/iron-pages.js';
import { equal, fixture, key, run, settle, test, until, wait } from '../../test-support/harness.js';
import '../../paper-paginator/paper-paginator.js';
import type { PaperPaginator } from '../../paper-paginator/paper-paginator.js';
import type { IronPaginate } from '../../iron-paginate/iron-paginate.js';
import '../../paper-navigation-bar/paper-navigation-bar.js';
import '../../paper-navigation-item/paper-navigation-item.js';
import '../../paper-navigation-rail/paper-navigation-rail.js';
import '../../paper-navigation-drawer/paper-navigation-drawer.js';
import '../../paper-side-sheet/paper-side-sheet.js';
import '../../paper-carousel/paper-carousel.js';
import type { PaperCarousel } from '../../paper-carousel/paper-carousel.js';
import '../../paper-app-bar/paper-app-bar.js';
import '../../paper-search/paper-search.js';
import '../../iron-autogrow-textarea/iron-autogrow-textarea.js';
import '../../iron-input/iron-input.js';
import '../../paper-input/paper-input-container.js';
import type { PaperSearch } from '../../paper-search/paper-search.js';

/* Dos piezas anidadas que se disputen el `tabindex` congelan la pestaña: se corta. */
let writes = 0;
let looped = false;
new MutationObserver((records) => {
  writes += records.length;
  if (writes < 3000) return;
  looped = true;
  writes = 0;
  fixture.replaceChildren();
}).observe(fixture, { subtree: true, attributes: true, attributeFilter: ['tabindex'] });

const $ = <T extends Element = HTMLElement>(selector: string) => fixture.querySelector(selector) as unknown as T;
const all = (selector: string) => [...fixture.querySelectorAll<HTMLElement>(selector)];
const box = (element: Element) => element.getBoundingClientRect();
const inside = (host: Element, selector: string) => host.shadowRoot!.querySelector<HTMLElement>(selector)!;
const near = (actual: number, expected: number, label: string, margin = 1.5) =>
  equal(Math.abs(actual - expected) <= margin, true, `${label} (${actual.toFixed(1)} / ${expected.toFixed(1)})`);

async function mount(markup: string): Promise<void> {
  fixture.innerHTML = '';
  writes = 0;
  looped = false;
  fixture.innerHTML = markup;
  for (let pass = 0; pass < 2; pass++) {
    for (const element of fixture.querySelectorAll('*')) {
      if ('updateComplete' in element) await settle(element as LitElement);
    }
    await wait(30);
  }
  equal(looped, false, 'sin bucle de tabindex');
}

const list = (attributes = '', items = ['Rojo', 'Azul']) =>
  `<paper-listbox slot="dropdown-content" ${attributes}>${items.map((one) => `<paper-item>${one}</paper-item>`).join('')}</paper-listbox>`;
const dropdown = (slot: string, attributes = 'selected="1"') =>
  `<paper-dropdown-menu ${slot} label="Color" no-animations>${list(attributes)}</paper-dropdown-menu>`;
const radios = (slot: string) =>
  `<paper-radio-group ${slot} selected="b" aria-label="g"><paper-radio-button name="a">A</paper-radio-button><paper-radio-button name="b">B</paper-radio-button></paper-radio-group>`;
const rows = (action: (row: number) => string) =>
  `<paper-listbox style="width:500px"><paper-item>Uno${action(1)}</paper-item><paper-item>Dos${action(2)}</paper-item></paper-listbox>`;

const tabindexes = (elements: Element[]) => elements.map((one) => one.getAttribute('tabindex')).join(' ');

test('un desplegable en una fila no pone a pelear a las dos listas', async () => {
  await mount(rows(() => dropdown('slot="item-action"')));
  for (const inner of all('paper-listbox paper-listbox')) {
    equal(tabindexes([...inner.children]), '-1 0', 'la lista de dentro reparte el suyo');
  }
  equal(tabindexes(all('#fixture > paper-listbox > paper-item')), '0 -1', 'la de fuera, el suyo');
});

test('de un menú en una fila rota el disparador; su contenido no se toca', async () => {
  const menu = '<paper-menu-button slot="item-action"><paper-icon-button slot="dropdown-trigger" icon="menu" alt="m"></paper-icon-button><div slot="dropdown-content"><paper-button>x</paper-button></div></paper-menu-button>';
  await mount(rows(() => menu));
  const [first, second] = all('paper-icon-button');
  equal(first!.getAttribute('tabindex'), '0', 'disparador de la fila tabulable');
  equal(second!.getAttribute('tabindex'), '-1', 'disparador de la otra');
  equal(tabindexes(all('paper-button')), '0 0', 'contenido de los menús');
});

test('un grupo de opciones en una fila conserva su recorrido', async () => {
  await mount(rows(() => radios('slot="item-action"')));
  equal(tabindexes(all('paper-radio-button')), '-1 0 -1 0', 'opciones');
});

test('las teclas de un menú abierto desde una fila no mueven la lista', async () => {
  const menu = (content: string) =>
    `<paper-menu-button slot="item-action"><paper-icon-button slot="dropdown-trigger" icon="menu" alt="m"></paper-icon-button>${content}</paper-menu-button>`;
  await mount(rows((row) => menu(row === 1 ? '<div slot="dropdown-content"><paper-button>x</paper-button></div>' : list())));
  for (const origin of [$('paper-button'), $('paper-listbox[slot] paper-item')]) {
    for (const value of ['ArrowRight', 'ArrowLeft', 'Escape']) {
      equal(key(origin, 'keydown', value).defaultPrevented, false, `${origin.localName} ${value}`);
    }
  }
  equal(key($('paper-button'), 'keydown', 'ArrowDown').defaultPrevented, false, 'abajo en un botón');
  equal(key($('paper-icon-button'), 'keydown', 'ArrowLeft').defaultPrevented, true, 'el disparador sigue en la fila');
});

test('elegir en una pieza anidada no cierra el menú', async () => {
  await mount(
    `<paper-menu-button no-animations close-on-activate><paper-button slot="dropdown-trigger">m</paper-button><div slot="dropdown-content">${radios('')}${list()}</div></paper-menu-button>`,
  );
  const menu = $<PaperMenuButton>('paper-menu-button');
  menu.open();
  await settle(menu);
  all('paper-radio-button')[0]!.click();
  await wait(30);
  equal(menu.opened, true, 'tras elegir una opción');
  $('paper-listbox paper-item').click();
  await until(() => !menu.opened, 'la lista que es su contenido sí lo cierra');
});

test('elegir en una pieza anidada no cambia el valor del desplegable', async () => {
  await mount(
    `<paper-dropdown-menu no-animations label="Color"><div slot="dropdown-content">${list('selected="0"').replace(' slot="dropdown-content"', '')}<paper-tabs selected="0"><paper-tab>Claros</paper-tab><paper-tab>Oscuros</paper-tab></paper-tabs>${radios('')}</div></paper-dropdown-menu>`,
  );
  const menu = $<PaperDropdownMenu>('paper-dropdown-menu');
  equal(menu.value, 'Rojo', 'valor inicial');
  menu.open();
  await settle(menu);
  all('paper-tab')[1]!.click();
  all('paper-radio-button')[0]!.click();
  await wait(30);
  equal(menu.value, 'Rojo', 'valor');
  equal(menu.opened, true, 'abierto');
});

const controls: Array<[string, (slot: string) => string]> = [
  ['interruptor', (slot) => `<paper-toggle-button ${slot} aria-label="t"></paper-toggle-button>`],
  ['casilla', (slot) => `<paper-checkbox ${slot} aria-label="c"></paper-checkbox>`],
  ['opción', (slot) => `<paper-radio-button ${slot} aria-label="r"></paper-radio-button>`],
  ['botón de icono', (slot) => `<paper-icon-button ${slot} icon="menu" alt="m"></paper-icon-button>`],
  ['botón', (slot) => `<paper-button ${slot} raised>Abrir</paper-button>`],
  ['espera', (slot) => `<paper-spinner ${slot} active></paper-spinner>`],
  ['progreso', (slot) => `<paper-progress ${slot} value="40"></paper-progress>`],
  ['campo', (slot) => `<paper-input ${slot} label="Nombre"></paper-input>`],
  ['desplegable', (slot) => dropdown(slot)],
  ['desplegable múltiple', (slot) => `<paper-dropdown-menu-multi ${slot} label="C" no-animations>${list('selected-values="[0]"')}</paper-dropdown-menu-multi>`],
  ['desplegable ligero', (slot) => `<paper-dropdown-menu-light ${slot} label="C">${list('selected="0"')}</paper-dropdown-menu-light>`],
  ['espera simple', (slot) => `<paper-spinner-lite ${slot} active></paper-spinner-lite>`],
  ['área de texto', (slot) => `<paper-textarea ${slot} label="Nota"></paper-textarea>`],
  ['deslizador', (slot) => `<paper-slider ${slot} value="40" aria-label="s"></paper-slider>`],
  ['deslizador doble', (slot) => `<paper-slider-range ${slot} value-start="20" value-end="60" aria-label="r"></paper-slider-range>`],
  ['selector de color', (slot) => `<paper-swatch-picker ${slot} storage-key="" color="#009688"></paper-swatch-picker>`],
  ['fecha', (slot) => `<paper-date-picker ${slot} label="Fecha"></paper-date-picker>`],
  ['país', (slot) => `<paper-country-picker ${slot} label="País" value="CR"></paper-country-picker>`],
  ['intervalo de fechas', (slot) => `<paper-date-picker-range ${slot} label="Fechas"></paper-date-picker-range>`],
  ['calendario', (slot) => `<paper-calendar ${slot}></paper-calendar>`],
  ['botón flotante mini', (slot) => `<paper-fab ${slot} mini icon="add" label="a"></paper-fab>`],
];

for (const [name, markup] of controls) {
  test(`${name} al final de una fila: cabe, va centrado y no la selecciona`, async () => {
    await mount(`<paper-listbox style="width:500px"><paper-item><span>Fila</span>${markup('slot="item-action"')}</paper-item></paper-listbox>`);
    const row = $('paper-item');
    const control = $('[slot="item-action"]');
    const outer = box(row);
    const own = box(control);
    equal(own.width > 0 && own.height > 0, true, 'se ve');
    equal(own.left >= outer.left && own.right <= outer.right + 0.5, true, 'cabe a lo ancho');
    equal(own.top >= outer.top - 0.5 && own.bottom <= outer.bottom + 0.5, true, 'cabe a lo alto');
    near(own.top + own.height / 2, outer.top + outer.height / 2, 'centrado');
    control.click();
    await wait(30);
    equal($<PaperListbox>('paper-listbox').selected ?? null, null, 'la fila no se selecciona');
  });
}

test('al inicio de una fila los controles no la seleccionan y los textos quedan alineados', async () => {
  const starts = controls.slice(0, 4).concat([controls[5]!]);
  await mount(
    `<paper-listbox style="width:500px">${starts.map(([, markup]) => `<paper-icon-item>${markup('slot="item-icon"')}<span>Fila</span></paper-icon-item>`).join('')}</paper-listbox>`,
  );
  const lefts = all('span').map((one) => Math.round(box(one).left));
  equal(new Set(lefts).size, 1, `textos (${lefts.join(' ')})`);
  for (const control of all('[slot="item-icon"]').slice(0, 4)) control.click();
  await wait(30);
  equal($<PaperListbox>('paper-listbox').selected ?? null, null, 'ninguna fila seleccionada');
});

test('en una línea, casillas, opciones, interruptores, botones y esperas van centrados', async () => {
  await mount(
    `<div style="width:600px">Texto ${controls.slice(0, 6).map(([, markup]) => markup('')).join(' ')}</div>`,
  );
  const centers = [...$('div').children].map((one) => box(one).top + box(one).height / 2);
  for (const [i, center] of centers.entries()) near(center, centers[0]!, controls[i]![0]);
});

test('en un formulario con listas, todo envía su valor', async () => {
  await mount(
    `<form>${rows((row) =>
      row === 1
        ? '<paper-checkbox slot="item-action" name="casilla" checked aria-label="c"></paper-checkbox>'
        : '<paper-toggle-button slot="item-action" name="interruptor" checked aria-label="t"></paper-toggle-button>',
    )}<paper-radio-button name="opcion" checked>o</paper-radio-button><paper-input name="campo" value="Ana"></paper-input>${dropdown('name="color"')}</form>`,
  );
  const data = new FormData($<HTMLFormElement>('form'));
  equal(
    [...data].map(([name, value]) => `${name}=${String(value)}`).sort().join(' '),
    'campo=Ana casilla=on color=Azul interruptor=on opcion=on',
    'datos',
  );
});

async function dialog(content: string): Promise<PaperDialog> {
  await mount(`<paper-dialog style="width:460px"><h2>Título</h2>${content}</paper-dialog>`);
  const element = $<PaperDialog>('paper-dialog');
  element.open();
  await until(() => element.opened && box($('h2')).width > 0, 'diálogo abierto');
  await wait(60);
  return element;
}
const textLeft = (element: Element) => {
  const range = document.createRange();
  range.selectNodeContents(element);
  return range.getBoundingClientRect().left;
};

for (const [name, wrap] of [
  ['un diálogo', (content: string) => content],
  ['su zona desplazable', (content: string) => `<paper-dialog-scrollable>${content}</paper-dialog-scrollable>`],
] as const) {
  test(`en ${name}, las filas y las opciones empiezan donde el título`, async () => {
    const element = await dialog(wrap(`<paper-listbox><paper-item><span>Fila</span></paper-item></paper-listbox>${radios('')}`));
    const title = textLeft($('h2'));
    near(box($('span')).left, title, 'fila');
    near(box(inside($('paper-radio-button'), '#radioContainer')).left, title, 'opción');
    element.close();
  });
}

test('en un diálogo, el menú múltiple mide lo que el campo', async () => {
  const element = await dialog(`<paper-dropdown-menu-multi label="C" no-animations>${list('', ['a', 'b'])}</paper-dropdown-menu-multi>`);
  const multi = $<PaperDropdownMenu>('paper-dropdown-menu-multi');
  multi.open();
  await until(() => box($('paper-listbox')).width > 0, 'menú abierto');
  await wait(60);
  near(box($('paper-listbox')).width, box(inside(multi, '.dropdown-trigger')).width, 'ancho');
  multi.close();
  element.close();
});

test('en un diálogo, Escape cierra el menú abierto antes que el diálogo', async () => {
  const element = await dialog(rows(() => dropdown('slot="item-action"')));
  const menu = $<PaperDropdownMenu>('paper-dropdown-menu');
  menu.open();
  await until(() => box($('paper-listbox[slot] paper-item')).width > 0, 'menú abierto');
  await wait(60);
  key($('paper-listbox[slot] paper-item'), 'keydown', 'Escape');
  await until(() => !menu.opened, 'menú cerrado');
  equal(element.opened, true, 'el diálogo sigue');
  element.close();
});

test('en unas páginas, los botones de opción no cambian de página', async () => {
  await mount(`<neon-animated-pages selected="0" style="height:200px"><neon-animatable>${radios('')}</neon-animatable><neon-animatable>Dos</neon-animatable></neon-animated-pages>`);
  const pages = $<HTMLElement & { selected: unknown }>('neon-animated-pages');
  all('paper-radio-button')[0]!.click();
  await wait(30);
  equal(String(pages.selected), '0', 'página');
});

const pressOn = (target: Element) => target.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
/** El clic que manda el navegador al soltar: va a lo que envuelve ambos puntos. */
const releaseOn = (target: Element) => target.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, detail: 1 }));

test('soltar fuera de una acción no selecciona la fila', async () => {
  await mount(rows(() => '<paper-toggle-button slot="item-action" aria-label="t"></paper-toggle-button>'));
  const list = $<PaperListbox>('paper-listbox');
  const [first] = all('paper-item');
  pressOn(all('paper-toggle-button')[0]!);
  releaseOn(first!);
  equal(list.selected ?? null, null, 'desde la acción');
  pressOn(first!);
  releaseOn(first!);
  equal(list.selected, 0, 'desde la fila');
});

test('seleccionar texto dentro de un diálogo y soltar fuera no lo cierra', async () => {
  const element = await dialog('<paper-input label="Nombre" value="Ana"></paper-input>');
  pressOn($('paper-input'));
  releaseOn(document.body);
  await wait(30);
  equal(element.opened, true, 'desde dentro');
  pressOn(document.body);
  releaseOn(document.body);
  await until(() => !element.opened, 'un clic fuera sí lo cierra');
});

/* Rótulos e insignias: como hijos o hermanos, en cualquier pieza. */
const tip = '<paper-tooltip animation="none">ayuda</paper-tooltip>';
const shown = async (tooltip: PaperTooltip, target: Element, label: string) => {
  tooltip.show();
  await wait(30);
  const own = box(inside(tooltip, '#tooltip'));
  equal(own.width > 0, true, `${label}: se ve`);
  near(own.left + own.width / 2, box(target).left + box(target).width / 2, `${label}: centrado bajo su pieza`, 2);
  near(own.top, box(target).bottom + 14, `${label}: debajo`, 2);
  near(own.height, 26, `${label}: de su alto`, 2);
  tooltip.hide();
};

const hosts: Array<[string, string]> = [
  ['paper-button', ''],
  ['paper-icon-button', 'icon="menu" alt="m"'],
  ['paper-fab', 'icon="add" label="a"'],
  ['paper-checkbox', 'aria-label="c"'],
  ['paper-toggle-button', 'aria-label="t"'],
  ['paper-radio-button', 'aria-label="r"'],
  ['paper-item', 'style="width:300px"'],
  ['paper-input', 'label="n" style="width:200px"'],
  ['paper-textarea', 'label="n" style="width:200px"'],
  ['paper-dropdown-menu', 'label="n"'],
  ['paper-dropdown-menu-light', 'label="n"'],
  ['paper-dropdown-menu-multi', 'label="n"'],
  ['paper-menu-button', ''],
  ['paper-spinner', 'active'],
  ['paper-spinner-lite', 'active'],
  ['paper-progress', 'style="width:200px"'],
  ['paper-card', 'style="width:200px" heading="h"'],
  ['paper-badge', 'label="3"'],
  ['paper-radio-group', ''],
  ['paper-toolbar', 'style="width:300px"'],
  ['iron-icon', 'icon="menu"'],
  ['iron-image', 'width="80" height="40"'],
  ['paper-slider', 'aria-label="s"'],
  ['paper-slider-range', 'aria-label="r"'],
  ['paper-swatch-picker', 'storage-key=""'],
  ['iron-collapse', 'opened style="width:200px;height:30px"'],
  ['iron-swipeable-container', 'style="width:200px;height:30px"'],
  ['paper-expansion-panel', 'style="width:200px" heading="h" opened'],
  ['paper-accordion', 'style="width:200px"'],
  ['paper-date-picker', 'label="n" style="width:200px"'],
  ['paper-country-picker', 'label="n" style="width:200px"'],
  ['paper-autocomplete', 'label="n" style="width:200px"'],
  ['paper-search', 'placeholder="n" style="width:200px"'],
  ['paper-date-picker-range', 'label="n" style="width:200px"'],
  ['paper-calendar', ''],
  ['app-toolbar', 'style="width:300px"'],
  ['app-box', 'style="width:200px;height:40px"'],
];

test('un rótulo puesto dentro de cualquier pieza se ve y no cambia su tamaño', async () => {
  for (const [tag, attributes] of hosts) {
    const place = (content: string) =>
      `<div style="padding:60px 100px"><div style="width:max-content"><${tag} ${attributes}>${content}</${tag}></div></div>`;
    await mount(place(''));
    const plain = box($(tag));
    await mount(place(`\n  ${tip}\n`));
    const host = $(tag);
    near(box(host).width, plain.width, `${tag}: ancho`);
    near(box(host).height, plain.height, `${tag}: alto`);
    await shown($<PaperTooltip>('paper-tooltip'), host, tag);
  }
});

test('un rótulo hermano se ve también en barra, sufijo, disparador, filas, pestañas y páginas', async () => {
  const anchor = '<paper-icon-button id="ancla" icon="menu" alt="m"></paper-icon-button>';
  const other = '<paper-tooltip for="ancla" animation="none">ayuda</paper-tooltip>';
  const places: Array<[string, string]> = [
    ['barra', `<paper-toolbar style="width:300px">${anchor.replace('<paper-icon-button', '<paper-icon-button slot="top"')}${other}</paper-toolbar>`],
    ['sufijo', `<paper-input label="n" style="width:300px">${anchor.replace('<paper-icon-button', '<paper-icon-button slot="suffix"')}${other}</paper-input>`],
    ['disparador', `<paper-menu-button>${anchor.replace('<paper-icon-button', '<paper-icon-button slot="dropdown-trigger"')}${other}</paper-menu-button>`],
    ['filas', `<paper-listbox style="width:300px"><paper-item id="ancla">Uno</paper-item>${other}<paper-item>Dos</paper-item></paper-listbox>`],
    ['pestañas', `<paper-tabs style="width:300px" selected="0"><paper-tab id="ancla">Uno</paper-tab>${other}<paper-tab>Dos</paper-tab></paper-tabs>`],
    ['páginas', `<neon-animated-pages selected="0" style="width:300px;height:120px"><neon-animatable>${anchor}</neon-animatable>${other}<neon-animatable>Dos</neon-animatable></neon-animated-pages>`],
    ['barra de app', `<app-toolbar style="width:300px">${anchor}${other}</app-toolbar>`],
  ];
  for (const [name, markup] of places) {
    await mount(`<div style="padding:60px 100px">${markup}</div>`);
    const items = $<HTMLElement & { items?: unknown[] }>('paper-listbox, paper-tabs, neon-animated-pages')?.items;
    if (items) equal(items.length, 2, `${name}: no cuenta como elemento`);
    await shown($<PaperTooltip>('paper-tooltip'), $('#ancla'), name);
  }
});

test('una insignia se coloca en la esquina de su pieza, también donde antes no se veía', async () => {
  const anchor = '<paper-icon-button id="ancla" icon="menu" alt="m"></paper-icon-button>';
  const badge = '<paper-badge for="ancla" label="3"></paper-badge>';
  const places = [
    '<paper-icon-button id="ancla" icon="menu" alt="m"><paper-badge label="3"></paper-badge></paper-icon-button>',
    `<paper-toolbar style="width:300px">${anchor.replace('<paper-icon-button', '<paper-icon-button slot="top"')}${badge}</paper-toolbar>`,
    `<paper-input label="n" style="width:300px">${anchor.replace('<paper-icon-button', '<paper-icon-button slot="suffix"')}${badge}</paper-input>`,
    `<paper-tabs style="width:300px" selected="0"><paper-tab id="ancla">Uno</paper-tab>${badge}<paper-tab>Dos</paper-tab></paper-tabs>`,
    `<paper-listbox style="width:300px"><paper-item id="ancla">Uno</paper-item>${badge}<paper-item>Dos</paper-item></paper-listbox>`,
    `<app-toolbar style="width:300px">${anchor}${badge}</app-toolbar>`,
  ];
  for (const [i, markup] of places.entries()) {
    await mount(`<div style="padding:60px 100px">${markup}</div>`);
    await wait(60);
    const circle = box(inside($('paper-badge'), '.badge'));
    near(circle.left + circle.width / 2, box($('#ancla')).right, `caso ${i}: a la derecha`);
    near(circle.top + circle.height / 2, box($('#ancla')).top, `caso ${i}: arriba`);
  }
});

test('el texto del elegido no incluye rótulos, insignias ni acciones', async () => {
  const options = '<paper-item>Rojo<paper-tooltip>ayuda</paper-tooltip></paper-item><paper-item><span>Azul</span><paper-button slot="item-action">borrar</paper-button></paper-item><paper-icon-item><iron-icon slot="item-icon" icon="menu"></iron-icon>Verde<paper-badge label="2"></paper-badge></paper-icon-item>';
  await mount(
    `<paper-dropdown-menu label="C" no-animations><paper-listbox slot="dropdown-content" selected="0">${options}</paper-listbox></paper-dropdown-menu>` +
      `<paper-dropdown-menu-multi label="C" no-animations><paper-listbox slot="dropdown-content" multi selected-values="[0,1,2]">${options}</paper-listbox></paper-dropdown-menu-multi>`,
  );
  const menu = $<PaperDropdownMenu>('paper-dropdown-menu');
  const values = [menu.value];
  for (const index of [1, 2]) {
    $<PaperListbox>('paper-dropdown-menu paper-listbox').selected = index;
    await wait(30);
    values.push(menu.value);
  }
  equal(values.join(' | '), 'Rojo | Azul | Verde', 'normal');
  equal($<PaperDropdownMenu>('paper-dropdown-menu-multi').value, 'Rojo, Azul, Verde', 'múltiple');
});

test('un diálogo declarado en una fila o entre filas se usa sin tocar la lista', async () => {
  for (const markup of [
    '<paper-item>Uno<paper-dialog no-animations><paper-button>ok</paper-button></paper-dialog></paper-item><paper-item>Dos</paper-item>',
    '<paper-item>Uno</paper-item><paper-dialog no-animations><paper-button>ok</paper-button></paper-dialog><paper-item>Dos</paper-item>',
  ]) {
    await mount(`<paper-listbox style="width:300px">${markup}</paper-listbox>`);
    const list = $<PaperListbox>('paper-listbox');
    const element = $<PaperDialog>('paper-dialog');
    equal(list.items.length, 2, 'elementos');
    element.open();
    await until(() => box($('paper-button')).width > 0, 'abierto');
    await wait(60);
    const button = $('paper-button');
    button.focus();
    pressOn(button);
    releaseOn(button);
    await wait(30);
    equal(list.selected ?? null, null, 'pulsar dentro no selecciona');
    equal(document.activeElement, button, 'ni se lleva el foco');
    for (const value of ['ArrowDown', 'ArrowRight', 'End', 'd']) {
      equal(key(button, 'keydown', value).defaultPrevented, false, `${value} queda libre`);
    }
    element.close();
    await until(() => box(button).width === 0, 'cerrado');
  }
});

test('un rótulo dentro de una acción no es otra parada, ni convierte un icono en acción', async () => {
  await mount(
    '<paper-listbox style="width:300px"><paper-item>Uno<paper-icon-button slot="item-action" icon="menu" alt="m"><paper-tooltip>ayuda</paper-tooltip></paper-icon-button></paper-item><paper-icon-item><iron-icon slot="item-icon" icon="menu"><paper-tooltip>i</paper-tooltip></iron-icon>Dos</paper-icon-item></paper-listbox>',
  );
  const list = $<PaperListbox>('paper-listbox');
  const row = $('paper-item');
  row.focus();
  key(row, 'keydown', 'ArrowRight');
  equal(document.activeElement?.localName, 'paper-icon-button', 'al botón');
  key(document.activeElement!, 'keydown', 'ArrowRight');
  equal(document.activeElement?.localName, 'paper-icon-button', 'no al rótulo');
  $('iron-icon').click();
  await wait(30);
  equal(list.selected, 1, 'pulsar el icono selecciona su fila');
});

test('el interruptor no toma un rótulo por etiqueta', async () => {
  await mount(
    '<div><paper-toggle-button aria-label="t"></paper-toggle-button></div><div><paper-toggle-button aria-label="t">\n <paper-tooltip>x</paper-tooltip>\n</paper-toggle-button></div><div><paper-toggle-button>Wifi</paper-toggle-button></div><div><paper-toggle-button>Wifi<paper-tooltip>x</paper-tooltip></paper-toggle-button></div>',
  );
  const [plain, helped, labelled, both] = all('paper-toggle-button').map((one) => box(one).width);
  near(helped!, plain!, 'sin etiqueta');
  near(both!, labelled!, 'con etiqueta');
});

test('el texto suelto en una pieza que no muestra su contenido sigue sin verse', async () => {
  await mount('<div style="width:300px"><paper-input label="n">suelto</paper-input><paper-input label="n"></paper-input><paper-spinner active>suelto</paper-spinner></div>');
  const [first, second] = all('paper-input').map((one) => box(one).height);
  near(first!, second!, 'alto del campo');
  near(box($('paper-spinner')).height, 28, 'alto de la espera');
});

const opened = async (element: PaperDialog) => {
  element.open();
  await until(() => element.opened && box(element).width > 0, 'abierto');
  await wait(80);
};

test('un rótulo antes o después del contenido no cambia los márgenes del diálogo', async () => {
  const measure = async (before: string, after: string) => {
    await mount(`<paper-dialog id="d" no-animations>${before}<h2>t</h2><p style="margin-bottom:0">texto</p>${after}</paper-dialog>`);
    const element = $<PaperDialog>('paper-dialog');
    await opened(element);
    const result = `${Math.round(box(element).height)} ${Math.round(box($('h2')).top - box(element).top)}`;
    element.close();
    await wait(60);
    return result;
  };
  const aside = '<paper-tooltip for="d">x</paper-tooltip>';
  const plain = await measure('', '');
  equal(await measure(aside, ''), plain, 'delante');
  equal(await measure('', aside), plain, 'detrás');
});

test('un diálogo dentro de otro mide igual, y al cerrarse devuelve el foco al de fuera', async () => {
  const nested = '<paper-dialog id="dentro" no-animations><h2>dentro</h2><p>texto</p><div class="buttons"><paper-button dialog-dismiss>no</paper-button></div></paper-dialog>';
  await mount(nested);
  await opened($<PaperDialog>('#dentro'));
  const alone = box($('#dentro'));
  const size = `${Math.round(alone.width)} ${Math.round(alone.height)}`;
  $<PaperDialog>('#dentro').close();
  await wait(60);

  await mount(`<paper-dialog id="fuera" no-animations style="width:420px"><h2>fuera</h2><paper-button id="abrir">abrir</paper-button>${nested}</paper-dialog>`);
  const outer = $<PaperDialog>('#fuera');
  const inner = $<PaperDialog>('#dentro');
  await opened(outer);
  $('#abrir').focus();
  await opened(inner);
  equal(`${Math.round(box(inner).width)} ${Math.round(box(inner).height)}`, size, 'tamaño');
  key(document.activeElement!, 'keydown', 'Escape');
  await until(() => !inner.opened && box(inner).width === 0, 'Escape cierra el de dentro');
  equal(outer.opened, true, 'el de fuera sigue');
  equal(document.activeElement, $('#abrir'), 'foco devuelto');
  await opened(inner);
  $('#dentro paper-button').click();
  await until(() => !inner.opened && box(inner).width === 0, 'descartado el de dentro');
  equal(outer.opened, true, 'descartar el de dentro no cierra el de fuera');
  equal(document.activeElement, $('#abrir'), 'foco devuelto otra vez');
  outer.close();
  await wait(60);
});

test('un aviso encima no impide cerrar el diálogo pulsando fuera', async () => {
  await mount('<paper-dialog no-animations><h2>t</h2></paper-dialog><paper-toast duration="0" text="aviso"></paper-toast>');
  const element = $<PaperDialog>('paper-dialog');
  const toast = $<PaperToast>('paper-toast');
  await opened(element);
  toast.show();
  await wait(500);
  pressOn(document.body);
  releaseOn(document.body);
  await until(() => !element.opened, 'diálogo cerrado');
  equal(toast.opened, true, 'el aviso sigue');
  toast.close();
  await wait(400);
});

test('con un aviso encima, el diálogo modal retiene el foco y el aviso se puede usar', async () => {
  await mount('<paper-button id="fuera">fuera</paper-button><paper-dialog modal no-animations><paper-button id="dentro">dentro</paper-button></paper-dialog><paper-toast duration="0" text="aviso"><paper-button id="deshacer">deshacer</paper-button></paper-toast>');
  const element = $<PaperDialog>('paper-dialog');
  const toast = $<PaperToast>('paper-toast');
  await opened(element);
  toast.show();
  await wait(500);
  $('#deshacer').focus();
  equal(document.activeElement, $('#deshacer'), 'el aviso admite el foco');
  $('#dentro').focus();
  $('#fuera').focus();
  equal(element.contains(document.activeElement), true, 'fuera no');
  equal(key($('#dentro'), 'keydown', 'Tab').defaultPrevented, true, 'el Tab da la vuelta dentro');
  element.close();
  toast.close();
  await wait(500);
});

test('en un área de texto dentro de una fila las teclas son suyas', async () => {
  await mount(`<paper-listbox style="width:500px"><paper-item><span>Nota</span><paper-textarea slot="item-action" label="t"></paper-textarea></paper-item><paper-item><paper-input label="libre"></paper-input></paper-item></paper-listbox>`);
  const area = inside($('paper-textarea'), 'iron-autogrow-textarea').shadowRoot!.querySelector('textarea')!;
  const field = inside($('paper-input'), 'input');
  for (const target of [area, field]) {
    target.focus();
    for (const value of [' ', 'Enter', 'ArrowDown', 'ArrowUp', 'Home', 'd']) {
      equal(key(target, 'keydown', value).defaultPrevented, false, `${target.localName} ${value}`);
    }
  }
  area.click();
  await wait(30);
  equal($<PaperListbox>('paper-listbox').selected ?? null, null, 'pulsar el área de la acción no selecciona');
});

const knobOf = (slider: Element, selector = '.slider-knob') => inside(slider, selector);
/** Arrastre horizontal real sobre la bola, de `dx` píxeles, soltando sobre `on`. */
function slide(target: Element, dx: number): () => void {
  const own = box(target);
  const init = { button: 0, pointerId: 21, bubbles: true, composed: true, cancelable: true, clientY: own.top + own.height / 2 };
  const x = own.left + own.width / 2;
  target.dispatchEvent(new PointerEvent('pointerdown', { ...init, clientX: x }));
  for (const step of [dx / 2, dx]) window.dispatchEvent(new PointerEvent('pointermove', { ...init, clientX: x + step }));
  return () => window.dispatchEvent(new PointerEvent('pointerup', { ...init, clientX: x + dx }));
}

test('en filas, las teclas del deslizador son suyas y a él se llega con las flechas', async () => {
  await mount(
    `<paper-listbox style="width:500px"><paper-item>Uno<paper-slider slot="item-action" value="40" aria-label="s"></paper-slider></paper-item><paper-item>Dos<paper-slider-range slot="item-action" value-start="20" value-end="60" aria-label="r"></paper-slider-range></paper-item></paper-listbox>`,
  );
  const list = $<PaperListbox>('paper-listbox');
  const [first, second] = all('paper-item');
  const slider = $<PaperSlider>('paper-slider');
  const range = $<PaperSliderRange>('paper-slider-range');
  first!.focus();
  key(first!, 'keydown', 'ArrowRight');
  equal(document.activeElement, slider, 'flecha lateral: entra al deslizador');
  key(slider, 'keydown', 'ArrowDown');
  equal(slider.value, 39, 'sus flechas');
  equal(document.activeElement, slider, 'la lista no se mueve');
  key(slider, 'keydown', 'Escape');
  equal(document.activeElement, first, 'Escape vuelve a la fila');
  equal(range.getAttribute('tabindex'), '-1', 'el de otra fila no se tabula');
  key(first!, 'keydown', 'ArrowDown');
  equal(document.activeElement, second, 'segunda fila');
  key(second!, 'keydown', 'ArrowRight');
  equal(range.shadowRoot!.activeElement?.id, 'knob-0', 'entra al doble');
  key(knobOf(range, '#knob-0'), 'keydown', 'ArrowRight');
  equal(range.valueStart, 21, 'sus flechas');
  key(knobOf(range, '#knob-0'), 'keydown', 'Escape');
  equal(document.activeElement, second, 'vuelve');
  equal(list.selected ?? null, null, 'nada seleccionado');
});

test('en filas, a un deslizador con campo también se llega con las flechas y solo se tabula el de la fila', async () => {
  const row = (name: string) => `<paper-item>${name}<paper-slider editable slot="item-action" value="40" aria-label="${name}"></paper-slider></paper-item>`;
  await mount(`<paper-listbox style="width:500px">${row('Uno')}${row('Dos')}</paper-listbox>`);
  const [first, second] = all('paper-item');
  const [one, two] = all('paper-slider') as PaperSlider[];
  first!.focus();
  equal(`${one!.getAttribute('tabindex')} ${two!.getAttribute('tabindex')}`, 'null -1', 'el de otra fila no se tabula');
  key(first!, 'keydown', 'ArrowRight');
  equal(one!.shadowRoot!.activeElement, knobOf(one!), 'flecha lateral: entra a la bola');
  key(knobOf(one!), 'keydown', 'ArrowDown');
  equal(one!.value, 39, 'sus flechas');
  key(knobOf(one!), 'keydown', 'Escape');
  equal(document.activeElement, first, 'Escape vuelve a la fila');
  key(first!, 'keydown', 'ArrowDown');
  equal(document.activeElement, second, 'segunda fila');
  equal(`${one!.getAttribute('tabindex')} ${two!.getAttribute('tabindex')}`, '-1 null', 'ahora se tabula el suyo');
});

test('arrastrar un deslizador o un interruptor no desliza la fila que lo contiene', async () => {
  await mount(
    `<div style="width:500px"><paper-item dismissible><paper-slider value="10" aria-label="s"></paper-slider></paper-item><paper-item dismissible><paper-slider-range value-start="10" value-end="90" aria-label="r"></paper-slider-range></paper-item><paper-item dismissible><paper-toggle-button>t</paper-toggle-button></paper-item></div>`,
  );
  const targets = [knobOf($('paper-slider')), knobOf($('paper-slider-range'), '#knob-0'), inside($('paper-toggle-button'), '[part="button"]')];
  for (const [i, target] of targets.entries()) {
    const row = all('paper-item')[i]!;
    const release = slide(target, 150);
    equal(inside(row, '.surface').style.transform, '', `fila ${i} quieta`);
    release();
    await wait(30);
    equal(row.hasAttribute('dismissed'), false, `fila ${i} sin descartar`);
  }
  equal($<PaperSlider>('paper-slider').value > 10, true, 'el deslizador sí se movió');
});

test('en una barra, los deslizadores toman su color y el globo se ve sobre la página', async () => {
  await mount(
    '<paper-toolbar><paper-slider slot="top" pin value="50" aria-label="s"></paper-slider><paper-slider-range slot="top" aria-label="r"></paper-slider-range></paper-toolbar>',
  );
  const text = getComputedStyle($('paper-toolbar')).color;
  for (const tag of ['paper-slider', 'paper-slider-range']) {
    const knob = inside($(tag), '.slider-knob-inner');
    equal(getComputedStyle(knob).backgroundColor, text, `${tag}: bola`);
  }
  const pin = getComputedStyle(inside($('paper-slider'), '.slider-knob-inner'), '::before').backgroundColor;
  equal(pin !== text, true, 'el globo no va en blanco');
});

test('en un desplegable, el deslizador deja sitio a su globo y cubre el botón', async () => {
  await mount(
    '<div style="padding:80px"><paper-menu-button no-animations ignore-select><paper-button slot="dropdown-trigger" raised>Volumen</paper-button><div slot="dropdown-content"><paper-slider pin value="55" aria-label="s"></paper-slider></div></paper-menu-button></div>',
  );
  const menu = $<PaperMenuButton>('paper-menu-button');
  menu.open();
  const slider = $('paper-slider');
  await until(() => box(slider).height > 0, 'menú abierto');
  await wait(60);
  const panel = box($('div[slot="dropdown-content"]'));
  const knob = box(knobOf(slider));
  equal(knob.top - panel.top >= 24, true, `sitio sobre la bola (${(knob.top - panel.top).toFixed(0)})`);
  equal(panel.height >= box($('paper-button')).height, true, 'más alto que el botón');
  slide(knobOf(slider), 30)();
  await wait(30);
  equal(menu.opened, true, 'arrastrar no lo cierra');
  menu.close();
});

test('en un diálogo, el deslizador ocupa el ancho, con la bola donde el título', async () => {
  const element = await dialog('<paper-slider aria-label="s"></paper-slider><paper-slider-range aria-label="r"></paper-slider-range>');
  const title = textLeft($('h2'));
  for (const tag of ['paper-slider', 'paper-slider-range']) {
    const knob = box(inside($(tag), '.slider-knob-inner'));
    near(knob.left, title, `${tag}: bola del mínimo`, 2);
    near(box($(tag)).width, box(element).width, `${tag}: ancho`);
  }
  slide(knobOf($('paper-slider')), 900)();
  await wait(60);
  equal(element.opened, true, 'soltar fuera no lo cierra');
  equal($<PaperSlider>('paper-slider').value, 100, 'llega al tope');
  element.close();
});

test('en la zona desplazable de un diálogo, el globo del primer deslizador no se recorta', async () => {
  const element = await dialog(
    '<paper-dialog-scrollable><paper-slider pin value="50" aria-label="s"></paper-slider></paper-dialog-scrollable>',
  );
  const area = inside($('paper-dialog-scrollable'), '.scrollable');
  const knob = box(knobOf($('paper-slider')));
  equal(knob.top - box(area).top >= 24, true, `sitio sobre la bola (${(knob.top - box(area).top).toFixed(0)})`);
  element.close();
});

test('en un formulario junto a otros controles, los deslizadores envían su valor', async () => {
  await mount(
    `<form>${rows((row) =>
      row === 1
        ? '<paper-slider slot="item-action" name="volumen" value="30" aria-label="s"></paper-slider>'
        : '<paper-slider-range slot="item-action" name="precio" value-start="5" value-end="50" aria-label="r"></paper-slider-range>',
    )}<paper-checkbox name="casilla" checked>c</paper-checkbox></form>`,
  );
  const data = new FormData($<HTMLFormElement>('form'));
  equal(
    [...data].map(([name, value]) => `${name}=${String(value)}`).join(' '),
    'volumen=30 precio=5 precio=50 casilla=on',
    'datos',
  );
});

const part = (picker: Element, selector: string) => inside(picker, selector);
const swatchIn = (picker: Element, color: string) => part(picker, `.swatch[data-color="${color}"]`);

async function openPicker(picker: PaperSwatchPicker): Promise<void> {
  picker.open();
  await until(() => picker.opened && (picker.shadowRoot!.querySelector('.panel')?.getBoundingClientRect().height ?? 0) > 100, 'selector abierto');
  await wait(450);
}

test('un selector de color en una fila: se llega con las flechas y lo suyo no mueve la lista', async () => {
  await mount(rows((row) => `<paper-swatch-picker slot="item-action" storage-key="" color="#f44336" id="s${row}"></paper-swatch-picker>`));
  const list = $<PaperListbox>('paper-listbox');
  const [first] = all('paper-item');
  const picker = $<PaperSwatchPicker>('#s1');
  first!.focus();
  key(first!, 'keydown', 'ArrowRight');
  equal(document.activeElement, picker, 'flecha lateral');
  await openPicker(picker);
  const chosen = swatchIn(picker, '#f44336');
  equal(picker.shadowRoot!.activeElement, chosen, 'el foco, en el color');
  key(chosen, 'keydown', 'ArrowDown');
  await wait(20);
  equal((picker.shadowRoot!.activeElement as HTMLElement).dataset['name'], 'Rosa 500', 'sus flechas');
  (picker.shadowRoot!.activeElement as HTMLElement).click();
  await until(() => !picker.opened, 'cerrado');
  equal(picker.color, '#e91e63', 'elegido');
  equal(list.selected ?? null, null, 'la fila no se selecciona');
});

test('un selector fijo dentro de un menú: elegir y cambiar de pestaña no lo cierran', async () => {
  await mount(
    '<paper-menu-button no-animations close-on-activate><paper-button slot="dropdown-trigger">m</paper-button><div slot="dropdown-content"><paper-swatch-picker inline storage-key=""></paper-swatch-picker></div></paper-menu-button>',
  );
  const menu = $<PaperMenuButton>('paper-menu-button');
  const picker = $<PaperSwatchPicker>('paper-swatch-picker');
  menu.open();
  await until(() => box(picker).height > 100, 'menú abierto');
  await wait(60);
  swatchIn(picker, '#4caf50').click();
  (picker.shadowRoot!.querySelectorAll('paper-tab')[1] as HTMLElement).click();
  await wait(80);
  equal(`${menu.opened} ${picker.color} ${picker.view}`, 'true #4caf50 list', 'sigue abierto');
  menu.close();
});

test('en un diálogo, elegir un color no lo cierra y Escape cierra antes el selector', async () => {
  const element = await dialog('<paper-swatch-picker storage-key=""></paper-swatch-picker>');
  const picker = $<PaperSwatchPicker>('paper-swatch-picker');
  await openPicker(picker);
  swatchIn(picker, '#2196f3').click();
  await until(() => !picker.opened, 'selector cerrado');
  equal(element.opened, true, 'el diálogo sigue');
  await openPicker(picker);
  key(swatchIn(picker, '#2196f3'), 'keydown', 'Escape');
  await until(() => !picker.opened, 'Escape lo cierra');
  equal(element.opened, true, 'y solo a él');
  element.close();
});

test('en unas páginas, las pestañas del selector no cambian de página', async () => {
  await mount('<neon-animated-pages selected="0" style="width:400px"><neon-animatable><paper-swatch-picker inline storage-key=""></paper-swatch-picker></neon-animatable><neon-animatable>Dos</neon-animatable></neon-animated-pages>');
  const picker = $<PaperSwatchPicker>('paper-swatch-picker');
  (picker.shadowRoot!.querySelectorAll('paper-tab')[1] as HTMLElement).click();
  await wait(60);
  equal(String($<HTMLElement & { selected: unknown }>('neon-animated-pages').selected), '0', 'página');
  equal(picker.view, 'list', 'vista');
});

test('abierto desde una barra, el panel no toma sus colores', async () => {
  await mount('<div style="padding-bottom:20px"><paper-toolbar><paper-swatch-picker slot="top" storage-key=""></paper-swatch-picker></paper-toolbar></div>');
  const picker = $<PaperSwatchPicker>('paper-swatch-picker');
  await openPicker(picker);
  const panel = getComputedStyle(part(picker, '.panel'));
  equal(panel.color, 'rgb(33, 33, 33)', 'texto');
  equal(panel.backgroundColor, 'rgb(255, 255, 255)', 'fondo');
  picker.close();
});

test('arrastrar la rueda o el tirador de un selector no descarta su tarjeta ni su fila', async () => {
  await mount(
    '<iron-swipeable-container style="width:500px"><paper-card dismissible><paper-swatch-picker inline view="custom" storage-key=""></paper-swatch-picker></paper-card><paper-card dismissible><paper-swatch-picker inline view="list" storage-key=""></paper-swatch-picker></paper-card></iron-swipeable-container>',
  );
  const [first, list] = all('paper-swatch-picker');
  const custom = part(first!, 'paper-color-picker');
  for (const target of [part(custom, '#wheel'), part(list!, '.grip'), part(custom, 'paper-slider')]) {
    slide(target, 400)();
    await wait(60);
  }
  equal(all('paper-card').length, 2, 'las dos siguen');
  equal(all('paper-card').map((card) => card.style.transform).join(''), '', 'quietas');
});

test('una lista dentro de un contenedor deslizable: solo se desliza la fila que lo pide', async () => {
  await mount(
    '<iron-swipeable-container style="width:400px"><paper-listbox selected="2"><paper-item id="still">quieta</paper-item><paper-item id="own" dismissible>se cierra</paper-item><paper-item id="last">otra</paper-item></paper-listbox></iron-swipeable-container>',
  );
  const list = $<PaperListbox>('paper-listbox');
  const swiped: Event[] = [];
  $('iron-swipeable-container').addEventListener('iron-swipe', (event) => swiped.push(event));
  slide($('#still'), 350)();
  await wait(100);
  equal(`${swiped.length} ${list.style.transform}${$('#still').style.transform}`, '0 ', 'quietas');
  slide($('#own'), 350)();
  await until(() => swiped.length === 1, 'fila descartada');
  await wait(60);
  equal(`${$<PaperItem>('#own').dismissed} ${list.selectedItem?.id}`, 'true last', 'solo ella; la elegida sigue siendo la misma');
  const first = $<PaperItem>('#still');
  first.focus();
  key(first, 'keydown', 'ArrowDown');
  equal(document.activeElement?.id, 'last', 'las flechas siguen');
});

test('un botón al final de una fila pliega y despliega sin seleccionarla', async () => {
  await mount(
    `${rows((row) => (row === 1 ? '<paper-button slot="item-action" id="ver">ver</paper-button>' : ''))}<iron-collapse trigger="ver" no-animation><p>detalle</p></iron-collapse>`,
  );
  $('#ver').click();
  await wait(30);
  equal($<IronCollapse>('iron-collapse').opened, true, 'abierto');
  equal($<PaperListbox>('paper-listbox').selected ?? null, null, 'fila sin seleccionar');
});

test('en un diálogo, desplegar un pliegue lo agranda y lo recoloca', async () => {
  const element = await dialog('<iron-collapse><div style="height:150px">detalle</div></iron-collapse>');
  const fold = $<IronCollapse>('iron-collapse');
  const before = box(element);
  near(before.bottom - box($('h2')).bottom, 24, 'cerrado, el título no queda pegado abajo');
  fold.show();
  await until(() => !fold.transitioning, 'desplegado');
  await wait(120);
  const after = box(element);
  near(box(fold).height, 150, 'el pliegue entero');
  near(after.bottom - box(fold).bottom, 24, 'su margen de abajo');
  near(after.top + after.height / 2, before.top + before.height / 2, 'sigue centrado', 3);
  fold.hide();
  await until(() => !fold.transitioning, 'recogido');
  await wait(120);
  near(box(element).height, before.height, 'vuelve a su alto', 3);
  element.close();
});

test('un pliegue dentro de un desplegable no lo cierra al abrirse', async () => {
  await mount(
    '<paper-menu-button no-animations><paper-button slot="dropdown-trigger">m</paper-button><div slot="dropdown-content"><paper-button id="mas">más</paper-button><iron-collapse trigger="mas" no-animation><paper-checkbox>extra</paper-checkbox></iron-collapse></div></paper-menu-button>',
  );
  const menu = $<PaperMenuButton>('paper-menu-button');
  menu.open();
  await until(() => box($('#mas')).height > 0, 'menú abierto');
  $('#mas').click();
  await wait(30);
  equal(`${menu.opened} ${$<IronCollapse>('iron-collapse').opened}`, 'true true', 'abiertos');
  menu.close();
});

const panelButton = (panel: Element) => inside(panel, 'button');
const openPanel = async (panel: PaperExpansionPanel) => {
  const done = new Promise((resolve) => panel.addEventListener('paper-expansion-panel-opened', resolve, { once: true }));
  panelButton(panel).click();
  await done;
  await wait(60);
};

test('al abrir un panel, el diálogo que lo contiene se vuelve a ajustar', async () => {
  const element = await dialog('<paper-expansion-panel heading="Más"><div style="height:160px">alto</div></paper-expansion-panel>');
  const before = box(element);
  await openPanel($<PaperExpansionPanel>('paper-expansion-panel'));
  await wait(100);
  const after = box(element);
  equal(after.height > before.height + 120, true, `crece (${before.height} / ${after.height})`);
  near(after.top + after.height / 2, innerHeight / 2, 'sigue centrado', 3);
  element.close();
});

test('en la zona desplazable de un diálogo, las sombras de los paneles tienen sitio', async () => {
  const element = await dialog(
    '<paper-dialog-scrollable><paper-accordion><paper-expansion-panel heading="a">uno</paper-expansion-panel><paper-expansion-panel heading="b">dos</paper-expansion-panel></paper-accordion></paper-dialog-scrollable>',
  );
  const scroller = box(inside($('paper-dialog-scrollable'), '#scrollable'));
  const [a, b] = all('paper-expansion-panel').map(box);
  equal(a!.top - scroller.top >= 7.5, true, `arriba (${a!.top - scroller.top})`);
  equal(scroller.bottom - b!.bottom >= 7.5, true, `abajo (${scroller.bottom - b!.bottom})`);
  near(b!.top, a!.bottom, 'unidos entre sí');
  await openPanel($<PaperExpansionPanel>('paper-expansion-panel'));
  await wait(150);
  const grown = box(inside($('paper-dialog-scrollable'), '#scrollable'));
  equal(grown.bottom - box(all('paper-expansion-panel')[1]!).bottom >= 7.5, true, 'abajo, abierto');
  element.close();
});

test('lo que se mide, puesto en un panel cerrado, se mide al abrirlo', async () => {
  await mount(
    '<div style="width:400px"><paper-expansion-panel heading="h"><paper-tabs selected="1"><paper-tab>Uno</paper-tab><paper-tab>Dos</paper-tab></paper-tabs><paper-slider value="50" aria-label="s"></paper-slider><paper-textarea label="n"></paper-textarea></paper-expansion-panel></div>',
  );
  await openPanel($<PaperExpansionPanel>('paper-expansion-panel'));
  await wait(400);
  const tabs = $('paper-tabs');
  const bar = box(inside(tabs, '#selectionBar'));
  const tab = box(all('paper-tab')[1]!);
  near(bar.left, tab.left, 'barra bajo la pestaña', 2);
  near(bar.width, tab.width, 'con su ancho', 2);
  equal(box($('paper-slider')).width > 150 && box($('paper-textarea')).height > 40, true, 'deslizador y área');
});

test('dentro de un menú desplegable, abrir un panel no cierra el menú', async () => {
  await mount('<paper-menu-button no-animations><paper-button slot="dropdown-trigger">m</paper-button><div slot="dropdown-content" style="width:240px"><paper-expansion-panel heading="h">dentro</paper-expansion-panel></div></paper-menu-button>');
  const menu = $<PaperMenuButton>('paper-menu-button');
  menu.open();
  const panel = $<PaperExpansionPanel>('paper-expansion-panel');
  await until(() => box(panel).height > 20, 'menú abierto');
  await openPanel(panel);
  equal(`${menu.opened} ${panel.opened}`, 'true true', 'abiertos');
  menu.close();
});

test('un desplegable en la cabecera o en el contenido no abre ni cierra el panel', async () => {
  await mount(
    `<div style="width:500px;padding-bottom:200px"><paper-expansion-panel heading="h">${dropdown('slot="item-action" id="head"')}${dropdown('id="body"')}</paper-expansion-panel></div>`,
  );
  const panel = $<PaperExpansionPanel>('paper-expansion-panel');
  for (const id of ['#head', '#body']) {
    if (id === '#body') await openPanel(panel);
    const before = panel.opened;
    const menu = $<PaperDropdownMenu>(id);
    menu.open();
    await until(() => menu.opened && box(menu.querySelectorAll('paper-item')[1]!).height > 20, `${id} abierto`);
    await wait(60);
    (menu.querySelectorAll('paper-item')[0] as HTMLElement).click();
    await wait(80);
    equal(`${panel.opened} ${menu.value}`, `${before} Rojo`, id);
  }
});

test('un panel en un contenedor deslizable: pulsar lo abre y arrastrarlo lo descarta sin abrirlo', async () => {
  await mount('<iron-swipeable-container style="width:400px"><paper-expansion-panel dismissible heading="a" id="a">uno</paper-expansion-panel><paper-expansion-panel dismissible heading="b" id="b">dos</paper-expansion-panel></iron-swipeable-container>');
  const a = $<PaperExpansionPanel>('#a');
  const b = $<PaperExpansionPanel>('#b');
  await openPanel(a);
  equal(all('paper-expansion-panel').length, 2, 'pulsar no descarta');
  let opened = 0;
  b.addEventListener('opened-changed', () => opened++);
  slide(panelButton(b), 350)();
  await until(() => all('paper-expansion-panel').length === 1, 'descartado');
  equal(opened, 0, 'sin abrirse');
});

test('los campos de un panel envían su valor, y su cabecera no envía el formulario', async () => {
  await mount('<form><paper-expansion-panel heading="h" opened><paper-input name="n" value="v" label="n"></paper-input></paper-expansion-panel></form>');
  const form = $<HTMLFormElement>('form');
  let sent = 0;
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    sent++;
  });
  panelButton($('paper-expansion-panel')).click();
  await wait(30);
  equal(`${sent} ${new FormData(form).get('n')}`, '0 v', 'solo el valor');
});

const dayOf = (calendar: Element, iso: string) => inside(calendar, `[data-date="${iso}"]`);
const popupOf = (picker: Element) => inside(picker, '.popup');

async function openDate(picker: PaperDatePicker): Promise<PaperCalendar> {
  picker.noAnimations = true;
  picker.open();
  await until(() => Boolean(picker.calendar?.shadowRoot?.activeElement) && box(popupOf(picker)).height > 0, 'calendario abierto');
  await wait(60);
  return picker.calendar!;
}

/** Lo que hay delante en el centro de `element`, entrando en los shadowRoot. */
function front(element: Element): Element | null {
  const own = box(element);
  const [x, y] = [own.left + own.width / 2, own.top + own.height / 2];
  let found = document.elementFromPoint(x, y);
  while (found?.shadowRoot) {
    const deeper = found.shadowRoot.elementFromPoint(x, y);
    if (!deeper || deeper === found || deeper.getRootNode() !== found.shadowRoot) break;
    found = deeper;
  }
  return found;
}

const wholeInView = (element: Element, label: string) => {
  const own = box(element);
  const fits = own.top >= -0.5 && own.left >= -0.5 && own.bottom <= window.innerHeight + 0.5 && own.right <= window.innerWidth + 0.5;
  equal(fits, true, `${label} (${own.top.toFixed(0)}–${own.bottom.toFixed(0)} de ${window.innerHeight})`);
};

test('un calendario desplegado dentro de un diálogo se ve entero, y elegir no cierra el diálogo', async () => {
  const element = await dialog(
    '<paper-dialog-scrollable><p>uno</p><paper-date-picker label="Vence" value="2026-04-05"></paper-date-picker><paper-date-picker-range label="Periodo" value="2026-04-05/2026-04-10"></paper-date-picker-range></paper-dialog-scrollable>',
  );
  for (const picker of all('paper-date-picker, paper-date-picker-range') as PaperDatePicker[]) {
    const calendar = await openDate(picker);
    wholeInView(popupOf(picker), picker.localName);
    const target = dayOf(calendar, '2026-04-14');
    equal(front(target)?.closest('button'), target, `${picker.localName}: el día está delante`);
    target.click();
    if (picker.localName === 'paper-date-picker-range') dayOf(calendar, '2026-04-17').click();
    await until(() => !picker.opened && box(popupOf(picker)).height === 0, 'cerrado');
    equal(element.opened, true, `${picker.localName}: el diálogo sigue`);
  }
  element.close();
  await wait(60);
});

test('un diálogo con fondo dentro de otro queda delante del fondo, que vuelve al cerrarlo', async () => {
  await mount(
    '<paper-dialog id="fuera" with-backdrop no-animations><h2>fuera</h2><div style="width:360px;height:380px">alto</div><paper-dialog id="dentro" with-backdrop no-animations><h2>dentro</h2><div class="buttons"><paper-button>ok</paper-button></div></paper-dialog></paper-dialog>',
  );
  const outer = $<PaperDialog>('#fuera');
  const inner = $<PaperDialog>('#dentro');
  await opened(outer);
  const backdrop = outer.backdropElement;
  equal(backdrop.parentNode, document.body, 'con uno, en body');
  await opened(inner);
  equal(front($('#dentro paper-button'))?.closest('paper-button') ?? null, $('#dentro paper-button'), 'el de dentro está delante');
  equal(front($('#fuera > h2')), backdrop, 'el de fuera, detrás del fondo');
  backdrop.click();
  await until(() => !inner.opened, 'pulsar el fondo cierra el de dentro');
  await wait(300);
  equal(outer.opened, true, 'el de fuera sigue');
  equal(backdrop.parentNode, document.body, 'el fondo vuelve a body');
  equal(front($('#fuera > h2'))?.localName, 'h2', 'el de fuera, delante');
  outer.close();
  await wait(300);
});

test('lo que se abre dentro de una página con barra y cajón sale por delante de los dos', async () => {
  await mount(`<app-drawer-layout><app-drawer slot="drawer">Cajón</app-drawer>
    <app-header-layout><app-header slot="header" fixed><app-toolbar id="barra">Barra</app-toolbar></app-header>
      <div style="position:absolute;z-index:5;top:0;left:0;right:0;height:90px">de la página</div>
      <div style="height:200px"></div>
      <paper-dialog with-backdrop no-animations><h2>diálogo</h2><div class="buttons"><paper-button>ok</paper-button></div></paper-dialog>
      <paper-side-sheet headline="hoja" modal></paper-side-sheet>
      <div id="propio"></div>
    </app-header-layout></app-drawer-layout>`);
  // Una hoja puede estar también en el shadow root de un elemento de la aplicación.
  const root = $('#propio').attachShadow({ mode: 'open' });
  root.innerHTML = '<paper-side-sheet headline="otra" modal></paper-side-sheet>';
  const at = (x: number, y: number) => document.elementFromPoint(x, y);
  const bar = () => {
    const { left, top } = box($('#barra'));
    return Boolean(at(left + 40, top + 30)?.closest('app-header'));
  };
  await until(bar, 'con todo cerrado, la barra tapa lo de la página');

  const dialog = $<PaperDialog>('paper-dialog');
  await opened(dialog);
  equal(front($('paper-dialog paper-button'))?.closest('paper-button') ?? null, $('paper-dialog paper-button'), 'el diálogo, delante de su fondo');
  equal(front($('#barra')), dialog.backdropElement, 'la barra, detrás del fondo');
  dialog.close();
  await until(bar, 'cerrado el diálogo, la barra otra vez');

  for (const sheet of [$('paper-side-sheet'), root.querySelector('paper-side-sheet')!] as (HTMLElement & { opened: boolean })[]) {
    sheet.opened = true;
    const where = sheet.getRootNode() === root ? 'en un shadow root' : 'en la página';
    await until(() => at(innerWidth - 30, 20)?.closest('paper-side-sheet, #propio') === (sheet.getRootNode() === root ? $('#propio') : sheet), `${where}: el título de la hoja, delante de la barra`);
    sheet.opened = false;
    await until(bar, `${where}: cerrada la hoja, la barra otra vez`);
  }
});

test('un selector modal dentro de un diálogo se puede usar', async () => {
  const element = await dialog('<paper-date-picker modal label="Aviso" value="2026-04-05"></paper-date-picker>');
  element.withBackdrop = true;
  await wait(60);
  const picker = $<PaperDatePicker>('paper-date-picker');
  const calendar = await openDate(picker);
  await wait(200);
  const target = dayOf(calendar, '2026-04-14');
  equal(front(target)?.closest('button'), target, 'el día está delante del fondo');
  target.click();
  await until(() => !picker.opened, 'cerrado');
  await wait(300);
  equal(`${picker.value} ${element.opened}`, '2026-04-14 true', 'elegido y el diálogo sigue');
  element.close();
  await wait(300);
});

test('en una fila: abrir el calendario, moverse y elegir no tocan la lista', async () => {
  await mount(
    '<paper-listbox style="width:500px"><paper-item>Uno<paper-date-picker slot="item-action" label="Fecha" value="2026-04-05"></paper-date-picker></paper-item><paper-item>Dos</paper-item></paper-listbox>',
  );
  const picker = $<PaperDatePicker>('paper-date-picker');
  inside(picker, '.toggle').click();
  await wait(30);
  const calendar = await openDate(picker);
  const listbox = $<PaperListbox>('paper-listbox');
  key(calendar.shadowRoot!.activeElement!, 'keydown', 'ArrowDown');
  await settle(calendar);
  await wait(30);
  equal((calendar.shadowRoot!.activeElement as HTMLElement).dataset['date'], '2026-04-12', 'la flecha es del calendario');
  dayOf(calendar, '2026-04-14').click();
  await until(() => !picker.opened, 'cerrado');
  equal(`${picker.value} ${listbox.selected ?? 'nada'}`, '2026-04-14 nada', 'la lista no se entera');
});

test('en el contenido de un menú, elegir una fecha no cierra el menú', async () => {
  await mount(
    '<paper-menu-button no-animations ignore-select><paper-button slot="dropdown-trigger">m</paper-button><div slot="dropdown-content" style="padding:8px;width:260px"><paper-date-picker label="Fecha" value="2026-04-05"></paper-date-picker><paper-calendar value="2026-04-05"></paper-calendar></div></paper-menu-button>',
  );
  const menu = $<PaperMenuButton>('paper-menu-button');
  menu.open();
  await wait(100);
  dayOf($('paper-calendar'), '2026-04-07').click();
  const picker = $<PaperDatePicker>('paper-date-picker');
  const calendar = await openDate(picker);
  dayOf(calendar, '2026-04-14').click();
  await until(() => !picker.opened, 'cerrado el calendario');
  await wait(60);
  equal(`${picker.value} ${menu.opened}`, '2026-04-14 true', 'el menú sigue');
  menu.close();
  await wait(100);
});

test('arrastrar un intervalo en un calendario no desliza lo que lo contiene', async () => {
  await mount(
    '<iron-swipeable-container style="width:320px"><paper-calendar range value="2026-04-05/2026-04-10"></paper-calendar></iron-swipeable-container>',
  );
  const calendar = $<PaperCalendar>('paper-calendar');
  const before = box(calendar).left;
  const release = slide(dayOf(calendar, '2026-04-14'), 120);
  await wait(30);
  near(box(calendar).left, before, 'quieto');
  release();
  await wait(60);
  equal(calendar.isConnected, true, 'sigue');
});

test('en un panel plegable, usar el selector no pliega el panel', async () => {
  await mount('<paper-expansion-panel heading="h" style="width:360px"><paper-date-picker label="Salida" value="2026-04-05"></paper-date-picker><paper-calendar></paper-calendar></paper-expansion-panel>');
  const element = $<PaperExpansionPanel>('paper-expansion-panel');
  await openPanel(element);
  const picker = $<PaperDatePicker>('paper-date-picker');
  const calendar = await openDate(picker);
  dayOf(calendar, '2026-04-14').click();
  await until(() => !picker.opened, 'cerrado');
  equal(`${picker.value} ${element.opened}`, '2026-04-14 true', 'sigue abierto');
  equal(box($('paper-calendar')).width, 304, 'el calendario suelto mide lo suyo');
});

test('en una barra, el campo de fecha cabe en una altura', async () => {
  await mount('<paper-toolbar style="width:500px"><span slot="top" class="title">t</span><paper-date-picker slot="top" no-label-float label="Fecha" style="width:180px"></paper-date-picker></paper-toolbar>');
  const bar = box($('paper-toolbar'));
  const own = box($('paper-date-picker'));
  equal(own.top >= bar.top && own.bottom <= bar.bottom, true, 'cabe');
  near(own.top + own.height / 2, bar.top + bar.height / 2, 'centrado');
});

test('app-layout: barra, cabecera y cajón encajan con las demás piezas', async () => {
  await mount(`<app-header id="h" condenses style="width:420px">
      <paper-tooltip animation="none">ayuda</paper-tooltip>
      <app-toolbar id="fija"><paper-icon-button icon="menu" alt="m" drawer-toggle="cajon"></paper-icon-button><div main-title>Título</div><paper-input label="Buscar" no-label-float style="width:120px"></paper-input></app-toolbar>
      <app-toolbar><paper-tabs bottom-item selected="0" style="width:300px"><paper-tab>Uno</paper-tab><paper-tab>Dos</paper-tab></paper-tabs></app-toolbar>
    </app-header>
    <app-drawer id="cajon" close-on-activate>
      <paper-listbox><paper-item>Uno</paper-item><paper-item id="dos">Dos</paper-item></paper-listbox>
      <paper-toggle-button id="t" aria-label="t"></paper-toggle-button>
    </app-drawer>`);
  const header = $<AppHeader>('#h');
  await until(() => header._height > 0, 'medida');
  equal(header._stickyEl?.id, 'fija', 'un rótulo no es la pieza fija');
  const bar = box($('#fija'));
  const field = box($('paper-input'));
  equal(field.top >= bar.top && field.bottom <= bar.bottom, true, 'el campo cabe en la barra');
  near(field.top + field.height / 2, bar.top + bar.height / 2, 'y va centrado');
  all('paper-tab')[1]!.click();
  await wait(30);
  equal($<HTMLElement & { selected: unknown }>('paper-tabs').selected, 1, 'las pestañas abajo de la barra se eligen');
  const drawer = $<AppDrawer>('#cajon');
  $('[drawer-toggle]').click();
  equal(drawer.opened, true, 'el botón de la barra abre el cajón');
  await wait(250);
  $('#t').click();
  await wait(30);
  equal(`${drawer.opened} ${$<HTMLElement & { checked: boolean }>('#t').checked}`, 'true true', 'un interruptor dentro no lo cierra');
  $('#dos').click();
  await until(() => !drawer.opened, 'elegir en la lista lo cierra');
});

test('iron-filter dentro de la lista que filtra no es una fila ni se oculta', async () => {
  fixture.innerHTML = `<paper-listbox id="filtrada"><iron-filter for="filtrada" query="dos"></iron-filter><paper-item>Uno</paper-item><paper-item>Dos</paper-item><paper-tooltip>Ayuda</paper-tooltip></paper-listbox>`;
  const list = fixture.querySelector('paper-listbox') as HTMLElement & { items: Element[] };
  const filter = fixture.querySelector('iron-filter')!;
  await settle(filter);
  await until(() => (fixture.querySelector('paper-item') as HTMLElement).hidden, 'filtrado');
  equal(list.items.length, 2, 'filas de la lista');
  equal(`${filter.hasAttribute('hidden')} ${fixture.querySelector('paper-tooltip')!.hasAttribute('hidden')}`, 'false false', 'piezas aparte');
  equal(filter.count, 1, 'una fila cumple');
});

test('iron-sort e iron-filter dentro de la lista: no son filas ni se mueven', async () => {
  fixture.innerHTML = `<paper-listbox id="ordenada"><iron-sort for="ordenada" by="-text"></iron-sort><iron-filter for="ordenada" query="-tres"></iron-filter><paper-item>Uno</paper-item><paper-tooltip>Ayuda</paper-tooltip><paper-item>Dos</paper-item><paper-item>Tres</paper-item></paper-listbox>`;
  const list = fixture.querySelector('paper-listbox') as HTMLElement & { items: Element[] };
  await until(() => list.lastElementChild!.textContent === 'Dos', 'ordenada');
  equal([...list.children].map((child) => child.localName === 'paper-item' ? child.textContent : child.localName).join(','), 'iron-sort,iron-filter,Uno,paper-tooltip,Tres,Dos', 'las piezas aparte en su sitio');
  equal(list.items.length, 3, 'filas de la lista');
  equal((list.children[4] as HTMLElement).hidden, true, 'el filtro sigue ocultando la suya');
});

test('iron-group dentro de una lista no es una fila; sus grupos llegan a iron-list', async () => {
  fixture.innerHTML = `<paper-listbox id="lista-grupos"><iron-group id="g" by="tipo" aggregate="n: count"></iron-group><paper-item>Uno</paper-item></paper-listbox><iron-list id="lg"><template><paper-item>[[item.label]] [[item.n]]</paper-item></template></iron-list>`;
  const list = fixture.querySelector('paper-listbox') as HTMLElement & { items: Element[] };
  const group = fixture.querySelector('iron-group')!;
  group.for = 'lg';
  group.items = [{ tipo: 'a' }, { tipo: 'b' }, { tipo: 'a' }];
  const target = fixture.querySelector('#lg') as HTMLElement & { items?: Array<{ label: string; n: number }> };
  await until(() => target.items?.map((g) => `${g.label} ${g.n}`).join() === 'a 2,b 1', 'grupos en la lista');
  equal(list.items.length, 1, 'filas de la lista');
});

test('iron-paginate dentro de una lista no es una fila; los botones de Paper se desactivan', async () => {
  fixture.innerHTML = `<paper-listbox id="lp"><iron-paginate id="pp" page-size="2" for="lgp" next-from="sig"></iron-paginate><paper-item>Uno</paper-item></paper-listbox><paper-button id="sig">Siguiente</paper-button><iron-list id="lgp"><template><paper-item>[[item]]</paper-item></template></iron-list>`;
  const list = fixture.querySelector('paper-listbox') as HTMLElement & { items: Element[] };
  const pager = fixture.querySelector('iron-paginate')!;
  pager.items = ['a', 'b', 'c'];
  const target = fixture.querySelector('#lgp') as HTMLElement & { items?: string[] };
  await until(() => target.items?.join() === 'a,b', 'primera página');
  (fixture.querySelector('#sig') as HTMLElement).click();
  await until(() => target.items?.join() === 'c', 'siguiente');
  equal(`${list.items.length} ${(fixture.querySelector('#sig') as HTMLElement & { disabled: boolean }).disabled}`, '1 true', 'fila y botón');
});

test('iron-cache dentro de una lista no es una fila; iron-paginate e iron-ajax la usan solo con el marcado', async () => {
  const folder = new URL('../../iron-cache/test/', import.meta.url).href.replace('/dist/', '/');
  fixture.innerHTML = `<paper-listbox id="lc"><iron-cache id="cc" stats-to="ec" stats-format="{entries} {coalesced}" clear-from="vc"></iron-cache><paper-item>Uno</paper-item></paper-listbox>
    <iron-paginate src="${folder}paginas/{page}.json" items-path="data" total-path="meta.total" cache="cc" for="lcl"></iron-paginate>
    <iron-list id="lcl"><template><paper-item>[[item.n]]</paper-item></template></iron-list>
    <iron-ajax id="a1" url="${folder}datos.json" cache="cc"></iron-ajax><iron-ajax id="a2" url="${folder}datos.json" cache="cc"></iron-ajax>
    <paper-button id="vc">Vaciar</paper-button><span id="ec"></span>`;
  const list = fixture.querySelector('paper-listbox') as HTMLElement & { items: Element[] };
  const cache = fixture.querySelector('iron-cache')!;
  const target = fixture.querySelector('#lcl') as HTMLElement & { items?: Array<{ n: number }> };
  await until(() => target.items?.length === 10, 'primera página por la caché');
  const [a1, a2] = [...fixture.querySelectorAll('iron-ajax')];
  await Promise.all([a1!.generateRequest().completes, a2!.generateRequest().completes]);
  equal(`${list.items.length} ${cache.size} ${a2!.lastRequest?.fromCache}`, '1 2 true', 'no es fila; una página y una respuesta guardadas, compartida');
  await until(() => fixture.querySelector('#ec')!.textContent === '2 1', 'estadísticas en el texto');
  (fixture.querySelector('#vc') as HTMLElement).click();
  equal(`${cache.size} ${getComputedStyle(cache).display}`, '0 none', 'paper-button la vacía; no ocupa sitio');
});

/* ------------------------------------------- divisor, pasos, hoja y hora */

/** `true` si lo de delante en el centro de `element` es él o algo suyo. */
const ownsFront = (element: Element) => {
  const hit = front(element);
  return hit !== null && (hit === element || element.contains(hit) || Boolean(element.shadowRoot?.contains(hit)));
};

test('paper-divider: entre las opciones de un menú no es una opción; en una tarjeta ocupa el ancho', async () => {
  await mount(`<paper-dropdown-menu label="Orden" no-animations>
      <paper-listbox slot="dropdown-content" selected="1"><paper-item>Nombre</paper-item><paper-divider></paper-divider><paper-item>Fecha</paper-item></paper-listbox>
    </paper-dropdown-menu>
    <paper-card style="width:300px"><div class="card-content">Arriba</div><paper-divider></paper-divider><div class="card-actions"><paper-button>Uno</paper-button><paper-divider vertical></paper-divider><paper-button>Dos</paper-button></div></paper-card>`);
  const menu = $<PaperDropdownMenu>('paper-dropdown-menu');
  const listbox = $<PaperListbox>('paper-listbox');
  equal(`${listbox.items.length} ${menu.selectedItemLabel}`, '2 Fecha', 'dos opciones; la segunda es Fecha');
  const card = $('paper-card');
  const line = card.querySelector('paper-card > paper-divider')!;
  near(box(line).width, box(card).width, 'de lado a lado');
  const upright = card.querySelector('paper-divider[vertical]')!;
  const button = card.querySelector('paper-button')!;
  near(box(upright).top + box(upright).height / 2, box(button).top + box(button).height / 2, 'vertical, centrado con los botones');
  equal(box(upright).height >= 20 && box(upright).width === 1, true, 'con alto propio aunque la fila no sea flex');
});

test('paper-timepicker en una fila: abrir, moverse y elegir no tocan la lista', async () => {
  await mount(
    '<paper-listbox style="width:500px"><paper-item>Uno<paper-timepicker slot="item-action" label="Hora" value="10:00" no-animations></paper-timepicker></paper-item><paper-item>Dos</paper-item></paper-listbox>',
  );
  const picker = $<PaperTimepicker>('paper-timepicker');
  const listbox = $<PaperListbox>('paper-listbox');
  inside(picker, '.toggle').click();
  const hours = inside(picker, 'paper-listbox') as unknown as PaperListbox;
  await until(() => picker.opened && box(inside(picker, '.popup')).height > 0 && hours.focusedItem !== null, 'lista abierta');
  await wait(30);
  const row = listbox.focusedItem;
  key(hours.focusedItem!, 'keydown', 'ArrowDown');
  await wait(30);
  equal(`${hours.focusedItem?.textContent} ${listbox.focusedItem === row}`, '10:30 true', 'la flecha es de la lista de horas');
  (hours.focusedItem as HTMLElement).click();
  await until(() => !picker.opened, 'cerrada');
  equal(`${picker.value} ${listbox.selected ?? 'nada'}`, '10:30 nada', 'la lista no se entera');
});

test('paper-timepicker en un diálogo: elegir una hora no cierra el diálogo', async () => {
  await mount('<paper-dialog opened no-animations><paper-timepicker label="Hora" value="08:00" no-animations></paper-timepicker></paper-dialog>');
  const dialog = $<PaperDialog>('paper-dialog');
  await until(() => getComputedStyle(dialog).display !== 'none', 'diálogo abierto');
  const picker = $<PaperTimepicker>('paper-timepicker');
  picker.open();
  const hours = inside(picker, 'paper-listbox') as unknown as PaperListbox;
  await until(() => box(inside(picker, '.popup')).height > 0 && hours.items.length > 0, 'lista abierta');
  await wait(60);
  const item = hours.items[20] as HTMLElement;
  item.scrollIntoView({ block: 'nearest' });
  equal(ownsFront(item), true, 'la lista, delante del diálogo');
  item.click();
  await until(() => !picker.opened, 'lista cerrada');
  equal(`${picker.value} ${dialog.opened}`, '10:00 true', 'elegida; el diálogo sigue');
});

test('paper-bottom-sheet: dentro de una lista no es una fila; sus opciones cierran con su valor', async () => {
  await mount(`<paper-listbox><paper-item>Uno</paper-item>
      <paper-bottom-sheet no-animation><paper-listbox><paper-icon-item dialog-confirm value="copiar">Copiar</paper-icon-item><paper-divider></paper-divider><paper-icon-item dialog-confirm value="borrar">Borrar</paper-icon-item></paper-listbox></paper-bottom-sheet>
      <paper-item>Dos</paper-item></paper-listbox>`);
  const outer = $<PaperListbox>('paper-listbox');
  const sheet = $<PaperBottomSheet>('paper-bottom-sheet');
  const inner = sheet.querySelector('paper-listbox') as unknown as PaperListbox;
  equal(`${outer.items.length} ${inner.items.length}`, '2 2', 'ni la hoja ni el divisor son filas');
  let reason: { confirmed?: boolean; value?: unknown } = {};
  sheet.addEventListener('iron-overlay-closed', (event) => (reason = (event as CustomEvent).detail));
  sheet.open();
  await until(() => getComputedStyle(sheet).display !== 'none' && box(sheet).height > 0, 'abierta');
  near(box(sheet).bottom, window.innerHeight, 'pegada abajo');
  (inner.items[1] as HTMLElement).click();
  await until(() => !sheet.opened && reason.confirmed !== undefined, 'cerrada');
  equal(`${reason.confirmed} ${reason.value} ${outer.selected ?? 'nada'}`, 'true borrar nada', 'su valor; la lista de fuera no se entera');
});

test('paper-bottom-sheet con un selector de hora: la lista de horas se abre delante de la hoja', async () => {
  await mount('<paper-bottom-sheet no-animation><h2>Recordar</h2><div style="padding:0 24px 24px"><paper-timepicker label="Hora" value="09:00" no-animations></paper-timepicker></div></paper-bottom-sheet>');
  const sheet = $<PaperBottomSheet>('paper-bottom-sheet');
  sheet.open();
  await until(() => getComputedStyle(sheet).display !== 'none' && box(sheet).height > 0, 'abierta');
  const picker = $<PaperTimepicker>('paper-timepicker');
  picker.open();
  const hours = inside(picker, 'paper-listbox') as unknown as PaperListbox;
  await until(() => box(inside(picker, '.popup')).height > 0 && hours.items.length > 0, 'lista abierta');
  await wait(60);
  const popup = box(inside(picker, '.popup'));
  equal(popup.top >= 0 && popup.bottom <= window.innerHeight + 1, true, 'cabe en la pantalla');
  const item = hours.selectedItem as HTMLElement;
  equal(ownsFront(item), true, 'delante de la hoja');
  item.click();
  await until(() => !picker.opened, 'lista cerrada');
  equal(`${picker.value} ${sheet.opened}`, '09:00 true', 'la hoja sigue abierta');
  sheet.close();
});

test('paper-stepper linear: valida los campos de Paper del paso, y elegir en un menú no cambia de paso', async () => {
  await mount(`<paper-card style="width:600px"><div class="card-content"><paper-stepper linear no-animation>
      <paper-step label="Datos">
        <paper-input label="Nombre" required></paper-input>
        <paper-date-picker label="Día" required></paper-date-picker>
        <paper-timepicker label="Hora" required no-animations></paper-timepicker>
        <paper-dropdown-menu label="Sala" no-animations><paper-listbox slot="dropdown-content"><paper-item>A</paper-item><paper-item>B</paper-item></paper-listbox></paper-dropdown-menu>
      </paper-step>
      <paper-step label="Fin">Listo</paper-step>
    </paper-stepper></div></paper-card>`);
  const stepper = $<PaperStepper>('paper-stepper');
  equal(stepper.next(), false, 'vacío no avanza');
  await settle(stepper);
  equal(all('paper-input[required], paper-date-picker, paper-timepicker').map((one) => String((one as HTMLElement & { invalid: boolean }).invalid)).join(), 'true,true,true', 'los tres marcados');
  const menu = $<PaperDropdownMenu>('paper-dropdown-menu');
  menu.open();
  const room = menu.querySelector('paper-item:last-child') as HTMLElement;
  await until(() => box(room).height > 0, 'menú abierto');
  room.click();
  await until(() => !menu.opened, 'menú cerrado');
  equal(`${menu.selectedItemLabel} ${stepper.selected}`, 'B 0', 'el menú elige; el paso no cambia');
  ($('paper-input') as HTMLElement & { value: string }).value = 'Ana';
  $<PaperDatePicker>('paper-date-picker').value = '2026-12-11';
  $<PaperTimepicker>('paper-timepicker').value = '10:00';
  await settle(stepper);
  equal(stepper.next(), true, 'completo avanza');
  await settle(stepper);
  equal(stepper.selected, 1, 'en Fin');
});

test('paper-listbox required: el stepper linear y el iron-form la validan solo con el marcado', async () => {
  await mount(`<paper-stepper linear no-animation>
      <paper-step label="Cliente"><paper-listbox id="cli" required error-message="Elige un cliente"><paper-item>Ana</paper-item><paper-item>Luis</paper-item></paper-listbox></paper-step>
      <paper-step label="Productos"><paper-listbox id="pro" multi required><paper-item checkbox>Bolso</paper-item><paper-item checkbox>Cartera</paper-item></paper-listbox></paper-step>
      <paper-step label="Fin">Listo</paper-step>
    </paper-stepper>
    <iron-form><form><paper-listbox id="frm" required><paper-item>Uno</paper-item></paper-listbox></form></iron-form>`);
  const stepper = $<PaperStepper>('paper-stepper');
  const client = $<PaperListbox>('#cli');
  equal(`${stepper.next()} ${stepper.selected} ${client.invalid}`, 'false 0 true', 'sin cliente no avanza y la lista se marca');
  await settle(stepper);
  equal(stepper.steps[0]!.invalid, true, 'el paso, con error');
  (client.items[0] as HTMLElement).click();
  await settle(stepper);
  await wait(0);
  equal(`${client.invalid} ${stepper.steps[0]!.invalid} ${stepper.next()}`, 'false false true', 'elegir lo corrige y avanza');
  await settle(stepper);
  equal(stepper.next(), false, 'sin productos no avanza');
  ($<PaperListbox>('#pro').items[1] as HTMLElement).click();
  await settle(stepper);
  equal(`${stepper.next()} ${stepper.selected}`, 'true 2', 'con un producto, al final');
  const form = fixture.querySelector('iron-form') as HTMLElement & { validate(): boolean };
  equal(`${form.validate()} ${$<PaperListbox>('#frm').invalid}`, 'false true', 'iron-form también la valida');
});


/** Escribe en un `paper-autocomplete` como el usuario. */
function typeIn(auto: PaperAutocomplete, text: string): HTMLInputElement {
  const native = inside(inside(auto, 'paper-input'), 'input') as HTMLInputElement;
  native.value = text;
  native.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
  return native;
}

test('paper-autocomplete en una fila: escribir, flechas, Intro y clic no tocan la lista', async () => {
  await mount(`<paper-listbox style="width:500px"><paper-item>Uno<paper-autocomplete slot="item-action" label="Cliente" no-animations>
      <paper-item value="a">Ana</paper-item><paper-item value="l">Luis</paper-item></paper-autocomplete></paper-item><paper-item>Dos</paper-item></paper-listbox>`);
  const auto = $<PaperAutocomplete>('paper-autocomplete');
  const listbox = $<PaperListbox>('paper-listbox');
  equal(listbox.items.length, 2, 'las opciones no son filas de la lista');
  const native = typeIn(auto, '');
  native.focus();
  await settle(auto);
  key(native, 'keydown', 'ArrowDown');
  key(native, 'keydown', 'ArrowDown');
  await until(() => auto.opened, 'abierta');
  equal(auto.activeItem?.textContent, 'Luis', 'las flechas son del campo');
  key(native, 'keydown', 'Enter');
  await until(() => !auto.opened, 'cerrada');
  equal(`${auto.value} ${listbox.selected ?? 'nada'}`, 'l nada', 'Intro elige; la lista no se entera');
  typeIn(auto, 'an');
  await until(() => auto.opened && box(inside(auto, '.popup')).height > 0, 'abierta otra vez');
  (auto.visibleOptions[0] as HTMLElement).click();
  await until(() => !auto.opened, 'cerrada con clic');
  equal(`${auto.value} ${listbox.selected ?? 'nada'}`, 'a nada', 'el clic tampoco');
});

test('paper-country-picker en una fila: abrir, buscar, Intro y clic no tocan la lista', async () => {
  await mount(`<paper-listbox style="width:500px"><paper-item>Uno<paper-country-picker slot="item-action" label="País" value="CR" no-animations></paper-country-picker></paper-item><paper-item>Dos</paper-item></paper-listbox>`);
  const picker = $('paper-country-picker') as PaperAutocomplete;
  const listbox = $<PaperListbox>('paper-listbox');
  const native = inside(inside(picker, 'paper-input'), 'input') as HTMLInputElement;
  native.focus();
  native.click();
  await until(() => picker.opened && box(inside(picker, '.popup')).height > 0, 'abierta');
  typeIn(picker, 'guinea');
  key(native, 'keydown', 'ArrowDown');
  key(native, 'keydown', 'Enter');
  await until(() => !picker.opened, 'cerrada');
  equal(`${picker.value} ${listbox.selected ?? 'nada'}`, 'GQ nada', 'Intro elige el país; la lista no se entera');
  native.click();
  await until(() => picker.opened && box(inside(picker, '.popup')).height > 0, 'abierta otra vez');
  picker.visibleOptions[0]!.click();
  await until(() => !picker.opened, 'cerrada con clic');
  equal(`${picker.value} ${listbox.selected ?? 'nada'}`, 'AI nada', 'el clic tampoco');
});

test('paper-autocomplete en un diálogo: elegir con clic no lo cierra; Escape cierra solo las sugerencias', async () => {
  await mount(`<paper-dialog opened no-animations><paper-autocomplete label="Cliente" no-animations>
      <paper-item value="a">Ana</paper-item><paper-item value="l">Luis</paper-item></paper-autocomplete></paper-dialog>`);
  const dialog = $<PaperDialog>('paper-dialog');
  await until(() => getComputedStyle(dialog).display !== 'none', 'diálogo abierto');
  const auto = $<PaperAutocomplete>('paper-autocomplete');
  const native = typeIn(auto, 'lu');
  native.focus();
  await until(() => auto.opened && box(inside(auto, '.popup')).height > 0, 'sugerencias abiertas');
  await wait(60);
  const item = auto.visibleOptions[0]!;
  equal(ownsFront(item), true, 'las sugerencias, delante del diálogo');
  item.click();
  await until(() => !auto.opened, 'cerradas');
  equal(`${auto.value} ${dialog.opened}`, 'l true', 'elegida; el diálogo sigue');
  typeIn(auto, 'a');
  await until(() => auto.opened, 'abiertas otra vez');
  key(native, 'keydown', 'Escape');
  await until(() => !auto.opened, 'Escape las cierra');
  await wait(30);
  equal(dialog.opened, true, 'el diálogo sigue abierto');
  key(native, 'keydown', 'Escape');
  await wait(30);
  equal(`${auto.text}|${auto.value}|${dialog.opened}`, '||true', 'la segunda borra; el diálogo sigue');
  key(native, 'keydown', 'Escape');
  await until(() => !dialog.opened, 'vacío: Escape cierra el diálogo');
});

test('paper-autocomplete no-escape en un diálogo: Escape va directo al diálogo', async () => {
  await mount(`<paper-dialog opened no-animations><paper-autocomplete label="Cliente" no-escape no-animations>
      <paper-item value="a">Ana</paper-item><paper-item value="l">Luis</paper-item></paper-autocomplete></paper-dialog>`);
  const dialog = $<PaperDialog>('paper-dialog');
  await until(() => getComputedStyle(dialog).display !== 'none', 'diálogo abierto');
  const auto = $<PaperAutocomplete>('paper-autocomplete');
  const native = typeIn(auto, 'lu');
  native.focus();
  await until(() => auto.opened, 'sugerencias abiertas');
  key(native, 'keydown', 'Escape');
  await until(() => !dialog.opened && !auto.opened, 'se cierran el diálogo y las sugerencias');
  equal(auto.text, 'lu', 'no borra');
});

test('paper-autocomplete required: el stepper linear y el iron-form lo validan solo con el marcado', async () => {
  await mount(`<paper-stepper linear no-animation>
      <paper-step label="Cliente"><paper-autocomplete id="cli" required require-selection no-animations><paper-item value="a">Ana</paper-item></paper-autocomplete></paper-step>
      <paper-step label="Fin">Listo</paper-step>
    </paper-stepper>
    <iron-form><form><paper-autocomplete id="frm" name="cliente" required><paper-item value="u">Uno</paper-item></paper-autocomplete></form></iron-form>`);
  const stepper = $<PaperStepper>('paper-stepper');
  const auto = $<PaperAutocomplete>('#cli');
  equal(`${stepper.next()} ${stepper.selected} ${auto.invalid}`, 'false 0 true', 'vacío no avanza y se marca');
  auto.value = 'a';
  await settle(auto);
  equal(`${stepper.next()} ${stepper.selected}`, 'true 1', 'con valor avanza');
  const form = fixture.querySelector('iron-form') as HTMLElement & { validate(): boolean; serializeForm(): Record<string, unknown> };
  equal(`${form.validate()} ${$<PaperAutocomplete>('#frm').invalid}`, 'false true', 'iron-form lo valida');
  $<PaperAutocomplete>('#frm').value = 'u';
  equal(`${form.validate()} ${JSON.stringify(form.serializeForm())}`, 'true {"cliente":"u"}', 'y envía su value');
});


/* paper-chip, paper-page-indicator, paper-table y paper-card-stack con las demás piezas. */

const dotsOf = (indicator: Element) => [...indicator.shadowRoot!.querySelectorAll<HTMLButtonElement>('button')];
const removeOf = (chip: Element) => inside(chip, '[part~="remove"]');
const wheelOn = (target: Element, deltaY: number) => {
  const event = new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true, composed: true });
  target.dispatchEvent(event);
  return event.defaultPrevented;
};

test('paper-chip: quitarla en una fila no elige la fila; en una lista, pulsarla la elige y quitarla no', async () => {
  await mount(`${rows((row) => `<paper-chip slot="item-action" removable>Etiqueta ${row}</paper-chip>`)}
    <paper-listbox id="pastillas" multi attr-for-selected="name"><paper-chip name="a" removable>A</paper-chip><paper-chip name="b" removable>B</paper-chip><paper-chip name="c">C</paper-chip></paper-listbox>`);
  const listbox = $<PaperListbox>('paper-listbox');
  removeOf($('paper-listbox paper-chip')).click();
  await wait(0);
  equal(`${listbox.querySelectorAll('paper-chip').length} ${listbox.selected ?? 'nada'}`, '1 nada', 'se va; la fila no se elige');
  const chips = $<PaperListbox>('#pastillas');
  equal(chips.items.length, 3, 'las pastillas son las opciones');
  $('#pastillas [name="c"]').click();
  await wait(0);
  equal(`${JSON.stringify(chips.selectedValues)} ${box(inside($('#pastillas [name="c"]'), '.check')).width > 0}`, '["c"] true', 'elegida, con su marca');
  removeOf($('#pastillas [name="a"]')).click();
  await wait(0);
  equal(`${chips.items.length} ${JSON.stringify(chips.selectedValues)}`, '2 ["c"]', 'quitar una no la elige');
});

test('paper-page-indicator: en una fila, sus puntos y flechas no tocan la lista; con for mueve unas iron-pages', async () => {
  await mount(`${rows((row) => (row === 1 ? '<paper-page-indicator slot="item-action" count="3"></paper-page-indicator>' : ''))}
    <paper-page-indicator id="puntos" for="paginas"></paper-page-indicator>
    <iron-pages id="paginas" selected="0"><div>Uno</div><div>Dos</div><div>Tres</div></iron-pages>`);
  const listbox = $<PaperListbox>('paper-listbox');
  const inRow = $<PaperPageIndicator>('paper-listbox paper-page-indicator');
  dotsOf(inRow)[2]!.click();
  await settle(inRow);
  equal(`${inRow.selected} ${listbox.selected ?? 'nada'}`, '2 nada', 'un punto no elige la fila');
  const dot = dotsOf(inRow)[2]!;
  dot.focus();
  key(dot, 'keydown', 'ArrowLeft');
  await settle(inRow);
  await wait(0);
  const focused = inRow.shadowRoot!.activeElement;
  equal(`${inRow.selected} ${listbox.selected ?? 'nada'} ${focused === dotsOf(inRow)[1]}`, '1 nada true', 'las flechas son de los puntos');
  const pages = $<IronPages>('#paginas');
  const outside = $<PaperPageIndicator>('#puntos');
  await settle(outside);
  equal(dotsOf(outside).length, 3, 'un punto por página');
  dotsOf(outside)[1]!.click();
  await until(() => pages.selected === 1, 'cambia de página');
  pages.selected = 2;
  await settle(outside);
  equal(outside.selectedIndex, 2, 'sigue a las páginas');
});

test('paper-table en un diálogo: elegir, abrir y ordenar no lo cierran; Escape sí', async () => {
  const element = await dialog(`<paper-table multi row-key="id" style="max-height:220px">
      <paper-column key="nombre" label="Nombre" sortable></paper-column>
      <template slot="detail">Detalle de [[item.nombre]]</template></paper-table>`);
  const table = $<PaperTable>('paper-table');
  table.items = [{ id: 1, nombre: 'Beta' }, { id: 2, nombre: 'Alfa' }];
  await until(() => table.rows.length === 2, 'filas');
  table.rows[0]!.click();
  await until(() => table.rows[0]!.expanded, 'abre el detalle');
  inside(table.rows[1]!, 'paper-checkbox').click();
  await until(() => table.selectedItems.length === 1, 'elige con la casilla');
  inside(table, 'button.sort').click();
  await until(() => table.sortBy === 'nombre', 'ordena');
  await wait(30);
  equal(`${element.opened} ${table.rows.map((row) => row.querySelector('paper-cell')?.textContent?.trim()).join()}`, 'true Alfa,Beta', 'el diálogo sigue');
  table.rows[0]!.focus();
  key(table.rows[0]!, 'keydown', 'Escape');
  await until(() => !element.opened, 'Escape cierra el diálogo');
});

test('paper-table: lo que va en sus celdas y en su detalle es suyo', async () => {
  await mount(`<paper-table selectable style="width:520px">
      <paper-column key="n" label="N"></paper-column><paper-column key="c" label="Control"></paper-column>
      <paper-row><paper-cell>Uno</paper-cell><paper-cell>${dropdown('')}</paper-cell><div slot="detail">${list('id="dentro" selected="0"')}</div></paper-row>
      <paper-row><paper-cell>Dos</paper-cell><paper-cell><paper-checkbox>Sí</paper-checkbox></paper-cell></paper-row>
      <paper-row><paper-cell>Tres</paper-cell><paper-cell><paper-input label="Cantidad"></paper-input></paper-cell></paper-row>
    </paper-table>`);
  const table = $<PaperTable>('paper-table');
  const [first, second, third] = table.rows as [PaperRow, PaperRow, PaperRow];
  equal(table.rows.length, 3, 'las opciones del desplegable no son filas');
  const menu = $<PaperDropdownMenu>('paper-dropdown-menu');
  menu.open();
  await until(() => menu.opened, 'desplegable abierto');
  const option = $<PaperListbox>('paper-dropdown-menu paper-listbox').items[0] as HTMLElement;
  option.click();
  await until(() => !menu.opened, 'elige y se cierra');
  equal(`${menu.value} ${first.expanded} ${first.selected}`, 'Rojo false false', 'la fila no se abre ni se elige');
  $('paper-checkbox').click();
  await wait(0);
  equal(`${$<HTMLElement & { checked: boolean }>('paper-checkbox').checked} ${second.selected}`, 'true false', 'la casilla tampoco');
  const native = inside($('paper-input'), 'input') as HTMLInputElement;
  native.focus();
  for (const name of [' ', 'Enter', 'ArrowDown', 'ArrowRight']) key(native, 'keydown', name);
  await wait(0);
  equal(`${third.selected} ${table.selectedItems.length} ${(document.activeElement as HTMLElement)?.localName}`, 'false 0 paper-input', 'las teclas del campo son suyas');
  first.click();
  await until(() => first.expanded, 'la fila se abre al pulsarla');
  const inner = $<PaperListbox>('#dentro');
  (inner.items[1] as HTMLElement).click();
  (inner.items[1] as HTMLElement).focus();
  key(inner.items[1] as HTMLElement, 'keydown', 'ArrowUp');
  await wait(0);
  equal(`${inner.selected} ${first.expanded} ${(document.activeElement as HTMLElement)?.textContent}`, '1 true Rojo', 'la lista del detalle elige y se recorre sin cerrar la fila');
});

test('paper-table en unas páginas: al mostrarse fija bien sus columnas', async () => {
  await mount(`<paper-tabs for="pp" selected="0"><paper-tab>Uno</paper-tab><paper-tab>Tabla</paper-tab></paper-tabs>
    <iron-pages id="pp" selected="0"><div>Uno</div><div><paper-table style="width:320px">
      <paper-column key="a" label="Una columna con nombre largo" sticky></paper-column>
      <paper-column key="b" label="B" sticky></paper-column>
      <paper-column key="c" label="Otra columna muy larga que no cabe"></paper-column>
      <paper-column key="d" label="Y otra columna más"></paper-column>
    </paper-table></div></iron-pages>`);
  const table = $<PaperTable>('paper-table');
  table.items = [{ a: 'Alfa', b: 'b', c: 'c', d: 'd' }];
  await until(() => table.rows.length === 1, 'fila');
  ($<HTMLElement & { selected: unknown }>('paper-tabs')).selected = 1;
  await until(() => box(table).width > 0, 'se muestra');
  await wait(60);
  const heads = [...table.shadowRoot!.querySelectorAll<HTMLElement>('.th')];
  const inset = parseFloat(getComputedStyle(table).getPropertyValue('--_paper-table-start-1'));
  near(inset, box(heads[0]!).width, 'la segunda fija empieza donde acaba la primera');
  const scroller = inside(table, '#scroller');
  scroller.scrollLeft = 200;
  await wait(30);
  near(box(heads[1]!).left - box(table).left, box(heads[0]!).width, 'al desplazar, sigue en su sitio');
});

test('paper-table en un formulario: se envían los campos de sus celdas, no sus casillas de elegir', async () => {
  await mount(`<iron-form><form><paper-table multi>
      <paper-column key="n" label="N"></paper-column><paper-column key="c" label="Cantidad"></paper-column>
      <paper-row><paper-cell>Uno</paper-cell><paper-cell><paper-input name="cantidad" value="3"></paper-input></paper-cell></paper-row>
    </paper-table></form></iron-form>`);
  const table = $<PaperTable>('paper-table');
  inside(table.rows[0]!, 'paper-checkbox').click();
  await until(() => table.selectedItems.length === 1, 'elegida');
  const form = fixture.querySelector('iron-form') as HTMLElement & { serializeForm(): Record<string, unknown> };
  equal(JSON.stringify(form.serializeForm()), '{"cantidad":"3"}', 'solo su campo');
});

const STACK = `<paper-card-stack id="mazo" wheel no-animation>
    <paper-card><div class="card-content">A</div></paper-card><paper-card><div class="card-content">B</div></paper-card><paper-card><div class="card-content">C</div></paper-card>
    <paper-page-indicator slot="indicator" vertical></paper-page-indicator></paper-card-stack>`;

test('paper-card-stack en un menú: pasar tarjetas con los puntos o la rueda no lo cierra', async () => {
  for (const content of [`<div slot="dropdown-content" style="width:300px">${STACK}</div>`, STACK.replace('<paper-card-stack ', '<paper-card-stack slot="dropdown-content" style="width:300px" ')]) {
    await mount(`<paper-menu-button no-animations><paper-icon-button slot="dropdown-trigger" icon="menu" alt="m"></paper-icon-button>${content}</paper-menu-button>`);
    const menu = $<PaperMenuButton>('paper-menu-button');
    menu.open();
    await until(() => menu.opened && box($('#mazo')).height > 0, 'menú abierto');
    const stack = $<PaperCardStack>('#mazo');
    const indicator = stack.querySelector('paper-page-indicator')!;
    dotsOf(indicator)[1]!.click();
    await wait(30);
    equal(`${stack.selected} ${menu.opened}`, '1 true', 'un punto pasa de tarjeta; el menú sigue');
    wheelOn(stack.selectedItem!, 80);
    await wait(30);
    equal(`${stack.selected} ${menu.opened}`, '2 true', 'la rueda también');
    menu.close();
  }
});

test('paper-card-stack dentro de unas páginas con pestañas y puntos: cada uno mueve lo suyo', async () => {
  await mount(`<paper-tabs for="pp" selected="0"><paper-tab>Uno</paper-tab><paper-tab>Dos</paper-tab></paper-tabs>
    <paper-page-indicator id="fuera" for="pp"></paper-page-indicator>
    <iron-pages id="pp" selected="0"><div style="width:360px">${STACK}</div><div>Dos</div></iron-pages>`);
  const tabs = $<HTMLElement & { selected: unknown }>('paper-tabs');
  const pages = $<IronPages>('#pp');
  const outside = $<PaperPageIndicator>('#fuera');
  const stack = $<PaperCardStack>('#mazo');
  const own = stack.querySelector<PaperPageIndicator>('paper-page-indicator')!;
  await settle(own);
  dotsOf(own)[2]!.click();
  await settle(outside);
  await wait(30);
  equal(`${stack.selected} ${pages.selected} ${tabs.selected} ${outside.selectedIndex}`, '2 0 0 0', 'el mazo no mueve las páginas');
  tabs.selected = 1;
  await settle(own);
  await wait(30);
  equal(`${pages.selected} ${outside.selectedIndex} ${stack.selected} ${own.selectedIndex}`, '1 1 2 2', 'las páginas no mueven el mazo');
  tabs.selected = 0;
  await until(() => box(stack).height > 0, 'vuelve a verse');
  const top = box(stack.selectedItem!);
  near(box(stack).height - top.height, 10, 'y asoma lo suyo', 1);
});

test('paper-card-stack en un formulario: se envían los campos de todas sus tarjetas; Tab solo llega a la de arriba', async () => {
  await mount(`<iron-form><form><paper-card-stack no-animation>
      <paper-card><paper-input name="a" value="1"></paper-input></paper-card>
      <paper-card><paper-input name="b" value="2"></paper-input></paper-card>
    </paper-card-stack></form></iron-form>`);
  const form = fixture.querySelector('iron-form') as HTMLElement & { serializeForm(): Record<string, unknown> };
  equal(JSON.stringify(form.serializeForm()), '{"a":"1","b":"2"}', 'todas envían');
  const [first, second] = all('paper-input');
  equal(`${first!.closest('[inert]') === null} ${second!.closest('[inert]') !== null}`, 'true true', 'la de debajo, inerte');
  const stack = $<PaperCardStack>('paper-card-stack');
  stack.selectNext();
  await wait(0);
  equal(`${first!.closest('[inert]') !== null} ${second!.closest('[inert]') === null}`, 'true true', 'al pasar, al revés');
});

test('paper-card-stack en un diálogo: los puntos no lo cierran; en la última la rueda es del diálogo; Escape lo cierra', async () => {
  const element = await dialog(`<paper-dialog-scrollable>${STACK}<p style="height:600px">Más</p></paper-dialog-scrollable>`);
  const stack = $<PaperCardStack>('#mazo');
  const indicator = stack.querySelector('paper-page-indicator')!;
  await settle(indicator);
  dotsOf(indicator)[2]!.click();
  await wait(30);
  equal(`${stack.selected} ${element.opened}`, '2 true', 'un punto no lo cierra');
  await wait(500);
  equal(wheelOn(stack.selectedItem!, 80), false, 'en la última, la rueda desplaza el diálogo');
  equal(wheelOn(stack.selectedItem!, -80), true, 'hacia atrás, el mazo');
  dotsOf(indicator)[1]!.focus();
  key(dotsOf(indicator)[1]!, 'keydown', 'Escape');
  await until(() => !element.opened, 'Escape cierra el diálogo');
});



const pageButtons = (paginator: Element) => [...paginator.shadowRoot!.querySelectorAll<HTMLElement>('paper-icon-button')];

test('paper-paginator: en una fila, sus botones y su selector no eligen la fila; con for pasa las páginas', async () => {
  await mount(`${rows((row) => (row === 1 ? '<paper-paginator slot="item-action" total="50" first-last page-sizes="10, 25"></paper-paginator>' : ''))}
    <iron-paginate id="paginas" page-size="10"></iron-paginate><paper-paginator id="fuera" for="paginas"></paper-paginator>`);
  const listbox = $<PaperListbox>('paper-listbox');
  const inRow = $<PaperPaginator>('paper-listbox paper-paginator');
  await settle(inRow);
  pageButtons(inRow)[2]!.click();
  await settle(inRow);
  equal(`${inRow.page} ${listbox.selected ?? 'nada'}`, '2 nada', 'pasar de página no elige la fila');
  const select = inside(inRow, 'paper-listbox');
  select.setAttribute('selected', '25');
  await until(() => inRow.pageSize === 25, 'tamaño');
  equal(listbox.selected ?? 'nada', 'nada', 'cambiar de tamaño tampoco');
  const source = $<IronPaginate>('#paginas');
  source.items = Array.from({ length: 35 }, (_, i) => ({ id: i }));
  const outside = $<PaperPaginator>('#fuera');
  await until(() => inside(outside, '[part=info]').textContent!.trim() === '1–10 de 35', 'texto');
  pageButtons(outside)[1]!.click();
  await until(() => source.info?.page === 2, 'pasa de página');
});

test('paper-paginator en un diálogo: sus botones y su selector no lo cierran', async () => {
  const element = await dialog(`<paper-paginator total="40" page-sizes="10, 20"></paper-paginator>`);
  const paginator = $<PaperPaginator>('paper-paginator');
  await settle(paginator);
  pageButtons(paginator)[1]!.click();
  await settle(paginator);
  const menu = inside(paginator, 'paper-dropdown-menu') as HTMLElement & { opened: boolean };
  menu.click();
  await until(() => menu.opened, 'abre el selector');
  const option = inside(paginator, 'paper-item[value="20"]');
  option.click();
  await until(() => paginator.pageSize === 20 && !menu.opened, 'elige 20 y se cierra');
  equal(`${element.opened} ${paginator.pageSize}`, 'true 20', 'elegir un tamaño no cierra el diálogo');
  pageButtons(paginator)[0]!.focus();
  key(pageButtons(paginator)[0]!, 'keydown', 'Escape');
  await until(() => !element.opened, 'Escape cierra el diálogo');
});

test('paper-paginator en la barra de una tabla: pagina sus datos y la tabla sigue entera', async () => {
  fixture.innerHTML = `<iron-paginate id="trozos" page-size="5"></iron-paginate>
    <paper-table from="trozos" row-key="id" multi>
      <paper-column key="nombre" label="Nombre"></paper-column>
      <paper-paginator slot="summary-end" for="trozos" page-sizes="5, 10"></paper-paginator>
    </paper-table>`;
  const source = fixture.querySelector<IronPaginate>('iron-paginate')!;
  const table = fixture.querySelector<PaperTable>('paper-table')!;
  const paginator = fixture.querySelector<PaperPaginator>('paper-paginator')!;
  source.items = Array.from({ length: 12 }, (_, i) => ({ id: i, nombre: `Fila ${i}` }));
  await until(() => table.rows.length === 5, 'cinco filas');
  inside(table.rows[0]!, 'paper-checkbox').click();
  await until(() => table.selectedItems.length === 1, 'elige una');
  pageButtons(paginator)[1]!.click();
  await until(() => table.rows[0]?.querySelector('paper-cell')?.textContent?.trim() === 'Fila 5', 'segunda página');
  equal(`${table.rows.length} ${table.selectedItems.length}`, '5 1', 'la elección de la otra página sigue');
  inside(paginator, 'paper-listbox').setAttribute('selected', '10');
  await until(() => table.rows.length === 7 || table.rows.length === 10, 'diez por página');
});

const navBar = (slot = '') =>
  `<paper-navigation-bar ${slot} selected="0"><paper-navigation-item icon="home">A</paper-navigation-item><paper-navigation-item icon="search">B</paper-navigation-item><paper-navigation-item icon="settings">C</paper-navigation-item></paper-navigation-bar>`;

test('paper-navigation-bar en una fila: elegir un destino no elige la fila; las flechas son de la barra', async () => {
  await mount(rows((row) => (row === 1 ? navBar('slot="item-action"') : '')));
  const listbox = $<PaperListbox>('paper-listbox');
  const bar = $('paper-listbox paper-navigation-bar');
  const items = [...bar.querySelectorAll<HTMLElement>('paper-navigation-item')];
  items[1]!.click();
  await settle(listbox);
  equal(`${(bar as unknown as { selected: number }).selected} ${listbox.selected ?? 'nada'}`, '1 nada', 'la barra elige y la fila no');
  items[1]!.focus();
  key(items[1]!, 'keydown', 'ArrowRight');
  await wait(0);
  equal(document.activeElement === items[2], true, 'la flecha mueve el foco de la barra, no el de la lista');
});

test('paper-navigation-bar en un diálogo: elegir un destino no lo cierra; Escape sí', async () => {
  const element = await dialog(navBar());
  const items = all('paper-navigation-item');
  items[2]!.click();
  await wait(50);
  equal(element.opened, true, 'el diálogo sigue abierto');
  items[2]!.focus();
  key(items[2]!, 'keydown', 'Escape');
  await until(() => !element.opened, 'Escape cierra el diálogo');
});

test('paper-carousel en una fila: elegir un elemento no elige la fila; las flechas son del carrusel', async () => {
  await mount(
    rows((row) =>
      row === 1 ? '<paper-carousel slot="item-action" style="width:300px;display:block"><div>a</div><div>b</div><div>c</div><div>d</div></paper-carousel>' : '',
    ),
  );
  const listbox = $<PaperListbox>('paper-listbox');
  const carousel = $<PaperCarousel>('paper-listbox paper-carousel');
  await settle(carousel);
  await wait(100);
  (carousel.items[1] as HTMLElement).click();
  await wait(50);
  equal(`${carousel.selected} ${listbox.selected ?? 'nada'}`, '1 nada', 'el carrusel elige y la fila no');
  carousel.focus();
  key(carousel, 'keydown', 'ArrowRight');
  await until(() => carousel.selected === 2, 'la flecha lo mueve');
  equal(listbox.selected ?? 'nada', 'nada', 'la fila sigue sin elegirse');
});

test('paper-app-bar en un diálogo: una acción no cierra el diálogo; la que no cabe va al menú', async () => {
  const element = await dialog(
    `<paper-app-bar style="width:240px"><span>T</span>${[1, 2, 3, 4].map((i) => `<paper-icon-button slot="actions" icon="add" overflow-label="A${i}" id="ac${i}"></paper-icon-button>`).join('')}</paper-app-bar>`,
  );
  const bar = $('paper-app-bar');
  await settle(bar as LitElement);
  await wait(150);
  all('paper-app-bar [slot=actions]')[0]!.click();
  await wait(50);
  equal(element.opened, true, 'pulsar una acción no cierra el diálogo');
  equal(bar.querySelectorAll('[data-overflowed]').length > 0, true, 'las que no caben se esconden');
});

test('paper-search en un diálogo: Escape cierra primero las sugerencias y luego el diálogo', async () => {
  const element = await dialog('<paper-search no-scrim fullscreen-below="0"><paper-item>Uno</paper-item><paper-item>Dos</paper-item></paper-search>');
  const search = $<PaperSearch>('paper-search');
  await settle(search);
  const field = search.shadowRoot!.querySelector('paper-input')!.shadowRoot!.querySelector('input')!;
  field.focus();
  field.value = 'u';
  field.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, data: 'u' }));
  await wait(150);
  key(field, 'keydown', 'Escape');
  await wait(100);
  equal(element.opened, true, 'con sugerencias abiertas, Escape solo las cierra');
  key(field, 'keydown', 'Escape');
  await wait(100);
  equal(`${field.value === ''} ${element.opened}`, 'true true', 'cerradas, Escape borra lo escrito y el diálogo sigue');
  key(field, 'keydown', 'Escape');
  await until(() => !element.opened, 'con el campo vacío, Escape cierra el diálogo');
});

test('paper-side-sheet en un diálogo: abrirla modal y cerrarla con Escape no cierra el diálogo', async () => {
  const element = await dialog('<paper-button id="abre">Abrir</paper-button><paper-side-sheet for="abre" modal headline="H"><p>x</p></paper-side-sheet>');
  $('#abre').click();
  const sheet = $<HTMLElement & { opened: boolean }>('paper-side-sheet');
  await until(() => sheet.opened, 'abierta');
  await wait(300);
  key(sheet.shadowRoot!.querySelector('#close')!, 'keydown', 'Escape');
  await wait(100);
  equal(`${sheet.opened} ${element.opened}`, 'false true', 'Escape cierra la hoja y deja el diálogo');
});

/* paper-avatar, paper-segmented-button, paper-snackbar, paper-menu, paper-tree, paper-color-picker y el anillo de paper-progress con las demás piezas. */
const SEGMENTS = '<paper-segment value="a">A</paper-segment><paper-segment value="b">B</paper-segment>';

test('paper-segmented-button en una fila: elegir una opción no elige la fila ni pelea por el tabindex', async () => {
  await mount(rows((row) => (row === 1 ? `<paper-segmented-button slot="item-action" selected="a">${SEGMENTS}</paper-segmented-button>` : '')));
  const listbox = $<PaperListbox>('paper-listbox');
  const group = $<PaperSegmentedButton>('paper-segmented-button');
  await until(() => group.items.length === 2, 'segmentos');
  group.items[1]!.click();
  await settle(group);
  equal(`${group.selected} ${listbox.selected ?? 'nada'}`, 'b nada', 'la opción cambia y la fila no');
  key(group.items[1]!, 'keydown', 'ArrowLeft');
  equal(`${document.activeElement === group.items[0] || group.items[0]!.matches(':focus')} ${listbox.selected ?? 'nada'}`, 'true nada', 'las flechas son del grupo');
});

test('paper-segmented-button en un diálogo y en una tarjeta: se elige y Escape cierra el diálogo', async () => {
  const element = await dialog(`<paper-card><paper-segmented-button selected="a">${SEGMENTS}</paper-segmented-button></paper-card>`);
  const group = $<PaperSegmentedButton>('paper-segmented-button');
  await until(() => group.items.length === 2, 'segmentos');
  group.items[1]!.click();
  await settle(group);
  equal(`${group.selected} ${element.opened}`, 'b true', 'elegir no cierra el diálogo');
  key(group.items[1]!, 'keydown', 'Escape');
  await until(() => !element.opened, 'Escape cierra el diálogo');
});

test('paper-avatar en una fila con insignia, y en una tarjeta', async () => {
  await mount(`<paper-listbox style="width:500px"><paper-icon-item><paper-avatar slot="item-icon" name="Ana Mora"><paper-badge label="2"></paper-badge></paper-avatar>Ana</paper-icon-item><paper-icon-item><paper-avatar slot="item-icon" icon="icons:store"></paper-avatar>Tienda</paper-icon-item></paper-listbox>
    <paper-card><paper-avatar name="Luis Pérez" size="56"></paper-avatar></paper-card>`);
  const listbox = $<PaperListbox>('paper-listbox');
  const avatars = all('paper-avatar');
  await until(() => box(avatars[0]!).width === 40, 'medida de siempre');
  avatars[0]!.click();
  equal(listbox.selected != null, true, 'pulsar el avatar elige la fila, como cualquier otro texto');
  const badge = $('paper-badge');
  const dot = box(badge);
  equal(dot.width > 0 && Math.abs(dot.left + dot.width / 2 - box(avatars[0]!).right) < 3, true, 'la insignia sigue en la esquina');
  equal(Math.round(box(avatars[2]!).width), 56, 'en la tarjeta, su tamaño');
});

test('paper-menu en una fila: el botón abre el menú sin elegir la fila; elegir una acción la cierra', async () => {
  await mount(rows((row) => (row === 1 ? '<paper-button slot="item-action" id="mas">Más</paper-button>' : '')) + '<paper-menu id="m" for="mas"><paper-item value="a">Archivar</paper-item><paper-item value="b">Borrar</paper-item></paper-menu>');
  const listbox = $<PaperListbox>('paper-listbox');
  const menu = $<PaperMenu>('#m');
  const picks: string[] = [];
  menu.addEventListener('menu-select', (event) => picks.push((event as CustomEvent).detail.value));
  $('#mas').click();
  await until(() => menu.opened, 'menú abierto');
  equal(listbox.selected ?? 'nada', 'nada', 'la fila sigue sin elegir');
  menu.items[1]!.click();
  await until(() => !menu.opened, 'menú cerrado');
  equal(`${picks.join()} ${listbox.selected ?? 'nada'}`, 'b nada', 'elegida la acción, la fila no cambia');
});

test('paper-menu en un diálogo: Escape cierra primero el menú y luego el diálogo', async () => {
  const element = await dialog('<paper-button id="b">Abrir</paper-button><paper-menu for="b"><paper-item>Uno</paper-item><paper-item>Dos</paper-item></paper-menu>');
  const menu = $<PaperMenu>('paper-menu');
  $('#b').click();
  await until(() => menu.opened, 'menú abierto');
  key(menu.items[0]!, 'keydown', 'Escape');
  await wait(100);
  equal(`${menu.opened} ${element.opened}`, 'false true', 'el primer Escape cierra solo el menú');
  key($('#b'), 'keydown', 'Escape');
  await until(() => !element.opened, 'el segundo cierra el diálogo');
});

test('paper-menu con un paper-dropdown-menu abierto: no se estorban', async () => {
  await mount(`<paper-button id="b">Menú</paper-button><paper-menu for="b"><paper-item>Uno</paper-item></paper-menu>${dropdown('', 'selected="1"')}`);
  const menu = $<PaperMenu>('paper-menu');
  const drop = $<PaperDropdownMenu>('paper-dropdown-menu');
  $('#b').click();
  await until(() => menu.opened, 'menú abierto');
  drop.open();
  await wait(150);
  equal(`${drop.opened}`, 'true', 'el desplegable se abre aunque el menú estuviera abierto');
  drop.close();
  menu.close();
  await wait(100);
  equal(`${menu.opened} ${drop.opened}`, 'false false', 'los dos se cierran');
});

test('paper-snackbar con un diálogo abierto: sale y se va sin cerrar el diálogo', async () => {
  const element = await dialog('<paper-snackbar text="Hecho" action="Deshacer" duration="0"></paper-snackbar>');
  const bar = $<PaperSnackbar>('paper-snackbar');
  bar.show();
  await until(() => bar.opened, 'aviso abierto');
  equal(element.opened, true, 'el diálogo sigue');
  bar.shadowRoot!.querySelector<HTMLElement>('[part=action]')!.click();
  await until(() => !bar.opened, 'aviso cerrado');
  equal(element.opened, true, 'y sigue después de la acción');
});

test('paper-tree en una tarjeta, en pestañas y en una fila: elegir y desplegar son del árbol', async () => {
  const TREE = '<paper-tree><paper-tree-node label="A" value="a" expanded><paper-tree-node label="A1" value="a1"></paper-tree-node></paper-tree-node><paper-tree-node label="B" value="b"></paper-tree-node></paper-tree>';
  await mount(`<paper-card>${TREE}</paper-card>${rows((row) => (row === 1 ? `<div slot="item-action">${TREE}</div>` : ''))}`);
  const trees = all('paper-tree') as unknown as PaperTree[];
  const inRow = trees[1]!;
  const listbox = $<PaperListbox>('paper-listbox');
  await wait(60);
  const node = inRow.nodes.find((one) => one.value === 'a1')!;
  node.shadowRoot!.getElementById('row')!.click();
  await settle(inRow);
  equal(`${inRow.selected} ${listbox.selected ?? 'nada'}`, 'a1 nada', 'el nodo se elige y la fila no');
  key(node, 'keydown', 'ArrowUp');
  equal(`${document.activeElement === inRow.nodes[0]} ${listbox.selected ?? 'nada'}`, 'true nada', 'las flechas son del árbol');
  const first = trees[0]!;
  first.nodes[0]!.collapse();
  await wait(30);
  equal(first.visibleNodes.length, 2, 'en la tarjeta, cerrar un nodo oculta sus hijos');
});

test('paper-color-picker en un diálogo y en pestañas: arrastrar no cierra, Escape sí', async () => {
  const element = await dialog('<paper-color-picker value="#ff0000"></paper-color-picker>');
  const picker = $<PaperColorPicker>('paper-color-picker');
  await settle(picker);
  const area = picker.shadowRoot!.getElementById('area')!;
  const at = picker.shadowRoot!.getElementById('area')!.getBoundingClientRect();
  area.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true, pointerId: 1, button: 0, clientX: at.left + 5, clientY: at.top + 5 }));
  area.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, composed: true, pointerId: 1 }));
  equal(`${picker.value !== '#ff0000'} ${element.opened}`, 'true true', 'el color cambia y el diálogo sigue');
  key(area, 'keydown', 'Escape');
  await until(() => !element.opened, 'Escape cierra el diálogo');
});

test('paper-color-picker con un paper-swatch-picker dentro: elegir un color de la paleta lo pasa al selector', async () => {
  await mount('<paper-color-picker value="#ff0000"><paper-swatch-picker id="paleta" storage-key=""></paper-swatch-picker></paper-color-picker>');
  const picker = $<PaperColorPicker>('paper-color-picker');
  const swatches = $<PaperSwatchPicker>('#paleta');
  equal(box(swatches).width > 0, true, 'la paleta se ve debajo');
  await openPicker(swatches);
  swatchIn(swatches, '#009688').click();
  await settle(picker);
  equal(picker.value, '#009688', 'el selector toma el color');
});

test('paper-progress circular dentro de una fila, un botón y una tarjeta: mide lo suyo y no estorba', async () => {
  await mount(`<paper-listbox style="width:500px"><paper-item>Uno<paper-progress slot="item-action" circular indeterminate aria-label="Cargando"></paper-progress></paper-item><paper-item>Dos</paper-item></paper-listbox>
    <paper-button><paper-progress circular value="40"></paper-progress>Guardar</paper-button>
    <paper-card><paper-progress circular value="70" show-percentage></paper-progress></paper-card>`);
  const rings = all('paper-progress');
  for (const ring of rings) equal(Math.round(box(ring).width), 48, 'cada anillo mide 48');
  const listbox = $<PaperListbox>('paper-listbox');
  rings[0]!.click();
  equal(listbox.selected ?? 'nada', 'nada', 'un anillo en una fila no la elige');
});

test('paper-menu en un diálogo: no toma los márgenes del diálogo y sale pegado al botón', async () => {
  await dialog('<paper-button id="b">Abrir</paper-button><paper-menu for="b"><paper-item>Uno</paper-item></paper-menu>');
  const menu = $<PaperMenu>('paper-menu');
  $('#b').click();
  await until(() => menu.opened, 'menú abierto');
  const gap = box(menu).top - box($('#b')).bottom;
  const style = getComputedStyle(menu);
  equal(`${style.marginTop} ${style.paddingLeft}`, '0px 0px', 'sin márgenes ni relleno del diálogo');
  near(gap, 0, 'sin hueco con el botón', 1.5);
});

test('controles de tamaño propio como hijos directos de un diálogo: miden lo mismo que fuera y entran con la sangría', async () => {
  const controls = [
    '<paper-checkbox></paper-checkbox>',
    '<paper-toggle-button></paper-toggle-button>',
    '<paper-avatar name="Ana Mora"></paper-avatar>',
    '<paper-segmented-button><paper-segment value="a">A</paper-segment></paper-segmented-button>',
    '<paper-page-indicator count="3"></paper-page-indicator>',
    '<paper-progress circular value="40"></paper-progress>',
    '<paper-button raised>Uno</paper-button>',
  ];
  await mount(`<div id="fuera" style="width:460px">${controls.join('')}</div>`);
  const outside = [...$('#fuera').children].map((one) => box(one));
  const element = await dialog(controls.join(''));
  await wait(60);
  const inside = [...element.children].filter((one) => one.tagName !== 'H2');
  const edge = box(element).left;
  inside.forEach((one, index) => {
    const name = one.tagName.toLowerCase();
    if (name !== 'paper-button') near(box(one).width, outside[index]!.width, `${name}: ancho`, 3);
    near(box(one).height, outside[index]!.height, `${name}: alto`, 3);
  });
  near(box(inside[0]!).left - edge, 24, 'el primero entra con la sangría del diálogo', 3);
});

/* Hallado al cruzar cada pieza con cada contenedor. */
const tap = (element: Element) => {
  const area = box(element);
  const init = { bubbles: true, composed: true, cancelable: true, detail: 1, clientX: area.left + area.width / 2, clientY: area.top + area.height / 2 };
  for (const type of ['pointerdown', 'pointerup', 'click']) element.dispatchEvent(new PointerEvent(type, init));
};
const DESTINATIONS = '<paper-navigation-item icon="home">A</paper-navigation-item><paper-navigation-item icon="search">B</paper-navigation-item>';

for (const [name, markup, second] of [
  ['paper-navigation-bar', `<paper-navigation-bar selected="0">${DESTINATIONS}</paper-navigation-bar>`, 'paper-navigation-item:nth-child(2)'],
  ['paper-navigation-rail', `<paper-navigation-rail selected="0">${DESTINATIONS}</paper-navigation-rail>`, 'paper-navigation-item:nth-child(2)'],
  ['paper-navigation-drawer', `<paper-navigation-drawer selected="0">${DESTINATIONS}</paper-navigation-drawer>`, 'paper-navigation-item:nth-child(2)'],
  ['paper-carousel', '<paper-carousel selected="0"><paper-card>1</paper-card><paper-card>2</paper-card></paper-carousel>', 'paper-card:nth-child(2)'],
] as const) {
  test(`${name} en un menú: elegir en ella no lo cierra`, async () => {
    await mount(
      `<paper-menu-button no-animations close-on-activate><paper-button slot="dropdown-trigger">m</paper-button><div slot="dropdown-content" style="width:300px">${markup}</div></paper-menu-button>`,
    );
    const menu = $<PaperMenuButton>('paper-menu-button');
    menu.open();
    await settle(menu);
    await wait(60);
    tap($(second));
    await until(() => String($<HTMLElement & { selected: unknown }>(name).selected) === '1', 'elige lo suyo');
    await wait(60);
    equal(menu.opened, true, 'el menú sigue abierto');
  });
}

for (const [name, markup] of [
  ['paper-side-sheet', '<paper-side-sheet id="encima" modal headline="H"><p>Texto</p></paper-side-sheet>'],
  ['app-drawer', '<app-drawer id="encima"><p>Texto</p></app-drawer>'],
] as const) {
  const show = async () => {
    const sheet = $<HTMLElement & { open(): void; opened: boolean }>('#encima');
    sheet.open();
    await until(() => sheet.opened, 'abierta');
    await wait(300);
    tap($('#encima p'));
    await wait(60);
  };

  test(`${name} declarado en una fila, un botón o una cabecera: pulsar dentro es suyo`, async () => {
    await mount(`<paper-listbox selected="0"><paper-item>Uno</paper-item><paper-item>Dos${markup}</paper-item></paper-listbox>`);
    await show();
    equal(String($<PaperListbox>('paper-listbox').selected), '0', 'la fila no se elige');
    await mount(`<paper-button toggles>B${markup}</paper-button>`);
    await show();
    equal($<HTMLElement & { active: boolean }>('paper-button').active, false, 'el botón no se activa');
    await mount(`<paper-expansion-panel><span slot="heading">T${markup}</span>x</paper-expansion-panel>`);
    await show();
    equal($<PaperExpansionPanel>('paper-expansion-panel').opened, false, 'el panel no se abre');
  });

  test(`${name} entre los elementos de una lista, unas páginas o un carrusel no es uno más`, async () => {
    for (const [tag, child] of [['paper-listbox', 'paper-item'], ['iron-pages', 'div'], ['paper-carousel', 'paper-card'], ['paper-card-stack', 'paper-card']]) {
      await mount(`<${tag} selected="0"><${child}>1</${child}>${markup}<${child}>2</${child}></${tag}>`);
      equal($<IronPages>(tag!).items.length, 2, tag!);
    }
    await mount(`<iron-pages selected="0"><div>1</div>${markup}<div>2</div></iron-pages>`);
    await show();
    equal(box($('#encima p')).height > 0, true, 'entre páginas se ve');
  });
}

test('al inicio de una fila, un stepper, un mazo, una tabla o un área de texto son controles', async () => {
  for (const [selector, markup] of [
    ['paper-stepper', '<paper-stepper slot="item-icon"><paper-step label="A">A</paper-step><paper-step label="B">B</paper-step></paper-stepper>'],
    ['paper-card-stack', '<paper-card-stack slot="item-icon"><paper-card>1</paper-card><paper-card>2</paper-card></paper-card-stack>'],
    ['paper-table', '<paper-table slot="item-icon"><paper-column path="n" header="N"></paper-column></paper-table>'],
    ['iron-autogrow-textarea', '<iron-autogrow-textarea slot="item-icon"></iron-autogrow-textarea>'],
  ] as const) {
    await mount(`<paper-listbox selected="0" style="width:600px"><paper-item>Uno</paper-item><paper-item>${markup}Dos</paper-item></paper-listbox>`);
    tap($(selector));
    await wait(30);
    equal(String($<PaperListbox>('paper-listbox').selected), '0', selector);
  }
});

test('en un diálogo, el calendario, el riel, los destinos, el mazo y el contenedor de campo no se aplastan ni se salen', async () => {
  for (const [selector, markup, wide] of [
    ['paper-calendar', '<paper-calendar></paper-calendar>', false],
    ['paper-navigation-rail', `<paper-navigation-rail>${DESTINATIONS}</paper-navigation-rail>`, false],
    ['paper-navigation-drawer', `<paper-navigation-drawer>${DESTINATIONS}</paper-navigation-drawer>`, true],
    ['paper-card-stack', '<paper-card-stack><paper-card>1</paper-card><paper-card>2</paper-card></paper-card-stack>', true],
    ['paper-input-container', '<paper-input-container><label slot="label">L</label><iron-input slot="input"><input></iron-input></paper-input-container>', true],
  ] as const) {
    await mount(`<div style="width:432px">${markup}</div>`);
    const { paddingTop, paddingLeft, width } = getComputedStyle($(selector));
    await mount(`<paper-dialog no-animations style="width:480px;margin:0"><h2>T</h2>${markup}</paper-dialog>`);
    const element = $<PaperDialog>('paper-dialog');
    element.open();
    await settle(element);
    await until(() => box($(selector)).width, 'abierto');
    await wait(100);
    const now = getComputedStyle($(selector));
    equal(`${now.paddingTop} ${now.paddingLeft} ${now.width}`, `${paddingTop} ${paddingLeft} ${width}`, `${selector}: relleno y ancho`);
    near(box($(selector)).left - box(element).left, 24, `${selector}: sangría`);
    if (wide) near(box(element).right - box($(selector)).right, 24, `${selector}: sangría final`);
  }
});

test('iron-autogrow-textarea cabe en una tarjeta estrecha', async () => {
  await mount('<paper-card style="width:300px"><div class="card-content"><iron-autogrow-textarea></iron-autogrow-textarea></div></paper-card>');
  const content = box($('.card-content'));
  near(box($('iron-autogrow-textarea')).right, content.right - 16, 'llega al relleno de la tarjeta');
});

test('un campo mide lo mismo con un botón de icono dentro, y el botón queda a la altura del texto', async () => {
  const pieces: Array<[string, string]> = [
    ['paper-icon-button', '<paper-icon-button slot="S" icon="menu" alt="m"></paper-icon-button>'],
    ['paper-swatch-picker', '<paper-swatch-picker slot="S" color="#009688" label="Color"></paper-swatch-picker>'],
    ['paper-menu-button', '<paper-menu-button slot="S"><paper-icon-button slot="dropdown-trigger" icon="menu" alt="m"></paper-icon-button></paper-menu-button>'],
  ];
  const fields = ['', 'outlined', 'no-label-float', 'outlined no-label-float'].map((more) => ['paper-input', more]);
  fields.push(['paper-autocomplete', ''], ['paper-timepicker', ''], ['paper-date-picker', ''], ['paper-country-picker', '']);
  // Todos a la vez, uno por columna: así cada uno guarda su alto y se espera una sola vez.
  const cells: string[] = [];
  for (const [tag, more] of fields) {
    const field = (name: string, inner: string) => cells.push(`<${tag} label="n" ${more} data-name="${tag} ${more} ${name}">${inner}</${tag}>`);
    field('solo', '');
    for (const slot of ['prefix', 'suffix']) for (const [name, markup] of pieces) field(`${name} ${slot}`, markup.replace('"S"', `"${slot}"`));
  }
  await mount(`<div style="display:grid;grid-template-columns:repeat(7,200px);align-items:start">${cells.join('')}</div>`);
  await wait(200);
  let alone = 0;
  for (const field of fixture.querySelectorAll<HTMLElement>('[data-name]')) {
    const name = field.dataset['name']!;
    const piece = field.firstElementChild;
    if (!piece) {
      alone = box(field).height;
      continue;
    }
    near(box(field).height, alone, `${name}: alto`);
    let line: Element = field;
    while (line.shadowRoot && !line.matches('paper-input-container')) line = line.shadowRoot.querySelector('paper-input, paper-input-container')!;
    const text = box(inside(line as HTMLElement, '.input-content'));
    near(box(piece).top + box(piece).height / 2, text.top + text.height / 2, `${name}: centrado`);
  }
});

test('en un paper-input-container, el control dentro de iron-input se ve como uno suelto', async () => {
  const LOOK = ['appearance', 'backgroundColor', 'borderTopWidth', 'color', 'fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight', 'marginTop', 'outlineStyle', 'paddingLeft', 'textAlign', 'width', 'height'] as const;
  const field = (more: string, inner: string) => `<paper-input-container ${more} style="width:240px"><label slot="label">L</label>${inner}</paper-input-container>`;
  const look = (selector: string) => {
    const style = getComputedStyle($(selector));
    const { top, left } = box($(selector));
    const outer = box($('paper-input-container'));
    return [...LOOK.map((name) => `${name}: ${style[name]}`), `arriba: ${top - outer.top}`, `a la izquierda: ${left - outer.left}`, `el campo: ${outer.height}`];
  };
  for (const more of ['', 'outlined', 'no-label-float']) {
    for (const [tag, markup] of [['input', '<input S>'], ['textarea', '<textarea rows="1" S></textarea>']] as const) {
      await mount(field(more, markup.replace('S', 'slot="input"')));
      const alone = look(tag);
      await mount(field(more, `<iron-input slot="input">${markup.replace('S', '')}</iron-input>`));
      await settle($('iron-input'));
      const nested = look(tag);
      const wrong = nested.flatMap((one, index) => (one === alone[index] ? [] : [`${one}, no ${alone[index]}`]));
      equal(wrong.join(), '', `${tag} ${more}: lo que cambia`);
    }
  }
});

/**
 * Lo que se enlaza por `id`: el destino puede llegar mucho después que la
 * pieza (un `@if`, un `*ngIf`, datos que tardan) y cambiarse por otro.
 */
type Loose = HTMLElement & Record<string, any>;
const PAGES = '<iron-pages id="tarde" selected="0"><p>Uno</p><p>Dos</p><p>Tres</p></iron-pages>';
const PEOPLE = [{ nombre: 'Ana', ciudad: 'Lugo' }, { nombre: 'Blas', ciudad: 'Vigo' }];
interface Late {
  piece: string;
  /** El destino: el que llega tarde (0) y el que lo sustituye (1), distintos. */
  target: string | ((turn: number) => string);
  ready?: (target: Loose, piece: Loose, turn: number) => void;
  works: (piece: Loose, target: Loose, turn: number) => boolean;
}
const people = (target: Loose, _: Loose, turn: number) => { target['items'] = PEOPLE.slice(turn); };
const LATE: Record<string, Late> = {
  'app-route, for': {
    piece: '<app-route pattern="/:vista" for="tarde"></app-route>',
    target: PAGES.replace('selected="0"', 'attr-for-selected="data-page" selected="dos"').replace('<p>Dos', '<p data-page="dos">Dos').replace('<p>Tres', '<p data-page="tres">Tres'),
    ready: (_, piece) => { piece['route'] = { prefix: '', path: '/tres', __queryParams: {} }; },
    works: (_, target) => target['selected'] === 'tres',
  },
  'app-route, from': {
    piece: '<app-route pattern="/:vista" from="tarde"></app-route>',
    target: '<app-route id="tarde" pattern="/:zona"></app-route>',
    ready: (target, _, turn) => { target['route'] = { prefix: '', path: `/tienda/pan${turn}`, __queryParams: {} }; },
    works: (piece, _, turn) => piece['data']?.vista === `pan${turn}`,
  },
  'paper-autocomplete, from': {
    piece: '<paper-autocomplete label="Persona" from="tarde"></paper-autocomplete>',
    target: '<iron-sort id="tarde" sort-by="nombre"></iron-sort>',
    ready: people,
    works: (piece, target) => piece.querySelectorAll('paper-item').length === target['items'].length,
  },
  'paper-badge, for': {
    piece: '<paper-badge for="tarde" label="3"></paper-badge>',
    target: (turn) => `<paper-button id="tarde" raised style="margin: 40px 0 0 ${200 + turn * 100}px">Avisos</paper-button>`,
    works: (piece, target) => {
      const [own, box] = [piece.getBoundingClientRect(), target.getBoundingClientRect()];
      return Math.abs((own.left + own.right) / 2 - box.right) < 16 && Math.abs((own.top + own.bottom) / 2 - box.top) < 16;
    },
  },
  'paper-menu, for': {
    piece: '<paper-menu for="tarde"><paper-item>Copiar</paper-item></paper-menu>',
    target: '<paper-button id="tarde">Más</paper-button>',
    works: (piece, target) => {
      target.click();
      const { opened } = piece;
      piece['close']();
      return opened && target.getAttribute('aria-haspopup') === 'menu';
    },
  },
  'paper-navigation-bar, for': {
    piece: `<paper-navigation-bar for="tarde" selected="1">${'<paper-navigation-item label="Uno" icon="home"></paper-navigation-item>'.repeat(3)}</paper-navigation-bar>`,
    target: PAGES,
    works: (_, target) => String(target['selected']) === '1',
  },
  'paper-navigation-bar, scroll-target': {
    piece: `<paper-navigation-bar hide-on-scroll scroll-target="tarde">${'<paper-navigation-item label="Uno" icon="home"></paper-navigation-item>'.repeat(3)}</paper-navigation-bar>`,
    target: '<div id="tarde" style="height: 100px; overflow: auto"><p style="height: 2000px"></p></div>',
    ready: (_, piece) => piece.removeAttribute('scroll-hidden'),
    works: (piece, target) => {
      target.scrollTop += 200;
      return piece.hasAttribute('scroll-hidden');
    },
  },
  'paper-page-indicator, for': {
    piece: '<paper-page-indicator for="tarde"></paper-page-indicator>',
    target: PAGES,
    works: (piece, target) => {
      piece.shadowRoot!.querySelectorAll('button')[1]?.click();
      return String(target['selected']) === '1';
    },
  },
  'paper-paginator, for': {
    piece: '<paper-paginator for="tarde"></paper-paginator>',
    target: '<iron-paginate id="tarde" page-size="1"></iron-paginate>',
    ready: people,
    works: (piece, target) => piece['info'].total === target['items'].length,
  },
  'paper-side-sheet, for': {
    piece: '<paper-side-sheet for="tarde" headline="Filtros"></paper-side-sheet>',
    target: '<paper-button id="tarde">Filtros</paper-button>',
    works: (piece, target) => {
      target.click();
      const { opened } = piece;
      if (opened) target.click();
      return opened;
    },
  },
  'paper-table, from': {
    piece: '<paper-table from="tarde" columns="nombre, ciudad"></paper-table>',
    target: '<iron-sort id="tarde" sort-by="nombre"></iron-sort>',
    ready: people,
    works: (piece, target) => piece['items']?.length === target['items'].length,
  },
  'paper-table, quien carga al principio de la cadena': {
    piece: '<paper-table from="medio" columns="nombre"></paper-table><iron-sort id="medio" from="tarde"></iron-sort>',
    target: '<iron-ajax id="tarde" loading></iron-ajax>',
    works: (piece) => piece['loading'] === true,
  },
  'paper-table, columns-from': {
    piece: '<paper-table columns-from="tarde"></paper-table>',
    target: (turn) => `<paper-tabs id="tarde" attr-for-selected="value" selected="dato${turn}"><paper-tab value="dato${turn}">Uno</paper-tab></paper-tabs>`,
    works: (piece, _, turn) => piece['columns'] === `dato${turn}`,
  },
  'paper-tooltip, for': {
    piece: '<paper-tooltip for="tarde" animation="none">Guardar</paper-tooltip>',
    target: (turn) => `<paper-button id="tarde" raised style="margin-left: ${turn * 100}px">G</paper-button>`,
    works: (piece, target) => {
      target.dispatchEvent(new MouseEvent('mouseenter'));
      const shown = !piece.shadowRoot!.querySelector('#tooltip')!.classList.contains('hidden');
      target.dispatchEvent(new MouseEvent('mouseleave'));
      return shown;
    },
  },
  'paper-tabs, for': {
    piece: '<paper-tabs for="tarde" selected="1"><paper-tab>Uno</paper-tab><paper-tab>Dos</paper-tab></paper-tabs>',
    target: PAGES,
    works: (_, target) => String(target['selected']) === '1',
  },
};

for (const [name, { piece, target, ready, works }] of Object.entries(LATE)) {
  test(`el destino puede llegar después, y cambiarse por otro: ${name}`, async () => {
    fixture.innerHTML = `<div>${piece}</div>`;
    const box = fixture.firstElementChild as HTMLElement;
    const one = box.firstElementChild as Loose;
    await wait(150);
    for (const [turn, which] of ['el que llega tarde', 'el que lo sustituye'].entries()) {
      const holder = document.createElement('div');
      holder.innerHTML = typeof target === 'string' ? target : target(turn);
      const next = holder.firstElementChild as Loose;
      box.querySelector(':scope > #tarde')?.remove();
      await wait(50);
      box.append(next);
      ready?.(next, one, turn);
      await until(() => works(one, next, turn), which, 1000);
    }
  });
}

await run();
