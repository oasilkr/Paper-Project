/**
 * Alto contraste (`forced-colors`): el sistema impone sus colores, quita las
 * sombras y pinta todos los fondos del color de la página.
 *
 * Una página no puede pedírselo a sí misma: hay que abrirla con ese modo puesto
 * (en Windows, o emulado en las herramientas del navegador). Vale también sin
 * él: dos estados distintos se han de ver distintos siempre.
 */
import { equal, fixture, run, test, wait } from '../../test-support/harness.js';
import '../../iron-icons/iron-icons.js';
import '../../paper-badge/paper-badge.js';
import '../../paper-button/paper-button.js';
import '../../paper-card/paper-card.js';
import '../../paper-checkbox/paper-checkbox.js';
import '../../paper-chip/paper-chip.js';
import '../../paper-color-picker/paper-color-picker.js';
import '../../paper-date-picker/paper-calendar.js';
import '../../paper-dialog/paper-dialog.js';
import '../../paper-dropdown-menu/paper-dropdown-menu-light.js';
import '../../paper-expansion-panel/paper-expansion-panel.js';
import '../../paper-fab/paper-fab.js';
import '../../paper-icon-button/paper-icon-button.js';
import '../../paper-icon-button/paper-icon-button-light.js';
import '../../paper-input/paper-input.js';
import '../../paper-item/paper-item.js';
import '../../paper-listbox/paper-listbox.js';
import '../../paper-menu/paper-menu.js';
import '../../paper-menu-button/paper-menu-button.js';
import '../../paper-navigation-bar/paper-navigation-bar.js';
import '../../paper-navigation-item/paper-navigation-item.js';
import '../../paper-page-indicator/paper-page-indicator.js';
import '../../paper-progress/paper-progress.js';
import '../../paper-radio-button/paper-radio-button.js';
import '../../paper-segment/paper-segment.js';
import '../../paper-segmented-button/paper-segmented-button.js';
import '../../paper-slider/paper-slider.js';
import '../../paper-slider/paper-slider-range.js';
import '../../paper-spinner/paper-spinner.js';
import '../../paper-stepper/paper-stepper.js';
import '../../paper-swatch-picker/paper-swatch-picker.js';
import '../../paper-tabs/paper-tabs.js';
import '../../paper-toast/paper-toast.js';
import '../../paper-toggle-button/paper-toggle-button.js';
import '../../paper-tooltip/paper-tooltip.js';

const forced = matchMedia('(forced-colors: active)').matches;

const probe = document.createElement('i');
/** Un color del sistema, como lo da `getComputedStyle`. */
const system = (name: string) => {
  probe.style.cssText = `forced-color-adjust: none; background-color: ${name}`;
  document.body.append(probe);
  const value = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return value;
};
const CANVAS = system('Canvas');

function everyElement(root: ParentNode): Element[] {
  return [...root.querySelectorAll('*')].flatMap((one) => [one, ...(one.shadowRoot ? everyElement(one.shadowRoot) : [])]);
}

const seen = (color: string) => color !== CANVAS && !/^rgba\(.*, 0\)$/.test(color) && color !== 'transparent';

/** Lo que de verdad se ve de una caja: fondo, borde y contorno que no se confunden con la página. */
function paint(node: Element, pseudo?: '::before' | '::after'): string {
  const style = getComputedStyle(node, pseudo);
  if (pseudo && (style.content === 'none' || style.content === 'normal')) return '';
  if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return '';
  if (pseudo === undefined && !node.checkVisibility()) return '';
  const marks: string[] = [];
  if (seen(style.backgroundColor)) marks.push(`fondo ${style.backgroundColor}`);
  if (/gradient/.test(style.backgroundImage)) marks.push(`fondo ${style.backgroundImage}`);
  for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
    if (parseFloat(style[`border${side}Width`]) && seen(style[`border${side}Color`])) marks.push(`borde ${style[`border${side}Width`]} ${style[`border${side}Color`]}`);
  }
  if (style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) && style.outlineColor !== (seen(style.backgroundColor) ? style.backgroundColor : CANVAS)) marks.push(`contorno ${style.outlineColor}`);
  if (node instanceof SVGElement && node.localName === 'circle') marks.push(`trazo ${style.stroke} ${style.strokeDasharray}`);
  const text = !pseudo && [...node.childNodes].some((one) => one instanceof Text && one.data.trim());
  if (text) marks.push(`texto ${style.color} ${style.fontWeight}`);
  if (node.localName === 'iron-icon') marks.push(`icono ${node.getAttribute('icon') ?? ''} ${style.color}`);
  if (!marks.length) return '';
  const box = node.getBoundingClientRect();
  return `${Math.round(box.width)}x${Math.round(box.height)}+${Math.round(box.left)} ${style.opacity} ${style.transform} ${marks.join('; ')}`;
}

