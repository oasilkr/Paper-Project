// Escribe la documentación en `dist/documentation`, después de compilar:
//   node scripts/documentation/build.mjs
// Lee `documentation/`: las páginas de cada paquete (`components/<familia>/<paquete>.md`,
// con sus datos al lado), las de texto (`index.md`, `changes.md`, `getting-started/`,
// `foundations/`, `guides/`, `project/`) y lo que corre en el navegador (`site/`).
// Si algo falla lo dice todo y no escribe nada.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, posix, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readChanges } from './changes.mjs';
import { inventoryPage, inventoryRows } from './inventory.mjs';
import { FAMILIES, openLibrary } from './library.mjs';
import { brokenLinks } from './links.mjs';
import { parse } from './markdown.mjs';
import { componentPage, OUT, pagePath, textPage } from './page.mjs';
import { anatomyPage, shell } from './shell.mjs';
import { fitsWith, templateTable } from './template.mjs';
import { themeTable } from './theme.mjs';

/** Las carpetas de texto: su grupo en el menú y el orden de sus páginas; las demás, detrás. */
const GUIDES = [
  { folder: 'getting-started', title: 'Primeros pasos', order: ['introduction', 'installation', 'usage', 'theming'] },
  { folder: 'foundations', title: 'Fundamentos', order: ['typography', 'colors', 'elevation', 'motion', 'design-tokens', 'visual-guide'] },
  { folder: 'guides', title: 'Guías', order: ['architecture', 'shadow-dom', 'accessibility', 'styling', 'frameworks', 'browsers', 'contributing'] },
];
const PROJECT = { folder: 'project', title: 'Proyecto', order: ['specification', 'audit', 'architecture', 'template', 'access'] };

/** Todo lo que hay en una carpeta, con su ruta desde ella. */
const walk = (folder, from = folder) => (existsSync(folder) ? readdirSync(folder).flatMap((name) => (statSync(join(folder, name)).isDirectory() ? walk(join(folder, name), from) : [relative(from, join(folder, name)).replaceAll('\\', '/')])) : []);
const rank = (list, one) => (list.includes(one) ? list.indexOf(one) : list.length);

