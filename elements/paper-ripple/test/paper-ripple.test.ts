/** Pruebas de `paper-ripple` en navegador. Se abren con `test/index.html`. */
import '../paper-ripple.js';
import type { PaperRipple } from '../paper-ripple.js';
import {
  count, equal, fixture, key, mountElement, pointerDown, pointerUp, run, settle, test, until, wait,
} from '../../test-support/harness.js';

const BOX = 'position: relative; width: 120px; height: 40px; color: rgb(0, 0, 255)';

async function mount(attributes = ''): Promise<{ box: HTMLElement; ripple: PaperRipple }> {
  const ripple = await mountElement<PaperRipple>(
    'paper-ripple',
    `<div style="${BOX}"><paper-ripple ${attributes}></paper-ripple></div>`,
  );
  return { box: fixture.firstElementChild as HTMLElement, ripple };
}

const wave = (ripple: PaperRipple) => ripple.ripples[0]!;

function near(actual: number, expected: number, label: string): void {
  equal(Math.abs(actual - expected) < 0.01, true, `${label}: ${actual} frente a ${expected}`);
}

function endTransform(node: HTMLElement): string {
  const effect = node.getAnimations()[0]!.effect as KeyframeEffect;
  return String(effect.getKeyframes().at(-1)!['transform']);
}

test('por defecto: cubre al padre, sin puntero y sin ondas', async () => {
  const { box, ripple } = await mount();
  const style = getComputedStyle(ripple);
  equal(style.position, 'absolute', 'position');
  equal(style.pointerEvents, 'none', 'pointer-events');
  equal(ripple.offsetWidth, box.offsetWidth, 'ancho');
  equal(ripple.offsetHeight, box.offsetHeight, 'alto');
  equal(ripple.target, box, 'target');
  equal(ripple.initialOpacity, 0.25, 'initialOpacity');
  equal(ripple.animating, false, 'animating');
});

test('puntero sobre el padre: onda del color heredado, que termina con ripple-end', async () => {
  const { box, ripple } = await mount();
  const ends = count(fixture, 'ripple-end');
  pointerDown(box);
  equal(ripple.ripples.length, 1, 'onda');
  equal(ripple.hasAttribute('animating'), true, 'animating');
  equal(getComputedStyle(wave(ripple)).backgroundColor, 'rgb(0, 0, 255)', 'color');
  await wait(100);
  equal(ripple.ripples.length, 1, 'se mantiene mientras se pulsa');
  pointerUp();
  await until(() => ripple.ripples.length === 0, 'la onda se elimina');
  equal(ripple.hasAttribute('animating'), false, 'sin animating');
  equal(ends(), 1, 'ripple-end');
});

test('la onda nace en el punto pulsado; con center, en el centro', async () => {
  const free = await mount();
  pointerDown(free.box);
  const left = parseFloat(wave(free.ripple).style.left);
  const centered = await mount('center');
  pointerDown(centered.box);
  const node = wave(centered.ripple);
  const radius = parseFloat(node.style.width) / 2;
  // El navegador redondea las longitudes CSS: se compara con tolerancia.
  near(parseFloat(node.style.left), 60 - radius, 'center');
  near(left, 5 - radius, 'punto pulsado');
});

test('recenters desplaza la onda hasta el centro', async () => {
  const { box, ripple } = await mount('recenters');
  pointerDown(box);
  equal(endTransform(wave(ripple)), 'translate(55px, 15px) scale(1)', 'transformación final');
  const still = await mount();
  pointerDown(still.box);
  equal(endTransform(wave(still.ripple)), 'translate(0px, 0px) scale(1)', 'sin recenters');
});

test('teclado sobre el padre: Espacio mantiene una onda; Enter hace una completa', async () => {
  const { box, ripple } = await mount();
  key(box, 'keydown', ' ');
  key(box, 'keydown', ' ', { repeat: true });
  equal(ripple.ripples.length, 1, 'una sola onda');
  key(box, 'keyup', ' ');
  await until(() => ripple.ripples.length === 0, 'tras Espacio');
  const ends = count(ripple, 'ripple-end');
  key(box, 'keydown', 'Enter');
  await until(() => ends() === 1, 'tras Enter');
});

test('Ctrl, Alt, Meta y teclas canceladas no crean onda', async () => {
  const { box, ripple } = await mount();
  key(box, 'keydown', 'Enter', { ctrlKey: true });
  key(box, 'keydown', 'Enter', { altKey: true });
  fixture.addEventListener('keydown', (event) => event.preventDefault(), { capture: true, once: true });
  key(box, 'keydown', 'Enter');
  equal(ripple.ripples.length, 0, 'ondas');
});

test('noink ignora la interacción, pero no los métodos imperativos', async () => {
  const { box, ripple } = await mount('noink');
  pointerDown(box);
  key(box, 'keydown', 'Enter');
  equal(ripple.ripples.length, 0, 'interacción');
  ripple.simulatedRipple();
  equal(ripple.ripples.length, 1, 'simulatedRipple');
});

test('hold-down mantiene una única onda hasta soltarlo', async () => {
  const { box, ripple } = await mount();
  ripple.holdDown = true;
  equal(ripple.ripples.length, 1, 'onda');
  pointerDown(box);
  pointerUp();
  ripple.upAction();
  await wait(500);
  equal(ripple.ripples.length, 1, 'se mantiene');
  ripple.holdDown = false;
  await until(() => ripple.ripples.length === 0, 'se suelta');
});

