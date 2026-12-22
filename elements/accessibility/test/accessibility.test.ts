/**
 * Lo que un lector de pantalla y el teclado necesitan, en todos los elementos:
 * nombre, rol, enlaces que resuelven, estados que valen para su rol, foco que
 * no se escapa y flechas que siguen la dirección del texto.
 *
 * Un elemento nuevo que se pueda usar se añade a `MARKUP`.
 */
import type { LitElement } from 'lit';
import '../../app-layout/app-layout.js';
import '../../font-roboto-local/roboto.js';
import '../../iron-autogrow-textarea/iron-autogrow-textarea.js';
import '../../iron-icons/iron-icons.js';
import '../../iron-list/iron-list.js';
import type { IronList } from '../../iron-list/iron-list.js';
import '../../iron-pages/iron-pages.js';
import '../../iron-paginate/iron-paginate.js';
import '../../paper-app-bar/paper-app-bar.js';
import '../../paper-autocomplete/paper-autocomplete.js';
import '../../paper-avatar/paper-avatar.js';
import '../../paper-badge/paper-badge.js';
import '../../paper-bottom-sheet/paper-bottom-sheet.js';
import '../../paper-button/paper-button.js';
import '../../paper-card/paper-card.js';
import '../../paper-card-stack/paper-card-stack.js';
import '../../paper-carousel/paper-carousel.js';
import '../../paper-checkbox/paper-checkbox.js';
import '../../paper-chip/paper-chip.js';
import '../../paper-color-picker/paper-color-picker.js';
import '../../paper-date-picker/paper-calendar.js';
import '../../paper-date-picker/paper-date-picker-range.js';
import '../../paper-date-picker/paper-date-picker.js';
import '../../paper-dialog/paper-dialog.js';
import '../../paper-dropdown-menu/paper-dropdown-menu-light.js';
import '../../paper-dropdown-menu/paper-dropdown-menu-multi.js';
import '../../paper-dropdown-menu/paper-dropdown-menu.js';
import '../../paper-expansion-panel/paper-accordion.js';
import '../../paper-expansion-panel/paper-expansion-panel.js';
import '../../paper-fab/paper-fab.js';
import '../../paper-icon-button/paper-icon-button.js';
import '../../paper-input/paper-input.js';
import '../../paper-input/paper-textarea.js';
import '../../paper-item/paper-icon-item.js';
import '../../paper-item/paper-item.js';
import '../../paper-listbox/paper-listbox.js';
import '../../paper-menu/paper-menu.js';
import '../../paper-menu-button/paper-menu-button.js';
import '../../paper-navigation-bar/paper-navigation-bar.js';
import '../../paper-navigation-drawer/paper-navigation-drawer.js';
import '../../paper-navigation-item/paper-navigation-item.js';
import '../../paper-navigation-rail/paper-navigation-rail.js';
import '../../paper-page-indicator/paper-page-indicator.js';
import '../../paper-paginator/paper-paginator.js';
import '../../paper-progress/paper-progress.js';
import '../../paper-radio-button/paper-radio-button.js';
import '../../paper-radio-group/paper-radio-group.js';
import '../../paper-search/paper-search.js';
import '../../paper-segment/paper-segment.js';
import '../../paper-segmented-button/paper-segmented-button.js';
import '../../paper-side-sheet/paper-side-sheet.js';
import '../../paper-slider/paper-slider-range.js';
import '../../paper-slider/paper-slider.js';
import '../../paper-snackbar/paper-snackbar.js';
import '../../paper-spinner/paper-spinner.js';
import '../../paper-stepper/paper-stepper.js';
import '../../paper-swatch-picker/paper-swatch-picker.js';
import '../../paper-table/paper-table.js';
import '../../paper-tabs/paper-tabs.js';
import '../../paper-timepicker/paper-timepicker.js';
import '../../paper-toast/paper-toast.js';
import '../../paper-toggle-button/paper-toggle-button.js';
import '../../paper-tooltip/paper-tooltip.js';
import '../../paper-tree/paper-tree.js';
import { equal, fixture, key, run, settle, test, until, wait } from '../../test-support/harness.js';

// --- Lo que ve un lector ----------------------------------------------------

