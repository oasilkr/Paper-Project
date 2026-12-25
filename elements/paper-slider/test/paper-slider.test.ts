import { count, equal, fixture, key, mountElement, run, settle, test } from '../../test-support/harness.js';
import '../paper-slider.js';
import type { PaperSlider } from '../paper-slider.js';
import type { PaperInput } from '../../paper-input/paper-input.js';
import { at, press, still } from './pointer.js';

const mount = (attributes = '') =>
  mountElement<PaperSlider>('paper-slider', `<paper-slider aria-label="Volumen" ${attributes}></paper-slider>`);

const inside = (element: PaperSlider, selector: string) => element.shadowRoot!.querySelector<HTMLElement>(selector)!;
const knob = (element: PaperSlider) => inside(element, '#sliderKnob');
const bar = (element: PaperSlider) => inside(element, '#sliderBar');
const has = (element: PaperSlider, name: string) => knob(element).classList.contains(name);
const middle = (element: Element) => {
  const box = element.getBoundingClientRect();
  return box.left + box.width / 2;
};
const field = (element: PaperSlider) => inside(element, 'paper-input') as unknown as PaperInput;
const native = (element: PaperSlider) => field(element).shadowRoot!.querySelector('input')!;

async function type(element: PaperSlider, value: string): Promise<void> {
  const input = field(element);
  await settle(input);
  native(element).value = value;
  native(element).dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  native(element).dispatchEvent(new Event('change', { bubbles: true }));
  await settle(element);
  await settle(input);
}

test('es un slider enfocable con sus límites y su valor', async () => {
  const element = await mount('value="21"');
  equal(element.getAttribute('role'), 'slider', 'role');
  equal(element.getAttribute('tabindex'), '0', 'tabindex');
  equal(element.getAttribute('aria-valuemin'), '0', 'min');
  equal(element.getAttribute('aria-valuemax'), '100', 'max');
  equal(element.getAttribute('aria-valuenow'), '21', 'valor');
  element.value = 40;
  await settle(element);
  equal(element.getAttribute('aria-valuenow'), '40', 'valor nuevo');
  near(middle(knob(element)), at(element, 0.4), 'la bola está en su sitio');
});

function near(actual: number, expected: number, label: string, margin = 1.5): void {
  equal(Math.abs(actual - expected) <= margin, true, `${label} (${actual.toFixed(1)} / ${expected.toFixed(1)})`);
}

test('el valor se ajusta al intervalo y al escalón; increment y decrement', async () => {
  const element = await mount('min="10" max="20" step="2" value="99"');
  equal(element.value, 20, 'por arriba');
  element.value = 13;
  equal(element.value, 14, 'al escalón');
  element.increment();
  equal(element.value, 16, 'sube');
  element.decrement();
  element.decrement();
  equal(element.value, 12, 'baja');
  const changes = count(element, 'change');
  element.value = 18;
  equal(changes(), 0, 'asignar no emite change');
});

test('las teclas mueven el valor, emiten change y no salen del deslizador', async () => {
  const element = await mount('value="50" step="5"');
  const changes = count(element, 'change');
  const outside = count(fixture, 'keydown');
  for (const [name, expected] of [
    ['ArrowRight', 55],
    ['ArrowUp', 60],
    ['ArrowLeft', 55],
    ['ArrowDown', 50],
    ['PageUp', 55],
    ['PageDown', 50],
    ['End', 100],
    ['Home', 0],
  ] as const) {
    const event = key(element, 'keydown', name);
    equal(element.value, expected, name);
    equal(event.defaultPrevented, true, `${name} sin desplazar la página`);
  }
  equal(changes(), 8, 'un change por tecla');
  equal(outside(), 0, 'no burbujean');
  key(element, 'keydown', 'ArrowLeft');
  equal(changes(), 8, 'en el tope no hay change');
  equal(key(element, 'keydown', 'a').defaultPrevented, false, 'las demás no son suyas');
  equal(key(element, 'keydown', 'ArrowRight', { ctrlKey: true }).defaultPrevented, false, 'con Ctrl tampoco');
});

for (const [name, markup] of [
  ['con dir="rtl"', '<paper-slider dir="rtl" value="25"></paper-slider>'],
  ['heredado', '<div dir="rtl"><paper-slider value="25"></paper-slider></div>'],
] as const) {
  test(`de derecha a izquierda ${name}: se voltea y las flechas con él`, async () => {
    const element = await mountElement<PaperSlider>('paper-slider', markup);
    near(middle(knob(element)), at(element, 0.75), 'bola a la derecha');
    key(element, 'keydown', 'ArrowLeft');
    equal(element.value, 26, 'izquierda sube');
    key(element, 'keydown', 'ArrowRight');
    key(element, 'keydown', 'ArrowRight');
    equal(element.value, 24, 'derecha baja');
    const gesture = press(bar(element), at(element, 0.1));
    gesture.release();
    equal(element.value, 90, 'al pulsar la barra');
  });
}

