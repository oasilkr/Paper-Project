/**
 * axe-core en todos los elementos: contraste del texto, atributos `aria`,
 * nombres y controles metidos en otros. Lo que no mira (el teclado, si se ve el
 * foco) lo prueba `accessibility.test.ts`.
 *
 * Un elemento nuevo entra solo, por `MARKUP`. Sus otros estados se añaden en
 * `STATES` y lo que haya que abrir, en `OPENED`.
 *
 * axe-core (MPL-2.0) es una dependencia de desarrollo: se lee de
 * `node_modules` y no se distribuye.
 */
import type { AxeResults, NodeResult, RunOptions } from 'axe-core';
import '../../iron-iconset/iron-iconset.js';
import '../../iron-image/iron-image.js';
import '../../paper-dialog-scrollable/paper-dialog-scrollable.js';
import '../../paper-divider/paper-divider.js';
import { equal, fixture, run, test, until, wait } from '../../test-support/harness.js';
import { ITEMS, MARKUP, deep, mount } from './markup.js';

declare const axe: { run(context: Element, options: RunOptions): Promise<AxeResults> };

/** El elemento señalado está dentro del shadow root de `host`. */
const inside = (element: Element, host: string) => (element.getRootNode() as ShadowRoot).host?.matches(host) ?? false;

/** Avisos que no son fallos, y por qué. Uno que deje de salir se quita de aquí. */
const ALLOWED: { rule: string; why: string; applies: (element: Element) => boolean }[] = [
  {
    rule: 'label-content-name-mismatch',
    why: '«ene» se llama «enero de 2026»: la regla de la que sale (ACT 2ee8b8) no se aplica a las abreviaturas',
    applies: (element) => element.matches('button[data-key]') && inside(element, 'paper-calendar'),
  },
  {
    rule: 'nested-interactive',
    why: 'una fila puede llevar controles: Chrome, Firefox y Safari enseñan los que hay en una opción',
    applies: (element) => element.matches('paper-item, paper-icon-item'),
  },
  {
    rule: 'nested-interactive',
    why: 'el enlace de una pestaña no es otra parada: solo da su dirección, como en Polymer',
    applies: (element) => element.matches('paper-tab[link]'),
  },
  {
    rule: 'scrollable-region-focusable',
    why: 'la parada es el propio carrusel, y sus flechas mueven lo de dentro',
    applies: (element) => element.id === 'scroller' && inside(element, 'paper-carousel'),
  },
  {
    rule: 'color-contrast',
    why: 'aplica dos veces la opacidad del rótulo: es blanco sobre #717171, 4.88',
    applies: (element) => element.id === 'tooltip' && inside(element, 'paper-tooltip'),
  },
];

const used = new Set<object>();

/** Lo que encuentra axe-core, sin las falsas alarmas. */
async function findings(): Promise<string> {
  // A medio camino de una transición, los colores no son los suyos.
  for (const element of deep(fixture)) {
    for (const animation of element.getAnimations({ subtree: true })) {
      if (Number.isFinite(Number(animation.effect?.getComputedTiming().endTime))) animation.finish();
    }
  }
  const { violations } = await axe.run(fixture, { resultTypes: ['violations'], elementRef: true });
  const tell = (rule: string, node: NodeResult & { element?: HTMLElement }): string => {
    const known = ALLOWED.find((one) => one.rule === rule && one.applies(node.element!));
    if (known) used.add(known);
    const reason = [...node.any, ...node.all, ...node.none][0]?.message ?? '';
    return known ? '' : `${rule} en ${node.target.flat().join(' > ')}: ${reason}`;
  };
  return violations.flatMap((one) => one.nodes.map((node) => tell(one.id, node))).filter(Boolean).join(' · ');
}

const LONG = '<p>Un texto largo que no cabe.</p>'.repeat(60);
const FIELDS = ['paper-input', 'paper-textarea', 'paper-autocomplete', 'paper-country-picker', 'paper-date-picker', 'paper-date-picker-range', 'paper-timepicker'];
const MENUS = ['paper-dropdown-menu', 'paper-dropdown-menu-light', 'paper-dropdown-menu-multi'];
const menu = (tag: string, attributes = '') => `<${tag} label="Color" ${attributes}><paper-listbox slot="dropdown-content">${ITEMS}</paper-listbox></${tag}>`;
/** Los tonos 500 de Material, de los más claros a los más oscuros. */
const COLORS = ['#ffeb3b', '#cddc39', '#ffc107', '#ff9800', '#8bc34a', '#00bcd4', '#4caf50', '#f44336', '#9e9e9e', '#2196f3', '#e91e63', '#607d8b', '#795548', '#673ab7', '#3f51b5'];
const chips = (attributes: string) => COLORS.map((color) => `<paper-chip color="${color}" ${attributes}>Ficha</paper-chip>`).join('');
const COLUMNS = '<paper-column key="id" label="N.º"></paper-column><paper-column key="nombre" label="Nombre"></paper-column>';