/** Todos los elementos bajo `root`, también dentro de los shadow roots. */
function* deep(root: ParentNode): Generator<HTMLElement> {
  for (const element of root.querySelectorAll<HTMLElement>('*')) {
    yield element;
    if (element.shadowRoot) yield* deep(element.shadowRoot);
  }
}

const parentOf = (element: Element): Element | null =>
  element.assignedSlot ?? element.parentElement ?? (element.getRootNode() as ShadowRoot).host ?? null;

function* ancestors(element: Element): Generator<Element> {
  for (let one = parentOf(element); one; one = parentOf(one)) yield one;
}

/** A la vista y dentro del árbol de accesibilidad. */
const exposed = (element: HTMLElement) =>
  element.checkVisibility({ visibilityProperty: true }) &&
  ![element, ...ancestors(element)].some((one) => one.getAttribute('aria-hidden') === 'true' || one.hasAttribute('inert'));

const NATIVE: Record<string, string> = { button: 'button', textarea: 'textbox', select: 'combobox', table: 'table', tr: 'row', td: 'cell', th: 'columnheader' };
const roleOf = (element: Element): string => {
  const own = element.getAttribute('role');
  if (own) return own;
  if (element.localName === 'a') return element.hasAttribute('href') ? 'link' : '';
  if (element.localName === 'input') {
    const type = (element as HTMLInputElement).type;
    return ({ checkbox: 'checkbox', radio: 'radio', range: 'slider', button: 'button', submit: 'button' } as Record<string, string>)[type] ?? 'textbox';
  }
  return NATIVE[element.localName] ?? '';
};

/** El texto que se lee dentro de `node`, siguiendo las ranuras. Lo enlazado (`direct`) vale aunque esté oculto. */
function textOf(node: Node, direct = false): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
  if (!(node instanceof HTMLElement || node instanceof SVGElement)) return '';
  if (/^(style|script|template)$/.test(node.localName) || (!direct && node.getAttribute('aria-hidden') === 'true')) return '';
  const label = node.getAttribute('aria-label') ?? node.getAttribute('alt');
  if (label) return label;
  const inside = node instanceof HTMLSlotElement && node.assignedNodes().length ? node.assignedNodes() : (node.shadowRoot ?? node).childNodes;
  return [...inside].map((one) => textOf(one)).join(' ');
}

type Linked = Element & Record<string, Element[] | Element | null | undefined>;
const LINKS: Record<string, string> = {
  'aria-controls': 'ariaControlsElements',
  'aria-describedby': 'ariaDescribedByElements',
  'aria-labelledby': 'ariaLabelledByElements',
  'aria-owns': 'ariaOwnsElements',
  'aria-activedescendant': 'ariaActiveDescendantElement',
};
const linked = (element: Element, attribute: string): Element[] => {
  const value = (element as Linked)[LINKS[attribute]!];
  return Array.isArray(value) ? value : value ? [value] : [];
};

const nameOf = (element: HTMLElement): string => {
  const parts = linked(element, 'aria-labelledby').map((one) => textOf(one, true));
  const labels = (element as HTMLInputElement).labels;
  if (!parts.length && element.getAttribute('aria-label')) parts.push(element.getAttribute('aria-label')!);
  if (!parts.length && labels?.length) parts.push(...[...labels].map((one) => textOf(one, true)));
  if (!parts.length && !/^(textbox|combobox|slider|spinbutton|listbox|grid|tree)$/.test(roleOf(element))) parts.push(textOf(element));
  if (!parts.join('').trim()) parts.push(element.getAttribute('title') ?? '', element.getAttribute('placeholder') ?? '');
  return parts.join(' ').replace(/\s+/g, ' ').trim();
};

// --- Reglas -----------------------------------------------------------------

/** En qué roles vale cada estado (WAI-ARIA 1.2). */
const STATES: Record<string, string> = {
  'aria-selected': 'gridcell option row tab columnheader rowheader treeitem',
  'aria-checked': 'checkbox menuitemcheckbox menuitemradio option radio switch treeitem',
  'aria-pressed': 'button',
  'aria-posinset': 'article listitem menuitem menuitemcheckbox menuitemradio option radio row tab treeitem',
  'aria-valuenow': 'meter progressbar scrollbar separator slider spinbutton',
};
/** Quién tiene que contener a cada rol. */
const PARENTS: Record<string, string> = {
  tab: 'tablist',
  option: 'listbox group',
  treeitem: 'tree group',
  menuitem: 'menu menubar group',
  menuitemcheckbox: 'menu menubar group',
  menuitemradio: 'menu menubar group',
  row: 'table grid treegrid rowgroup',
};
const PASSES = new Set(['', 'none', 'presentation', 'generic']);