test('pulsar la barra lleva allí el control, con un solo change', async () => {
  const element = await mount('value="10"');
  const changes = count(element, 'change');
  const gesture = press(bar(element), at(element, 0.7));
  equal(element.value, 70, 'salta al pulsar');
  equal(document.activeElement, element, 'toma el foco');
  equal(changes(), 0, 'aún no');
  gesture.release();
  equal(changes(), 1, 'al soltar');
});

test('al arrastrar cambia immediateValue; value y change, al soltar', async () => {
  const element = await mount('value="20"');
  const changes = count(element, 'change');
  const immediate = count(element, 'immediate-value-change');
  const values = count(element, 'value-change');
  const gesture = press(knob(element), at(element, 0.2));
  equal(element.expand, true, 'la bola crece');
  gesture.move(at(element, 0.2) + 2);
  equal(element.dragging, false, 'un temblor no es un arrastre');
  gesture.move(at(element, 0.6));
  equal(element.dragging, true, 'arrastrando');
  equal(element.immediateValue, 60, 'immediateValue');
  equal(element.value, 20, 'value sin tocar');
  equal(changes(), 0, 'sin change');
  equal(immediate() > 0, true, 'immediate-value-change');
  gesture.move(at(element, 2));
  equal(element.immediateValue, 100, 'sin pasarse');
  gesture.release();
  equal(element.value, 100, 'value');
  equal(element.dragging, false, 'fin');
  equal(element.expand, false, 'la bola vuelve');
  equal(changes(), 1, 'un change');
  equal(values(), 1, 'un value-change');
});

test('volver al punto de partida no emite change', async () => {
  const element = await mount('value="50"');
  const changes = count(element, 'change');
  const gesture = press(knob(element), at(element, 0.5));
  gesture.move(at(element, 0.9));
  gesture.move(at(element, 0.5));
  gesture.release();
  equal(changes(), 0, 'change');
});

test('solo arrastra el puntero que empezó, con el botón principal', async () => {
  const element = await mount('value="50"');
  press(knob(element), at(element, 0.5), { button: 2 }).move(at(element, 0.9));
  equal(element.dragging, false, 'botón secundario');
  const gesture = press(knob(element), at(element, 0.5));
  window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 33, clientX: at(element, 0.9) }));
  equal(element.dragging, false, 'otro puntero');
  gesture.release();
});

test('ignore-bar-touch: el dedo por la barra no mueve; un toque y el ratón sí', async () => {
  const element = await mount('ignore-bar-touch value="10"');
  const drag = press(bar(element), at(element, 0.5), { pointerType: 'touch' });
  drag.move(at(element, 0.8));
  drag.release();
  equal(element.value, 10, 'arrastre con el dedo');
  press(bar(element), at(element, 0.5), { pointerType: 'touch' }).release('pointercancel');
  equal(element.value, 10, 'desplazamiento de la página');
  press(bar(element), at(element, 0.5), { pointerType: 'touch' }).release();
  equal(element.value, 50, 'toque');
  press(bar(element), at(element, 0.8), { pointerType: 'mouse' }).release();
  equal(element.value, 80, 'ratón');
});

test('deshabilitado: ni teclas ni puntero, y al volver recupera el tabindex', async () => {
  const element = await mount('value="50"');
  const gesture = press(knob(element), at(element, 0.5));
  gesture.move(at(element, 0.9));
  element.disabled = true;
  await settle(element);
  equal(element.dragging, false, 'se abandona el arrastre');
  gesture.release();
  equal(element.value, 50, 'sin cambio');
  equal(element.getAttribute('tabindex'), '-1', 'fuera de la tabulación');
  equal(element.getAttribute('aria-disabled'), 'true', 'aria');
  key(element, 'keydown', 'End');
  press(bar(element), at(element, 0.9)).release();
  equal(element.value, 50, 'no se mueve');
  element.disabled = false;
  await settle(element);
  equal(element.getAttribute('tabindex'), '0', 'tabindex devuelto');
});

test('el halo: con el teclado siempre; focus-halo, también con el foco del puntero, y noink lo quita', async () => {
  for (const [attributes, pointer, keyboard] of [
    ['', false, true],
    ['focus-halo', true, true],
    ['noink', false, true],
    ['noink focus-halo', false, true],
  ] as const) {
    const element = await mount(`value="50" ${attributes}`);
    press(knob(element), at(element, 0.5)).release();
    await settle(element);
    equal(has(element, 'halo'), pointer, `tras pulsar, «${attributes}»`);
    element.blur();
    element.focus({ focusVisible: true } as FocusOptions);
    await settle(element);
    equal(has(element, 'halo'), keyboard, `con el teclado, «${attributes}»`);
    element.blur();
    await settle(element);
    equal(has(element, 'halo'), false, `sin foco, «${attributes}»`);
  }
});