/** Lo que cambia de aspecto o de atributos según su estado. */
const STATES: Record<string, string> = {
  'app-header-layout con su propia zona': `<div style="height: 200px"><app-header-layout has-scrolling-region><app-header slot="header"><app-toolbar>Título</app-toolbar></app-header><div>${LONG}</div></app-header-layout></div>`,
  'campos obligatorios': [...FIELDS.map((tag) => `<${tag} label="Campo" required></${tag}>`), ...MENUS.map((tag) => menu(tag, 'required'))].join(''),
  'campos con el nombre que les da la página': [...FIELDS.map((tag) => `<${tag} aria-label="Campo"></${tag}>`), ...MENUS.map((tag) => `<${tag} aria-label="Color"><paper-listbox slot="dropdown-content">${ITEMS}</paper-listbox></${tag}>`), '<paper-slider aria-label="Volumen" editable></paper-slider>'].join(''),
  'campos con error': [...FIELDS.map((tag) => `<${tag} label="Campo" required invalid error-message="Falta el dato"></${tag}>`), ...MENUS.map((tag) => menu(tag, 'required invalid error-message="Elija uno"'))].join(''),
  'campos con ayuda': FIELDS.map((tag) => `<${tag} label="Campo" helper-text="Una ayuda" placeholder="Escriba" always-float-label></${tag}>`).join(''),
  'campos de solo lectura': FIELDS.map((tag) => `<${tag} label="Campo" readonly value="${tag === 'paper-timepicker' ? '09:30' : '2026-12-04'}"></${tag}>`).join(''),
  'campos con borde': [...FIELDS.map((tag) => `<${tag} label="Campo" outlined></${tag}>`), ...MENUS.map((tag) => menu(tag, 'outlined'))].join(''),
  'controles marcados y obligatorios': '<paper-checkbox checked required>Uno</paper-checkbox><paper-toggle-button checked required>Dos</paper-toggle-button><paper-radio-button checked required>Tres</paper-radio-button><paper-radio-group aria-label="Talla" required invalid><paper-radio-button name="s">S</paper-radio-button></paper-radio-group>',
  'paper-avatar sin nombre': '<paper-avatar icon="account-circle"></paper-avatar><paper-avatar>AB</paper-avatar>',
  'paper-button elevado, activo y apagado': '<paper-button raised>Uno</paper-button><paper-button toggles active>Dos</paper-button><paper-button disabled>Tres</paper-button>',
  'paper-calendar por meses': '<paper-calendar start-view="year"></paper-calendar>',
  'paper-calendar por años': '<paper-calendar start-view="multi-year"></paper-calendar>',
  'paper-chip de colores': chips(''),
  'paper-chip de colores, elegidas': chips('selected'),
  'paper-divider en una lista': `<paper-listbox aria-label="Lista">${ITEMS}<paper-divider></paper-divider><paper-item>Otro</paper-item></paper-listbox>`,
  'paper-expansion-panel con resumen': '<paper-expansion-panel heading="Uno" summary="Dos">Texto</paper-expansion-panel>',
  'paper-item con controles': '<paper-listbox aria-label="Red"><paper-item>Wifi<paper-toggle-button aria-label="Activar"></paper-toggle-button></paper-item><paper-icon-item>Ana<paper-icon-button slot="item-action" icon="delete" aria-label="Borrar"></paper-icon-button></paper-icon-item></paper-listbox>',
  'paper-stepper con error y opcional': ['', 'vertical'].map((way) => `<paper-stepper ${way} selected="1"><paper-step label="Uno" completed>a</paper-step><paper-step label="Dos" optional>b</paper-step><paper-step label="Tres" error error-message="Falta">c</paper-step></paper-stepper>`).join(''),
  'paper-tab con enlace': '<paper-tabs selected="0"><paper-tab link><a href="#uno" tabindex="-1">Uno</a></paper-tab><paper-tab link><a href="#dos" tabindex="-1">Dos</a></paper-tab></paper-tabs>',
  'paper-table con detalle y paginador': `<iron-paginate id="d" page-size="5"></iron-paginate><paper-table from="d" row-key="id" aria-label="Socios">${COLUMNS}<template slot="detail"><p>Más</p></template><paper-paginator slot="summary-end" for="d"></paper-paginator></paper-table>`,
  'paper-table cargando': `<paper-table loading aria-label="Socios">${COLUMNS}<paper-progress slot="loading" indeterminate aria-label="Cargando"></paper-progress></paper-table>`,
  'paper-table con una fila abierta': `<paper-table multi aria-label="Socios"><paper-column label="Nombre"></paper-column><paper-row expanded><paper-cell>Ana</paper-cell><div slot="detail">Más <paper-button>Pagar</paper-button></div></paper-row><paper-row><paper-cell>Luis</paper-cell></paper-row></paper-table>`,
  'paper-table que no cabe': `<paper-table aria-label="Socios" style="width: 60px; height: 100px">${COLUMNS}</paper-table>`,
  'paper-table con pie y resumen': '<paper-table multi aria-label="Socios"><paper-column key="id" label="N.º" footer="sum" sortable></paper-column><paper-column key="nombre" label="Nombre"></paper-column><p slot="summary">Tres socios</p></paper-table>',
  'iconos e imágenes sin nombre': '<iron-iconset name="formas" src="/elements/demo-assets/iconset-shapes.svg" width="96" size="24" icons="circulo cuadrado triangulo rombo"></iron-iconset><iron-icon icon="formas:circulo"></iron-icon><iron-icon icon="home"></iron-icon><iron-image sizing="cover" style="width:50px;height:50px"></iron-image>',
};

