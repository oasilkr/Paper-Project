/**
 * Lo que un lector de pantalla y el teclado necesitan, en todos los elementos:
 * nombre, rol, enlaces que resuelven, estados que valen para su rol, foco que
 * no se escapa y flechas que siguen la dirección del texto.
 *
 * Un elemento nuevo que se pueda usar se añade a `MARKUP`, en `markup.ts`.
 */
import type { LitElement } from 'lit';
import '../../iron-label/iron-label.js';
import type { IronList } from '../../iron-list/iron-list.js';
import { equal, fixture, key, run, settle, test, until, wait } from '../../test-support/harness.js';
import { ITEMS, MARKUP, TABS, deep, drawn, mount } from './markup.js';

// --- Lo que ve un lector ----------------------------------------------------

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

// --- El nombre que da la página ----------------------------------------------

const OPTIONS = `<paper-listbox slot="dropdown-content">${ITEMS}</paper-listbox>`;
/** Los que dan el foco a un control de dentro, que es el que ha de llamarse así. */
const FIELDS: Record<string, string> = {
  'paper-input': '',
  'paper-textarea': '',
  'paper-autocomplete': ITEMS,
  'paper-search': ITEMS,
  'paper-country-picker': '',
  'paper-date-picker': '',
  'paper-date-picker-range': '',
  'paper-timepicker': '',
  'paper-dropdown-menu': OPTIONS,
  'paper-dropdown-menu-light': OPTIONS,
  'paper-dropdown-menu-multi': OPTIONS,
  'paper-swatch-picker': '',
  'paper-slider editable': '',
};

for (const [opening, content] of Object.entries(FIELDS)) {
  const tag = opening.split(' ')[0]!;
  test(`${opening}: se llama como diga la página, con aria-label o con un rótulo de fuera`, async () => {
    const ways = {
      'aria-label': `<${opening} aria-label="Ciudad">${content}</${tag}>`,
      'aria-label antes que label': `<${opening} label="Lugar" aria-label="Ciudad">${content}</${tag}>`,
      'iron-label': `<iron-label for="campo">Ciudad</iron-label><${opening} id="campo">${content}</${tag}>`,
      'iron-label que lo contiene': `<iron-label>Ciudad <${opening}>${content}</${tag}></iron-label>`,
      label: `<label>Ciudad <${opening}>${content}</${tag}></label>`,
    };
    for (const [way, markup] of Object.entries(ways)) {
      await mount(markup);
      const field = fixture.querySelector<LitElement>(tag)!;
      field.focus();
      equal(nameOf(focused() as HTMLElement), 'Ciudad', way);
      const title = fixture.querySelector(':scope > iron-label, :scope > label');
      if (title) {
        (document.activeElement as HTMLElement).blur();
        title.firstChild!.textContent = 'Pueblo ';
        field.focus();
      } else field.setAttribute('aria-label', 'Pueblo');
      await drawn();
      equal(nameOf(focused() as HTMLElement), 'Pueblo', `${way}, si cambia`);
    }
  });
}

/** Los que pueden ser obligatorios: lo ha de decir el control de dentro, que es el que se lee. */
for (const [tag, content] of Object.entries(FIELDS).filter(([opening]) => customElements.get(opening)?.prototype && 'required' in customElements.get(opening)!.prototype)) {
  test(`${tag}: si es obligatorio, lo dice su control`, async () => {
    await mount(`<${tag} label="Ciudad" required>${content}</${tag}>`);
    const field = fixture.querySelector<LitElement & { required: boolean }>(tag)!;
    field.focus();
    const says = () => {
      const control = focused() as HTMLElement & { required?: boolean };
      return Boolean(control.required) || control.getAttribute('aria-required') === 'true';
    };
    equal(says(), true, 'obligatorio');
    field.required = false;
    await drawn();
    equal(says(), false, 'ya no');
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
