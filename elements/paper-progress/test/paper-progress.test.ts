import '../paper-progress.js';
import type { PaperProgress } from '../paper-progress.js';
import { calcStep, clampValue } from '../../iron-range-behavior/iron-range-behavior.js';
import { equal, fixture, mountElement, run, settle, test, until } from '../../test-support/harness.js';

const mount = (attributes = '') => mountElement<PaperProgress>('paper-progress', `<paper-progress ${attributes}></paper-progress>`);
const part = (element: PaperProgress, id: string) => element.shadowRoot!.getElementById(id)!;
const style = (element: PaperProgress, id: string) => getComputedStyle(part(element, id));
/** Escala horizontal aplicada, redondeada a milésimas. */
const scale = (element: PaperProgress, id = 'primaryProgress') =>
  Math.round(new DOMMatrix(style(element, id).transform).a * 1000) / 1000;
const near = (actual: number, expected: number, label: string) =>
  equal(Math.abs(actual - expected) < 0.01, true, `${label}: ${actual} ≈ ${expected}`);

test('cálculo: escalón, decimales y recorte', async () => {
  equal(calcStep(12, 0, 5), 10, 'escalón');
  equal(calcStep(13, 1, 5), 11, 'desde min');
  equal(calcStep(0.22, 0, 0.1), 0.2, 'decimal');
  equal(calcStep(12.34, 0, 0), 12.34, 'sin escalón');
  equal(clampValue(500, 0, 100, 1), 100, 'arriba');
  equal(clampValue(-3, 0, 100, 1), 0, 'abajo');
});

test('por defecto', async () => {
  const element = await mount();
  equal(`${element.value} ${element.min} ${element.max} ${element.step} ${element.ratio}`, '0 0 100 1 0', 'valores');
  equal(element.getAttribute('role'), 'progressbar', 'role');
  equal(element.getAttribute('aria-valuenow'), '0', 'valuenow');
  equal(element.getAttribute('aria-valuemin'), '0', 'valuemin');
  equal(element.getAttribute('aria-valuemax'), '100', 'valuemax');
  equal(element.getAttribute('aria-disabled'), 'false', 'disabled');
  equal(getComputedStyle(element).width, '200px', 'ancho');
  equal(style(element, 'progressContainer').height, '4px', 'alto');
  equal(style(element, 'secondaryProgress').display, 'none', 'secundaria oculta');
  equal(scale(element), 0, 'vacía');
});

test('value mueve la barra y se refleja', async () => {
  const element = await mount('value="40"');
  equal(element.ratio, 40, 'ratio');
  equal(scale(element), 0.4, 'barra');
  element.value = 75;
  await settle(element);
  equal(scale(element), 0.75, 'nueva');
  equal(element.getAttribute('value'), '75', 'atributo');
  equal(element.getAttribute('aria-valuenow'), '75', 'valuenow');
});

test('el orden de los atributos no recorta antes de tiempo', async () => {
  const element = await mount('value="800" secondary-progress="900" min="100" max="1000"');
  equal(element.value, 800, 'value');
  equal(element.secondaryProgress, 900, 'secundario');
  near(element.ratio, 77.78, 'ratio');
});

test('propiedades puestas antes de conectar', async () => {
  const element = document.createElement('paper-progress');
  element.value = 500;
  element.max = 1000;
  fixture.replaceChildren(element);
  await settle(element);
  equal(element.value, 500, 'value');
  equal(element.ratio, 50, 'ratio');
});

test('recorta y escalona en el acto, también por atributo', async () => {
  const element = await mount();
  element.value = 150;
  equal(element.value, 100, 'arriba');
  element.step = 5;
  element.value = 12;
  equal(element.value, 10, 'escalón');
  element.setAttribute('value', '999');
  equal(element.value, 100, 'por atributo');
  await settle(element);
  equal(element.getAttribute('value'), '100', 'atributo corregido');
});

test('un valor que no es número deja el anterior', async () => {
  const element = await mount('value="30"');
  element.value = Number('x');
  equal(element.value, 30, 'igual');
  element.setAttribute('value', 'hola');
  equal(element.value, 30, 'atributo');
});

test('cambiar min o max vuelve a ajustar', async () => {
  const element = await mount('value="80"');
  element.max = 50;
  equal(element.value, 50, 'max');
  element.max = 200;
  element.min = 60;
  equal(element.value, 60, 'min');
  equal(element.ratio, 0, 'ratio');
});

