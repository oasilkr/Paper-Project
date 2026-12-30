import assert from 'node:assert/strict';
import { test } from 'node:test';
import { anatomyPage, shell } from '../shell.mjs';

const known = { 'paper-button': 'dist/elements/paper-button/paper-button.js', 'iron-icons/social-icons.js': 'dist/elements/iron-icons/social-icons.js' };
const library = {
  version: '1.3.0',
  specifier: (tag) => `@peipers/${tag}`,
  module: (one) => known[one.replace('@peipers/', '')] ?? `dist/elements/${one.split('/')[1]}/${one.split('/')[1]}.js`,
};
const nav = [
  { items: [{ title: 'Inicio', path: 'dist/documentation/index.html' }] },
  { title: 'paper', items: [{ title: 'paper-button', path: 'dist/documentation/components/paper/paper-button.html' }, { title: 'paper-fab', path: 'dist/documentation/components/paper/paper-fab.html' }] },
];
const page = {
  title: 'paper-button',
  description: 'Un `botón` "con" ganas & <más>.',
  path: 'dist/documentation/components/paper/paper-button.html',
  body: '<h1>paper-button</h1><paper-button raised>Uno</paper-button>',
  index: [{ id: 'ejemplos', title: 'Ejemplos', children: [{ id: 'con-otro', title: 'Con otro' }] }, { id: 'api', title: 'API', children: [] }],
};
const html = shell(page, { library, nav });
const map = (text) => JSON.parse(/<script type="importmap">([\s\S]*?)<\/script>/.exec(text)[1]).imports;

test('el título y la descripción, sin marcas', () => {
  assert.match(html, /<title>paper-button · Paper<\/title>/);
  assert.match(shell({ ...page, title: 'Paper' }, { library, nav }), /<title>Paper<\/title>/);
  assert.match(html, /<meta name="description" content="Un botón &quot;con&quot; ganas &amp; &lt;más&gt;\." \/>/);
  assert.match(html, /^<!doctype html>\n<html lang="es">/);
});

