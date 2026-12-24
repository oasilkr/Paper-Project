import assert from 'node:assert/strict';
import { test } from 'node:test';
import { search } from '../../../documentation/site/search.mjs';

const INDEX = [
  { title: 'paper-autocomplete', text: 'Campo que sugiere opciones', url: 'a.html' },
  { title: 'paper-button', text: 'Botón plano o elevado', url: 'b.html' },
  { title: 'raised', text: 'Atributo de paper-button', url: 'b.html#api' },
  { title: 'iron-sort', text: 'Ordena datos o filas', url: 's.html' },
  { title: 'min-length', text: 'Atributo de paper-autocomplete', url: 'a.html#api' },
];
const titles = (query, limit) => search(INDEX, query, limit).map(({ title }) => title);

test('primero lo que se llama así; después, lo que empieza así, lo que lo lleva y lo que lo dice', () => {
  assert.deepEqual(titles('paper-button'), ['paper-button', 'raised']);
  assert.deepEqual(titles('paper'), ['paper-autocomplete', 'paper-button', 'raised', 'min-length']);
  assert.deepEqual(titles('button'), ['paper-button', 'raised']);
  assert.deepEqual(titles('length'), ['min-length']);
});

test('sin acentos ni mayúsculas, y con varias palabras en cualquier orden', () => {
  assert.deepEqual(titles('BOTON'), ['paper-button']);
  assert.deepEqual(titles('button raised'), ['raised']);
});

test('sin nada escrito, nada; y no más de los que se piden', () => {
  assert.deepEqual(titles('  '), []);
  assert.deepEqual(titles('paper', 2), ['paper-autocomplete', 'paper-button']);
  assert.deepEqual(titles('zzz'), []);
});