test('mientras se pulsa o se arrastra hay halo, salvo con noink', async () => {
  for (const [attributes, expected] of [
    ['', true],
    ['focus-halo', true],
    ['pin', true],
    ['noink', false],
  ] as const) {
    const element = await mount(`value="30" ${attributes}`);
    const ring = () => new DOMMatrix(getComputedStyle(knob(element), '::before').transform).a;
    for (const pointerType of ['mouse', 'touch']) {
      const gesture = press(knob(element), at(element, 0.3), { pointerType });
      await settle(element);
      equal(has(element, 'halo'), expected, `al pulsar, ${pointerType} «${attributes}»`);
      gesture.move(at(element, 0.7));
      await settle(element);
      equal(has(element, 'halo'), expected, `al arrastrar, ${pointerType} «${attributes}»`);
      await still(element);
      equal(ring(), expected ? 1 : 0, `a la vista, ${pointerType} «${attributes}»`);
      gesture.release();
      await settle(element);
      element.blur();
      await settle(element);
      equal(has(element, 'halo'), false, `al soltar, ${pointerType} «${attributes}»`);
      element.value = 30;
      await settle(element);
    }
  }
  const element = await mount('value="10"');
  const gesture = press(bar(element), at(element, 0.5));
  gesture.move(at(element, 0.8));
  await settle(element);
  equal(has(element, 'halo'), true, 'arrastrando desde la barra');
  gesture.release();
});

test('el globo solo con pin, y solo mientras se pulsa', async () => {
  const text = (element: PaperSlider) => getComputedStyle(inside(element, '.slider-knob-inner'), '::after').content;
  const plain = await mount('value="30"');
  equal(text(plain), 'none', 'sin pin no hay globo');
  const element = await mount('pin value="30"');
  equal(text(element), '"30"', 'con el valor');
  const shown = () => {
    const style = getComputedStyle(inside(element, '.slider-knob-inner'), '::after');
    return new DOMMatrix(style.transform).a;
  };
  equal(shown(), 0, 'escondido');
  const gesture = press(knob(element), at(element, 0.3));
  await settle(element);
  await still(element);
  equal(shown(), 1, 'a la vista');
  gesture.release();
});

test('el número queda en el centro del globo aunque herede otra altura de línea', async () => {
  for (const line of ['normal', '40px', '3']) {
    const element = await mountElement<PaperSlider>(
      'paper-slider',
      `<div style="line-height: ${line}; letter-spacing: 4px"><paper-slider pin value="17"></paper-slider></div>`,
    );
    const text = getComputedStyle(inside(element, '.slider-knob-inner'), '::after');
    equal(text.lineHeight, '12px', `altura de línea con ${line}`);
    equal(text.letterSpacing, 'normal', 'sin espaciado heredado');
  }
});

test('en el mínimo la bola es un aro', async () => {
  const element = await mount();
  equal(has(element, 'ring'), true, 'aro');
  element.value = 1;
  await settle(element);
  equal(has(element, 'ring'), false, 'llena');
});

test('con snaps hay una marca por escalón, hasta max-markers', async () => {
  const marks = (element: PaperSlider) => element.shadowRoot!.querySelectorAll('.slider-marker').length;
  equal(marks(await mount('snaps max="10" max-markers="20"')), 10, 'por escalón');
  equal(marks(await mount('snaps max="100" max-markers="4"')), 4, 'tope');
  equal(marks(await mount('max="10" max-markers="20"')), 0, 'sin snaps');
  const none = await mount('snaps max="10"');
  equal(inside(none, '.slider-markers'), null, 'sin max-markers no queda un punto suelto');
});

test('secondary-progress se ajusta al intervalo y avisa', async () => {
  const element = await mount('value="20" secondary-progress="150"');
  equal(element.secondaryProgress, 100, 'ajustado');
  const changes = count(element, 'secondary-progress-changed');
  element.secondaryProgress = 60;
  equal(changes(), 1, 'aviso');
  await settle(element);
  equal((bar(element) as unknown as { secondaryProgress: number }).secondaryProgress, 60, 'en la barra');
});