/** Lo que hay que abrir: se abre el primero que tenga `opened`. */
const OPENED: Record<string, string> = {
  'app-drawer': '<app-drawer aria-label="Cajón"><paper-item role="link">Uno</paper-item></app-drawer>',
  'paper-autocomplete': MARKUP['paper-autocomplete']!,
  'paper-bottom-sheet': `<paper-bottom-sheet modal aria-label="Hoja">${LONG}</paper-bottom-sheet>`,
  'paper-country-picker': MARKUP['paper-country-picker']!,
  'paper-date-picker': MARKUP['paper-date-picker']!,
  'paper-date-picker-range': '<paper-date-picker-range label="Fechas" value="2026-12-04/2026-12-11"></paper-date-picker-range>',
  'paper-dialog': `<paper-dialog modal><h2>Título</h2><paper-dialog-scrollable>${LONG}</paper-dialog-scrollable><div class="buttons"><paper-button dialog-confirm>Sí</paper-button></div></paper-dialog>`,
  ...Object.fromEntries(MENUS.map((tag) => [tag, menu(tag)])),
  'paper-menu': `<paper-button id="m">Menú</paper-button><paper-menu for="m">${ITEMS}<paper-divider></paper-divider><paper-item disabled>Cuatro</paper-item></paper-menu>`,
  'paper-menu con el botón derecho': `<p id="m">Zona</p><paper-menu for="m" trigger="contextmenu">${ITEMS}</paper-menu>`,
  'paper-menu-button': MARKUP['paper-menu-button']!,
  'paper-search': MARKUP['paper-search']!,
  'paper-side-sheet': `<paper-side-sheet modal headline="Hoja">${LONG}</paper-side-sheet>`,
  'paper-side-sheet sin titular': '<paper-side-sheet modal aria-label="Hoja"><p>Texto</p></paper-side-sheet>',
  'paper-swatch-picker': '<paper-swatch-picker label="Color" color="#3f51b5"></paper-swatch-picker>',
  'paper-swatch-picker en lista': '<paper-swatch-picker label="Color" color="#3f51b5" view="list"></paper-swatch-picker>',
  'paper-timepicker': MARKUP['paper-timepicker']!,
};

test('axe-core ve los fallos que busca', async () => {
  await mount('<div role="button" tabindex="0"></div><p style="color: #aaa; background: #fff">Texto</p><div role="checkbox" aria-checked="true" aria-selected="true">Uno</div>');
  equal([...(await findings()).matchAll(/([\w-]+) en /g)].map((one) => one[1]).sort().join(' '), 'aria-allowed-attr aria-command-name color-contrast', 'reglas');
});

for (const [name, markup] of Object.entries({ ...MARKUP, ...STATES })) {
  test(name, async () => {
    await mount(markup);
    equal(await findings(), '', 'sin fallos');
  });
}

type Surface = HTMLElement & { opened: boolean };

for (const [name, markup] of Object.entries(OPENED)) {
  test(`${name}, abierto`, async () => {
    await mount(markup);
    const surface = [...deep(fixture)].find((one): one is Surface => 'opened' in one)!;
    surface.opened = true;
    await wait(120);
    await until(() => surface.opened, 'abierto');
    const found = await findings();
    surface.opened = false;
    await wait(60);
    equal(found, '', 'sin fallos');
  });
}

test('el rótulo de un botón, a la vista', async () => {
  await mount(MARKUP['paper-button']!);
  fixture.querySelector('paper-tooltip')!.show();
  await wait(700);
  equal(await findings(), '', 'sin fallos');
});

test('las falsas alarmas anotadas siguen saliendo', async () => {
  equal(ALLOWED.filter((one) => !used.has(one)).map((one) => `${one.rule}: ${one.why}`).join(' · '), '', 'sobran');
});

await run();
