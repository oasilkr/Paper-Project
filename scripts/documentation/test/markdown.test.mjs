import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inline, parse, slug } from '../markdown.mjs';

const blocks = (text) => parse(text).blocks.map(({ line, ...block }) => block);

test('la cabecera son pares nombre: valor', () => {
  const { meta, blocks: rest } = parse('---\ncategory: Acciones\nsimilar: paper-fab, paper-icon-button\n---\n\nHola.');
  assert.deepEqual(meta, { category: 'Acciones', similar: 'paper-fab, paper-icon-button' });
  assert.equal(rest[0].text, 'Hola.');
  assert.equal(rest[0].line, 6);
});

test('títulos con su ancla, sin acentos ni signos', () => {
  assert.deepEqual(blocks('## Cuándo usarlo (y cuándo no)'), [{ type: 'heading', level: 2, text: 'Cuándo usarlo (y cuándo no)', id: 'cuando-usarlo-y-cuando-no' }]);
  assert.equal(slug('`paper-button` y ñu'), 'paper-button-y-nu');
});

test('dos títulos iguales no comparten ancla', () => {
  assert.deepEqual(blocks('## Eventos\n\n## Eventos').map((one) => one.id), ['eventos', 'eventos-2']);
});

test('un párrafo puede ocupar varias líneas', () => {
  assert.deepEqual(blocks('Uno\ndos.\n\nTres.'), [
    { type: 'paragraph', text: 'Uno dos.' },
    { type: 'paragraph', text: 'Tres.' },
  ]);
});

test('listas: varias líneas por punto, numeradas y una dentro de otra', () => {
  assert.deepEqual(blocks('- a\n  sigue\n- b\n  - b1\n  - b2'), [
    { type: 'list', ordered: false, items: [{ text: 'a sigue' }, { text: 'b', list: { type: 'list', ordered: false, items: [{ text: 'b1' }, { text: 'b2' }] } }] },
  ]);
  assert.deepEqual(blocks('1. a\n2. b'), [{ type: 'list', ordered: true, items: [{ text: 'a' }, { text: 'b' }] }]);
});

test('tablas: una barra dentro de un código no parte la celda', () => {
  assert.deepEqual(blocks('| Tipo | Qué |\n| --- | --- |\n| `a \\| b` | uno |\n| `c` | |'), [{ type: 'table', head: ['Tipo', 'Qué'], rows: [['`a | b`', 'uno'], ['`c`', '']] }]);
  assert.throws(() => parse('| a | b |\n| --- | --- |\n| solo una |', 'x.md'), /x\.md:3.*2 celdas/);
});

test('un bloque de código guarda su lenguaje, sus opciones y el texto tal cual', () => {
  assert.deepEqual(blocks('```html demo scale=2\n<b>\n\n  x</b>\n```'), [{ type: 'code', lang: 'html', info: ['demo', 'scale=2'], code: '<b>\n\n  x</b>' }]);
  assert.deepEqual(blocks('````text\n```\n````')[0].code, '```');
  assert.throws(() => parse('hola\n\n```js\nx', 'x.md'), /x\.md:3.*sin cerrar/);
});

test('una cita es una nota', () => {
  assert.deepEqual(blocks('> **Ojo:** uno\n> dos'), [{ type: 'note', text: '**Ojo:** uno dos' }]);
});

test('un comentario suelto es una orden para el generador', () => {
  assert.deepEqual(blocks('<!-- css :host([raised]) -->'), [{ type: 'directive', name: 'css', value: ':host([raised])' }]);
});

test('no admite HTML suelto: se escaparía sin avisar', () => {
  assert.throws(() => parse('hola\n\n<div>x</div>', 'x.md'), /x\.md:3.*HTML/);
});

test('en línea: código, negrita, cursiva y enlaces', () => {
  assert.equal(inline('un `<b>` **fuerte** y *leve*'), 'un <code>&lt;b&gt;</code> <strong>fuerte</strong> y <em>leve</em>');
  assert.equal(inline('`**no**` a < b'), '<code>**no**</code> a &lt; b');
  assert.equal(inline('[la `demo`](../x.html#a)'), '<a href="../x.html#a">la <code>demo</code></a>');
});

test('en línea: un número no se separa de su unidad', () => {
  assert.equal(inline('Esquinas de 3 px y 200 ms, en 2 pasos.'), 'Esquinas de 3\u00a0px y 200\u00a0ms, en 2 pasos.');
  assert.equal(inline('`3 px`'), '<code class="long">3 px</code>');
});

test('en línea: quien llama decide los enlaces y los códigos', () => {
  const options = { link: (href) => href.replace(/\.md\b/, '.html'), code: (text) => (text === 'paper-fab' ? 'paper-fab.html' : undefined) };
  assert.equal(inline('[x](a.md#b) `paper-fab` `otro`', options), '<a href="a.html#b">x</a> <a href="paper-fab.html"><code>paper-fab</code></a> <code>otro</code>');
  // Un código dentro de un enlace no abre otro.
  assert.equal(inline('[`paper-fab`](a.md)', options), '<a href="a.html"><code>paper-fab</code></a>');
});

test('en línea: una dirección que no sea de página no pasa', () => {
  assert.throws(() => inline('[x](javascript:alert(1))'), /javascript/);
});

test('la prueba que respalda una frase se aparta del texto', () => {
  assert.deepEqual(blocks('- Cabe en una fila.\n  <!-- prueba: botón al final de una fila -->\n- Otra'), [
    { type: 'list', ordered: false, items: [{ text: 'Cabe en una fila.', proofs: ['botón al final de una fila'] }, { text: 'Otra' }] },
  ]);
  assert.deepEqual(blocks('Uno. <!-- prueba: a --> <!-- prueba: b -->'), [{ type: 'paragraph', text: 'Uno.', proofs: ['a', 'b'] }]);
});
