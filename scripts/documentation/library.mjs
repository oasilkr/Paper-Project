// Lo que hay en la biblioteca, leído del código y de lo compilado: paquetes, API
// de cada etiqueta, qué necesita cada uno, sus pruebas y su CSS. Vale en las dos
// carpetas: aquí (`elements/<nombre>/`) y en Paper (`<familia>-elements/<nombre>/`).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { openSources } from './events.mjs';

export const SCOPE = '@peipers';
/** Las familias de nombres del tema: los de Polymer. Las demás variables son de un componente. */
const SHARED = /^--(?:(?:primary|secondary|accent|error|divider|disabled|dark|text)-|google-|shadow-elevation-|paper-(?:indigo|grey)-\d)/;
export const FAMILIES = ['paper', 'iron', 'neon', 'xenon', 'app', 'font'];

const folders = (path) => readdirSync(path, { withFileTypes: true }).filter((one) => one.isDirectory()).map((one) => one.name);
const posix = (path) => path.replaceAll('\\', '/');
const byName = (a, b) => (a < b ? -1 : 1);

export async function openLibrary(root) {
  const here = existsSync(join(root, 'elements'));
  const compiled = here ? join(root, 'dist/elements') : join(root, 'dist');
  const version = here ? readFileSync(join(root, 'elements/VERSION'), 'utf8').trim() : JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
  const about = JSON.parse(readFileSync(join(root, 'documentation/packages.json'), 'utf8'));
  const catalog = JSON.parse(readFileSync(join(compiled, 'custom-elements.json'), 'utf8'));
  const sources = openSources(join(root, here ? 'elements/tsconfig.json' : 'tsconfig.json'));

  const located = (family, name) => join(root, here ? 'elements' : `${family}-elements`, name);
  const found = FAMILIES.flatMap((family) => {
    const parent = join(root, here ? 'elements' : `${family}-elements`);
    return existsSync(parent) ? folders(parent).filter((name) => name.startsWith(`${family}-`)) : [];
  });
  const missing = [...found.filter((name) => !about[name]), ...Object.keys(about).filter((name) => !found.includes(name))];
  if (missing.length) throw new Error(`documentation/packages.json no coincide con las carpetas: ${missing.join(', ')}`);

  /* ---------- las etiquetas ---------- */

  const elements = new Map();
  /** Lo que se exporta sin etiqueta: clases base, mixins, funciones, estilos. */
  const shared = [];
  for (const { path, declarations } of catalog.modules) {
    for (const declaration of declarations) {
      const one = { declaration, module: join(root, path), package: basename(dirname(path)) };
      if (declaration.tagName) elements.set(declaration.tagName, { tag: declaration.tagName, ...one });
      else shared.push(one);
    }
  }
  /** El archivo de TypeScript de un módulo compilado. */
  const source = (module) => join(root, here ? 'elements' : '', relative(compiled, join(root, module)).replace(/\.js$/, '.ts'));

  /* ---------- las pruebas ---------- */

  const NAMED = /\btest\(\s*(?:'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)"|`((?:\\.|[^`\\])*)`)/g;
  const testFiles = new Map();
  for (const parent of here ? [join(root, 'elements')] : FAMILIES.map((family) => join(root, `${family}-elements`)).filter(existsSync)) {
    for (const name of folders(parent)) {
      const folder = join(parent, name, 'test');
      if (!existsSync(folder)) continue;
      const files = readdirSync(folder).filter((file) => file.endsWith('.test.ts'));
      testFiles.set(
        name,
        files.map((file) => {
          const text = readFileSync(join(folder, file), 'utf8');
          const names = [...text.matchAll(NAMED)].map(([, one, two, composed]) => ({ name: (one ?? two ?? composed).replace(/\\(['"`\\])/g, '$1'), composed: composed !== undefined && composed.includes('${') }));
          return { file: join(folder, file), text, names };
        }),
      );
    }
  }
  /** El archivo de la prueba con ese nombre. Si lo compone (`${nombre}: …`), lo que falta tiene que estar escrito en él. */
  function proof(name) {
    for (const { file, text, names } of [...testFiles.values()].flat()) {
      for (const one of names) {
        if (!one.composed) {
          if (one.name === name) return file;
          continue;
        }
        const parts = one.name.split(/\$\{(?:[^{}]|\{[^{}]*\})*\}/).map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        const values = new RegExp(`^${parts.join('(.+)')}$`).exec(name)?.slice(1);
        if (values?.every((value) => new RegExp(`['"\`]${value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['"\`]`).test(text))) return file;
      }
    }
    return undefined;
  }

  /* ---------- los paquetes ---------- */

  const composition = readFileSync(join(located('iron', 'iron-behaviors'), 'composition.ts'), 'utf8');
  const invisible = new Set(/const INVISIBLES =\s*((?:'[^']*'[\s+]*)+);/.exec(composition)?.[1].match(/[a-z][\w-]+/g));
  if (!invisible.has('iron-ajax')) throw new Error('No encuentro la lista de piezas sin dibujo en composition.ts');

  /** Lo que importa de otros paquetes: de qué módulos, y si solo son tipos. */
  function needs(name, files) {
    const all = new Map();
    for (const text of files) {
      for (const [, words, other, module] of text.matchAll(/^(?:import|export)\s+(type\s)?[^;]*?'\.\.\/([a-z][\w-]*)\/([\w-]+)\.js'/gm)) {
        if (other === name) continue;
        if (!all.has(other)) all.set(other, { modules: new Set(), types: true });
        all.get(other).modules.add(module);
        if (!words) all.get(other).types = false;
      }
    }
    return new Map([...all].sort(([a], [b]) => byName(a, b)).map(([other, { modules, types }]) => [other, { modules: [...modules].sort(byName), types }]));
  }

  const packages = new Map();
  for (const name of [...found].sort(byName)) {
    const [family] = name.split('-');
    const folder = located(family, name);
    const modules = readdirSync(folder).filter((file) => file.endsWith('.ts')).map((file) => file.slice(0, -3)).sort(byName);
    const texts = modules.map((module) => readFileSync(join(folder, `${module}.ts`), 'utf8').replaceAll(/'\.\.\/\.\.\/[a-z]+-elements\//g, "'../"));
    const tags = [...elements.values()].filter((one) => one.package === name).map(({ tag }) => tag);
    // La que da nombre al paquete, la primera: es de la que se habla si no se dice otra.
    tags.sort((a, b) => Number(b === name) - Number(a === name));
    const own = tags.filter((tag) => !tag.endsWith('-animation'));
    const kind = family === 'neon' || family === 'xenon' ? 'motion' : !tags.length ? 'shared' : invisible.has(name) || own.every((tag) => invisible.has(tag)) ? 'data' : 'visual';
    const files = testFiles.get(name) ?? [];
    packages.set(name, {
      name,
      family,
      folder,
      modules,
      main: modules.includes(name) ? name : undefined,
      tags,
      kind,
      lit: texts.some((text) => /\bfrom 'lit[/']/.test(text)),
      needs: needs(name, texts),
      demo: existsSync(join(folder, 'demo/index.html')),
      tests: { page: existsSync(join(folder, 'test/index.html')), files: files.map(({ file }) => file), names: files.flatMap(({ names }) => names.map((one) => one.name)) },
      ...about[name],
    });
  }

  /** Lo que se escribe en `import` para tener esa etiqueta. */
  function specifier(tag) {
    const element = elements.get(tag);
    if (!element) throw new Error(`No hay ninguna etiqueta \`${tag}\``);
    return imported(element);
  }
  function imported({ module: path, package: name }) {
    const module = basename(path, '.js');
    return `${SCOPE}/${name}${module === name ? '' : `/${module}.js`}`;
  }

  /** La carpeta de un paquete, desde la raíz del repositorio. */
  const folder = (name) => posix(relative(root, packages.get(name).folder));

  /** El archivo compilado de lo que se importa (`@peipers/…`), desde la raíz del repositorio. */
  function module(wanted) {
    const [, name, file] = new RegExp(`^${SCOPE}/([\\w-]+)(?:/([\\w-]+)\\.js)?$`).exec(wanted) ?? [];
    const about = packages.get(name);
    const own = file ?? (about?.modules.includes(name) ? name : about?.modules[0]);
    if (!about?.modules.includes(own)) throw new Error(`No hay nada que se importe como \`${wanted}\``);
    return posix(join(relative(root, compiled), here ? '' : `${about.family}-elements`, name, `${own}.js`));
  }

  /* ---------- la API de una etiqueta ---------- */

  /** El archivo de la clase y los de aquellas que hereda, hasta donde llega el catálogo. */
  function line(tag) {
    return reach(elements.get(tag));
  }
  function reach({ module: from }) {
    const files = [];
    const visit = (module) => {
      if (!module || files.includes(source(module))) return;
      files.push(source(module));
      const declaration = [...elements.values(), ...shared].find((one) => one.module === join(root, module) && one.declaration.members)?.declaration;
      visit(declaration?.superclass?.module);
      for (const mixin of declaration?.mixins ?? []) visit(mixin.module);
    };
    visit(posix(relative(root, from)));
    return files;
  }

  /** El elemento que lleva una parte: `<paper-input part="field">`, o el que la exporta. */
  function partOwner(tag, part) {
    const attributes = '(?:"[^"]*"|\'[^\']*\'|\\$\\{(?:[^{}]|\\{[^{}]*\\})*\\}|[^>"\'$])*?';
    for (const file of line(tag)) {
      const text = readFileSync(file, 'utf8');
      const own = new RegExp(`<([a-z][\\w-]*)\\s${attributes}\\bpart="[^"]*(?<![\\w-])${part}(?![\\w-])[^"]*"`).exec(text);
      if (own) return own[1];
      const given = new RegExp(`<([a-z][\\w-]*)\\s${attributes}\\bexportparts="[^"]*(?<![\\w-])${part}(?![\\w-])[^"]*"`).exec(text);
      if (given) return given[1];
    }
    return undefined;
  }

  function api(tag) {
    const element = elements.get(tag);
    if (!element) throw new Error(`No hay ninguna etiqueta \`${tag}\``);
    return described(element);
  }
  const signature = ({ parameters = [], return: result }) => ({ parameters: parameters.map((one) => ({ name: one.name, type: one.type.text, optional: Boolean(one.optional) })), returns: result?.type.text ?? 'void' });
  function described(element) {
    const { declaration, tag } = element;
    const members = declaration.members ?? [];
    const events = (declaration.events ?? []).map((one) => {
      const seen = sources.event(one.name, [...(one.inheritedFrom ? [source(one.inheritedFrom.module)] : []), ...reach(element)]);
      return { name: one.name, description: one.description, type: seen?.type ?? one.type.text, bubbles: seen?.bubbles, composed: seen?.composed, cancelable: seen?.cancelable, detail: seen?.detail };
    });
    return {
      properties: members.filter(({ kind }) => kind === 'field').map(({ name, privacy, attribute, type, default: value, reflects, readonly, description }) => ({ name, ...(privacy && { reserved: true }), attribute, type: declaration.attributes?.find((one) => one.name === attribute)?.type.text ?? type.text, default: value, reflects: Boolean(reflects), readonly: Boolean(readonly), description })),
      methods: members.filter(({ kind }) => kind === 'method').map((one) => ({ name: one.name, ...(one.privacy && { reserved: true }), ...signature(one), description: one.description })),
      events,
      slots: (declaration.slots ?? []).map(({ name, description }) => ({ name, description })),
      parts: (declaration.cssParts ?? []).map(({ name, description }) => ({ name, owner: tag && partOwner(tag, name), description })),
      variables: (declaration.cssProperties ?? []).map(({ name, default: value, description }) => ({ name, default: value, description })),
    };
  }

  /** Lo que exporta un paquete compartido. `from`: lo que se escribe para importarlo; `base`: de quién hereda. */
  function exports(name) {
    if (packages.get(name).kind !== 'shared') return undefined;
    const own = shared.filter((one) => one.package === name).sort((a, b) => byName(a.module, b.module));
    const all = (kinds, more) => own.filter(({ declaration }) => kinds(declaration)).map((one) => ({ name: one.declaration.name, from: imported(one), description: one.declaration.description, ...more(one) }));
    const styles = ({ kind, type }) => kind === 'variable' && type.text === 'CSSResult';
    return {
      classes: all(({ kind }) => kind === 'class' || kind === 'mixin', (one) => ({ mixin: one.declaration.kind === 'mixin', summary: one.declaration.summary, base: one.declaration.superclass?.name, api: described(one) })),
      functions: all(({ kind }) => kind === 'function', ({ declaration }) => signature(declaration)),
      styles: all(styles, ({ declaration }) => ({ variables: (declaration.cssProperties ?? []).map((one) => one.name) })),
      constants: all((one) => one.kind === 'variable' && !styles(one), ({ declaration }) => ({ type: declaration.type.text })),
    };
  }

  /** Lo que se escribe en `import` para tener algo de un paquete sin etiqueta. */
  function specifierOf(wanted) {
    const one = shared.find(({ declaration }) => declaration.name === wanted);
    return one && imported(one);
  }

  /** El CSS de una etiqueta, ya montado, tal como lo aplica el navegador. */
  async function sheet(tag) {
    await import(pathToFileURL(elements.get(tag).module).href);
    return (customElements.get(tag).elementStyles ?? []).map((one) => one.cssText).join('\n');
  }

  /**
   * Las variables del tema: las que leen los componentes sin ser de ninguno. Por su
   * nombre, el valor que tienen si la página no las pone (y todos los distintos, en `values`)
   * y los paquetes que las leen.
   */
  function theme() {
    const seen = new Map();
    for (const { name, folder: from, modules } of packages.values()) {
      for (const module of modules) {
        const text = readFileSync(join(from, `${module}.ts`), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        for (const { 0: whole, 1: one, index } of text.matchAll(/var\(\s*(--[a-z][\w-]*)\s*,/g)) {
          if (!SHARED.test(one)) continue;
          let depth = 1;
          let end = index + whole.length;
          while (depth) depth += { '(': 1, ')': -1 }[text[end++]] ?? 0;
          const value = text.slice(index + whole.length, end - 1).replace(/\s+/g, ' ').trim();
          if (!seen.has(one)) seen.set(one, { values: [], used: new Set() });
          seen.get(one).values.push(value);
          seen.get(one).used.add(name);
        }
      }
    }
    /** El que más se repite. */
    const usual = (values) => [...Map.groupBy(values, (one) => one).values()].sort((a, b) => b.length - a.length)[0][0];
    return new Map([...seen].sort(([a], [b]) => byName(a, b)).map(([one, { values, used }]) => [one, { value: usual(values), values: [...new Set(values)], used: [...used].sort(byName) }]));
  }

  return { root, here, compiled, version, packages, elements, specifier, specifierOf, folder, module, api, exports, sheet, theme, proof, partOwner, source, close: () => sources.close() };
}
