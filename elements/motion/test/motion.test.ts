/**
 * «Menos movimiento» del sistema (`prefers-reduced-motion`) en todos los
 * elementos que se animan.
 *
 * Una página no puede pedírselo a sí misma: hay que abrirla con la preferencia
 * puesta (en el sistema, o emulada en las herramientas del navegador). Vale de
 * las dos maneras: sin ella cada caso ha de moverse, como siempre; con ella,
 * nada cambia de sitio ni de tamaño y solo quedan colores y opacidad.
 */
import { equal, fixture, pointerDown, run, test, until, wait } from '../../test-support/harness.js';
import '../../app-layout/app-layout.js';
import { scroll } from '../../app-layout/helpers.js';
import '../../neon-animation/neon-animated-pages.js';
import '../../neon-animation/neon-animatable.js';
import '../../paper-autocomplete/paper-autocomplete.js';
import '../../paper-button/paper-button.js';
import '../../paper-checkbox/paper-checkbox.js';
import '../../paper-country-picker/paper-country-picker.js';
import '../../paper-dialog/paper-dialog.js';
import '../../paper-dropdown-menu/paper-dropdown-menu-light.js';
import '../../paper-input/paper-input.js';
import '../../paper-item/paper-item.js';
import '../../paper-listbox/paper-listbox.js';
import '../../paper-menu-button/paper-menu-button.js';
import '../../paper-navigation-rail/paper-navigation-rail.js';
import '../../paper-progress/paper-progress.js';
import '../../paper-radio-button/paper-radio-button.js';
import '../../paper-ripple/paper-ripple.js';
import '../../paper-slider/paper-slider.js';
import '../../paper-slider/paper-slider-range.js';
import '../../paper-stepper/paper-stepper.js';
import '../../paper-swatch-picker/paper-swatch-picker.js';
import '../../paper-tabs/paper-tabs.js';
import '../../paper-timepicker/paper-timepicker.js';
import '../../paper-toast/paper-toast.js';
import '../../paper-toggle-button/paper-toggle-button.js';
import '../../paper-toolbar/paper-toolbar.js';
import '../../paper-tooltip/paper-tooltip.js';
import '../../paper-tree/paper-tree.js';
import '../../xenon-animation/xenon-animation.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Lo que puede cambiar poco a poco sin que nada se mueva. */
const STILL = /^(opacity|visibility|color|fill|stroke|box-shadow|boxShadow|.*[cC]olor)$/;
const MARKS = new Set(['offset', 'computedOffset', 'easing', 'composite']);

function everyElement(root: ParentNode): Element[] {
  return [...root.querySelectorAll('*')].flatMap((one) => [one, ...(one.shadowRoot ? everyElement(one.shadowRoot) : [])]);
}