/** Las páginas y lo que las acompaña, sin escribir nada: `files`, cada uno por su ruta, y `problems`. */
export async function compose({ library, source, exists }) {
  const files = new Map();
  const problems = [];
  const read = (path) => readFileSync(join(source, path), 'utf8');
  /** Lo que da `make`, o nada si falla: sus problemas se dicen con los demás. */
  const attempt = async (make) => {
    try {
      return await make();
    } catch (error) {
      problems.push(...error.message.split('\n'));
      return undefined;
    }
  };

  // Por el nombre, sin la extensión: el punto va detrás del guion.
  const plain = (path) => path.replace(/\.md$/, '');
  const written = walk(join(source, 'components')).sort((a, b) => (plain(a) < plain(b) ? -1 : 1));
  const pages = new Map();
  for (const path of written) {
    if (!path.endsWith('.md')) {
      files.set(`${OUT}/components/${path}`, readFileSync(join(source, 'components', path)));
      continue;
    }
    const name = basename(path, '.md');
    const about = library.packages.get(name);
    if (!about) problems.push(`components/${path}: no hay ningún paquete «${name}»`);
    else if (dirname(path) !== about.family) problems.push(`components/${path}: «${name}» es de la familia ${about.family}`);
    else pages.set(name, pagePath(about));
  }

  const changes = existsSync(join(source, 'changes.md')) ? await attempt(() => readChanges(parse(read('changes.md'), 'changes.md'), { owner: (name) => (library.packages.has(name) ? name : library.elements.get(name)?.package), file: 'changes.md' })) : undefined;
  const sources = new Map();
  for (const [name] of pages) {
    const file = `components/${library.packages.get(name).family}/${name}.md`;
    const parsed = await attempt(() => parse(read(file), file));
    if (parsed) sources.set(name, { file, parsed });
  }
  /** Quién dice que encaja con cada uno. */
  const fits = new Map();
  for (const [name, { parsed }] of sources) for (const other of fitsWith(parsed)) fits.set(other, [...(fits.get(other) ?? []), name]);
  // En Paper faltan las pruebas de conjunto: que existan se comprueba aquí, antes de copiar.
  const components = [];
  for (const [name, { file, parsed }] of sources) {
    const page = await attempt(() => componentPage(parsed, name, { library, fits: fits.get(name), changes: changes ?? new Map(), pages, ...(library.here !== false && { proof: library.proof }), file }));
    if (page) components.push(page);
  }
  const text = (file) => attempt(() => textPage(parse(read(file), file), { path: `${OUT}/${file.replace(/\.md$/, '.html')}`, library, pages, file, directives: { plantilla: templateTable, tema: (group) => themeTable(library, JSON.parse(read('theme.json')))(group) } }));
  const home = await text('index.md');
  const log = existsSync(join(source, 'changes.md')) ? await text('changes.md') : undefined;
  /** Las páginas de una carpeta, como un grupo del menú. */
  const chapter = async ({ folder, title, order }) => {
    const names = walk(join(source, folder)).filter((one) => one.endsWith('.md')).map(plain);
    names.sort((a, b) => rank(order, a) - rank(order, b) || (a < b ? -1 : 1));
    const written = [];
    for (const name of names) written.push(await text(`${folder}/${name}.md`));
    return { title, pages: written.filter(Boolean) };
  };
  const guides = [];
  for (const one of GUIDES) guides.push(await chapter(one));
  const project = await chapter(PROJECT);

  const rows = inventoryRows(library, pages);
  const inventory = inventoryPage(rows, library);
  files.set(posix.join(posix.dirname(inventory.path), 'inventory.json'), JSON.stringify(rows));

  /* ---------- el marco ---------- */

  const entry = (page, title = page.title) => ({ title, path: page.path });
  const grouped = ({ title, pages: inside }) => ({ title, items: inside.map((page) => entry(page)) });
  const families = [...new Set(components.map(({ name }) => library.packages.get(name).family))].sort((a, b) => rank(FAMILIES, a) - rank(FAMILIES, b));
  const nav = [
    { items: [...(home ? [entry(home, 'Inicio')] : []), entry(inventory), ...(log ? [entry(log)] : [])] },
    ...guides.map(grouped),
    ...families.map((family) => ({ title: `${family} ${['neon', 'xenon'].includes(family) ? 'animations' : 'elements'}`, items: components.filter(({ name }) => library.packages.get(name).family === family).map((page) => entry(page)) })),
    grouped(project),
  ].filter(({ items }) => items.length);
  const all = [home, inventory, log, ...guides.flatMap((one) => one.pages), ...components, ...project.pages].filter(Boolean);
  const html = new Map();
  for (const page of all) {
    const framed = await attempt(() => shell(page, { library, nav }));
    if (framed) html.set(page.path, framed);
    const { anatomy } = page;
    const drawn = anatomy && (await attempt(() => anatomyPage({ ...anatomy, path: anatomy.url }, { library })));
    if (drawn) html.set(anatomy.url, drawn);
  }
  for (const [path, one] of html) files.set(path, one);

  /* ---------- lo que corre en el navegador ---------- */

  const site = walk(join(source, 'site'));
  for (const path of site) {
    const own = path.endsWith('.mjs');
    // Los módulos salen como `.js`, juntos: su tipo lo conoce cualquier servidor.
    files.set(`${OUT}/site/${path.replace(/\.mjs$/, '.js')}`, own ? read(`site/${path}`).replace(/(\bfrom\s+')[^']*?([\w-]+)\.mjs'/g, "$1./$2.js'") : readFileSync(join(source, 'site', path)));
  }
  if (site.length) files.set(`${OUT}/site/highlight.js`, readFileSync(new URL('./highlight.mjs', import.meta.url), 'utf8'));
  const url = (path) => posix.relative(OUT, path);
  files.set(`${OUT}/search.json`, JSON.stringify(all.flatMap(({ path, entries = [] }) => entries.map(({ title, text: said, hash }) => ({ title, text: said.replace(/`|\*\*/g, ''), url: url(path) + hash })))));
  files.set(`${OUT}/checks.json`, JSON.stringify(all.map(({ path, checks = [], anatomy }) => ({ path: url(path), checks, ...(anatomy && { anatomy: url(anatomy.url) }) }))));

  // Una página que no ha salido ya dice por qué: no es, además, un enlace roto.
  const planned = new Set(pages.values());
  problems.push(...brokenLinks(html, (path) => files.has(path) || planned.has(path) || exists(path)));
  return { files, problems, pages: html.size };
}

if (import.meta.main) {
  const root = fileURLToPath(new URL('../..', import.meta.url));
  const library = await openLibrary(root);
  const { files, problems, pages } = await compose({ library, source: join(root, 'documentation'), exists: (path) => existsSync(join(root, path)) });
  library.close();
  if (problems.length) {
    console.error(problems.join('\n'));
    console.error(`\nNo se ha escrito nada: ${problems.length} ${problems.length === 1 ? 'problema' : 'problemas'}.`);
    process.exit(1);
  }
  rmSync(join(root, OUT), { recursive: true, force: true });
  for (const [path, content] of files) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  console.log(`Documentación: ${pages} páginas en ${OUT}`);
}