const picture = (root: ParentNode) =>
  everyElement(root)
    .flatMap((one) => [paint(one), paint(one, '::before'), paint(one, '::after')])
    .filter(Boolean)
    .join('\n');

async function pictureOf(markup: string): Promise<string> {
  fixture.innerHTML = markup;
  await wait(450);
  return picture(fixture);
}

const tabs = (selected: number) => `<paper-tabs selected="${selected}" style="width:300px"><paper-tab>Uno</paper-tab><paper-tab>Dos</paper-tab></paper-tabs>`;
const segments = (selected: string) => `<paper-segmented-button selected="${selected}"><paper-segment value="a">Uno</paper-segment><paper-segment value="b">Dos</paper-segment></paper-segmented-button>`;
const bar = (selected: number) => `<paper-navigation-bar selected="${selected}" style="position:relative;width:300px"><paper-navigation-item icon="home" label="Uno"></paper-navigation-item><paper-navigation-item icon="star" label="Dos"></paper-navigation-item></paper-navigation-bar>`;
const list = (attributes: string) => `<paper-listbox><paper-item>Uno</paper-item><paper-item ${attributes}>Dos</paper-item></paper-listbox>`;

/** Dos estados que se han de poder distinguir. */
const STATES: Array<[name: string, one: string, other: string]> = [
  ['interruptor', '<paper-toggle-button></paper-toggle-button>', '<paper-toggle-button checked></paper-toggle-button>'],
  ['interruptor deshabilitado', '<paper-toggle-button checked></paper-toggle-button>', '<paper-toggle-button checked disabled></paper-toggle-button>'],
  ['casilla', '<paper-checkbox></paper-checkbox>', '<paper-checkbox checked></paper-checkbox>'],
  ['casilla a medias', '<paper-checkbox></paper-checkbox>', '<paper-checkbox indeterminate></paper-checkbox>'],
  ['casilla deshabilitada', '<paper-checkbox checked></paper-checkbox>', '<paper-checkbox checked disabled></paper-checkbox>'],
  ['botón de opción', '<paper-radio-button></paper-radio-button>', '<paper-radio-button checked></paper-radio-button>'],
  ['botón de opción deshabilitado', '<paper-radio-button checked></paper-radio-button>', '<paper-radio-button checked disabled></paper-radio-button>'],
  ['deslizador', '<paper-slider value="20"></paper-slider>', '<paper-slider value="70"></paper-slider>'],
  ['deslizador deshabilitado', '<paper-slider value="20"></paper-slider>', '<paper-slider value="20" disabled></paper-slider>'],
  ['progreso', '<paper-progress value="20"></paper-progress>', '<paper-progress value="70"></paper-progress>'],
  ['progreso secundario', '<paper-progress value="20"></paper-progress>', '<paper-progress value="20" secondary-progress="70"></paper-progress>'],
  ['progreso en anillo', '<paper-progress circular value="20"></paper-progress>', '<paper-progress circular value="70"></paper-progress>'],
  ['pestañas', tabs(0), tabs(1)],
  ['segmentos', segments('a'), segments('b')],
  ['ficha', '<paper-chip>Uno</paper-chip>', '<paper-chip selected>Uno</paper-chip>'],
  ['barra de navegación', bar(0), bar(1)],
  ['indicador de página', '<paper-page-indicator count="4" selected="1"></paper-page-indicator>', '<paper-page-indicator count="4" selected="2"></paper-page-indicator>'],
  ['calendario', '<paper-calendar value="2026-11-10"></paper-calendar>', '<paper-calendar value="2026-11-20"></paper-calendar>'],
  ['calendario: hoy', `<paper-calendar value="${new Date().toISOString().slice(0, 8)}${new Date().getDate() === 10 ? 11 : 10}"></paper-calendar>`, '<paper-calendar value="2026-11-10"></paper-calendar>'],
  ['muestras', '<paper-swatch-picker inline storage-key="" color="#f44336"></paper-swatch-picker>', '<paper-swatch-picker inline storage-key="" color="#4caf50"></paper-swatch-picker>'],
  ['botón deshabilitado', '<paper-button>Uno</paper-button>', '<paper-button disabled>Uno</paper-button>'],
  ['botón de icono deshabilitado', '<paper-icon-button icon="star"></paper-icon-button>', '<paper-icon-button icon="star" disabled></paper-icon-button>'],
  ['fila deshabilitada', list(''), list('disabled')],
];

