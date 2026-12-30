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
  assert.deepEqual(theme.get('--accent-color'), { value: 'light-dark(#ff4081, #ff80ab)', values: ['light-dark(#ff4081, #ff80ab)'], used: ['paper-badge', 'paper-date-picker', 'paper-fab', 'paper-toolbar'] });
  assert.equal(theme.get('--primary-background-color').value, 'light-dark(#fff, #303030)');
  assert.equal(theme.get('--divider-color').value, 'light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.16))');
  assert.ok(theme.has('--shadow-elevation-2dp'));
  // Las de un componente, las internas y las que pone el propio código no son del tema.
  for (const one of ['--paper-button-ink-color', '--calculated-paper-slider-height', '--swatch-accent', '--i']) assert.equal(theme.has(one), false, one);
  assert.equal([...theme.keys()].some((one) => one.startsWith('--_')), false);
});

test('cada color del tema es el mismo en todos los componentes, en claro y en oscuro', () => {
  // Las barras son del color principal claro también en oscuro, y con ellas lo que llevan dentro.
  const BARS = { '--primary-color': ['#3f51b5', 'var(--paper-indigo-500, #3f51b5)'], '--paper-indigo-500': ['#3f51b5'], '--paper-grey-400': ['#bdbdbd'] };
  // El buscador lo pone sobre gris: más oscuro para que se lea. El selector de país le da nombre.
  const OWN = { '--secondary-text-color': ['light-dark(#6b6b6b, #bcbcbc)', 'var(--_paper-country-picker-muted)'] };
  const same = (one) => one.replace('white', '#fff');
  const loose = [...library.theme()].flatMap(([name, { values }]) => {
    const own = [...(BARS[name] ?? []), ...(OWN[name] ?? [])];
    const left = new Set(values.filter((one) => !own.includes(one)).map(same));
    return left.size > 1 ? [`${name}: ${[...left].join(' | ')}`] : [];
  });
  assert.deepEqual(loose, []);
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

test('un color con los dos temas: una muestra de cada uno, y cuál es el oscuro', () => {
  const both = { theme: () => new Map([['--uno', { value: 'light-dark(rgba(0, 0, 0, 0.12), #fff)', used: ['x-uno'] }]]) };
  const html = themeTable(both, { Colores: { '--uno': 'La línea' } })('Colores');
  assert.match(html, /style="background: rgba\(0, 0, 0, 0\.12\)"><\/span><code[^>]*>rgba\(0, 0, 0, 0\.12\)<\/code>/);
  assert.match(html, /en oscuro<\/span><span class="colored"><span class="sample" style="background: #fff"><\/span><code[^>]*>#fff<\/code>/);
  assert.doesNotMatch(html, /light-dark/);
});

test('una variable sin explicar, una que ya no existe o un grupo que no está, no pasan', () => {
  assert.throws(() => themeTable(fake, { Colores: { '--uno': 'El fondo' } })('Colores'), /theme\.json: falta `--dos`/);
  assert.throws(() => themeTable(fake, { Colores: { '--uno': 'El fondo', '--dos': 'Otra', '--tres': 'Nada' } })('Colores'), /theme\.json: `--tres` no la lee nadie/);
  assert.throws(() => themeTable(fake, { Colores: { '--uno': 'El fondo', '--dos': 'Otra' } })('Letras'), /no hay ningún grupo «Letras»/);
});

test('theme.json explica todas las de la biblioteca', () => {
  for (const group of Object.keys(THEME)) assert.ok(themeTable(library, THEME)(group));
});
