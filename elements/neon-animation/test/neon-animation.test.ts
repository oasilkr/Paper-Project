import type { NeonAnimatable } from '../neon-animatable.js';
import type { NeonAnimatedPages } from '../neon-animated-pages.js';
import { getAnimationConfig } from '../neon-animatable-behavior.js';
import type { AnimationConfig, NeonAnimationElement } from '../neon-animation-behavior.js';
import { NeonAnimationRunner } from '../neon-animation-runner-behavior.js';
import '../neon-animation.js';
import { count, equal, fixture, mountElement, run, settle, test, until } from '../../test-support/harness.js';

const NAMES = [
  'cascaded', 'fade-in', 'fade-out', 'hero', 'opaque', 'reverse-ripple', 'ripple', 'scale-down', 'scale-up',
  'slide-down', 'slide-from-bottom', 'slide-from-left', 'slide-from-right', 'slide-from-top', 'slide-left',
  'slide-right', 'slide-up', 'transform',
].map((name) => `${name}-animation`);

const box = (): HTMLElement => {
  const node = document.createElement('div');
  node.style.cssText = 'width:100px;height:50px';
  fixture.append(node);
  return node;
};
const make = (name: string) => document.createElement(name) as NeonAnimationElement;
const quick = { duration: 40 };
const mountPages = async (attributes = '') => {
  const pages = await mountElement<NeonAnimatedPages>(
    'neon-animated-pages',
    `<neon-animated-pages style="height:120px;width:200px" selected="0" ${attributes}>
       <neon-animatable>Uno</neon-animatable><neon-animatable>Dos</neon-animatable><neon-animatable>Tres</neon-animatable>
     </neon-animated-pages>`,
  );
  await until(() => pages.selectedItem !== undefined && pages.selectedItem !== null, 'elegida');
  return pages;
};
const page = (pages: NeonAnimatedPages, index: number) => pages.children[index] as NeonAnimatable;
const shown = (element: Element) => {
  const style = getComputedStyle(element);
  return style.display !== 'none' && style.visibility !== 'hidden';
};

test('las 18 animaciones están registradas y se declaran como animación', async () => {
  for (const name of NAMES) equal(make(name).isNeonAnimation, true, name);
});

test('el tiempo por omisión es 500 ms con fill both y la configuración lo cambia', async () => {
  const effect = make('fade-in-animation').configure({ node: box() }) as KeyframeEffect;
  equal(effect.getTiming().duration, 500, 'duración');
  equal(effect.getTiming().easing, 'cubic-bezier(0.4, 0, 0.2, 1)', 'curva');
  equal(effect.getTiming().fill, 'both', 'fill');
  const other = make('fade-in-animation').configure({ node: box(), timing: { duration: 90, delay: 10 } }) as KeyframeEffect;
  equal(other.getTiming().duration, 90, 'duración propia');
  equal(other.getTiming().delay, 10, 'retardo');
});

test('cada animación simple produce fotogramas sobre su nodo', async () => {
  for (const name of NAMES.filter((n) => !/cascaded|hero|ripple/.test(n))) {
    const node = box();
    const animation = make(name);
    const effect = animation.configure({ node }) as KeyframeEffect;
    equal(effect.target, node, `${name}: nodo`);
    equal(effect.getKeyframes().length, 2, `${name}: fotogramas`);
    animation.complete({ node });
  }
});

test('scale-up admite eje y transform admite origen y destino', async () => {
  const frames = (name: string, config: AnimationConfig) =>
    (make(name).configure(config) as KeyframeEffect).getKeyframes().map((frame) => frame.transform);
  equal(frames('scale-up-animation', { node: box(), axis: 'x' })[0], 'scale(0, 1)', 'eje x');
  equal(frames('transform-animation', { node: box(), transformTo: 'rotate(90deg)' })[1], 'rotate(90deg)', 'destino');
});

test('opaque oculta el nodo hasta que se completa', async () => {
  const node = box();
  const animation = make('opaque-animation');
  animation.configure({ node });
  equal(node.style.opacity, '0', 'oculto');
  animation.complete({ node });
  equal(node.style.opacity, '', 'restaurado');
});

test('cascaded escalona los retardos', async () => {
  const nodes = [box(), box(), box()];
  const effects = make('cascaded-animation').configure({ nodes, animation: 'fade-in-animation', nodeDelay: 20 }) as KeyframeEffect[];
  equal(effects.map((effect) => effect.getTiming().delay).join(), '20,40,60', 'retardos');
});

test('hero lleva el elemento compartido y lo restaura', async () => {
  const from = box();
  const to = box();
  const animation = make('hero-animation');
  const config = { id: 'hero', fromPage: { sharedElements: { hero: from } }, toPage: { sharedElements: { hero: to } } };
  const effect = animation.configure(config) as KeyframeEffect;
  equal(effect.target, to, 'destino');
  equal(from.style.visibility, 'hidden', 'origen oculto');
  animation.complete(config);
  equal(from.style.visibility, '', 'origen visible');
});

