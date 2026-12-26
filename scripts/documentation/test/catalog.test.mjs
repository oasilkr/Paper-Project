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

test('un atributo que admite cualquier cosa es `unknown`, no `{}`', () => {
  assert.equal(element('iron-ajax').attributes.find(({ name }) => name === 'body').type.text, 'unknown');
});

test('los valores no llevan los espacios de cómo está escrito el código', () => {
  assert.match(element('paper-button').cssProperties.find(({ name }) => name === '--paper-material-elevation-1').default, /^var\(--shadow-elevation-2dp, 0 2px .*\)\)$/);
});

const exported = (path, name) => modules.find((one) => one.path.endsWith(`/${path}.js`))?.declarations.find((one) => one.name === name);

test('una clase base sale con lo suyo y lo que hereda, sin etiqueta', () => {
  const one = exported('paper-behaviors/paper-button-behavior', 'PaperButtonBehavior');
  assert.equal(one.kind, 'class');
  assert.equal(one.tagName, undefined);
  assert.equal(one.superclass.name, 'PaperRippleBehavior');
  const noink = one.members.find(({ name }) => name === 'noink');
  assert.deepEqual([noink.attribute, noink.type.text, noink.default, noink.inheritedFrom.name], ['noink', 'boolean', 'false', 'PaperRippleBehavior']);
  assert.ok(one.events.some(({ name }) => name === 'active-changed'));
});

test('de lo protegido de una clase base sale lo que tiene su comentario: es para quien la extiende', () => {
  const { members } = exported('paper-behaviors/paper-ripple-behavior', 'PaperRippleBehavior');
  assert.equal(members.find(({ name }) => name === '_rippleContainer').privacy, 'protected');
  assert.ok(!members.some(({ name }) => name === '_noink' || name === 'updated'));
  assert.ok(!element('paper-button').members.some(({ privacy }) => privacy));
});

test('de una mezcla, lo que se dice en la interfaz que cumple', () => {
  const { kind, members } = exported('iron-a11y-keys-behavior/iron-a11y-keys-behavior', 'IronA11yKeysMixin');
  assert.equal(kind, 'mixin');
  assert.match(members.find(({ name }) => name === 'addOwnKeyBinding').description, /^Añade una combinación/);
  assert.match(members.find(({ name }) => name === 'keyEventTarget').description, /^Dónde se escuchan/);
});

test('una función, con lo que recibe y lo que devuelve', () => {
  const { kind, parameters, return: result, description } = exported('paper-behaviors/paper-field-ripple', 'pressFieldRipple');
  assert.deepEqual([kind, parameters.map(({ name, type }) => `${name}: ${type.text}`), result.type.text], ['function', ['ripple: PaperRipple', 'event: PointerEvent'], 'void']);
  assert.match(description, /^Hace la onda/);
  assert.equal(exported('paper-behaviors/paper-field-ripple', 'paperFieldRipple').kind, 'function');
});

test('una constante, y de los estilos, qué variables leen', () => {
  const { kind, type, cssProperties } = exported('paper-styles/paper-material-styles', 'paperMaterialElevation');
  assert.deepEqual([kind, type.text], ['variable', 'CSSResult']);
  assert.deepEqual(cssProperties.slice(0, 2).map(({ name }) => name), ['--paper-material-elevation-1', '--shadow-elevation-2dp']);
});

test('un mixin, con lo que añade', () => {
  const one = exported('iron-validatable-behavior/iron-validatable-behavior', 'IronValidatableMixin');
  assert.equal(one.kind, 'mixin');
  assert.ok(one.members.some(({ name }) => name === 'validate'));
});

test('un método que redefine otro, sin comentario propio, lleva el de aquel', () => {
  assert.equal(field('fade-in-animation', 'configure').description, 'Prepara la animación y devuelve su efecto.');
  assert.equal(field('opaque-animation', 'complete').description, 'Quita lo que dejara puesto al terminar.');
});
