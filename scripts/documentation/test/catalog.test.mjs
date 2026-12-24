// El catálogo (`custom-elements.json`), ya escrito por `scripts/custom-elements.mjs`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const { modules } = JSON.parse(readFileSync(new URL('../../../dist/elements/custom-elements.json', import.meta.url), 'utf8'));
const element = (tag) => modules.flatMap(({ declarations }) => declarations).find(({ tagName }) => tagName === tag);
const field = (tag, name) => element(tag).members.find((one) => one.name === name);

test('el tipo de un evento lo dice quien lo lanza, no otro archivo', () => {
  assert.equal(element('paper-button').events.find(({ name }) => name === 'change').type.text, 'Event');
  assert.equal(element('paper-calendar').events.find(({ name }) => name === 'change').type.text, 'CustomEvent');
});

test('una propiedad con `get` tiene el valor de serie de la suya de dentro', () => {
  assert.equal(field('paper-button', 'disabled').default, 'false');
  assert.equal(field('paper-button', 'active').default, 'false');
  assert.equal(field('paper-autocomplete', 'value').default, "''");
});

test('«las de `otro`» trae también las que ese otro toma de un tercero', () => {
  const names = element('paper-autocomplete').cssProperties.map(({ name }) => name);
  assert.ok(names.includes('--paper-input-container-focus-color'), names.join(', '));
});

test('lo de solo lectura que el elemento escribe en el HTML consta como reflejado, sin ofrecerse como atributo', () => {
  const { attribute, reflects, readonly } = field('paper-button', 'elevation');
  assert.deepEqual([attribute, reflects, readonly], ['elevation', true, true]);
  assert.equal(field('paper-button', 'pressed').reflects, true);
  assert.ok(!element('paper-button').attributes.some(({ name }) => name === 'elevation' || name === 'pressed'));
});

test('un argumento que puede faltar y ser cualquier cosa es `unknown`, no `{}`', () => {
  assert.deepEqual(field('paper-autocomplete', 'validate').parameters, [{ name: 'value', type: { text: 'unknown' }, optional: true }]);
});

test('los valores no llevan los espacios de cómo está escrito el código', () => {
  assert.match(element('paper-button').cssProperties.find(({ name }) => name === '--paper-material-elevation-1').default, /^var\(--shadow-elevation-2dp, 0 2px .*\)\)$/);
});