const show = (element: Element) =>
  `<${element.localName}${element.id ? `#${element.id}` : ''}${element.getAttribute('role') ? ` role=${element.getAttribute('role')}` : ''}>`;

/** Todo lo que está mal bajo `root`. */
function problems(root: ParentNode): string[] {
  const found = new Set<string>();
  for (const element of deep(root)) {
    if (!exposed(element)) continue;
    const role = roleOf(element);
    // Lo que entra con Tab dice qué es y cómo se llama. Quien reparte su foco
    // (delegatesFocus) no lo recibe él.
    if (element.tabIndex >= 0 && !element.shadowRoot?.delegatesFocus) {
      if (!role) found.add(`${show(element)} recibe el foco sin rol`);
      else if (!nameOf(element)) found.add(`${show(element)} recibe el foco sin nombre`);
    }
    for (const attribute of Object.keys(LINKS)) {
      if (!element.hasAttribute(attribute)) continue;
      const ids = element.getAttribute(attribute)!.split(/\s+/).filter(Boolean);
      const tree = element.getRootNode() as Document | ShadowRoot;
      const lost = ids.filter((id) => !tree.getElementById(id));
      if (lost.length) found.add(`${show(element)} ${attribute} apunta a «${lost.join(' ')}», que no está en su árbol`);
      else if (!ids.length && !linked(element, attribute).length) found.add(`${show(element)} ${attribute} no apunta a nada`);
    }
    for (const [state, roles] of Object.entries(STATES)) {
      if (element.hasAttribute(state) && !roles.split(' ').includes(role)) found.add(`${show(element)} lleva ${state} y su rol no lo admite`);
    }
    const parents = PARENTS[role]?.split(' ');
    if (parents) {
      const owner = [...ancestors(element)].find((one) => !PASSES.has(roleOf(one)));
      if (!owner || !parents.includes(roleOf(owner))) found.add(`${show(element)} no está dentro de ${parents[0]}, sino de ${owner ? show(owner) : 'nada'}`);
    }
  }
  return [...found];
}

// --- Los elementos ----------------------------------------------------------

const ITEMS = '<paper-item value="1">Uno</paper-item><paper-item value="2">Dos</paper-item><paper-item value="3">Tres</paper-item>';
const DESTINATIONS =
  '<paper-navigation-item icon="home">Inicio</paper-navigation-item><paper-navigation-item icon="search" badge="3">Buscar</paper-navigation-item><paper-navigation-item icon="settings">Ajustes</paper-navigation-item>';
const TREE =
  '<paper-tree-node label="Carpeta" value="c"><paper-tree-node label="Hoja" value="h"></paper-tree-node></paper-tree-node><paper-tree-node label="Otra" value="o"></paper-tree-node>';
const STEPS = '<paper-step label="Uno">a</paper-step><paper-step label="Dos">b</paper-step><paper-step label="Tres">c</paper-step>';
const PAGES = '<iron-pages id="p" selected="0"><div>1</div><div>2</div><div>3</div></iron-pages>';
const TABS = '<paper-tab>Uno</paper-tab><paper-tab>Dos</paper-tab><paper-tab>Tres</paper-tab>';
const SEGMENTS = '<paper-segment value="1">Día</paper-segment><paper-segment value="2">Semana</paper-segment><paper-segment value="3">Mes</paper-segment>';

