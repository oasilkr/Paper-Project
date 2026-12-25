import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { openSources } from '../events.mjs';

const root = fileURLToPath(new URL('../../..', import.meta.url));
let sources;
before(() => {
  sources = openSources(`${root}elements/tsconfig.json`);
});
after(() => sources.close());

const event = (module, name) => {
  const { type, bubbles, composed, cancelable, detail } = sources.event(name, [`${root}elements/${module}.ts`]);
  return { type, bubbles, composed, cancelable, detail };
};

test('lanzado ahí mismo, con sus opciones', () => {
  assert.deepEqual(event('iron-behaviors/iron-button-state', 'change'), { type: 'Event', bubbles: true, composed: true, cancelable: false, detail: undefined });
  assert.deepEqual(event('iron-sort/iron-sort', 'iron-sort-error'), { type: 'CustomEvent', bubbles: true, composed: true, cancelable: false, detail: '{ error: unknown }' });
  assert.deepEqual(event('paper-autocomplete/paper-autocomplete', 'autocomplete-select'), { type: 'CustomEvent', bubbles: true, composed: true, cancelable: false, detail: '{ value: string; item: HTMLElement }' });
});

test('lanzado por un método de la clase', () => {
  assert.deepEqual(event('iron-behaviors/iron-button-state', 'active-changed'), { type: 'CustomEvent', bubbles: false, composed: false, cancelable: false, detail: '{ value: boolean }' });
});

test('lanzado por una función de otro archivo', () => {
  assert.deepEqual(event('iron-sort/iron-sort', 'sorted-changed'), { type: 'CustomEvent', bubbles: false, composed: false, cancelable: false, detail: '{ value: unknown[] }' });
});

test('si varias funciones se llaman igual, la del archivo que se importa', () => {
  // `_fire` hay también en iron-overlay-behavior, en iron-ajax…, y esas lanzan un `CustomEvent`.
  assert.deepEqual(event('paper-slider/paper-slider', 'change'), { type: 'Event', bubbles: true, composed: true, cancelable: false, detail: undefined });
});

test('cancelable', () => {
  assert.equal(event('paper-item/paper-item-swipe', 'paper-item-dismiss').cancelable, true);
});

test('el que sale de un componente que lleva dentro', () => {
  assert.deepEqual(event('paper-input/paper-textarea', 'change'), { type: 'CustomEvent', bubbles: true, composed: true, cancelable: false, detail: '{ sourceEvent: Event }' });
});

test('el `input` del campo nativo, que atraviesa el shadow root', () => {
  assert.deepEqual(event('paper-input/paper-input', 'input'), { type: 'InputEvent', bubbles: true, composed: true, cancelable: false, detail: undefined });
  assert.equal(sources.event('input', [`${root}elements/iron-sort/iron-sort.ts`]), undefined);
});

test('el que no está en esos archivos no se inventa', () => {
  assert.equal(sources.event('no-existe', [`${root}elements/iron-sort/iron-sort.ts`]), undefined);
});