test('ripple redondea el elemento mientras dura', async () => {
  for (const [name, moving] of [['ripple-animation', 'to'], ['reverse-ripple-animation', 'from']] as const) {
    const nodes = { from: box(), to: box() };
    const animation = make(name);
    const config = { id: 'r', fromPage: { sharedElements: { r: nodes.from } }, toPage: { sharedElements: { r: nodes.to } } };
    equal((animation.configure(config) as KeyframeEffect).target, nodes[moving], `${name}: nodo`);
    equal(nodes[moving].style.borderRadius, '50%', 'redondo');
    animation.complete(config);
    equal(nodes[moving].style.borderRadius, '', 'restaurado');
  }
});

test('getAnimationConfig sigue las remisiones y funde por id', async () => {
  const inner = { animationConfig: { entry: [{ name: 'fade-in-animation' }, { id: 'hero', name: 'hero-animation' }] } };
  const configs = getAnimationConfig(
    { animationConfig: { entry: [{ animatable: inner }, { id: 'hero', fromPage: null }] } },
    'entry',
  );
  equal(configs.length, 2, 'dos');
  equal(configs[1]!.name, 'hero-animation', 'fundida');
  equal(configs[1]!.isClone, true, 'copia');
});

test('entry-animation y exit-animation forman la configuración del animable', async () => {
  const element = await mountElement<NeonAnimatable>(
    'neon-animatable',
    '<neon-animatable entry-animation="fade-in-animation" exit-animation="fade-out-animation"></neon-animatable>',
  );
  equal(element.getAnimationConfig('entry')[0]!.name, 'fade-in-animation', 'entrada');
  equal(element.getAnimationConfig('exit')[0]!.node, element, 'nodo');
});

test('el ejecutor avisa una sola vez cuando terminan todas', async () => {
  const host = new EventTarget();
  const done = count(host, 'neon-animation-finish');
  const runner = new NeonAnimationRunner(host);
  const node = box();
  runner.play('x', [
    { name: 'fade-in-animation', node, timing: quick },
    { name: 'scale-up-animation', node, timing: { duration: 80 } },
  ]);
  equal(runner.running, true, 'en marcha');
  equal(node.getAnimations().length, 2, 'dos animaciones');
  await until(() => done() === 1, 'fin');
  equal(runner.running, false, 'parado');
  equal(node.getAnimations().length, 0, 'sin restos');
});

test('el ejecutor avisa al momento sin animaciones y cancel no avisa', async () => {
  const host = new EventTarget();
  const done = count(host, 'neon-animation-finish');
  const runner = new NeonAnimationRunner(host);
  runner.play('x', []);
  equal(done(), 1, 'inmediato');
  const node = box();
  runner.play('x', [{ name: 'fade-in-animation', node }]);
  runner.cancel();
  equal(done(), 1, 'sin aviso');
  equal(node.getAnimations().length, 0, 'cancelada');
});

test('muestra solo la página elegida', async () => {
  const pages = await mountPages();
  equal(shown(page(pages, 0)), true, 'primera');
  equal(shown(page(pages, 1)), false, 'segunda');
});

test('pulsar una página no la cambia', async () => {
  const pages = await mountPages();
  page(pages, 0).click();
  equal(String(pages.selected), '0', 'igual');
});

test('al cambiar de página anima la entrada y la salida y limpia al acabar', async () => {
  const pages = await mountPages('entry-animation="fade-in-animation" exit-animation="fade-out-animation"');
  const done = count(pages, 'neon-animation-finish');
  pages.selected = 1;
  await settle(pages);
  equal(page(pages, 0).classList.contains('neon-animating'), true, 'sale');
  equal(shown(page(pages, 0)), true, 'visible mientras sale');
  await until(() => page(pages, 1).getAnimations().length === 1, 'entrando');
  await until(() => done() === 1, 'fin');
  equal(shown(page(pages, 0)), false, 'oculta');
  equal(page(pages, 1).classList.contains('neon-animating'), false, 'limpia');
});

test('cada página puede llevar sus propias animaciones', async () => {
  const pages = await mountPages();
  const second = page(pages, 1);
  second.entryAnimation = 'slide-from-right-animation';
  second.animationConfig = { entry: [{ name: 'slide-from-right-animation', node: second, timing: quick }] };
  const done = count(pages, 'neon-animation-finish');
  pages.selected = 1;
  await until(() => second.getAnimations().length === 1, 'entrando');
  await until(() => done() === 1, 'fin');
});

test('sin animaciones cambia igualmente', async () => {
  const pages = await mountPages();
  const done = count(pages, 'neon-animation-finish');
  pages.selected = 2;
  await until(() => done() === 1, 'fin');
  equal(shown(page(pages, 2)), true, 'tercera');
  equal(shown(page(pages, 0)), false, 'primera');
});