const MARKUP: Record<string, string> = {
  'paper-app-bar': '<paper-app-bar><paper-icon-button slot="leading" icon="arrow-back" aria-label="Volver"></paper-icon-button><span>Mensaje</span></paper-app-bar>',
  'paper-autocomplete': `<paper-autocomplete label="Cliente">${ITEMS}</paper-autocomplete>`,
  'paper-avatar': '<paper-avatar name="Ana Mora"></paper-avatar>',
  'paper-button': '<paper-button>Guardar<paper-tooltip>Guarda el documento</paper-tooltip></paper-button>',
  'paper-calendar': '<paper-calendar value="2026-12-04"></paper-calendar>',
  'paper-card-stack': '<paper-card-stack style="height:200px"><paper-card heading="A">a</paper-card><paper-card heading="B">b</paper-card></paper-card-stack>',
  'paper-carousel': '<paper-carousel style="height:150px"><paper-card>a</paper-card><paper-card>b</paper-card><paper-card>c</paper-card></paper-carousel>',
  'paper-checkbox': '<paper-checkbox>Acepto</paper-checkbox>',
  'paper-chip': '<paper-chip>Rojo</paper-chip>',
  'paper-color-picker': '<paper-color-picker value="#3f51b5" alpha></paper-color-picker>',
  'paper-date-picker': '<paper-date-picker label="Fecha" value="2026-12-04"></paper-date-picker>',
  'paper-date-picker-range': '<paper-date-picker-range label="Fechas"></paper-date-picker-range>',
  'paper-dropdown-menu': `<paper-dropdown-menu label="Color"><paper-listbox slot="dropdown-content">${ITEMS}</paper-listbox></paper-dropdown-menu>`,
  'paper-dropdown-menu-light': `<paper-dropdown-menu-light label="Color"><paper-listbox slot="dropdown-content">${ITEMS}</paper-listbox></paper-dropdown-menu-light>`,
  'paper-dropdown-menu-multi': `<paper-dropdown-menu-multi label="Color"><paper-listbox slot="dropdown-content">${ITEMS}</paper-listbox></paper-dropdown-menu-multi>`,
  'paper-expansion-panel': '<paper-expansion-panel heading="Detalles" opened>Texto</paper-expansion-panel>',
  'paper-accordion': '<paper-accordion><paper-expansion-panel heading="Uno">a</paper-expansion-panel><paper-expansion-panel heading="Dos">b</paper-expansion-panel></paper-accordion>',
  'paper-fab': '<paper-fab icon="add" aria-label="Nuevo"></paper-fab>',
  'paper-icon-button': '<paper-icon-button icon="menu" alt="Menú"></paper-icon-button>',
  'paper-input': '<paper-input label="Nombre" char-counter maxlength="20"></paper-input>',
  'paper-textarea': '<paper-textarea label="Notas"></paper-textarea>',
  'paper-listbox': `<paper-listbox aria-label="Lista" selected="0">${ITEMS}</paper-listbox>`,
  'paper-listbox multi': `<paper-listbox aria-label="Lista" multi>${ITEMS}</paper-listbox>`,
  'paper-menu-button': `<paper-menu-button><paper-icon-button slot="dropdown-trigger" icon="more-vert" aria-label="Más"></paper-icon-button><paper-listbox slot="dropdown-content">${ITEMS}</paper-listbox></paper-menu-button>`,
  'paper-navigation-bar': `<paper-navigation-bar aria-label="Principal" selected="0">${DESTINATIONS}</paper-navigation-bar>`,
  'paper-navigation-rail': `<paper-navigation-rail aria-label="Principal" selected="0" style="height:300px">${DESTINATIONS}</paper-navigation-rail>`,
  'paper-navigation-drawer': `<paper-navigation-drawer aria-label="Correo" selected="0">${DESTINATIONS}</paper-navigation-drawer>`,
  'paper-page-indicator': `${PAGES}<paper-page-indicator for="p"></paper-page-indicator>`,
  'paper-paginator': '<iron-paginate id="datos" page-size="2"></iron-paginate><paper-paginator for="datos" page-sizes="2, 4" first-last></paper-paginator>',
  'paper-progress': '<paper-progress value="30" aria-label="Subida"></paper-progress>',
  'paper-radio-group': '<paper-radio-group aria-label="Talla" selected="s"><paper-radio-button name="s">S</paper-radio-button><paper-radio-button name="m">M</paper-radio-button></paper-radio-group>',
  'paper-search': `<paper-search placeholder="Buscar">${ITEMS}</paper-search>`,
  'paper-segmented-button': `<paper-segmented-button aria-label="Vista" selected="1">${SEGMENTS}</paper-segmented-button>`,
  'paper-segmented-button multi': `<paper-segmented-button aria-label="Vista" multi>${SEGMENTS}</paper-segmented-button>`,
  'paper-slider': '<paper-slider aria-label="Volumen" value="20" editable></paper-slider>',
  'paper-slider-range': '<paper-slider-range aria-label="Precio" value-min="20" value-max="60"></paper-slider-range>',
  'paper-stepper': `<paper-stepper>${STEPS}</paper-stepper>`,
  'paper-stepper vertical': `<paper-stepper vertical>${STEPS}</paper-stepper>`,
  'paper-swatch-picker': '<paper-swatch-picker label="Color"></paper-swatch-picker>',
  'paper-table': '<paper-table multi row-key="id" select-by="checkbox" style="height:200px"><paper-column key="id" label="N.º" sortable></paper-column><paper-column key="nombre" label="Nombre"></paper-column></paper-table>',
  'paper-tabs': `<paper-tabs selected="0">${TABS}</paper-tabs>`,
  'paper-tabs con páginas': `<paper-tabs selected="0" for="p">${TABS}</paper-tabs>${PAGES}`,
  'paper-timepicker': '<paper-timepicker label="Hora" value="09:30"></paper-timepicker>',
  'paper-toggle-button': '<paper-toggle-button>Wifi</paper-toggle-button>',
  'paper-tree': `<paper-tree aria-label="Archivos" selected="c">${TREE}</paper-tree>`,
  'iron-autogrow-textarea': '<iron-autogrow-textarea label="Notas"></iron-autogrow-textarea>',
  'iron-list': '<iron-list aria-label="Socios" style="height:100px" selection-enabled><template><div style="height:30px">[[item.nombre]]</div></template></iron-list>',
  'paper-toast': '<paper-toast text="Hola" duration="0" opened></paper-toast>',
  'paper-snackbar': '<paper-snackbar text="Hola" action="Deshacer" closeable duration="0" opened></paper-snackbar>',
};

