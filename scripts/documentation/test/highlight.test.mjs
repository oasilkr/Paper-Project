import assert from 'node:assert/strict';
import { test } from 'node:test';
import { highlight } from '../highlight.mjs';

/** El texto que queda al quitar las marcas. */
const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
/** Lo que lleva una clase: `att` → ['raised', …]. */
const marked = (html, name) => [...html.matchAll(new RegExp(`<span class="c-${name}">([^<]*)</span>`, 'g'))].map(([, text]) => plain(text));

test('no cambia el texto, sea cual sea el lenguaje', () => {
  const samples = {
    html: '<!-- a --><paper-button raised id="b" title=\'x > y\'>Sí &amp; no</paper-button>\n<script type="module">\n  if (a < b && c > d) f(`<b>${x}</b>`); // fin\n</script>\n<style>a { color: #fff }</style>',
    css: '/* x */ :host([raised]) > a::part(b) { --x: 1px; color: var(--y, "a;b"); }\n@media (min-width: 600px) { b { margin: 0 } }',
    js: "import '@peipers/paper-button';\nconst r = /a\\/[/]b/g, t = `a ${b + `c`} d`; /* y */ x?.y ?? 1_000.5;",
    bash: 'npm install @peipers/paper-button # comentario',
    json: '{ "a": [1, true, null, "b\\"c"] }',
    text: 'a < b & c',
  };
  for (const [lang, code] of Object.entries(samples)) assert.equal(plain(highlight(code, lang)), code, lang);
});

test('escapa lo que el navegador tomaría por marcado', () => {
  for (const lang of ['html', 'css', 'js', 'bash', 'json', 'text']) {
    const html = highlight('<img onerror=x> & "y"', lang);
    assert.doesNotMatch(html, /<img/, lang);
    assert.match(html, /&lt;/, lang);
    assert.match(html, /&amp;/, lang);
  }
});

test('html: etiquetas, atributos, valores y comentarios', () => {
  const html = highlight('<!-- nota --><paper-button raised form="f">Ir</paper-button>', 'html');
  assert.deepEqual(marked(html, 'com'), ['<!-- nota -->']);
  assert.deepEqual(marked(html, 'tag'), ['paper-button', 'paper-button']);
  assert.deepEqual(marked(html, 'att'), ['raised', 'form']);
  assert.deepEqual(marked(html, 'str'), ['"f"']);
});

test('html: el script y el estilo de dentro llevan los suyos', () => {
  const html = highlight('<script type="module">const a = 1;</script><style>b { color: red }</style>', 'html');
  assert.deepEqual(marked(html, 'key'), ['const']);
  assert.deepEqual(marked(html, 'num'), ['1']);
  assert.deepEqual(marked(html, 'prop'), ['color']);
});

test('js: palabras, textos, números y comentarios; una expresión regular no abre un comentario', () => {
  const html = highlight("const a = 'x // y'; // z\nreturn /\\/\\*/.test(b) ? 2 : 'c';", 'js');
  assert.deepEqual(marked(html, 'key'), ['const', 'return']);
  assert.deepEqual(marked(html, 'com'), ['// z']);
  assert.deepEqual(marked(html, 'str'), ["'x // y'", '/\\/\\*/', "'c'"]);
  assert.deepEqual(marked(html, 'num'), ['2']);
});

test('css: selectores, propiedades, variables y números', () => {
  const html = highlight('paper-button { --paper-button-ink-color: red; margin: 0 4px; }', 'css');
  assert.deepEqual(marked(html, 'tag'), ['paper-button']);
  assert.deepEqual(marked(html, 'var'), ['--paper-button-ink-color']);
  assert.deepEqual(marked(html, 'prop'), ['margin']);
  assert.deepEqual(marked(html, 'num'), ['0', '4px']);
});

test('un lenguaje que no conoce no se da por bueno', () => {
  assert.throws(() => highlight('x', 'cobol'), /cobol/);
});