test('todo con rutas relativas: vale donde se sirva', () => {
  assert.doesNotMatch(html, /(?:href|src)="\//);
  assert.match(html, /<link rel="stylesheet" href="\.\.\/\.\.\/site\/site\.css" \/>/);
  assert.match(html, /<paper-item role="link" href="\.\.\/\.\.\/index\.html">Inicio<\/paper-item>/);
});

test('el mapa de importación lleva lo que usa la página, y lit', () => {
  const imports = map(html);
  assert.equal(imports['@peipers/paper-button'], '../../../elements/paper-button/paper-button.js');
  assert.equal(imports.lit, '../../../../node_modules/lit/index.js');
  assert.equal(imports['@peipers/paper-fab'], undefined);
  assert.match(html, /import '@peipers\/paper-button';/);
});

test('el menú enseña todos los grupos, con su nombre, y marca la página', () => {
  assert.match(html, /<div class="group" role="group" aria-labelledby="grupo-1">\n<p id="grupo-1">paper<\/p>/);
  assert.doesNotMatch(html, /paper-expansion-panel/);
  assert.match(html, /<paper-item role="link" href="paper-button\.html" aria-current="page">paper-button<\/paper-item>/);
  assert.match(html, /<paper-item role="link" href="paper-fab\.html">paper-fab<\/paper-item>/);
});

test('la página anterior y la siguiente, en el orden del menú', () => {
  assert.match(html, /<nav class="around"[^>]*>[\s\S]*href="\.\.\/\.\.\/index\.html"[\s\S]*Inicio[\s\S]*href="paper-fab\.html"[\s\S]*paper-fab/);
  const last = shell({ ...page, path: 'dist/documentation/components/paper/paper-fab.html' }, { library, nav });
  assert.doesNotMatch(/<nav class="around"[\s\S]*?<\/nav>/.exec(last)[0], /Siguiente/);
});

test('el índice de la página', () => {
  const aside = /<nav class="index"[\s\S]*?<\/nav>/.exec(html)[0];
  assert.match(aside, /<paper-item role="link" href="#ejemplos">Ejemplos<\/paper-item>/);
  assert.match(aside, /<paper-item role="link" href="#con-otro" class="child">Con otro<\/paper-item>/);
  assert.doesNotMatch(shell({ ...page, index: [] }, { library, nav }), /class="index"/);
});

test('en una pantalla estrecha el índice es un menú de la cabecera, solo con las secciones', () => {
  assert.match(html, /<paper-icon-button class="toc" id="indice" icon="toc" aria-label="En esta página"><\/paper-icon-button>/);
  const menu = /<paper-menu for="indice"[\s\S]*?<\/paper-menu>/.exec(html)[0];
  assert.match(menu, /<paper-item href="#ejemplos">Ejemplos<\/paper-item>/);
  assert.doesNotMatch(menu, /con-otro/);
  // Fuera de la cabecera, que se mueve al desplazar la página.
  assert.ok(html.indexOf('<paper-menu for="indice"') > html.indexOf('</app-drawer-layout>'));
  assert.doesNotMatch(shell({ ...page, index: [] }, { library, nav }), /indice/);
});

test('el buscador dice qué busca, y qué pasa si no hay nada', () => {
  assert.match(html, /<paper-search class="find" placeholder="Buscar" aria-label="Buscar en la documentación" no-filter fullscreen-below="0" data-index="\.\.\/\.\.\/search\.json" data-root="\.\.\/\.\.">\s*<div slot="empty">[^<]+<\/div>\s*<\/paper-search>/);
});

test('todo está en una zona con nombre, para quien salta de una a otra', () => {
  assert.match(html, /<app-drawer slot="drawer">\n<nav aria-label="Páginas">\n<app-toolbar class="brand">[\s\S]*?<\/app-toolbar>\n<div class="pages">\n<p class="version">Versión <a href="[^"]*changes\.html">[^<]+<\/a><\/p>/);
  assert.match(html, /<app-header slot="header" role="banner" fixed>/);
});

test('se puede saltar al contenido', () => {
  assert.match(html, /<body>\s*<a class="skip" href="#contenido">Ir al contenido<\/a>/);
  assert.match(html, /<main id="contenido" tabindex="-1">/);
});

test('la anatomía: el componente, lo que señala cada número y nada del marco', () => {
  const drawn = anatomyPage({ path: page.path.replace('.html', '.anatomy.html'), title: 'Anatomía de paper-button', markup: '<paper-button icon="social:share">Uno</paper-button>', setup: 'await listo;', pins: [{ target: ':host', side: 'abajo' }] }, { library });
  assert.equal(map(drawn)['@peipers/iron-icons/social-icons.js'], '../../../elements/iron-icons/social-icons.js');
  assert.match(drawn, /<div class="subject" inert>\n<paper-button icon="social:share">Uno<\/paper-button>\n<\/div>/);
  assert.match(drawn, /<script type="application\/json" id="pins">\[\{"target":":host","side":"abajo"\}\]<\/script>/);
  // El dibujo la llama cuando el componente está listo, y espera a que acabe.
  assert.match(drawn, /<script>\nwindow\.prepare = async \(\) => \{\nawait listo;\n\};\n<\/script>/);
  assert.match(drawn, /<div class="subject" inert>/);
  assert.doesNotMatch(drawn, /app-drawer/);
});

test('un componente pequeño se dibuja ampliado, con su cuadrícula', () => {
  const draw = (scale) => anatomyPage({ path: page.path, title: 'Anatomía', markup: '<paper-button>Uno</paper-button>', pins: [], scale }, { library });
  assert.match(draw(3), /<div class="sheet" style="--scale: 3">/);
  assert.match(draw(), /<div class="sheet">/);
});