test('cambiar a mitad de una animación deja solo la última', async () => {
  const pages = await mountPages('entry-animation="fade-in-animation" exit-animation="fade-out-animation"');
  pages.selected = 1;
  await until(() => page(pages, 1).getAnimations().length === 1, 'entrando');
  const done = count(pages, 'neon-animation-finish');
  pages.selected = 2;
  await until(() => done() === 1, 'fin');
  equal([0, 1, 2].filter((index) => shown(page(pages, index))).join(), '2', 'visible');
});

test('animation basta para animar las páginas, y entry-animation tiene preferencia', async () => {
  const pages = await mountPages('animation="slide-left"');
  const first = (index: number) => (page(pages, index).getAnimations()[0]!.effect as KeyframeEffect).getKeyframes()[0]!;
  let done = count(pages, 'neon-animation-finish');
  pages.selected = 1;
  await until(() => page(pages, 1).getAnimations().length === 1, 'entrando');
  equal(first(1).transform, 'translateX(100%)', 'desde la derecha');
  equal(page(pages, 0).getAnimations().length, 1, 'sale la anterior');
  await until(() => done() === 1, 'fin');
  pages.entryAnimation = 'fade-in-animation';
  await settle(pages);
  done = count(pages, 'neon-animation-finish');
  pages.selected = 2;
  await until(() => page(pages, 2).getAnimations().length === 1, 'entrando');
  equal(String(first(2).opacity), '0', 'preferencia');
  await until(() => done() === 1, 'fin');
});

test('animation none y un efecto desconocido cambian de página sin error', async () => {
  for (const name of ['none', 'inventado']) {
    const pages = await mountPages(`animation="${name}"`);
    pages.selected = 1;
    await settle(pages);
    await until(() => shown(page(pages, 1)) && !shown(page(pages, 0)), name);
  }
});

test('con animation, nada se sale del contenedor mientras cambia de página', async () => {
  const pages = await mountPages('animation="slide-left"');
  const overflow = () => getComputedStyle(pages).overflow;
  equal(overflow(), 'visible', 'en reposo');
  let done = count(pages, 'neon-animation-finish');
  pages.selected = 1;
  await settle(pages);
  equal(overflow(), 'clip', 'al cambiar');
  await until(() => page(pages, 1).getAnimations().length === 1, 'entrando');
  pages.selected = 2;
  await settle(pages);
  equal(overflow(), 'clip', 'al cambiar otra vez a medias');
  await until(() => done() === 1, 'fin');
  equal(overflow(), 'visible', 'al acabar');
  pages.animation = 'none';
  await settle(pages);
  done = count(pages, 'neon-animation-finish');
  pages.selected = 0;
  await settle(pages);
  equal(overflow(), 'visible', 'sin animación');
});

test('sin animation no se recorta, como en el original', async () => {
  const pages = await mountPages('entry-animation="fade-in-animation" exit-animation="fade-out-animation"');
  const done = count(pages, 'neon-animation-finish');
  pages.selected = 1;
  await settle(pages);
  equal(getComputedStyle(pages).overflow, 'visible', 'al cambiar');
  await until(() => done() === 1, 'fin');
});

test('sin alto propio mide como su página más alta, y no cambia al pasar de una a otra', async () => {
  const pages = await mountElement<NeonAnimatedPages>(
    'neon-animated-pages',
    `<neon-animated-pages style="width:200px" selected="0" animation="fade">
       <div style="height:30px">Uno</div><div style="height:90px">Dos</div><div style="height:50px">Tres</div>
     </neon-animated-pages>`,
  );
  await until(() => pages.selectedItem !== undefined && pages.selectedItem !== null, 'elegida');
  equal(pages.offsetHeight, 90, 'al principio');
  const done = count(pages, 'neon-animation-finish');
  pages.selected = 1;
  await settle(pages);
  equal(pages.offsetHeight, 90, 'a medias');
  await until(() => done() === 1, 'fin');
  equal(pages.offsetHeight, 90, 'al acabar');
  equal(new Set([...pages.children].map((child) => child.getBoundingClientRect().top)).size, 1, 'superpuestas');
});

test('con alto propio, las páginas lo llenan', async () => {
  const pages = await mountPages();
  equal([0, 1, 2].map((index) => page(pages, index).offsetHeight).join(), '120,120,120', 'alto');
  equal(page(pages, 0).offsetWidth, 200, 'ancho');
});

test('de una página no elegida no se ve ni se pulsa nada, aunque algo dentro pida verse', async () => {
  const pages = await mountPages();
  const hidden = page(pages, 1);
  hidden.innerHTML = '<span style="visibility: visible">error</span>';
  const style = getComputedStyle(hidden);
  equal([style.visibility, style.opacity, style.pointerEvents].join(), 'hidden,0,none', 'oculta');
});

run();
