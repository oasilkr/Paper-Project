import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { openLibrary } from '../library.mjs';
import { themeTable } from '../theme.mjs';

const root = fileURLToPath(new URL('../../..', import.meta.url));
const THEME = JSON.parse(readFileSync(`${root}documentation/theme.json`, 'utf8'));
let library;
before(async () => {
  library = await openLibrary(root);
});
after(() => library.close());

test('las variables del tema salen del código: su valor de reserva y quién las lee', () => {
  const theme = library.theme();
  assert.deepEqual(theme.get('--accent-color'), { value: '#ff4081', used: ['paper-badge', 'paper-date-picker', 'paper-fab', 'paper-toolbar'] });
  assert.equal(theme.get('--primary-background-color').value, '#fff');
  assert.equal(theme.get('--divider-color').value, 'rgba(0, 0, 0, 0.12)');
  assert.ok(theme.has('--shadow-elevation-2dp'));
  // Las de un componente, las internas y las que pone el propio código no son del tema.
  for (const one of ['--paper-button-ink-color', '--calculated-paper-slider-height', '--swatch-accent', '--i']) assert.equal(theme.has(one), false, one);
  assert.equal([...theme.keys()].some((one) => one.startsWith('--_')), false);
});

const fake = { theme: () => new Map([['--uno', { value: '#fff', used: ['x-uno'] }], ['--dos', { value: '0 1px 2px red', used: ['x-a', 'x-b', 'x-c', 'x-d'] }]]) };

test('la tabla de un grupo: con su muestra si es un color, y quién la lee', () => {
  const html = themeTable(fake, { Colores: { '--uno': 'El `fondo`' }, Sombras: { '--dos': 'Una sombra' } })('Colores');
  assert.match(html, /<code>--uno<\/code>/);
  assert.match(html, /<span class="sample" style="background: #fff"><\/span>/);
  assert.match(html, /El <code>fondo<\/code>/);
  assert.match(html, /<code>x-uno<\/code>/);
  assert.doesNotMatch(html, /--dos/);
  const shadows = themeTable(fake, { Colores: { '--uno': 'El fondo' }, Sombras: { '--dos': 'Una sombra' } })('Sombras');
  assert.doesNotMatch(shadows, /class="sample"/);
  assert.match(shadows, /4 paquetes/);
});

test('una variable sin explicar, una que ya no existe o un grupo que no está, no pasan', () => {
  assert.throws(() => themeTable(fake, { Colores: { '--uno': 'El fondo' } })('Colores'), /theme\.json: falta `--dos`/);
  assert.throws(() => themeTable(fake, { Colores: { '--uno': 'El fondo', '--dos': 'Otra', '--tres': 'Nada' } })('Colores'), /theme\.json: `--tres` no la lee nadie/);
  assert.throws(() => themeTable(fake, { Colores: { '--uno': 'El fondo', '--dos': 'Otra' } })('Letras'), /no hay ningún grupo «Letras»/);
});

test('theme.json explica todas las de la biblioteca', () => {
  for (const group of Object.keys(THEME)) assert.ok(themeTable(library, THEME)(group));
});