test('editable: el campo muestra el valor y lo cambia, sin dejar escapar su change', async () => {
  const element = await mount('editable max="255" value="200"');
  await settle(field(element));
  equal(native(element).value, '200', 'muestra');
  equal(native(element).scrollWidth <= native(element).clientWidth, true, 'tres cifras enteras');
  const changes = count(fixture, 'change');
  await type(element, '120');
  equal(element.value, 120, 'escrito');
  equal(changes(), 1, 'un solo change');
  await type(element, '999');
  equal(element.value, 255, 'ajustado');
  equal(native(element).value, '255', 'el campo lo dice');
  await type(element, '999');
  equal(native(element).value, '255', 'también si ya estaba en el tope');
  await type(element, '');
  equal(native(element).value, '255', 'vacío');
  equal(changes(), 2, 'sin change cuando no cambia');
  equal(key(native(element), 'keydown', 'ArrowLeft').defaultPrevented, false, 'las flechas del campo son suyas');
  equal(element.value, 255, 'sin mover');
});

test('editable: un grupo con dos paradas, la bola y el campo; sin él, el control es el propio elemento', async () => {
  const element = await mount('editable value="20"');
  const says = (one: Element) =>
    ['role', 'tabindex', 'aria-label', 'aria-valuemin', 'aria-valuemax', 'aria-valuenow'].map((name) => one.getAttribute(name)).join();
  equal(says(element), 'group,,Volumen,,,', 'el elemento');
  equal(says(knob(element)), 'slider,0,Volumen,0,100,20', 'la bola');
  await settle(field(element));
  equal(native(element).getAttribute('aria-label'), 'Volumen', 'el campo');
  element.focus();
  equal(element.shadowRoot!.activeElement, knob(element), 'focus() va a la bola');
  key(knob(element), 'keydown', 'ArrowRight');
  await settle(element);
  equal(`${element.value} ${knob(element).getAttribute('aria-valuenow')} ${has(element, 'halo')}`, '21 21 true', 'sus teclas y su halo');
  field(element).focus();
  await settle(element);
  equal(has(element, 'halo'), false, 'en el campo, sin halo');
  element.editable = false;
  await settle(element);
  equal(says(element), 'slider,0,Volumen,0,100,21', 'sin campo, el elemento');
  equal(says(knob(element)), ',,,,,', 'sin campo, la bola es un dibujo');
});

test('editable: deshabilitado no tiene paradas, y al volver solo las suyas', async () => {
  const element = await mount('editable value="20" disabled');
  equal(`${knob(element).getAttribute('tabindex')} ${knob(element).getAttribute('aria-disabled')} ${native(element).disabled}`, '-1 true true', 'deshabilitado');
  key(knob(element), 'keydown', 'End');
  equal(element.value, 20, 'no se mueve');
  element.disabled = false;
  await settle(element);
  equal(`${element.hasAttribute('tabindex')} ${knob(element).getAttribute('tabindex')} ${knob(element).hasAttribute('aria-disabled')}`, 'false 0 false', 'habilitado');
});

test('editable: pulsar su <label> le da el foco, como sin el campo', async () => {
  for (const attributes of ['', 'editable']) {
    const element = await mountElement<PaperSlider>('paper-slider', `<label><span>Volumen</span><paper-slider ${attributes}></paper-slider></label>`);
    fixture.querySelector('span')!.click();
    equal(document.activeElement, element, attributes || 'sin campo');
  }
});

test('en un formulario envía el valor, vuelve al inicial y obedece al fieldset', async () => {
  const element = await mountElement<PaperSlider>(
    'paper-slider',
    '<form><fieldset><paper-slider name="volumen" value="35"></paper-slider></fieldset></form>',
  );
  const form = fixture.querySelector('form')!;
  equal(new FormData(form).get('volumen'), '35', 'valor');
  element.value = 80;
  equal(new FormData(form).get('volumen'), '80', 'nuevo');
  form.reset();
  equal(element.value, 35, 'restaurado');
  fixture.querySelector('fieldset')!.disabled = true;
  await settle(element);
  key(element, 'keydown', 'End');
  equal(element.value, 35, 'deshabilitado');
  equal(new FormData(form).has('volumen'), false, 'no se envía');
  fixture.querySelector('fieldset')!.disabled = false;
  await settle(element);
  equal(element.getAttribute('tabindex'), '0', 'vuelve');
});

test('sin escalones, las teclas mueven una centésima del intervalo', async () => {
  const element = await mount('step="0" min="10" max="20" value="12.5"');
  const changes = count(element, 'change');
  key(element, 'keydown', 'ArrowRight');
  equal(element.value.toFixed(4), '12.6000', 'sube');
  key(element, 'keydown', 'PageDown');
  key(element, 'keydown', 'ArrowDown');
  equal(element.value.toFixed(4), '12.4000', 'baja');
  equal(changes(), 3, 'con sus avisos');
});

await run();
