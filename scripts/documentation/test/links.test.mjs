import assert from 'node:assert/strict';
import { test } from 'node:test';
import { brokenLinks } from '../links.mjs';

const pages = new Map([
  ['d/a.html', '<h2 id="uno">Uno</h2><a href="#uno">1</a><a href="x/b.html#dos">2</a><a href="https://example.com/nada">3</a><a href="#">4</a>'],
  ['d/x/b.html', '<h2 id="dos">Dos</h2><a href="../a.html">1</a><script src="../s/s.js"></script><iron-ajax url="b.json"></iron-ajax>'],
]);
const exists = (path) => ['d/s/s.js', 'd/x/b.json', 'elements/e/demo/index.html'].includes(path);

test('sin nada roto, nada que decir', () => assert.deepEqual(brokenLinks(pages, exists), []));

test('una página, un ancla o un archivo que no están', () => {
  const broken = new Map(pages).set('d/c.html', '<a href="z.html">1</a><a href="a.html#tres">2</a><a href="#cuatro">3</a><img src="f.png"><iron-ajax url="no.json"></iron-ajax><a href="../elements/e/demo/index.html">bien</a>');
  assert.deepEqual(brokenLinks(broken, exists), ['d/c.html: `z.html` no existe', 'd/c.html: no hay ningún `#tres` en `a.html`', 'd/c.html: no hay ningún `#cuatro` en la página', 'd/c.html: `f.png` no existe', 'd/c.html: `no.json` no existe']);
});

test('los parámetros de una dirección no son parte del archivo', () => {
  const asked = new Map(pages).set('d/c.html', '<a href="?pedido=1">1</a><a href="a.html?b=2#uno">2</a><a href="z.html?b=2">3</a>');
  assert.deepEqual(brokenLinks(asked, exists), ['d/c.html: `z.html` no existe']);
});

test('una dirección con huecos por rellenar no se busca', () => {
  assert.deepEqual(brokenLinks(new Map([['d/a.html', '<iron-paginate src="pedidos/{page}.json"></iron-paginate>']]), exists), []);
});

test('lo que hay en el mapa de importación también tiene que estar', () => {
  const map = (url) => new Map([['d/a.html', `<script type="importmap">{"imports":{"lit/":"../n/lit/","x":"${url}"}}</script>`]]);
  assert.deepEqual(brokenLinks(map('./s/s.js'), exists), []);
  assert.deepEqual(brokenLinks(map('./s/no.js'), exists), ['d/a.html: `./s/no.js` no existe']);
});

test('el código que se lee no es un enlace', () => {
  assert.deepEqual(brokenLinks(new Map([['d/a.html', '<code>href=&quot;nada.html&quot;</code>']]), exists), []);
});