test('hold-down declarado en el HTML', async () => {
  const { ripple } = await mount('hold-down');
  await settle(ripple);
  equal(ripple.holdDown, true, 'holdDown');
  equal(ripple.ripples.length, 1, 'onda');
});

test('initial-opacity y opacity-decay-velocity', async () => {
  const { box, ripple } = await mount('initial-opacity="0.5" opacity-decay-velocity="5"');
  pointerDown(box);
  equal(wave(ripple).style.opacity, '0.5', 'opacidad inicial');
  pointerUp();
  const fade = wave(ripple).getAnimations().at(-1)!;
  equal(fade.effect!.getTiming().duration, 100, 'duración del desvanecido');
});

test('wave-speed: sin él, la velocidad original; 0.8 más lenta, 2 el doble de rápida', async () => {
  // 120 × 40: radio = hypot(120, 40) · 1,1 + 5; segundos = 1,1 − 0,2 · radio / 300.
  const original = (1.1 - 0.2 * ((Math.hypot(120, 40) * 1.1 + 5) / 300)) * 1000;
  const grow = async (attributes: string) => {
    const { box, ripple } = await mount(attributes);
    pointerDown(box);
    const duration = Number(wave(ripple).getAnimations()[0]!.effect!.getTiming().duration);
    pointerUp();
    return duration;
  };
  near(await grow(''), original, 'sin wave-speed');
  near(await grow('wave-speed="1"'), original, 'con 1');
  near(await grow('wave-speed="0.8"'), original / 0.8, 'con 0.8');
  near(await grow('wave-speed="2"'), original / 2, 'con 2');
  near(await grow('wave-speed="0"'), original, 'con 0, la original');
});

test('color: sin él, el heredado; con él, el suyo; quitarlo vuelve al heredado', async () => {
  const paint = (ripple: PaperRipple) => getComputedStyle(wave(ripple)).backgroundColor;
  const plain = await mount('');
  pointerDown(plain.box);
  equal(paint(plain.ripple), 'rgb(0, 0, 255)', 'sin color, el heredado');
  pointerUp();
  const hex = await mount('color="#43559d"');
  pointerDown(hex.box);
  equal(paint(hex.ripple), 'rgb(67, 85, 157)', 'hexadecimal');
  pointerUp();
  const named = await mount('color="red"');
  pointerDown(named.box);
  equal(paint(named.ripple), 'rgb(255, 0, 0)', 'por nombre');
  named.ripple.removeAttribute('color');
  await settle(named.ripple);
  equal(paint(named.ripple), 'rgb(0, 0, 255)', 'sin el atributo, otra vez el heredado');
  pointerUp();
});

test('target = null deja de escuchar', async () => {
  const { box, ripple } = await mount();
  ripple.target = null;
  pointerDown(box);
  key(box, 'keydown', 'Enter');
  equal(ripple.ripples.length, 0, 'ondas');
});

test('dentro de un shadow root escucha al host', async () => {
  fixture.innerHTML = `<div style="${BOX}"></div>`;
  const host = fixture.firstElementChild as HTMLElement;
  const ripple = document.createElement('paper-ripple');
  host.attachShadow({ mode: 'open' }).append(ripple);
  equal(ripple.target, host, 'target');
  const outside = count(fixture, 'ripple-end');
  pointerDown(host);
  equal(ripple.ripples.length, 1, 'onda');
  pointerUp();
  await until(() => outside() === 1, 'ripple-end sale del shadow root');
});

test('al retirarlo limpia ondas y escuchas, sin ripple-end', async () => {
  const { box, ripple } = await mount();
  const ends = count(ripple, 'ripple-end');
  pointerDown(box);
  ripple.remove();
  pointerUp();
  pointerDown(box);
  await wait(500);
  equal(ripple.ripples.length, 0, 'ondas');
  equal(ends(), 0, 'ripple-end');
});

test('la clase circle recorta en círculo', async () => {
  const { ripple } = await mount('class="circle"');
  equal(getComputedStyle(ripple).borderRadius, '50%', 'border-radius');
});

test('varias ondas comparten un solo fondo, el de la más nueva: no se apilan', async () => {
  const { ripple } = await mount();
  const backgrounds = () => [...ripple.shadowRoot!.querySelectorAll<HTMLElement>('.background')];
  const at = (element: HTMLElement) => Number(getComputedStyle(element).opacity);
  for (let i = 0; i < 3; i++) {
    ripple.downAction();
    ripple.upAction();
    await wait(30);
  }
  equal(`${ripple.ripples.length} ${backgrounds().length}`, '3 1', 'tres ondas, un fondo');
  equal(at(backgrounds()[0]!) <= 0.07, true, 'no más oscuro que con una sola');
  ripple.downAction();
  equal(at(backgrounds()[0]!), 0, 'con la más nueva pulsada no hay fondo');
  ripple.upAction();
  await until(() => ripple.ripples.length === 0, 'se desvanecen');
  equal(backgrounds().length, 0, 'sin ondas no queda fondo');
});

await run();
