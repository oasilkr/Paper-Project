import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { openLibrary } from '../library.mjs';

const root = fileURLToPath(new URL('../../..', import.meta.url));
let library;
before(async () => {
  library = await openLibrary(root);
});
after(() => library.close());

test('los paquetes, con lo que dice de ellos packages.json, y ninguno de más ni de menos', () => {
  assert.equal(library.packages.size, Object.keys(JSON.parse(readFileSync(`${root}documentation/packages.json`, 'utf8'))).length);
  assert.equal(library.version, readFileSync(`${root}elements/VERSION`, 'utf8').trim());
  const { family, category, origin, kind, tags, demo } = library.packages.get('paper-button');
  assert.deepEqual({ family, category, origin, kind, tags, demo }, { family: 'paper', category: 'Acciones', origin: 'Polymer', kind: 'visual', tags: ['paper-button'], demo: true });
});

test('la clase de paquete sale del código', () => {
  const kind = (name) => library.packages.get(name).kind;
  assert.deepEqual(['iron-sort', 'iron-ajax', 'neon-animation', 'xenon-animation', 'iron-behaviors', 'paper-table'].map(kind), ['data', 'data', 'motion', 'motion', 'shared', 'visual']);
});

test('lo que se importa: el paquete, o un módulo suyo', () => {
  assert.equal(library.specifier('paper-button'), '@peipers/paper-button');
  assert.equal(library.specifier('paper-icon-item'), '@peipers/paper-item/paper-icon-item.js');
  assert.throws(() => library.specifier('paper-no-existe'), /paper-no-existe/);
});

test('dónde está cada cosa, desde la raíz del repositorio', () => {
  assert.equal(library.folder('paper-button'), 'elements/paper-button');
  assert.equal(library.module('@peipers/paper-button'), 'dist/elements/paper-button/paper-button.js');
  assert.equal(library.module('@peipers/paper-item/paper-icon-item.js'), 'dist/elements/paper-item/paper-icon-item.js');
  assert.throws(() => library.module('@peipers/paper-item/no-existe.js'), /no-existe/);
  assert.throws(() => library.module('lodash'), /lodash/);
});

test('si usa lit', () => {
  assert.equal(library.packages.get('paper-button').lit, true);
  assert.equal(library.packages.get('iron-sort-compare').lit, false);
});

test('lo que necesita un paquete, y de qué módulos', () => {
  assert.deepEqual([...library.packages.get('paper-button').needs], [
    ['iron-behaviors', { modules: ['implicit-submit', 'iron-button-state'], types: false }],
    ['paper-ripple', { modules: ['paper-ripple'], types: false }],
    ['paper-styles', { modules: ['forced-colors', 'paper-material-styles'], types: false }],
  ]);
  // De `neon-animation`, `paper-autocomplete` solo usa un tipo.
  assert.equal(library.packages.get('paper-autocomplete').needs.get('neon-animation').types, true);
});

test('una prueba se encuentra por su nombre, también si lo compone', () => {
  assert.match(library.proof('paper-autocomplete en una fila: escribir, flechas, Intro y clic no tocan la lista'), /compat\/test\/compat\.test\.ts$/);
  assert.match(library.proof('botón al final de una fila: cabe, va centrado y no la selecciona'), /compat\.test\.ts$/);
  assert.match(library.proof('paper-autocomplete: envía su valor, también recién cambiado, y vuelve al inicial'), /forms\.test\.ts$/);
  assert.equal(library.proof('pastel al final de una fila: cabe, va centrado y no la selecciona'), undefined);
  assert.equal(library.proof('una prueba que no existe'), undefined);
});

test('las pruebas propias de cada paquete', () => {
  assert.ok(library.packages.get('paper-button').tests.names.length > 30);
  assert.equal(library.packages.get('paper-styles').tests.names.length, 0);
});

test('los eventos llevan lo que dice el código', () => {
  const change = library.api('paper-button').events.find(({ name }) => name === 'change');
  assert.deepEqual([change.type, change.bubbles, change.composed, change.cancelable, change.detail], ['Event', true, true, false, undefined]);
});

test('la hoja de estilos ya montada', async () => {
  assert.match(await library.sheet('paper-button'), /:host\(\[raised\]\)|:host\(\[disabled\]\)/);
});

test('la etiqueta que se llama como el paquete va la primera', () => {
  for (const name of ['paper-menu-button', 'paper-expansion-panel']) {
    assert.equal(library.packages.get(name).tags[0], name);
  }
});

test('un elemento sin estilos, como una animación, tiene la hoja vacía', async () => {
  assert.equal(await library.sheet('paper-menu-grow-height-animation'), '');
});

test('de quién es cada parte', () => {
  assert.equal(library.partOwner('paper-autocomplete', 'field'), 'paper-input');
  assert.equal(library.partOwner('paper-autocomplete', 'outline'), 'paper-input');
});

test('lo que exporta un paquete sin etiqueta: clases, funciones y estilos, con el módulo de cada uno', () => {
  const { classes, functions, styles, constants } = library.exports('paper-behaviors');
  assert.deepEqual(classes.map(({ name }) => name), ['PaperButtonBehavior', 'PaperCheckedElementBehavior', 'PaperInkyFocusBehavior', 'PaperRippleBehavior']);
  const [button] = classes;
  assert.equal(button.from, '@peipers/paper-behaviors/paper-button-behavior.js');
  assert.equal(button.base, 'PaperRippleBehavior');
  assert.ok(button.api.properties.some(({ name, attribute }) => name === 'noink' && attribute === 'noink'));
  assert.deepEqual(button.api.events.find(({ name }) => name === 'active-changed').bubbles, false);
  assert.deepEqual(functions.map(({ name }) => name), ['paperFieldRipple', 'pressFieldRipple']);
  assert.deepEqual(styles.map(({ name }) => name), ['paperFieldRippleStyles']);
  assert.equal(constants.length, 0);
});

test('de lo que exporta un paquete con etiqueta no se dice nada: su página habla de ella', () => {
  assert.equal(library.exports('paper-button'), undefined);
});

test('lo que se importa de un paquete compartido, por su nombre', () => {
  assert.equal(library.specifierOf('PaperButtonBehavior'), '@peipers/paper-behaviors/paper-button-behavior.js');
  assert.equal(library.specifierOf('sortItems'), '@peipers/iron-sort-compare');
});

test('un paquete compartido puede traer una etiqueta, y una clase corriente no hereda de nadie', () => {
  const { classes, functions } = library.exports('iron-overlay-behavior');
  const base = Object.fromEntries(classes.map((one) => [one.name, one.base]));
  assert.deepEqual(base, { IronOverlayBehavior: 'IronFitBehavior', IronOverlayManagerClass: undefined });
  const stop = functions.find(({ name }) => name === 'syncScrollerStop');
  assert.deepEqual(stop.parameters.map(({ name }) => name), ['scroller', 'surface', 'options']);
});