/** Qué se está moviendo ahora mismo: `etiqueta#id.clase propiedad`. */
function moving(): string[] {
  const found: string[] = [];
  for (const animation of new Set(everyElement(document).flatMap((one) => one.getAnimations({ subtree: true })))) {
    const effect = animation.effect as KeyframeEffect;
    if (!Number(effect.getComputedTiming().duration)) continue;
    const frames = effect.getKeyframes();
    const changes = [...new Set(frames.flatMap((frame) => Object.keys(frame)))].filter(
      (name) => !MARKS.has(name) && !STILL.test(name) && new Set(frames.map((frame) => frame[name])).size > 1,
    );
    if (!changes.length) continue;
    const node = effect.target!;
    const host = (node.getRootNode() as Partial<ShadowRoot>).host?.localName;
    found.push(`${host ? `${host} ` : ''}${node.localName}${node.id ? `#${node.id}` : ''}${effect.pseudoElement ?? ''} ${changes.join('+')}`);
  }
  return found;
}

type Any = HTMLElement & Record<string, any>;
const get = (selector: string) => fixture.querySelector(selector) as Any;
const inside = (host: Element, selector: string) => host.shadowRoot!.querySelector(selector) as Any;
const items = '<paper-item>Uno</paper-item><paper-item>Dos</paper-item>';
const RAIL = '<paper-navigation-rail><paper-navigation-item>Uno</paper-navigation-item></paper-navigation-rail>';

/** Nombre, marcado y lo que hace la persona. */
const CASES: Array<[name: string, markup: string, act: () => unknown]> = [
  ['paper-ripple', '<div style="position:relative;width:200px;height:80px"><paper-ripple></paper-ripple></div>', () => get('paper-ripple')['simulatedRipple']()],
  ['paper-button', '<paper-button raised>Uno</paper-button>', () => pointerDown(get('paper-button'))],
  ['paper-checkbox', '<paper-checkbox>Uno</paper-checkbox>', () => (get('paper-checkbox')['checked'] = true)],
  ['paper-checkbox indeterminate', '<paper-checkbox>Uno</paper-checkbox>', () => (get('paper-checkbox')['indeterminate'] = true)],
  ['paper-radio-button', '<paper-radio-button>Uno</paper-radio-button>', () => (get('paper-radio-button')['checked'] = true)],
  ['paper-toggle-button', '<paper-toggle-button>Uno</paper-toggle-button>', () => (get('paper-toggle-button')['checked'] = true)],
  ['paper-input', '<paper-input label="Uno"></paper-input>', () => (get('paper-input')['value'] = 'algo')],
  ['paper-input outlined', '<paper-input outlined label="Uno"></paper-input>', () => (get('paper-input')['value'] = 'algo')],
  ['paper-input no válido', '<paper-input label="Uno"></paper-input>', () => (get('paper-input')['invalid'] = true)],
  ['paper-dropdown-menu-light', `<paper-dropdown-menu-light label="Uno"><paper-listbox slot="dropdown-content">${items}</paper-listbox></paper-dropdown-menu-light>`, () => get('paper-listbox')['selectIndex'](1)],
  ['paper-progress', '<paper-progress class="transiting" value="10"></paper-progress>', () => (get('paper-progress')['value'] = 80)],
  ['paper-progress indeterminate', '<paper-progress></paper-progress>', () => (get('paper-progress')['indeterminate'] = true)],
  ['paper-progress circular', '<paper-progress circular class="transiting" value="10"></paper-progress>', () => (get('paper-progress')['value'] = 80)],
  ['paper-slider', '<paper-slider pin value="50"></paper-slider>', () => pointerDown(inside(get('paper-slider'), '#sliderBar'))],
  ['paper-slider al mínimo', '<paper-slider value="50"></paper-slider>', () => (get('paper-slider')['value'] = 0)],
  ['paper-slider-range', '<paper-slider-range value-min="40" value-max="60"></paper-slider-range>', () => pointerDown(inside(get('paper-slider-range'), '#sliderBar'))],
  ['paper-tabs', '<paper-tabs selected="0"><paper-tab>Uno</paper-tab><paper-tab>Dos</paper-tab><paper-tab>Tres</paper-tab></paper-tabs>', () => (get('paper-tabs')['selected'] = 2)],
  ['paper-toast', '<paper-toast text="Hola"></paper-toast>', () => get('paper-toast')['open']()],
  ['paper-tooltip scale', '<div id="t">Uno</div><paper-tooltip for="t" animation="scale" animation-delay="0">Dos</paper-tooltip>', () => get('paper-tooltip')['show']()],
  ['paper-tooltip slide-down', '<div id="t">Uno</div><paper-tooltip for="t" animation="slide-down" animation-delay="0">Dos</paper-tooltip>', () => get('paper-tooltip')['show']()],
  ['paper-stepper', '<paper-stepper><paper-step label="Uno">a</paper-step><paper-step label="Dos">b</paper-step></paper-stepper>', () => (get('paper-stepper')['selected'] = 1)],
  ['paper-tree', '<paper-tree><paper-tree-node label="Uno"><paper-tree-node label="Dos"></paper-tree-node></paper-tree-node></paper-tree>', () => (get('paper-tree-node')['expanded'] = true)],
  ['paper-toolbar', '<paper-toolbar class="animate"><span>Uno</span></paper-toolbar>', () => get('paper-toolbar').classList.add('tall')],
  ['paper-menu-button', `<paper-menu-button><paper-button slot="dropdown-trigger">Uno</paper-button><paper-listbox slot="dropdown-content">${items}</paper-listbox></paper-menu-button>`, () => get('paper-menu-button')['open']()],
  ['paper-timepicker', '<paper-timepicker label="Hora"></paper-timepicker>', () => get('paper-timepicker')['open']()],
  ['paper-country-picker', '<paper-country-picker label="País"></paper-country-picker>', () => get('paper-country-picker')['open']()],
  ['paper-dialog', '<paper-dialog entry-animation="scale-up-animation"><h2>Uno</h2></paper-dialog>', () => get('paper-dialog')['open']()],
  ['neon-animated-pages', '<neon-animated-pages selected="0" entry-animation="slide-from-right-animation" exit-animation="slide-left-animation" style="height:80px"><neon-animatable>Uno</neon-animatable><neon-animatable>Dos</neon-animatable></neon-animated-pages>', () => (get('neon-animated-pages')['selected'] = 1)],
  ['app-drawer', '<app-drawer><p>Uno</p></app-drawer>', () => get('app-drawer')['open']()],
  ['app-drawer-layout', '<app-drawer-layout style="height:200px;--app-drawer-layout-content-transition:margin 0.2s"><app-drawer slot="drawer"></app-drawer><p>Uno</p></app-drawer-layout>', () => inside(get('app-drawer-layout'), '#contentContainer').style.setProperty('margin-left', '90px')],
  ['paper-navigation-rail', RAIL, () => get('paper-navigation-rail')['toggle']()],
  ['paper-navigation-rail modal', RAIL.replace('>', ' modal>'), () => get('paper-navigation-rail')['toggle']()],
  ['xenon-assemble', '<xenon-assemble><div><p shared="a" enter="up">Uno</p></div><div><p shared="a">Dos</p><p enter="drop">Tres</p></div></xenon-assemble>', () => (get('xenon-assemble')['selected'] = 1)],
  ['xenon-burst', '<xenon-burst><p>Uno</p><p>Dos</p></xenon-burst>', () => (get('xenon-burst')['selected'] = 1)],
  ['xenon-cascade', '<xenon-cascade><p>Uno</p><p>Dos</p></xenon-cascade>', () => get('xenon-cascade')['play']()],
  ['xenon-fan', '<xenon-fan style="margin:100px"><paper-button slot="trigger">Más</paper-button><paper-button>Uno</paper-button></xenon-fan>', () => get('xenon-fan')['open']()],
  ['xenon-merge', '<xenon-merge><p>Uno</p><p>Dos</p><p slot="result">Tres</p></xenon-merge>', () => (get('xenon-merge')['merged'] = true)],
  ['xenon-morph', '<xenon-morph style="height:100px"><paper-button morph-to="v">Uno</paper-button><div slot="view" id="v"><p>Dos</p></div></xenon-morph>', () => (get('xenon-morph')['selected'] = 'v')],
  ['xenon-reveal', '<xenon-reveal><p>Uno</p><paper-button slot="trigger">Más</paper-button><div slot="panel"><p>Dos</p></div></xenon-reveal>', () => get('xenon-reveal')['open']()],
  ['xenon-send', '<xenon-send style="height:100px"><p>Uno</p><paper-button slot="trigger">Más</paper-button></xenon-send>', () => get('[slot=trigger]').click()],
  ['xenon-settle', '<xenon-settle repeat></xenon-settle>', () => (get('xenon-settle').innerHTML = '<p>Uno</p>')],
  ['xenon-widen', '<xenon-widen><div><p widen-scale="2">Uno</p></div><div>Dos</div></xenon-widen>', () => (get('xenon-widen')['selected'] = 0)],
  ['app-header', '<app-header reveals>Uno</app-header>', () => Object.assign(get('app-header').style, { transitionDuration: '200ms', transform: 'translateY(-40px)' })],
];

for (const [name, markup, act] of CASES) {
  test(`${name}: ${reduced ? 'no se mueve' : 'se mueve como siempre'}`, async () => {
    fixture.innerHTML = markup;
    // Al montarse también se coloca: se deja terminar.
    await wait(450);
    act();
    const seen = new Set<string>();
    for (const end = performance.now() + 350; performance.now() < end; await new Promise(requestAnimationFrame)) moving().forEach((one) => seen.add(one));
    if (reduced) equal([...seen].join(', '), '', 'lo que se mueve');
    else equal(seen.size > 0, true, 'algo se mueve');
  });
}

/* ------------------------------------- lo que espera al final de un movimiento */

async function times(target: EventTarget, type: string, act: () => unknown): Promise<void> {
  let done = false;
  target.addEventListener(type, () => (done = true), { once: true });
  act();
  await until(() => done, type);
}

test('abrir y cerrar avisa al terminar, haya o no movimiento', async () => {
  fixture.innerHTML = `<paper-toast text="Hola" duration="0"></paper-toast><paper-dialog entry-animation="scale-up-animation" exit-animation="scale-down-animation"><h2>Uno</h2></paper-dialog>
    <paper-menu-button><paper-button slot="dropdown-trigger">Uno</paper-button><paper-listbox slot="dropdown-content">${items}</paper-listbox></paper-menu-button>
    <app-drawer><p>Uno</p></app-drawer>`;
  await wait(300);
  for (const tag of ['paper-toast', 'paper-dialog']) {
    await times(get(tag), 'iron-overlay-opened', () => get(tag)['open']());
    await times(get(tag), 'iron-overlay-closed', () => get(tag)['close']());
    equal(getComputedStyle(get(tag)).display, 'none', `${tag}: cerrado`);
  }
  await times(get('paper-menu-button'), 'paper-dropdown-open', () => get('paper-menu-button')['open']());
  await until(() => get('paper-listbox').getBoundingClientRect().height > 90, 'el menú tiene su alto');
  await times(get('paper-menu-button'), 'paper-dropdown-close', () => get('paper-menu-button')['close']());
  await until(() => !get('paper-listbox').checkVisibility(), 'el menú se quita');
  await times(get('app-drawer'), 'app-drawer-transitioned', () => get('app-drawer')['open']());
  await times(get('app-drawer'), 'app-drawer-transitioned', () => get('app-drawer')['close']());
});

test('la raya de las pestañas acaba bajo la elegida', async () => {
  fixture.innerHTML = '<paper-tabs selected="0"><paper-tab>Uno</paper-tab><paper-tab>Dos</paper-tab><paper-tab>Tres</paper-tab></paper-tabs>';
  await wait(300);
  get('paper-tabs')['selected'] = 2;
  await wait(600);
  const bar = inside(get('paper-tabs'), '#selectionBar');
  const tab = fixture.querySelectorAll('paper-tab')[2]!.getBoundingClientRect();
  const box = bar.getBoundingClientRect();
  equal(`${Math.round(box.left)} ${Math.round(box.width)}`, `${Math.round(tab.left)} ${Math.round(tab.width)}`, 'en su sitio');
  equal(bar.className, '', 'sin quedarse a medias');
});

test('el deslizador no se queda «en marcha» y el globo de ayuda se quita', async () => {
  fixture.innerHTML = '<paper-slider value="50"></paper-slider><div id="t">Uno</div><paper-tooltip for="t" animation="slide-down" animation-delay="0" style="--paper-tooltip-duration-out:60ms;--paper-tooltip-delay-out:0ms">Dos</paper-tooltip>';
  await wait(300);
  const slider = get('paper-slider');
  pointerDown(inside(slider, '#sliderBar'));
  await wait(400);
  equal(slider['transiting'], false, 'quieto');
  const tooltip = get('paper-tooltip');
  tooltip['show']();
  await wait(700);
  const box = inside(tooltip, '#tooltip').getBoundingClientRect();
  equal(box.top > -100 && box.height > 0, true, 'a la vista');
  tooltip['hide']();
  await until(() => inside(tooltip, '#tooltip').classList.contains('hidden'), 'se quita');
});

test('lo que dibujaba la animación sigue dibujado al terminar', async () => {
  fixture.innerHTML = '<paper-checkbox checked>Uno</paper-checkbox><paper-progress indeterminate></paper-progress>';
  await wait(400);
  const mark = getComputedStyle(inside(get('paper-checkbox'), '#checkmark')).transform;
  equal(mark.startsWith('matrix(0.70'), true, `la marca, girada 45°: ${mark}`);
  const bar = inside(get('paper-progress'), '#primaryProgress');
  equal(bar.getAnimations().length > 0, true, 'el progreso indeterminado da señales de vida');
});

test('desplazarse con `smooth` va de golpe solo con menos movimiento', async () => {
  fixture.innerHTML = '<div id="s" style="height:80px;overflow:auto"><div style="height:4000px"></div></div>';
  const target = get('#s');
  scroll({ top: 3000, behavior: 'smooth', target });
  equal(target.scrollTop === 3000, reduced, 'ya ha llegado');
  await until(() => target.scrollTop === 3000, 'llega');
});

await run();