for (const [name, one, other] of STATES) {
  test(`${name}: los dos estados se ven distintos`, async () => {
    const first = await pictureOf(one);
    const second = await pictureOf(other);
    equal(first !== second, true, `se distingue (${first.replaceAll('\n', ' | ').slice(0, 120)})`);
  });
}

/** Lo que se ha de ver de algo que antes solo tenía fondo. */
const parts: Array<[name: string, markup: string, part: string, mark: RegExp]> = [
  ['la barra del interruptor', '<paper-toggle-button></paper-toggle-button>', '.toggle-bar', /fondo|borde/],
  ['el botón del interruptor', '<paper-toggle-button></paper-toggle-button>', '.toggle-button', /fondo|borde/],
  ['la bola del deslizador', '<paper-slider value="20"></paper-slider>', '.slider-knob-inner', /fondo|borde/],
  ['el recorrido del progreso', '<paper-progress value="20"></paper-progress>', '#progressContainer', /fondo|borde/],
  ['la parte hecha', '<paper-progress value="20"></paper-progress>', '#primaryProgress', /fondo|borde/],
  ['la insignia', '<div id="b">Uno</div><paper-badge for="b" label="3"></paper-badge>', '.badge', /fondo|borde/],
  ['la vista previa del color', '<paper-color-picker value="#3f51b5"></paper-color-picker>', '#preview', /fondo/],
  ['la zona de tono', '<paper-color-picker value="#3f51b5"></paper-color-picker>', '#area', /fondo/],
  ['la rueda de color', '<paper-swatch-picker inline storage-key="" view="custom" color="#f44336"></paper-swatch-picker>', '.wheel', /fondo/],
];
for (const [name, markup, part, mark] of parts) {
  test(`se ve ${name}`, async () => {
    fixture.innerHTML = markup;
    await wait(300);
    const node = everyElement(fixture).find((one) => one.matches(part) && (one.getRootNode() as Partial<ShadowRoot>).host)!;
    equal(mark.test(paint(node)), true, `pintado: «${paint(node)}»`);
  });
}

test('cada muestra enseña su color', async () => {
  fixture.innerHTML = '<paper-swatch-picker inline storage-key="" color="#f44336"></paper-swatch-picker>';
  await wait(300);
  const swatches = everyElement(fixture).filter((one) => one.matches('.swatch'));
  const colors = swatches.map((one) => getComputedStyle(one, '::after').backgroundColor);
  equal(new Set(colors).size > 200, true, `${new Set(colors).size} colores distintos`);
});

test('las barras de tono y de transparencia enseñan sus colores', async () => {
  fixture.innerHTML = '<paper-color-picker value="#3f51b5" alpha></paper-color-picker>';
  await wait(300);
  for (const id of ['hue', 'alpha']) {
    const bar = everyElement(fixture).find((one) => one.id === id)!.shadowRoot!.querySelector('[part~="bar"]')!;
    equal(/gradient/.test(getComputedStyle(bar).backgroundImage), true, id);
  }
});

test('los días sin elegir no llevan borde; el elegido y hoy, sí', async () => {
  fixture.innerHTML = '<paper-calendar value="2026-11-10"></paper-calendar>';
  await wait(300);
  const days = everyElement(fixture).filter((one) => one.matches('button.day'));
  const edged = days.filter((one) => seen(getComputedStyle(one).borderTopColor));
  equal(edged.length, 1, 'solo el elegido');
});