test('un intervalo vacío da ratio 0', async () => {
  const element = await mount('min="10" max="10" value="10"');
  equal(element.ratio, 0, 'ratio');
  equal(scale(element), 0, 'barra');
});

test('eventos de cambio con el valor ajustado', async () => {
  const element = await mount();
  const seen: string[] = [];
  for (const type of ['value-changed', 'ratio-changed', 'max-changed']) {
    element.addEventListener(type, (event) => seen.push(`${type}:${(event as CustomEvent).detail.value}`));
  }
  element.value = 400;
  equal(seen.join(' '), 'value-changed:100 ratio-changed:100', 'valor');
  seen.length = 0;
  element.max = 200;
  equal(seen.join(' '), 'max-changed:200 ratio-changed:50', 'max');
});

test('barra secundaria: visible, ajustada y oculta en 0', async () => {
  const element = await mount('value="40" secondary-progress="80"');
  equal(style(element, 'secondaryProgress').display, 'block', 'visible');
  equal(scale(element, 'secondaryProgress'), 0.8, 'barra');
  element.secondaryProgress = 300;
  equal(element.secondaryProgress, 100, 'recortada');
  equal(element.secondaryRatio, 100, 'ratio');
  element.secondaryProgress = 0;
  await settle(element);
  equal(style(element, 'secondaryProgress').display, 'none', 'oculta');
});

test('indeterminate anima, quita aria-valuenow y se puede quitar', async () => {
  const element = await mount('indeterminate');
  const primary = part(element, 'primaryProgress');
  equal(element.hasAttribute('aria-valuenow'), false, 'sin valuenow');
  equal(getComputedStyle(primary).animationName, 'indeterminate-bar', 'barra');
  equal(getComputedStyle(primary, '::after').animationName, 'indeterminate-splitter', 'franja');
  equal(getComputedStyle(primary).animationDuration, '2s', 'ciclo');
  element.style.setProperty('--paper-progress-indeterminate-cycle-duration', '20s');
  equal(getComputedStyle(primary).animationDuration, '20s', 'ciclo propio');
  element.indeterminate = false;
  await settle(element);
  equal(getComputedStyle(primary).animationName, 'none', 'quieta');
  equal(element.getAttribute('aria-valuenow'), '0', 'valuenow');
});

test('disabled: grises, sin animación y aria-disabled', async () => {
  const element = await mount('disabled indeterminate secondary-progress="50"');
  equal(element.getAttribute('aria-disabled'), 'true', 'aria');
  equal(style(element, 'primaryProgress').backgroundColor, 'rgb(158, 158, 158)', 'activa');
  equal(style(element, 'secondaryProgress').backgroundColor, 'rgb(224, 224, 224)', 'secundaria');
  equal(style(element, 'primaryProgress').animationName, 'none', 'quieta');
});

test('colores y alto, por defecto y propios', async () => {
  const element = await mount('secondary-progress="50"');
  equal(style(element, 'progressContainer').backgroundColor, 'rgb(224, 224, 224)', 'fondo');
  equal(style(element, 'primaryProgress').backgroundColor, 'rgb(63, 81, 181)', 'activa');
  equal(style(element, 'secondaryProgress').backgroundColor, 'rgb(197, 202, 233)', 'secundaria');
  element.style.cssText =
    '--paper-progress-container-color:rgb(1,1,1);--paper-progress-active-color:rgb(2,2,2);--paper-progress-secondary-color:rgb(3,3,3);--paper-progress-height:12px';
  equal(style(element, 'progressContainer').backgroundColor, 'rgb(1, 1, 1)', 'fondo propio');
  equal(style(element, 'primaryProgress').backgroundColor, 'rgb(2, 2, 2)', 'activa propia');
  equal(style(element, 'secondaryProgress').backgroundColor, 'rgb(3, 3, 3)', 'secundaria propia');
  equal(style(element, 'progressContainer').height, '12px', 'alto');
});

test('transiting anima los cambios', async () => {
  const element = await mount('class="transiting"');
  equal(style(element, 'primaryProgress').transitionProperty, 'transform', 'propiedad');
  equal(style(element, 'primaryProgress').transitionDuration, '0.08s', 'duración');
  element.style.setProperty('--paper-progress-transition-duration', '1s');
  equal(style(element, 'primaryProgress').transitionDuration, '1s', 'propia');
});

test('la espera de --paper-progress-transition-delay vale también para el anillo', async () => {
  for (const shape of ['', 'circular']) {
    const element = await mount(`class="transiting" value="40" ${shape}`);
    element.style.setProperty('--paper-progress-transition-delay', '2s');
    await settle(element);
    equal(getComputedStyle(element.shadowRoot!.querySelector('[part~=primary]')!).transitionDelay, '2s', shape || 'barra');
  }
});

