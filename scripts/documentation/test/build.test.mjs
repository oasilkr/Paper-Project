import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { compose } from '../build.mjs';
import { API, library, PAGE } from './fake.mjs';

const made = [];
after(() => made.forEach((folder) => rmSync(folder, { recursive: true })));
/** Una carpeta `documentation/` con esos archivos. */
function source(files) {
  const folder = mkdtempSync(join(tmpdir(), 'paper-doc-'));
  made.push(folder);
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(folder, path)), { recursive: true });
    writeFileSync(join(folder, path), text);
  }
  return folder;
}
const HOME = '# Paper\n\nPiezas de interfaz.\n\nVer `x-uno` y [los cambios](changes.md).\n';
const CHANGES = '# Cambios\n\nPor versión.\n\n## 1.2.0\n\n23 de diciembre de 2026.\n\n- `x-uno`: sin borde.\n';
const FILES = { 'index.md': HOME, 'changes.md': CHANGES, 'components/x/x-uno.md': PAGE, 'components/x/datos.json': '[1]', 'site/site.css': 'body {}', 'site/site.mjs': "import { edit } from './source.mjs';\nimport { highlight } from '../../scripts/documentation/highlight.mjs';\n", 'site/source.mjs': 'export const edit = 1;\n', 'site/anatomy.css': '', 'site/anatomy.mjs': '' };
// Las etiquetas del marco también existen.
const whole = { ...library, specifier: (tag) => `@peipers/${tag}`, module: (one) => `dist/elements/${one.split('/')[1]}/${one.split('/')[1]}.js`, proof: () => 'x.test.ts' };
const run = (files = FILES, given = whole) => compose({ library: given, source: source(files), exists: () => true });
const text = (files, path) => String(files.get(`dist/documentation/${path}`) ?? assert.fail(`no está ${path}`));

test('cada página en su sitio, con su marco, y las que pone el generador', async () => {
  const { files, problems } = await run();
  assert.deepEqual(problems, []);
  assert.deepEqual([...files.keys()].map((one) => one.replace('dist/documentation/', '')).sort(), ['changes.html', 'checks.json', 'components/index.html', 'components/inventory.json', 'components/x/datos.json', 'components/x/x-uno.anatomy.html', 'components/x/x-uno.html', 'index.html', 'search.json', 'site/anatomy.css', 'site/anatomy.js', 'site/highlight.js', 'site/site.css', 'site/site.js', 'site/source.js']);
  assert.match(text(files, 'index.html'), /<a href="components\/x\/x-uno\.html"><code>x-uno<\/code><\/a> y <a href="changes\.html">/);
  assert.match(text(files, 'components/x/x-uno.html'), /<strong>1\.2\.0<\/strong>, 23 de diciembre de 2026\. Sin borde\./);
});

test('los módulos del sitio se importan con su nombre de salida', async () => {
  const { files } = await run();
  assert.equal(text(files, 'site/site.js'), "import { edit } from './source.js';\nimport { highlight } from './highlight.js';\n");
});

test('el menú: lo suelto y las familias que tienen páginas', async () => {
  const menu = /<div class="pages">[\s\S]*?<\/nav>/.exec(text((await run()).files, 'components/x/x-uno.html'))[0];
  assert.deepEqual([...menu.matchAll(/<paper-item[^>]*>([^<]*)</g)].map(([, one]) => one), ['Inicio', 'Componentes', 'Cambios', 'x-uno']);
  assert.match(menu, /<p id="grupo-1">x elements<\/p>/);
  const project = await run({ ...FILES, 'project/audit.md': '# Auditoría\n\nLo que hay.\n' });
  assert.match(text(project.files, 'index.html'), />Proyecto<\/p>\s*<paper-item role="link" href="project\/audit\.html">Auditoría</);
});