if (forced) {
  const FLOATING: Array<[string, string, (() => unknown) | null]> = [
    ['paper-button', '<paper-button raised>Uno</paper-button>', null],
    ['paper-fab', '<paper-fab icon="add"></paper-fab>', null],
    ['paper-card', '<paper-card>Uno</paper-card>', null],
    ['paper-toast', '<paper-toast text="Hola"></paper-toast>', () => (fixture.querySelector('paper-toast') as any).open()],
    ['paper-menu', '<paper-button id="m">Uno</paper-button><paper-menu for="m"><paper-item>Uno</paper-item></paper-menu>', () => (fixture.querySelector('paper-menu') as any).open()],
    ['paper-tooltip', '<div id="m">Uno</div><paper-tooltip for="m" animation-delay="0">Uno</paper-tooltip>', () => (fixture.querySelector('paper-tooltip') as any).show()],
    ['paper-dialog', '<paper-dialog><h2>Uno</h2></paper-dialog>', () => (fixture.querySelector('paper-dialog') as any).open()],
    ['paper-listbox', '<paper-menu-button><paper-button slot="dropdown-trigger">Uno</paper-button><paper-listbox slot="dropdown-content"><paper-item>Uno</paper-item></paper-listbox></paper-menu-button>', () => (fixture.querySelector('paper-menu-button') as any).open()],
  ];
  for (const [tag, markup, act] of FLOATING) {
    test(`sin sombra, ${tag} se separa del fondo con un borde`, async () => {
      fixture.innerHTML = markup;
      await wait(200);
      act?.();
      await wait(500);
      // El borde puede ser suyo o de la caja que lo muestra.
      const marks: string[] = [];
      for (let one: Element | null = fixture.querySelector(tag); one && one !== fixture; one = one.assignedSlot ?? one.parentElement ?? (one.getRootNode() as Partial<ShadowRoot>).host ?? null) marks.push(picture(one.shadowRoot ?? one), paint(one));
      equal(marks.some((one) => /borde|contorno/.test(one)), true, 'con borde');
    });
  }

  const FOCUS: Record<string, string> = {
    'paper-button': '<paper-button>Uno</paper-button>',
    'paper-button raised': '<paper-button raised>Uno</paper-button>',
    'paper-icon-button': '<paper-icon-button icon="star"></paper-icon-button>',
    'paper-icon-button-light': '<paper-icon-button-light><button>Uno</button></paper-icon-button-light>',
    'paper-fab': '<paper-fab icon="add"></paper-fab>',
    'paper-checkbox': '<paper-checkbox>Uno</paper-checkbox>',
    'paper-radio-button': '<paper-radio-button>Uno</paper-radio-button>',
    'paper-toggle-button': '<paper-toggle-button>Uno</paper-toggle-button>',
    'paper-slider': '<paper-slider value="20"></paper-slider>',
    'paper-slider-range': '<paper-slider-range value-start="20" value-end="60"></paper-slider-range>',
    'paper-tab': tabs(0),
    'paper-segment': segments('a'),
    'paper-navigation-item': bar(0),
    'paper-item': list(''),
    'paper-item elevada': list('elevation="2"').replace('<paper-item>', '<paper-item elevation="2">'),
    'paper-step': '<paper-stepper selected="0"><paper-step label="Uno">a</paper-step><paper-step label="Dos">b</paper-step></paper-stepper>',
    'paper-expansion-panel': '<paper-expansion-panel heading="Uno">a</paper-expansion-panel>',
    'paper-calendar': '<paper-calendar value="2026-11-10"></paper-calendar>',
    'paper-swatch-picker': '<paper-swatch-picker inline storage-key="" views="grid" no-palettes color="#f44336"></paper-swatch-picker>',
    'paper-color-picker': '<paper-color-picker value="#3f51b5"></paper-color-picker>',
  };
  const ACTIVE: Record<string, string> = {
    'paper-button': '<paper-button toggles active>Uno</paper-button>',
    'paper-segment': segments('a'),
    'paper-navigation-item': bar(0),
    'paper-chip': '<paper-chip selected>Uno</paper-chip>',
  };
  for (const [name, markup] of Object.entries(ACTIVE)) {
    test(`${name} elegido: el foco no se pierde en su fondo ni lleva dos contornos`, async () => {
      fixture.innerHTML = markup;
      await wait(300);
      const target = fixture.querySelector<HTMLElement>(name)!;
      if (target.tabIndex < 0) target.tabIndex = 0;
      target.focus();
      await wait(300);
      const style = getComputedStyle(target);
      equal(`${style.outlineStyle} ${style.outlineColor} ${style.boxShadow}`, `solid ${system('HighlightText')} none`, 'un contorno que contrasta');
    });
  }

  /** El que tiene el foco, bajando por las raíces de sombra. */
  const focused = () => {
    let one = document.activeElement;
    while (one?.shadowRoot?.activeElement) one = one.shadowRoot.activeElement;
    return one;
  };
  /** Los contornos de un elemento y de sus dos cajas añadidas. */
  const outlines = (one: Element) => ([undefined, '::before', '::after'] as const).map((pseudo) => /contorno [^;]*/.exec(paint(one, pseudo))?.[0] ?? '').join('|');
  for (const [name, markup] of Object.entries(FOCUS)) {
    test(`${name}: el foco de teclado añade un contorno`, async () => {
      fixture.innerHTML = markup;
      await wait(300);
      const before = new Map(everyElement(fixture).map((one) => [one, outlines(one)]));
      const target = everyElement(fixture).find((one) => one instanceof HTMLElement && one.tabIndex === 0 && one.matches(':is([tabindex="0"], button, input):not([disabled])') && one.checkVisibility()) as HTMLElement;
      target.focus();
      await wait(300);
      const active = focused();
      equal(Boolean(active) && active !== document.body, true, 'precondición: con el foco de la ventana');
      const marked = everyElement(fixture).some((one) => /contorno/.test(outlines(one)) && outlines(one) !== before.get(one));
      equal(marked, true, `contorno nuevo en ${active!.localName}`);
    });
  }
}

await run();