test('value-start: la barra principal pinta solo el tramo hasta value', async () => {
  const element = await mount('min="10" max="30" value-start="15" value="25" style="width:200px"');
  await settle(element);
  const left = () => part(element, 'progressContainer').getBoundingClientRect().left;
  const bar = () => part(element, 'primaryProgress').getBoundingClientRect();
  near(bar().left - left(), 50, 'empieza en value-start');
  near(bar().width, 100, 'acaba en value');
  equal(element.startRatio, 25, 'startRatio');
  equal(element.getAttribute('aria-valuenow'), '25', 'aria-valuenow sigue siendo value');
  element.valueStart = 28;
  await settle(element);
  near(bar().width, 0, 'empezar después de value no pinta nada');
  equal(element.startRatio, 75, 'startRatio no pasa de ratio');
  element.valueStart = 0;
  await settle(element);
  near(bar().left - left(), 0, 'por debajo de min empieza en min');
  // Quitar el atributo lo quita (las asignaciones de arriba no se reflejan).
  element.removeAttribute('value-start');
  await settle(element);
  equal(element.startRatio, null, 'sin value-start');
  near(bar().left - left(), 0, 'desde min');
  near(bar().width, 150, 'hasta value');
});

test('value-start no cambia la animación indeterminada ni transiting', async () => {
  const element = await mount('class="transiting" value-start="20" value="60"');
  await settle(element);
  equal(style(element, 'primaryProgress').transitionProperty, 'transform', 'anima el tramo');
  element.indeterminate = true;
  await settle(element);
  equal(style(element, 'primaryProgress').animationName, 'indeterminate-bar', 'animación de siempre');
  equal(part(element, 'primaryProgress').style.transform.includes('translateX'), false, 'sin desplazar');
});

test('la parte container se estiliza desde fuera', async () => {
  const sheet = document.createElement('style');
  sheet.textContent = 'paper-progress::part(container){border-radius:5px}';
  document.head.append(sheet);
  try {
    equal(style(await mount(), 'progressContainer').borderTopLeftRadius, '5px', 'radio');
  } finally {
    sheet.remove();
  }
});

const percent = (element: PaperProgress) => element.shadowRoot!.getElementById('percentage')?.textContent ?? null;
const formatted = (value: number, locale = 'es') => new Intl.NumberFormat(locale, { style: 'percent' }).format(value / 100);
const box = (element: PaperProgress, id: string) => part(element, id).getBoundingClientRect();

test('sin los añadidos se ve como antes, aunque haya espacios dentro', async () => {
  fixture.innerHTML = '<paper-progress value="40">\n   \n</paper-progress>';
  const element = fixture.querySelector('paper-progress')!;
  await settle(element);
  equal(percent(element), null, 'sin porcentaje');
  equal(element.getBoundingClientRect().height, 4, 'alto');
  equal(box(element, 'progressContainer').width, 200, 'ancho');
  equal(element.hasAttribute('aria-valuetext'), false, 'sin valuetext');
});

test('show-percentage: a la derecha, en el idioma de la página', async () => {
  const element = await mount('value="40" show-percentage');
  equal(percent(element), formatted(40), 'texto');
  equal(box(element, 'percentage').left >= box(element, 'progressContainer').right, true, 'a la derecha');
  equal(box(element, 'progressContainer').width < 200, true, 'barra más corta');
  equal(Math.round(box(element, 'percentage').right - element.getBoundingClientRect().left), 200, 'dentro del ancho');
  element.lang = 'en';
  element.value = 41;
  await settle(element);
  equal(percent(element), '41%', 'inglés');
});

test('el porcentaje sale del intervalo y sigue los cambios', async () => {
  const element = await mount('value="800" min="100" max="1000" show-percentage');
  equal(percent(element), formatted(78), 'intervalo');
  element.max = 1500;
  await settle(element);
  equal(percent(element), formatted(50), 'max');
});

test('no muestra 100 hasta completarse', async () => {
  const element = await mount('step="0" value="99.9" show-percentage');
  equal(percent(element), formatted(99), 'casi');
  element.value = 100;
  await settle(element);
  equal(percent(element), formatted(100), 'completo');
});

test('con indeterminate no hay porcentaje, y la animación queda recortada', async () => {
  const element = await mount('indeterminate show-percentage');
  equal(percent(element), null, 'sin porcentaje');
  equal(style(element, 'progressContainer').overflow, 'hidden', 'recorte');
  element.indeterminate = false;
  await settle(element);
  equal(percent(element), formatted(0), 'vuelve');
});