test('las guías: cada carpeta es un grupo del menú, delante de los componentes y en su orden', async () => {
  const { files, problems } = await run({
    ...FILES,
    'guides/browsers.md': '# Navegadores\n\nDónde funciona.\n\n## Versiones\n\nLas de hoy.\n',
    'guides/otra.md': '# Otra\n\nSin orden propio.\n',
    'guides/architecture.md': '# Arquitectura\n\nCómo está hecho.\n',
    'getting-started/usage.md': '# Uso\n\nVea [los navegadores](../guides/browsers.md#versiones).\n',
    'getting-started/introduction.md': '# Introducción\n\nQué es `x-uno`.\n',
    'foundations/colors.md': '# Colores\n\nLos comunes.\n',
    'project/audit.md': '# Auditoría\n\nLo que hay.\n',
  });
  assert.deepEqual(problems, []);
  const page = text(files, 'guides/browsers.html');
  const menu = /<div class="pages">[\s\S]*?<\/nav>/.exec(page)[0];
  assert.deepEqual([...menu.matchAll(/<p id="grupo-[^>]*>([^<]*)</g)].map(([, one]) => one), ['Primeros pasos', 'Fundamentos', 'Guías', 'x elements', 'Proyecto']);
  assert.deepEqual([...menu.matchAll(/<paper-item[^>]*>([^<]*)</g)].map(([, one]) => one), ['Inicio', 'Componentes', 'Cambios', 'Introducción', 'Uso', 'Colores', 'Arquitectura', 'Navegadores', 'Otra', 'x-uno', 'Auditoría']);
  assert.match(text(files, 'getting-started/usage.html'), /<a href="\.\.\/guides\/browsers\.html#versiones">/);
  assert.match(text(files, 'getting-started/introduction.html'), /<a href="\.\.\/components\/x\/x-uno\.html"><code>x-uno<\/code><\/a>/);
  assert.ok(JSON.parse(text(files, 'search.json')).some(({ url }) => url === 'guides/browsers.html#versiones'));
  assert.ok(JSON.parse(text(files, 'checks.json')).some(({ path }) => path === 'foundations/colors.html'));
});

test('el menú: un nombre que continúa a otro va detrás de él', async () => {
  const packages = new Map([...whole.packages, ['x-uno-mas', { ...whole.packages.get('x-uno'), name: 'x-uno-mas' }]]);
  const { files, problems } = await run({ ...FILES, 'components/x/x-uno-mas.md': PAGE.replace("import '@peipers/x-uno'", "import '@peipers/x-uno-mas'") }, { ...whole, packages });
  assert.deepEqual(problems, []);
  const menu = /<div class="pages">[\s\S]*?<\/nav>/.exec(text(files, 'index.html'))[0];
  assert.deepEqual([...menu.matchAll(/>(x-[^<]*)</g)].map(([, one]) => one), ['x-uno', 'x-uno-mas']);
});

test('el menú llama a cada familia por su nombre entero', async () => {
  const { files } = await run();
  assert.match(text(files, 'index.html'), /<p id="grupo-1">x elements<\/p>/);
  const packages = new Map([...whole.packages].map(([name, about]) => [name, { ...about, family: 'neon' }]));
  const { 'components/x/x-uno.md': page, ...rest } = FILES;
  const neon = await run({ ...rest, 'components/neon/x-uno.md': page }, { ...whole, packages });
  assert.match(text(neon.files, 'index.html'), /<p id="grupo-1">neon animations<\/p>/);
});

test('«Encaja con» va en los dos sentidos: quien nombra a otro sale también en su página', async () => {
  const packages = new Map([...whole.packages, ['x-uno-mas', { ...whole.packages.get('x-uno'), name: 'x-uno-mas' }]]);
  const more = PAGE.replace("import '@peipers/x-uno'", "import '@peipers/x-uno-mas'").replace('- En una fila.', '- `x-uno` y `x-dos` en una fila.');
  const { files, problems } = await run({ ...FILES, 'components/x/x-uno-mas.md': more }, { ...whole, packages });
  assert.deepEqual(problems, []);
  const fits = (name) => /<section aria-labelledby="encaja-con">[\s\S]*?<\/section>/.exec(text(files, `components/x/${name}.html`))[0];
  assert.match(fits('x-uno'), /<\/ul>\n<p>Probado también desde la página del otro: <a href="x-uno-mas\.html#encaja-con"><code>x-uno-mas<\/code><\/a>\.<\/p>/);
  assert.doesNotMatch(fits('x-uno-mas'), /Probado también/);
  const colon = await run({ ...FILES, 'components/x/x-uno-mas.md': more.replace('- `x-uno` y `x-dos` en una fila.', '- Dentro de `x-uno`: con `x-tres`.') }, { ...whole, packages });
  assert.match(text(colon.files, 'components/x/x-uno.html'), /Probado también/);
  // Si los dos se nombran, no se repite.
  const both = await run({ ...FILES, 'components/x/x-uno.md': PAGE.replace('- En una fila.', '- `x-uno-mas`: a su lado.'), 'components/x/x-uno-mas.md': more }, { ...whole, packages });
  assert.doesNotMatch(text(both.files, 'components/x/x-uno.html'), /Probado también/);
});

test('el inventario: todos los paquetes, con lo que les falta', async () => {
  const { files } = await run();
  const rows = JSON.parse(text(files, 'components/inventory.json'));
  assert.deepEqual(rows.map(({ name }) => name), ['x-uno', 'x-dos']);
  assert.deepEqual(rows[0], { name: 'x-uno', family: 'x', kind: 'Visual', category: 'Acciones', origin: 'Polymer', description: 'Uno', tags: 1, names: 'x-uno', needs: 1, tests: 2, described: 100, page: 'x/x-uno.html', status: 'Documentado' });
  assert.equal(rows[1].status, 'Pendiente');
  assert.equal('page' in rows[1], false);
  const half = { ...whole, api: () => ({ ...API, slots: [], parts: [], variables: [], methods: [], events: [], properties: [API.properties[0], { ...API.properties[1], description: undefined }] }) };
  const partial = JSON.parse(text((await compose({ library: half, source: source({ 'index.md': HOME.replace('`x-uno`', 'nada'), 'changes.md': CHANGES }), exists: () => true })).files, 'components/inventory.json'));
  assert.equal(partial[0].described, 50);
});

test('el buscador y las comprobaciones, con la dirección de cada página', async () => {
  const { files } = await run();
  const index = JSON.parse(text(files, 'search.json'));
  assert.deepEqual(index[0], { title: 'Paper', text: 'Piezas de interfaz.', url: 'index.html' });
  assert.ok(index.some(({ title, url }) => title === 'raised' && url === 'components/x/x-uno.html#atributos-y-propiedades'));
  const checks = JSON.parse(text(files, 'checks.json'));
  assert.deepEqual(checks.find(({ path }) => path === 'components/x/x-uno.html').checks.map(({ type }) => type), ['example', 'structure']);
  assert.deepEqual(checks.find(({ path }) => path === 'components/x/x-uno.html').anatomy, 'components/x/x-uno.anatomy.html');
});

test('todos los problemas a la vez, cada uno con su sitio', async () => {
  const { problems } = await run({ ...FILES, 'index.md': HOME.replace('changes.md', 'nada.md'), 'components/x/x-uno.md': PAGE.replace('## Limitaciones\n\nNo es un enlace.\n', '') });
  assert.deepEqual(problems, ['components/x/x-uno.md: falta la sección «Limitaciones»']);
  // Una página que no sale no da, además, sus enlaces por rotos.
  const alone = await compose({ library: whole, source: source({ ...FILES, 'components/x/x-uno.md': PAGE.replace('## Limitaciones\n\nNo es un enlace.\n', '') }), exists: (path) => !path.endsWith('x-uno.html') });
  assert.deepEqual(alone.problems, ['components/x/x-uno.md: falta la sección «Limitaciones»']);
  const links = await compose({ library: whole, source: source({ ...FILES, 'index.md': HOME.replace('changes.md', 'nada.md') }), exists: (path) => !path.endsWith('nada.html') });
  assert.deepEqual(links.problems, ['dist/documentation/index.html: `nada.html` no existe']);
});

test('una página de un paquete que no existe, o en otra familia, no pasa', async () => {
  const { problems } = await run({ ...FILES, 'components/x/x-tres.md': PAGE, 'components/y/x-dos.md': PAGE });
  assert.deepEqual(problems, ['components/x/x-tres.md: no hay ningún paquete «x-tres»', 'components/y/x-dos.md: «x-dos» es de la familia x']);
});

test('en Paper no están las pruebas de conjunto: allí no se exige la que se cita', async () => {
  const none = { ...whole, proof: () => undefined };
  assert.match((await run(FILES, { ...none, here: true })).problems.join(), /no hay ninguna prueba que se llame/);
  assert.deepEqual((await run(FILES, { ...none, here: false })).problems, []);
});
