import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spread } from '../../../documentation/site/spread.mjs';

test('lo que ya cabe no se mueve', () => {
  assert.deepEqual(spread([10, 60, 120], 32), [10, 60, 120]);
  assert.deepEqual(spread([], 32), []);
});

test('lo que se pisa se separa lo justo, y sin alejarse de su sitio', () => {
  assert.deepEqual(spread([100, 100], 32), [84, 116]);
  assert.deepEqual(spread([100, 110, 300], 32), [89, 121, 300]);
  assert.deepEqual(spread([100, 100, 100], 30), [70, 100, 130]);
});

test('cada uno conserva su puesto, aunque no vengan en orden', () => {
  assert.deepEqual(spread([300, 100, 100], 32), [300, 84, 116]);
});

test('no se sale de los límites', () => {
  assert.deepEqual(spread([0, 0], 32, 12, 200), [12, 44]);
  assert.deepEqual(spread([200, 200], 32, 12, 200), [168, 200]);
});