test('el contenido se escribe debajo de la barra', async () => {
  fixture.innerHTML = '<paper-progress value="40">quedan 2 min</paper-progress>';
  const element = fixture.querySelector('paper-progress')!;
  await settle(element);
  const text = box(element, 'text');
  equal(text.height > 0, true, 'visible');
  equal(text.top >= box(element, 'progressContainer').bottom, true, 'debajo');
  equal(percent(element), null, 'sin porcentaje');
});

test('el texto se anuncia con aria-valuetext y se mantiene al día', async () => {
  fixture.innerHTML = '<paper-progress value="40">quedan <b>2</b> min</paper-progress>';
  const element = fixture.querySelector('paper-progress')!;
  await settle(element);
  const spoken = () => element.getAttribute('aria-valuetext');
  equal(spoken(), `${formatted(40)}, quedan 2 min`, 'inicial');
  element.querySelector('b')!.firstChild!.nodeValue = '1';
  await until(() => spoken() === `${formatted(40)}, quedan 1 min`, 'texto cambiado');
  element.value = 90;
  await settle(element);
  equal(spoken(), `${formatted(90)}, quedan 1 min`, 'valor');
  element.indeterminate = true;
  await settle(element);
  equal(spoken(), 'quedan 1 min', 'indeterminada');
  element.textContent = '';
  await until(() => spoken() === null, 'sin texto');
});

test('respeta un aria-valuetext puesto por la página', async () => {
  fixture.innerHTML = '<paper-progress value="40" aria-valuetext="mío">otro</paper-progress>';
  const element = fixture.querySelector('paper-progress')!;
  await settle(element);
  element.value = 60;
  await settle(element);
  equal(element.getAttribute('aria-valuetext'), 'mío', 'igual');
});

test('las partes percentage y text se estilizan desde fuera', async () => {
  const sheet = document.createElement('style');
  sheet.textContent = 'paper-progress::part(percentage){font-size:20px}paper-progress::part(text){text-align:right}';
  document.head.append(sheet);
  try {
    const element = await mount('show-percentage');
    equal(style(element, 'percentage').fontSize, '20px', 'porcentaje');
    equal(style(element, 'text').textAlign, 'right', 'texto');
  } finally {
    sheet.remove();
  }
});

test('circular: un anillo con el mismo value, y el porcentaje y el texto en el centro', async () => {
  const element = await mount('circular value="25" show-percentage');
  const ring = (name: string) => element.shadowRoot!.querySelector(`circle.${name}`) as SVGCircleElement;
  equal(`${element.hasAttribute('circular')} ${!element.shadowRoot!.getElementById('progressContainer')}`, 'true true', 'sin barra');
  equal(ring('primary').getAttribute('stroke-dasharray'), '25 100', 'un cuarto');
  equal(part(element, 'percentage').textContent!.replace(/\s/g, ''), '25%', 'porcentaje en el centro');
  const box = element.getBoundingClientRect();
  equal(`${Math.round(box.width)} ${Math.round(box.height)}`, '48 48', '48 px');
  element.value = 80;
  element.secondaryProgress = 90;
  await settle(element);
  equal(`${ring('primary').getAttribute('stroke-dasharray')} ${ring('secondary').getAttribute('stroke-dasharray')}`, '80 100 90 100', 'principal y secundario');
  element.value = 0;
  await settle(element);
  equal(ring('primary').hasAttribute('hidden'), true, 'con 0 no hay arco');
});

test('circular: indeterminado gira, deshabilitado no; aria igual que la barra', async () => {
  const element = await mount('circular indeterminate aria-label="Cargando"');
  equal(element.shadowRoot!.querySelector('svg')!.classList.contains('indeterminate'), true, 'gira');
  equal(`${element.getAttribute('role')} ${element.hasAttribute('aria-valuenow')}`, 'progressbar false', 'sin valuenow');
  element.indeterminate = false;
  element.disabled = true;
  element.value = 40;
  await settle(element);
  equal(`${element.getAttribute('aria-valuenow')} ${element.getAttribute('aria-disabled')} ${getComputedStyle(element.shadowRoot!.querySelector('svg')!).animationName}`, '40 true none', 'estático y deshabilitado');
  element.circular = false;
  await settle(element);
  equal(!!element.shadowRoot!.getElementById('progressContainer'), true, 'vuelve a la barra');
});

await run();
