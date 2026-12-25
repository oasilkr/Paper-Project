import assert from 'node:assert/strict';
import { test } from 'node:test';
import { edit } from '../../../documentation/site/source.mjs';

const SOURCE = '<paper-button raised>Aceptar</paper-button>';

test('poner y quitar un atributo booleano', () => {
  assert.equal(edit(SOURCE, 'paper-button', { noink: true }), '<paper-button raised noink>Aceptar</paper-button>');
  assert.equal(edit(SOURCE, 'paper-button', { raised: false }), '<paper-button>Aceptar</paper-button>');
  assert.equal(edit(SOURCE, 'paper-button', { raised: true }), SOURCE);
});

test('un atributo con valor; vacío, se quita', () => {
  const typed = edit(SOURCE, 'paper-button', { type: 'submit' });
  assert.equal(typed, '<paper-button raised type="submit">Aceptar</paper-button>');
  assert.equal(edit(typed, 'paper-button', { type: 'reset' }), '<paper-button raised type="reset">Aceptar</paper-button>');
  assert.equal(edit(typed, 'paper-button', { type: '' }), SOURCE);
  assert.equal(edit(SOURCE, 'paper-button', { label: 'dice "hola" & <b>' }), '<paper-button raised label="dice &quot;hola&quot; &amp; <b>">Aceptar</paper-button>');
});

test('una variable va en style, junto a lo que hubiera', () => {
  const inked = edit(SOURCE, 'paper-button', { '--ink': '#e91e63' });
  assert.equal(inked, '<paper-button raised style="--ink: #e91e63">Aceptar</paper-button>');
  assert.equal(edit(inked, 'paper-button', { '--otra': '1px' }), '<paper-button raised style="--ink: #e91e63; --otra: 1px">Aceptar</paper-button>');
  assert.equal(edit(inked, 'paper-button', { '--ink': '' }), SOURCE);
});

test('el texto de dentro', () => {
  assert.equal(edit(SOURCE, 'paper-button', { texto: 'Sí & no' }), '<paper-button raised>Sí &amp; no</paper-button>');
});

test('solo la primera etiqueta con ese nombre, y sin confundirla con otra que empiece igual', () => {
  const two = '<paper-item-body>a</paper-item-body>\n<paper-item>b</paper-item>\n<paper-item>c</paper-item>';
  assert.equal(edit(two, 'paper-item', { disabled: true }), '<paper-item-body>a</paper-item-body>\n<paper-item disabled>b</paper-item>\n<paper-item>c</paper-item>');
});

test('un > dentro de un valor no cierra la etiqueta', () => {
  assert.equal(edit('<x-a when="a > b">t</x-a>', 'x-a', { on: true }), '<x-a when="a > b" on>t</x-a>');
});

test('si no cabe en una línea, un atributo por línea', () => {
  const long = edit('  <x-a>t</x-a>', 'x-a', { uno: 'a'.repeat(40), dos: 'b'.repeat(40) });
  assert.equal(long, `  <x-a\n    uno="${'a'.repeat(40)}"\n    dos="${'b'.repeat(40)}"\n  >t</x-a>`);
  assert.equal(edit(long, 'x-a', { uno: '' }), `  <x-a dos="${'b'.repeat(40)}">t</x-a>`);
});

test('una etiqueta que no está es un error', () => {
  assert.throws(() => edit(SOURCE, 'paper-fab', { mini: true }), /paper-fab/);
});

test('con todo como estaba, el código queda como estaba escrito', () => {
  const source = `<paper-side-sheet for="filtrar" headline="Filtros" modal-below="840"
  style="--paper-side-sheet-width: 260px">
</paper-side-sheet>`;
  assert.equal(edit(source, 'paper-side-sheet', { headline: 'Filtros', '--paper-side-sheet-width': '260px', modal: false }), source);
  assert.notEqual(edit(source, 'paper-side-sheet', { headline: 'Otra cosa' }), source);
});