const DATA = Array.from({ length: 30 }, (_, index) => ({ id: index + 1, nombre: `Socio ${index + 1}` }));

async function mount(markup: string): Promise<void> {
  fixture.innerHTML = markup;
  for (const one of fixture.querySelectorAll<HTMLElement & { items?: unknown[] }>('iron-list, paper-table, iron-paginate')) one.items = DATA;
  for (let pass = 0; pass < 2; pass++) {
    for (const element of deep(fixture)) if ('updateComplete' in element) await settle(element as unknown as LitElement);
    await wait(40);
  }
}

test('la prueba ve los fallos que busca', async () => {
  await mount(
    '<div tabindex="0">a</div><div role="button" tabindex="0"></div><div role="button" tabindex="0" aria-controls="nada">b</div>' +
      '<div aria-selected="true">c</div><div role="option">d</div>',
  );
  equal(problems(fixture).length, 5, problems(fixture).join(' · '));
});

for (const [name, markup] of Object.entries(MARKUP)) {
  test(`${name}: nombre, rol, enlaces y estados`, async () => {
    await mount(markup);
    equal(problems(fixture).join(' · '), '', 'sin fallos');
  });
}

// --- Lo que se abre: foco y nombre -------------------------------------------

type Surface = LitElement & { opened: boolean };
const INSIDE = '<paper-button inert>Apagado</paper-button><paper-button id="primero">Uno</paper-button><paper-button id="ultimo">Dos</paper-button><paper-button inert>Apagado</paper-button>';
const MODALS: Record<string, string> = {
  'paper-dialog': `<paper-dialog modal aria-label="Diálogo">${INSIDE}</paper-dialog>`,
  'paper-bottom-sheet': `<paper-bottom-sheet modal aria-label="Hoja">${INSIDE}</paper-bottom-sheet>`,
  'paper-side-sheet': `<paper-side-sheet modal no-close aria-label="Hoja">${INSIDE}</paper-side-sheet>`,
  'app-drawer': `<app-drawer aria-label="Cajón">${INSIDE}</app-drawer>`,
};

const focused = (): Element | null => {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active;
};

/** Abre y espera a que tome el foco: ocurre en un fotograma, que puede tardar lo que sea. */
async function open(surface: Surface): Promise<void> {
  surface.opened = true;
  await settle(surface);
  await until(() => {
    const active = focused();
    return active && (active === surface || [...ancestors(active)].includes(surface));
  }, 'abierto y con el foco');
}

