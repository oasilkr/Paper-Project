import assert from 'node:assert/strict';
import { test } from 'node:test';
import { render, table } from '../blocks.mjs';
import { parse } from '../markdown.mjs';

const html = (source, options) => render(parse(source).blocks, options);

test('párrafos, con sus códigos y enlaces', () => {
  assert.equal(html('Es un `<paper-button>` **elevado**.'), '<p>Es un <code>&lt;paper-button&gt;</code> <strong>elevado</strong>.</p>');
  assert.equal(html('Ver [la guía](guia.md).', { link: (href) => href.replace('.md', '.html') }), '<p>Ver <a href="guia.html">la guía</a>.</p>');
});

test('un nombre con página propia enlaza con ella', () => {
  assert.equal(html('Como `paper-fab`.', { code: (name) => (name === 'paper-fab' ? 'paper-fab.html' : undefined) }), '<p>Como <a href="paper-fab.html"><code>paper-fab</code></a>.</p>');
});

test('los títulos llevan su ancla y un enlace a ella', () => {
  assert.equal(html('### Con forma'), '<h3 id="con-forma">Con forma <a class="anchor" href="#con-forma" aria-label="Enlace a «Con forma»">#</a></h3>');
});

test('listas, una dentro de otra', () => {
  assert.equal(html('- uno\n  - dentro\n- dos'), '<ul>\n<li>uno\n<ul>\n<li>dentro</li>\n</ul></li>\n<li>dos</li>\n</ul>');
  assert.equal(html('1. uno\n2. dos'), '<ol>\n<li>uno</li>\n<li>dos</li>\n</ol>');
});

test('las tablas son de paper-table, con nombre para el lector de pantalla', () => {
  const table = html('| Estado | Qué lo activa |\n| --- | --- |\n| Elevado | `raised` |', { label: 'Estados' });
  assert.equal(
    table,
    '<paper-card class="table"><paper-table aria-label="Estados">\n<paper-column label="Estado"></paper-column><paper-column label="Qué lo activa" width="minmax(200px, 1fr)"></paper-column>\n<paper-row><paper-cell>Elevado</paper-cell><paper-cell><code>raised</code></paper-cell></paper-row>\n</paper-table></paper-card>',
  );
});

const widths = (source) => [...html(source, { label: 'l' }).matchAll(/<paper-column label="[^"]*"(?: width="([^"]*)")?>/g)].map(([, width]) => width);

test('las columnas con textos largos se reparten el sitio; las cortas miden lo suyo', () => {
  const long = 'Un texto de los que ocupan más de una línea en una columna.';
  assert.deepEqual(widths(`| A | B |\n| --- | --- |\n| ${long} | ${long} |`), ['minmax(200px, 1fr)', 'minmax(200px, 1fr)']);
  // El que lleva el doble de texto, el doble de sitio; nunca más de tres veces.
  assert.deepEqual(widths(`| A | B | C |\n| --- | --- | --- |\n| corto | ${long} | ${long} ${long} |`), [undefined, 'minmax(200px, 1fr)', 'minmax(200px, 2fr)']);
  assert.deepEqual(widths(`| A | B |\n| --- | --- |\n| ${long} | ${`${long} `.repeat(9)}|`), ['minmax(200px, 1fr)', 'minmax(200px, 3fr)']);
  assert.deepEqual(widths('| A | B |\n| --- | --- |\n| corto | corto |'), [undefined, 'minmax(200px, 1fr)']);
});

test('con muchas columnas largas, cada una parte de lo que la deja caber en la página', () => {
  const long = 'Un texto de los que ocupan más de una línea en una columna.';
  // 832 px, menos los de la corta (5 letras y 32 px de aire), entre cuatro.
  assert.deepEqual(widths(`| A | B | C | D | E |\n| --- | --- | --- | --- | --- |\n| corto | ${long} | ${long} | ${long} | ${long} |`), [undefined, ...Array(4).fill('minmax(191px, 1fr)')]);
  assert.deepEqual(widths(`| A | B | C | D | E | F | G |\n| --- | --- | --- | --- | --- | --- | --- |\n|${` ${long} |`.repeat(7)}`), Array(7).fill('minmax(144px, 1fr)'));
});

test('una columna no es más estrecha que un nombre que no se parte, salvo que sea larguísimo', () => {
  assert.deepEqual(widths('| A | B |\n| --- | --- |\n| x | `Partial<AutocompleteLabels> o ninguno de ellos` |'), [undefined, 'minmax(232px, 1fr)']);
  assert.deepEqual(widths(`| A | B |\n| --- | --- |\n| x | \`${'A'.repeat(60)}\` |`), [undefined, 'minmax(240px, 1fr)']);
  // Uno de 32 letras no se parte: no hay tope que valga.
  assert.deepEqual(widths(`| A | B |\n| --- | --- |\n| x | \`--${'a'.repeat(30)}\` |`), [undefined, 'minmax(269px, 1fr)']);
});

test('lo que va en su propio renglón no hace larga una columna', () => {
  const cell = 'visibleOptions<span class="flags">solo propiedad, solo lectura</span>';
  assert.match(table(['Nombre', 'Qué es'], [[cell, 'Las opciones que deja ver lo que se haya escrito en el campo.']], 'l'), /<paper-column label="Nombre"><\/paper-column><paper-column label="Qué es" width="minmax\(200px, 1fr\)">/);
});

test('un código largo se puede partir, y uno con espacios, por ellos; un nombre, no', () => {
  assert.equal(html('`corto`'), '<p><code>corto</code></p>');
  assert.equal(html('`paper-button`'), '<p><code>paper-button</code></p>');
  assert.equal(html('`{ value: string }`'), '<p><code class="long">{ value: string }</code></p>');
  assert.equal(html('`0 2px 2px 0 rgba(0, 0, 0, 0.14), 0 1px`'), '<p><code class="long">0 2px 2px 0 rgba(0, 0, 0, 0.14), 0 1px</code></p>');
});

test('el rótulo de una columna no rompe el atributo', () => {
  assert.match(html('| "a" & <b> |\n| --- |\n| x |', { label: 'l' }), /label="&quot;a&quot; &amp; &lt;b&gt;"/);
});

test('una prueba citada se dice debajo de lo que respalda', () => {
  assert.equal(html('- Cabe en una fila. <!-- prueba: uno en una fila -->'), '<ul>\n<li>Cabe en una fila.<span class="proof">Lo comprueba «uno en una fila»</span></li>\n</ul>');
});

test('código con colores y su botón de copiar', () => {
  assert.equal(
    html('```bash\nnpm install\n```'),
    '<div class="code"><pre><code class="bash"><span class="c-key">npm</span> install</code></pre><paper-icon-button class="copy" icon="content-copy" aria-label="Copiar el código"></paper-icon-button></div>',
  );
});

test('una nota', () => {
  assert.equal(html('> Ojo con esto.'), '<div class="note"><iron-icon icon="info-outline" aria-hidden="true"></iron-icon><p>Ojo con esto.</p></div>');
});

test('lo que tiene un significado propio lo pinta quien llama', () => {
  assert.equal(html('```html demo\n<b></b>\n```\n\n<!-- css :host -->', { special: ({ type, info, name }) => (type === 'code' && info[0] === 'demo' ? 'DEMO' : name === 'css' ? 'CSS' : undefined) }), 'DEMO\nCSS');
  assert.throws(() => html('<!-- cosa rara -->', { file: 'x.md' }), /x\.md:1: .*«cosa»/);
  assert.throws(() => html('```html demo\n<b></b>\n```', { file: 'x.md' }), /x\.md:1: .*«demo»/);
});