for (const [name, markup] of Object.entries(MODALS)) {
  test(`${name} modal: el foco da la vuelta aunque haya algo inerte en las puntas`, async () => {
    await mount(`<paper-button id="fuera">Fuera</paper-button>${markup}`);
    const surface = fixture.querySelector<Surface>(name)!;
    await open(surface);
    equal(problems(fixture).join(' · '), '', 'sin fallos');
    const first = fixture.querySelector<HTMLElement>('#primero')!;
    const last = fixture.querySelector<HTMLElement>('#ultimo')!;
    last.focus();
    const forward = key(last, 'keydown', 'Tab');
    equal(`${forward.defaultPrevented} ${fixture.querySelector('#fuera') === focused()}`, 'true false', 'adelante');
    const start = focused() as HTMLElement;
    equal(start.closest('[inert]'), null, 'no entra en lo inerte');
    if (start === first) {
      key(first, 'keydown', 'Tab', { shiftKey: true });
      equal(focused(), last, 'atrás');
    }
    surface.opened = false;
    await settle(surface);
    await wait(400);
  });
}

// --- Dirección del texto ------------------------------------------------------

/** Sus flechas mueven el foco o, si no, cambian el valor. */
const FORWARD: Record<string, [markup: string, first: string]> = {
  'paper-tabs': [`<paper-tabs selected="0">${TABS}</paper-tabs>`, 'paper-tab'],
  'paper-segmented-button': [MARKUP['paper-segmented-button']!, 'paper-segment'],
  'paper-navigation-bar': [MARKUP['paper-navigation-bar']!, 'paper-navigation-item'],
  'paper-radio-group': [MARKUP['paper-radio-group']!, 'paper-radio-button'],
  'paper-stepper': [MARKUP['paper-stepper']!, '[role="tab"]'],
  'paper-page-indicator': [MARKUP['paper-page-indicator']!.replace('selected="0"', 'selected="1"'), '[role="tab"][tabindex="0"]'],
  'paper-slider': ['<paper-slider aria-label="Volumen" value="20"></paper-slider>', '[role="slider"]'],
  'paper-carousel': [MARKUP['paper-carousel']!, 'paper-carousel'],
};

for (const [name, [markup, selector]] of Object.entries(FORWARD)) {
  test(`${name}: la flecha hacia el final avanza, de izquierda a derecha y al revés`, async () => {
    for (const [direction, arrow] of [['ltr', 'ArrowRight'], ['rtl', 'ArrowLeft']] as const) {
      await mount(`<div dir="${direction}">${markup}</div>`);
      const start = [...deep(fixture)].find((one) => one.matches(selector) && one.checkVisibility())!;
      const host = fixture.querySelector<HTMLElement & { value?: number; selected?: unknown }>(name)!;
      const state = () => `${host.value} ${host.selected} ${fixture.querySelector<HTMLElement & { selected?: unknown }>('iron-pages')?.selected}`;
      const before = state();
      start.focus();
      const from = focused() as HTMLElement;
      key(from, 'keydown', arrow);
      await wait(60);
      const to = focused() as HTMLElement;
      const moved = to !== from ? to.compareDocumentPosition(from) === Node.DOCUMENT_POSITION_PRECEDING : state() > before;
      equal(moved, true, `${direction}: ${state()}`);
    }
  });
}

test('un diálogo con el rótulo de su botón a la vista: Escape quita antes el rótulo', async () => {
  await mount('<paper-dialog aria-label="Diálogo"><paper-button id="b">Uno<paper-tooltip animation="none" animation-delay="0">Ayuda</paper-tooltip></paper-button></paper-dialog>');
  const dialog = fixture.querySelector<Surface>('paper-dialog')!;
  await open(dialog);
  const tooltip = fixture.querySelector('paper-tooltip')!;
  const button = fixture.querySelector<HTMLElement>('#b')!;
  tooltip.show();
  await until(() => getComputedStyle(tooltip.shadowRoot!.querySelector('#tooltip')!).opacity === '0.9', 'a la vista');
  key(button, 'keydown', 'Escape');
  equal(dialog.opened, true, 'el diálogo sigue');
  key(button, 'keydown', 'Escape');
  equal(dialog.opened, false, 'la segunda lo cierra');
});

test('iron-list: al desplazar, cada fila sigue diciendo su lugar', async () => {
  await mount(MARKUP['iron-list']!);
  const list = fixture.querySelector<IronList>('iron-list')!;
  list.scrollToIndex(20);
  await wait(60);
  equal(problems(fixture).join(' · '), '', 'sin fallos');
});

run();
