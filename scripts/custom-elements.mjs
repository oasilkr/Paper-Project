// Escribe `custom-elements.json` en la carpeta compilada: qué elementos hay y sus
// atributos, propiedades, métodos, eventos, ranuras, partes y variables CSS; y las clases
// base, los mixins, las funciones y los estilos que se exportan. Lo leen los
// editores y otras herramientas (formato de webcomponents/custom-elements-manifest).
//   node scripts/custom-elements.mjs [tsconfig.json]          después de compilar
//   node scripts/custom-elements.mjs [tsconfig.json] --check  y falla si algo no está documentado
//                                                             o se documenta algo que no existe
// (Lo que el código lleva en una variable, `<slot name=${name}>`, no puede echarlo en falta.)
//
// Los atributos salen de los elementos ya compilados; los tipos, de TypeScript; y lo demás,
// de los comentarios de cada clase, de la cabecera de su archivo y de lo que hereda:
//   Eventos: `uno` (cuándo) y `otro`.   Partes: `a`, `b` (qué es).   Variables: `--x` (20px).
//   - `atributo`: qué hace.   @slot nombre - Qué lleva.
//   Evento interno: `x` (los que se cruzan nuestras piezas, no salen en el archivo; también partes y ranuras).
// También vale nombrarlos en una frase: «emite `chip-remove`», «`slot="avatar"`, una imagen».
// «Los de `otro-elemento`» y «las de `otro-elemento`» traen los suyos.
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const checking = args.includes('--check');
// Es una ayuda para los editores: si algo falla, no corta la compilación ni la instalación.
process.on('uncaughtException', (error) => {
  console.error(checking ? error : `custom-elements.json: no se ha podido escribir (${error.message})`);
  process.exit(checking ? 1 : 0);
});
// Aquí y no arriba: otra versión de TypeScript puede no tenerlos.
const { API, SignatureKind, SymbolFlags, TypeFormatFlags } = await import('typescript/sync');
const is = await import('typescript/ast/is');
const api = new API({ cwd: root });
const config = resolve(root, args.find((one) => !one.startsWith('--')) ?? 'tsconfig.json');
const { program, checker } = api.createSnapshot({ openProjects: [config] }).getProjects()[0];
const { rootDir, outDir } = program.getCompilerOptions();

const posix = (path) => path.replaceAll('\\', '/');
const inside = (file) => posix(relative(rootDir, file.fileName));
const compiled = (file) => join(outDir, relative(rootDir, file.fileName)).replace(/\.ts$/, '.js');
const moduleOf = (file) => posix(relative(root, compiled(file)));
const files = program
  .getSourceFileNames()
  .filter((name) => name.endsWith('.ts') && !name.endsWith('.d.ts') && !relative(rootDir, name).startsWith('..'))
  .filter((name) => !/(^|\/)(node_modules|dist|packages|test|demo|test-support)\//.test(posix(relative(rootDir, name))))
  .map((name) => program.getSourceFile(name));

/* ---------- lo que hay en el código ---------- */

const words = (text) => text.split(/[\s,]+/).filter((one) => /^[a-z][\w-]*$/.test(one));
/** Lo que un archivo tiene: eventos que lanza, partes, ranuras y variables que lee (las `-own-` se las pone él). */
const code = new Map(
  files.map((file) => {
    const text = file.text.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
    const constant = (name) => new RegExp(`const ${name} = '([\\w-]+)'`).exec([file, ...files].map((one) => one.text).join('\n'))?.[1] ?? '';
    const events = new Map();
    for (const [, target, made, first] of text.matchAll(/(?:([\w.?!]+)\.dispatchEvent\(\s*)?\b(new (?:Custom)?Event(?:<[^(]*>)?|_?(?:notify|fire|emit|announce))\(\s*(?:this,\s*)?([^,(){}]*)/g)) {
      // Lo que lanza sobre otro elemento no es suyo.
      if (target && !/^(?:this|window|document|(?:this\.)?_?host)[?!]*$/.test(target)) continue;
      const kind = made === 'new Event' ? 'Event' : 'CustomEvent';
      for (const [, name] of first.matchAll(/'([\w-]+)'/g)) events.set(name, kind);
      if (/^[A-Z_]{3,}$/.test(first.trim())) events.set(constant(first.trim()), kind);
    }
    const parts = new Set();
    for (const [, value] of text.matchAll(/\bpart="([^"]*)"/g)) for (const one of words(value.replace(/\$\{[^}]*\}[\w-]*/g, ' '))) parts.add(one);
    for (const [, value] of text.matchAll(/(?:setAttribute\('part', |\bpart\.add\()'([\w -]+)'/g)) for (const one of words(value)) parts.add(one);
    for (const [, name] of text.matchAll(/\bpart=\$\{([A-Z_]+)\}/g)) parts.add(constant(name));
    for (const [, value] of text.matchAll(/\spart=\$\{([^}]*'[^}]*)\}/g)) for (const [, one] of value.matchAll(/'([\w -]+)'/g)) for (const name of words(one)) parts.add(name);
    for (const [, value] of text.matchAll(/\bexportparts="([^"]*)"/g)) for (const one of value.split(',')) parts.add(one.split(':').at(-1).trim());
    const slots = new Set([...text.matchAll(/<slot\b[^>]*?\sname="([\w-]+)"/g)].map(([, name]) => name));
    for (const [, name] of text.matchAll(/<slot\b[^>]*?\sname=\$\{([A-Z_]+)\}/g)) slots.add(constant(name));
    for (const [, name] of text.matchAll(/_slotTemplate\('([\w-]+)'\)/g)) slots.add(name);
    if (/<slot(?![^>]*\sname=)[\s>]/.test(text)) slots.add('');
    // Los que compone: con un final fijo (`${name}-changed`) o con el nombre en una variable (`new CustomEvent(type)`).
    const ends = (found) => found.flatMap(([, value]) => [...value.matchAll(/\$\{[^}]*\}((?:-[a-z]+)+)/g)].map(([, end]) => end));
    const made = {
      events: { ends: ends([['', text]]).concat(text.includes('changedEvent(') ? '-changed' : []), free: /new (?:Custom)?Event\(\s*[a-z]\w*\b(?!')/.test(text) },
      parts: { ends: ends([...text.matchAll(/\bpart="([^"]*)"/g)]), free: /\bpart=(?:"[^"]*)?\$\{/.test(text) },
      slots: { ends: [], free: /<slot\b[^>]*?\sname=\$\{/.test(text) },
      variables: { ends: [], free: false },
    };
    return [file, { text, made, events, parts, slots, variables: new Set([...text.matchAll(/var\(\s*(--[a-z][\w-]*)/g)].map(([, name]) => name).filter((name) => !name.includes('-own-'))) }];
  }),
);
/** ¿Está ese nombre en el código como lo que se dice que es? Si va en una variable, al menos escrito entre comillas. */
const there = (sources, kind, name) => {
  const all = sources.map((file) => code.get(file));
  return (
    all.some((one) => one[kind].has(name) || one.made[kind].ends.some((end) => name.endsWith(end))) ||
    (all.some((one) => one.made[kind].free) && all.some((one) => one.text.includes(`'${name}'`)))
  );
};
/** Lo dice quien lo lanza; si no está entre los suyos, cualquiera que lance uno con ese nombre. */
const eventType = (name, sources) => [...sources, ...files].map((file) => code.get(file).events.get(name)).find(Boolean) ?? 'CustomEvent';

/* ---------- clases, mixins y sus comentarios ---------- */

const unstar = (text) => text.replace(/^[ \t]*\*(?: |$)/gm, '').trim();
/** El comentario que va justo delante. */
function comment(node, file) {
  const lead = file.text.slice(node.pos, node.getStart(file));
  const start = lead.lastIndexOf('/**');
  return start < 0 ? '' : unstar(lead.slice(start + 3, lead.indexOf('*/', start)));
}
/** La cabecera del archivo, sin los párrafos de procedencia. */
const header = (file) =>
  unstar(/^\s*\/\*\*([\s\S]*?)\*\//.exec(file.text)?.[1] ?? '')
    .split(/\n\s*\n/)
    .filter((one) => !/Copyright|tomad[oa]s? de `?@/.test(one))
    .join('\n\n');

/** Clases y mixins por su nombre: en Paper no se repiten. */
const declared = new Map();
for (const file of files) {
  for (const node of file.statements) {
    if (!(is.isClassDeclaration(node) || is.isFunctionDeclaration(node)) || !node.name) continue;
    // Un mixin es la clase que devuelve.
    const body = is.isClassDeclaration(node) ? node : node.body?.statements.find((inner) => is.isClassDeclaration(inner));
    const scope = [...(node.body?.statements ?? []), ...file.statements].filter((one) => is.isVariableStatement(one));
    if (body) declared.set(node.name.text, { name: node.name.text, mixin: body !== node, node: body, file, scope, doc: comment(node, file) });
  }
}

/** Lo que dice de un miembro la interfaz que la clase cumple: en una mezcla, el comentario va allí. */
function promised({ node, file }, name) {
  const contracts = node.heritageClauses?.flatMap((clause) => [...clause.types]).map(({ typeName }) => typeName?.text) ?? [];
  for (const contract of file.statements.filter((one) => is.isInterfaceDeclaration(one) && contracts.includes(one.name.text))) {
    const member = [...contract.members].find((one) => one.name?.getText(file) === name);
    if (member) return comment(member, file);
  }
  return '';
}

/** La clase y lo que hereda, de más cerca a más lejos: mixins y clases base. */
function lineage(one, seen = []) {
  if (!one || seen.includes(one)) return seen;
  seen.push(one);
  let base = one.node.heritageClauses?.flatMap((clause) => [...clause.types])[0]?.expression;
  // `const Base = Mixin(LitElement)`, en el mismo archivo o en el propio mixin.
  const constant = base && is.isIdentifier(base) && !declared.has(base.text) && one.scope.flatMap((node) => [...node.declarationList.declarations]).find((node) => node.name.text === base.text);
  if (constant?.initializer) base = constant.initializer;
  while (base && is.isAsExpression(base)) base = base.expression;
  for (; base && is.isCallExpression(base); base = base.arguments[0]) lineage(declared.get(base.expression.text), seen);
  return base && is.isIdentifier(base) ? lineage(declared.get(base.text), seen) : seen;
}

/** Los ayudantes que la clase crea pasándose a sí misma (`new IronControlState(this)`): lanzan eventos en su nombre. */
function helpers(parents) {
  const line = [...parents];
  for (const { file, node } of line) for (const [, name] of file.text.slice(node.pos, node.end).matchAll(/\bnew (\w+)\(this\b/g)) lineage(declared.get(name), line);
  return line.slice(parents.length);
}

/* ---------- leer un comentario ---------- */

const KINDS = {
  internal: /(?:eventos?|partes?|ranuras?) intern[oa]s?/,
  events: /eventos?|avisos/,
  parts: /partes?/,
  variables: /variables?|estilo|propiedades css/,
  slots: /slots|huecos|ranuras/,
  attributes: /atributos?(?: propios)?|propiedad(?:es)?(?: de solo lectura)?|(?:de )?solo lectura/,
  other: /métodos?|teclado|clases|añadidos? propios?/,
};
const HEAD = new RegExp(`(?:^|[.;]\\s+)(${Object.values(KINDS).map(({ source }) => source).join('|')})(?=[\\s:(])`, 'gi');
const kindOf = (word) => Object.keys(KINDS).find((kind) => new RegExp(`^(?:${KINDS[kind].source})$`, 'i').test(word));
const NAME = /^[a-zA-Z][\w-]*$/;
const valid = { internal: NAME, events: NAME, parts: NAME, slots: NAME, attributes: NAME, variables: /^--[\w-]+$/ };

/** `--a-{b,c}` son `--a-b` y `--a-c`. */
function expand(name) {
  const found = /^(.*?)\{([^}]+)\}(.*)$/.exec(name);
  return found ? found[2].split(',').flatMap((one) => expand(found[1] + one + found[3])) : [name];
}

/** Las frases de un párrafo. El punto de un paréntesis o de un `código` no las parte. */
function sentences(text) {
  const kept = [];
  const keep = (found) => `\uE000${kept.push(found) - 1}\uE001`;
  let flat = text.replace(/`[^`]*`/g, keep);
  for (let before; before !== flat; ) flat = (before = flat).replace(/\([^()]*\)/g, keep);
  return flat.split(/(?<=\.)\s+(?=[A-ZÁÉÍÓÚÑ«¿¡*\uE000])/).map((one) => {
    while (one.includes('\uE000')) one = one.replace(/\uE000(\d+)\uE001/g, (_, i) => kept[i]);
    return one;
  });
}

/** Una frase en trozos: `código` y lo que va entre medias, con su profundidad de paréntesis. */
function pieces(text) {
  let depth = 0;
  return text.split(/(`[^`]*`|[()])/).filter(Boolean).map((raw) => {
    if (raw === '(') depth++;
    const piece = { raw, depth, word: raw[0] === '`' ? raw.slice(1, -1) : '' };
    if (raw === ')') depth--;
    return piece;
  });
}

const tidy = (text) =>
  text
    .replace(/\s+/g, ' ')
    .replace(/^[\s,;:./]+|[\s,;:/]+$/g, '')
    .replace(/(?:^|[\s,;.]+)(?:y|e|o|además)$/i, '')
    .replace(/^\(([^()]*)\)\.?$/, '$1')
    .trim();

/** Los nombres de una lista («`a` (esto), `b` y `c` (lo otro)»), con lo que se dice de cada uno. */
function listed(clause, kind) {
  const found = [];
  const refs = [];
  let intro = '';
  let before = '';
  let referring = false;
  // Tras un nombre solo hay otro después de una coma o una «y»; «al pasar de `x`» sigue hablando del primero.
  let gap = '';
  let inList = true;
  for (const { raw, depth, word } of pieces(clause)) {
    if (word && !depth) {
      if (found.length && !/^[\s,;/]*(?:(?:y|e|o|u|además|también)\s+)?$/.test(gap)) inList = /[,;.]\s*(?:(?:y|e|o|u|además|también)\s+)?$|\s[ye]\s+$/.test(gap);
      gap = '';
    } else if (!depth) gap += raw;
    if (!depth && /^[a-z]+(-[a-z0-9]+)+$/.test(word) && (/\b[Ll][oa]s de\s*$/.test(before) || (referring && /^\s*(?:,|y)\s*$/.test(before)))) {
      // «y las de `otro-elemento`»: no se dice del anterior.
      if (found.length) found.at(-1).text = found.at(-1).text.replace(/[\s,;]*(?:\by\s+)?(?:\b[Ll][oa]s de\s*)?$/, '');
      refs.push(word);
      referring = true;
      before = '';
      continue;
    }
    if (word && !depth && inList && expand(word).every((one) => valid[kind].test(one))) {
      found.push(...expand(word).map((name) => ({ name, text: '' })));
      referring = false;
      before = '';
      continue;
    }
    if (!found.length) intro += raw;
    else if (!referring) found.at(-1).text += raw;
    before = raw;
  }
  // Lo que se dice del último vale para los que van seguidos: «`a` y `b` (algo)».
  for (let i = found.length - 2; i >= 0; i--) if (/^\s*(?:,?\s*(?:y|e|o)|\/)?\s*$/.test(found[i].text) && found[i + 1].text.trim()) found[i].text = found[i + 1].text;
  // «Eventos (sin burbujeo): `a`, `b`»: lo de antes de los dos puntos vale para todos.
  intro = /\S.*:\s*$|^\s*\(.*\)\s*$/.test(intro) ? tidy(intro) : '';
  return { refs, found: found.map(({ name, text }) => ({ name, text: [tidy(text), intro].filter(Boolean).join('. ') })) };
}

const EMPTY = () => ({ internal: [], events: [], parts: [], variables: [], slots: [], attributes: [] });
const known = new Map();
/** Lo que un comentario dice de cada cosa. `rank`: 0, su sitio en una lista; 1, una frase que lo nombra. */
function read(one) {
  if (known.has(one)) return known.get(one);
  const out = { ...EMPTY(), refs: { events: [], variables: [], parts: [] } };
  known.set(one, out);
  const add = (kind, name, text, rank) => out[kind].push({ name, text, rank });
  const [prose, ...tags] = `${one.doc}\n\n${header(one.file)}`.split(/^@(?=slot\b)/m);
  for (const tag of tags) {
    const [, name = '', text] = /^slot(?: +([a-z][\w-]*))?\s*(?:-\s+)?((?:(?!\n\s*\n)[\s\S])*)/.exec(tag);
    add('slots', name, text.replace(/\s+/g, ' ').trim(), 0);
  }
  for (const block of [prose, ...tags.map((tag) => tag.split(/\n\s*\n/).slice(1).join('\n\n'))].join('\n\n').replace(/^```[\s\S]*?^```$/gm, '').split(/\n\s*\n|\n(?=\s*- )/)) {
    if (/^\s{4}/.test(block)) continue;
    const text = block.replace(/^\s*- /, '').replace(/\s+/g, ' ').trim();
    // «- `a`, `b`: qué hacen».
    const point = /^\s*- /.test(block) && /^`[^`]+`(?:(?:,| y| o| \/)* (?:`[^`]+`|\([^)]*\)))*:\s/.exec(text);
    if (point) {
      const rest = text.slice(point[0].length).trim();
      for (const { word, depth } of pieces(point[0])) {
        const [, name, slot] = /^([\w-]+)(?:="([^"]*)")?/.exec(word) ?? [];
        if (name === 'slot' && slot) add('slots', slot, rest, 0);
        else if (name && !depth) add('attributes', name, rest, 0);
      }
    }
    for (const sentence of sentences(text)) {
      // Dentro de un paréntesis no empieza una lista.
      const heads = [...pieces(sentence).map(({ raw, depth }) => (depth && raw !== '(' ? '·'.repeat(raw.length) : raw)).join('').matchAll(HEAD)];
      for (const [i, head] of heads.entries()) {
        const kind = kindOf(head[1]);
        if (kind === 'other') continue;
        const { refs, found } = listed(sentence.slice(head.index + head[0].length, heads[i + 1]?.index), kind);
        out.refs[kind]?.push(...refs);
        for (const { name, text: said } of found) add(kind, name, said, 0);
      }
      // «También `a`, `b` y `c`» solo enumera.
      const talk = sentence.replace(/`[^`]*`|\([^()]*\)/g, '').replace(/(?<![a-záéíóúñ])(?:también|además|propi[oa]s?|y|e|o|u)(?![a-záéíóúñ])/gi, '');
      const said = (heads.length && heads[0].index === 0) || !/[a-záéíóúñ]/i.test(talk) ? '' : sentence;
      // Una frase con muchos nombres no describe ninguno.
      const crowded = new Set(sentence.match(/`[^`]+`/g)).size > 5;
      for (const { word } of pieces(sentence)) {
        const slot = /^slot="([\w-]+)"$/.exec(word)?.[1];
        if (slot) add('slots', slot, said, 1);
        for (const name of expand(word)) if (valid.variables.test(name)) add('variables', name, said, 1);
        if (/^[a-z]+(?:-[a-z0-9]+)+$/.test(word)) add('events', word, said, 1);
        const attribute = /^([a-z][\w-]*)(?:="[^"]*")?$/.exec(word)?.[1];
        if (attribute) add('attributes', attribute, crowded ? '' : said, 1);
      }
      for (const [, name] of sentence.matchAll(/::part\(([\w-]+)\)/g)) add('parts', name, said, 1);
      for (const [, name] of sentence.matchAll(/\b(?:emite|avisa con|lanza)\s+`([\w-]+)`/gi)) add('events', name, said, 1);
    }
  }
  return out;
}

/** Lo que se dice de algo en toda la línea: antes una lista que una frase, y quien lo hace que quien lo hereda. */
function said(line, kind, name, has = () => false) {
  let best;
  line.forEach((one, i) => {
    for (const item of read(one)[kind]) {
      if (item.name !== name) continue;
      const score = (item.text ? 0 : 1000) + item.rank * 100 + (has(one) ? 0 : 50) + i;
      if (!best || score < best.score) best = { ...item, score };
    }
  });
  return best;
}

/** El valor por defecto de una variable: el segundo de `var(--x, …)`. */
function fallback(name, sources) {
  for (const file of sources) {
    const { text } = code.get(file);
    const found = new RegExp(`var\\(\\s*${name}\\s*,`).exec(text);
    if (!found) continue;
    const start = found.index + found[0].length;
    let end = start;
    for (let depth = 1; depth && end < text.length; end++) depth += { '(': 1, ')': -1 }[text[end]] ?? 0;
    const value = text.slice(start, end - 1).replace(/\s+/g, ' ').replace(/\( | (?=\))/g, (space) => space.trim()).trim();
    if (value && !value.includes('${')) return value;
  }
  // O el que le da el propio elemento en `:host`.
  return sources.map((file) => new RegExp(`^\\s*${name}: ([^;$]+);`, 'm').exec(code.get(file).text)?.[1]).find(Boolean);
}

/* ---------- los elementos ---------- */

const { LitElement } = await import('lit');
const defined = new Map();
const { define } = customElements;
customElements.define = function (name, ctor, options) {
  defined.set(name, ctor);
  return define.call(this, name, ctor, options);
};
/** Lo que exporta cada archivo ya compilado. */
const exported = new Map();
for (const file of files) if (existsSync(compiled(file))) exported.set(file, await import(pathToFileURL(compiled(file)).href));

/** Lo que ya tiene cualquier elemento de Lit o de la página, que no se repite. */
const common = new Set();
{
  const base = [...declared.values()].map(({ node }) => node.heritageClauses?.[0]?.types[0]?.expression).find((one) => one?.text === 'LitElement');
  const [made] = checker.getSignaturesOfType(checker.getTypeAtLocation(base), SignatureKind.Construct);
  for (const { name } of checker.getPropertiesOfType(made.getReturnType())) common.add(name);
}
const CALLBACK = /^(?:_|form\w+Callback$|(?:dis)?connectedCallback$)/;
const INNER = /^(?:form\w+Callback$|(?:dis)?connectedCallback$)/;
const LITERAL = /^(?:'[^']*'|"[^"]*"|-?[\d._]+|true|false|null|\[\])$/;
const FLAGS = TypeFormatFlags.NoTruncation | TypeFormatFlags.UseSingleQuotesForStringLiteralType;
const print = (type) => checker.typeToString(type, undefined, FLAGS);
/** El tipo sin `undefined`, y si es un alias, lo que hay detrás (`'start' | 'end'`). */
const plain = (type) => (print(type) === 'unknown' ? 'unknown' : checker.typeToString(checker.getNonNullableType(type), undefined, FLAGS | TypeFormatFlags.InTypeAlias));
const bare = (text) => text?.replace(/^[`'"(]+|[`'")]+$/g, '');
const clean = (object) => Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined && value !== '' && !(Array.isArray(value) && !value.length)));

/** `this.x = 1` en el constructor, `x = 1` en la clase, o lo que valga la que devuelve su `get`. */
function initial({ node, file }) {
  const values = [];
  for (const member of node.members) {
    if (is.isPropertyDeclaration(member) && member.initializer) values.push([member.name.getText(file), member.initializer.getText(file)]);
    if (is.isConstructorDeclaration(member)) for (const line of member.body?.statements ?? []) values.push(...[...line.getText(file).matchAll(/^this\.(\w+) = ([^;]+);$/g)].map(([, name, value]) => [name, value]));
  }
  // `get x() { return this._x; }` empieza valiendo lo que `_x`.
  const kept = new Map(values);
  for (const member of node.members) {
    const inner = is.isGetAccessorDeclaration(member) && /^\{\s*return this\.(\w+);\s*\}$/.exec(member.body?.getText(file) ?? '')?.[1];
    if (inner && kept.has(inner)) values.push([member.name.getText(file), kept.get(inner)]);
  }
  return values.filter(([, value]) => LITERAL.test(value));
}

const problems = [];
const elements = new Map();
const main = new Set([...defined.values()].map((ctor) => declared.get(ctor.name)?.file));
const fileAt = new Map(files.map((file) => [posix(file.fileName), file]));
/** Un trozo que varios comparten (estilos, un ayudante): ni es un elemento ni sirve de base a otro. */
const piece = (file) => file && !main.has(file) && ![...declared.values()].some((one) => one.file === file && (one.mixin || one.node.heritageClauses?.length));
/** El código de un elemento: el de su línea y los trozos que importa de sus mismas carpetas, o de todas. */
function around(line, anywhere = false) {
  const seen = new Set(line.map((one) => one.file));
  const folders = new Set([...seen].map((file) => dirname(file.fileName)));
  for (const file of seen) for (const [, path] of file.text.matchAll(/(?:from|import) '(\.[\w./-]+)\.js'/g)) {
    const next = fileAt.get(posix(join(dirname(file.fileName), `${path}.ts`)));
    if (piece(next) && (anywhere || folders.has(dirname(next.fileName)))) seen.add(next);
  }
  return [...seen];
}
/** Lo que recibe y devuelve una función o un método. */
function shape(type) {
  const [signature] = checker.getSignaturesOfType(type, SignatureKind.Call);
  const parameters = (signature?.getParameters() ?? []).map((one) => {
    const parameter = one.valueDeclaration?.resolve();
    const optional = Boolean(parameter?.questionToken || parameter?.initializer);
    const its = checker.getTypeOfSymbol(one);
    // A `unknown` no se le quita nada: daría `{}`.
    const whole = !optional || print(its) === 'unknown';
    return clean({ name: one.name, type: { text: print(whole ? its : checker.getNonNullableType(its)) }, optional: optional || undefined });
  });
  return { parameters, return: signature && { type: { text: print(signature.getReturnType()) } } };
}
/** Un comentario, en una línea y sin sus `@…`. */
const flat = (text = '') => text.replace(/^@\w+.*$/gm, '').replace(/\s+/g, ' ').trim();

/** Una clase: lo que tiene, lo que hereda y lo que dicen de ello sus comentarios. Sin `tag`, es una base que otros extienden. */
function describe(own, ctor, tag) {
  const parents = lineage(own);
  const line = [...parents, ...helpers(parents)];
  const sources = around(line);
  const reach = around(line, true);
  const reference = (one) => (one && one !== own ? { name: one.name, module: moduleOf(one.file) } : undefined);
  const defaults = new Map([...line].reverse().flatMap(initial));

  /** Lo documentado que existe en su código. */
  const collect = (kind) => {
    const has = (name) => (one) => code.get(one.file)[kind].has(name);
    const names = new Set(line.flatMap((one) => read(one)[kind].filter((item) => item.name && (item.rank ? sources.some((file) => code.get(file)[kind].has(item.name)) : there(reach, kind, item.name))).map((item) => item.name)));
    const internal = new Set(line.flatMap((one) => read(one).internal.map((item) => item.name)));
    return [...names].filter((name) => !internal.has(name)).map((name) => ({ name, description: said(line, kind, name, has(name))?.text, inheritedFrom: reference(line.find(has(name))) }));
  };

  /** Las de solo lectura que el elemento escribe él mismo en el HTML: se ven allí, pero no se ponen. */
  const shown = new Set(line.flatMap(({ file }) => [...code.get(file).text.matchAll(/\b(?:this|_?host)\.(?:toggle|set)Attribute\('([a-z][\w-]*)'/g)].map(([, name]) => name)));

  const members = new Map();
  const attributes = [];
  const properties = ctor.elementProperties ?? new Map();
  for (const symbol of checker.getPropertiesOfType(checker.getDeclaredTypeOfSymbol(checker.getSymbolAtLocation(own.node.name)))) {
    const { name } = symbol;
    if ((tag ? CALLBACK : INNER).test(name) || (common.has(name) && !properties.has(name))) continue;
    const nodes = symbol.declarations.map((one) => one.resolve()).filter(Boolean);
    const owner = line.find((one) => nodes.some((node) => node.getSourceFile() === one.file && one.node.pos <= node.pos && node.end <= one.node.end)) ?? line.find((one) => nodes.some((node) => node.getSourceFile() === one.file));
    if (!owner) continue;
    const [node] = nodes;
    const access = /^\s*(?:override\s+)?(private|protected|static)\b/.exec(owner.file.text.slice(node.getStart(owner.file), node.end))?.[1];
    // Un par `get` y `set` se documenta en uno de los dos.
    // Sin comentario en quien lo redefine, vale el de quien lo hereda.
    const inherited = line.slice(line.indexOf(owner) + 1).flatMap((one) => [...one.node.members].filter((member) => member.name?.getText(one.file) === name).map((member) => comment(member, one.file)).concat(promised(one, name)));
    const description = [...nodes.map((one) => comment(one, owner.file)), promised(owner, name), ...inherited].filter(Boolean).map(flat)[0];
    // Lo protegido es para quien extiende una base, y solo si se explica.
    const reserved = !tag && access === 'protected' && description;
    if ((access || name.startsWith('_') || name.includes('#')) && !reserved) continue;
    const privacy = reserved ? 'protected' : undefined;
    const type = checker.getTypeOfSymbol(symbol);
    if (symbol.flags & SymbolFlags.Method) {
      members.set(name, clean({ kind: 'method', name, privacy, description, ...shape(type), inheritedFrom: reference(owner) }));
      continue;
    }
    const options = properties.get(name);
    const attribute = options && !options.state && options.attribute !== false && (typeof options.attribute === 'string' ? options.attribute : name.toLowerCase());
    const about = said(parents, 'attributes', attribute || name, (one) => one === owner);
    const value = defaults.get(name);
    const list = about && !about.rank && bare(about.text) !== bare(value) ? about.text : '';
    const text = list || description || (bare(about?.text) === bare(value) ? '' : about?.text);
    const readonly = checker.isReadonlySymbol(symbol) || undefined;
    const written = readonly && !attribute && [name.toLowerCase(), name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)].find((one) => shown.has(one));
    members.set(name, clean({ kind: 'field', name, privacy, attribute: attribute || written || undefined, reflects: Boolean(written || (attribute && options.reflect)) || undefined, description: text, type: { text: print(type) }, default: value, readonly, inheritedFrom: reference(owner) }));
    if (attribute) attributes.push(clean({ name: attribute, description: text, type: { text: plain(type) }, default: value, fieldName: name, inheritedFrom: reference(owner) }));
  }

  const intro = header(own.file).split(/\n\s*\n/)[0].replace(/\s+/g, ' ').replace(new RegExp(`^\`${tag ?? own.name}\`(?: sobre Lit)?[:.]?\\s*`), '');
  const about = sentences((own.doc || header(own.file)).replace(/^@slot[\s\S]*/m, '').replace(/^```[\s\S]*?^```$/gm, '').split(/\n\s*\n/).filter((one) => one.trim() && !/^\s{4}|^`[^`]*`$/.test(one))[0]?.replace(/^\s*- /, '').replace(/\s+/g, ' ').trim() ?? '')[0];
  const summary = (tag && intro && !/^Elemento propio/.test(intro) ? sentences(intro)[0] : about) ?? '';
  const base = parents.slice(1).find((one) => !one.mixin);
  return {
    own,
    line,
    sources,
    reach,
    declaration: {
      kind: own.mixin ? 'mixin' : 'class',
      ...(tag && { customElement: true }),
      name: own.name,
      ...(tag && { tagName: tag }),
      summary: summary.charAt(0).toUpperCase() + summary.slice(1),
      description: (own.doc || header(own.file)).replace(/^@slot[\s\S]*/m, '').trim(),
      superclass: reference(base) ?? (ctor.prototype instanceof LitElement ? { name: 'LitElement', package: 'lit' } : tag ? { name: 'HTMLElement', package: 'global:' } : undefined),
      mixins: parents.slice(1, base ? parents.indexOf(base) : undefined).map(reference).reverse(),
      attributes,
      members: [...members.values()],
      events: collect('events').map(({ name, description, inheritedFrom }) => clean({ name, description, type: { text: eventType(name, sources) }, inheritedFrom })),
      slots: [...new Set([...collect('slots').map(({ name }) => name), ...line.flatMap((one) => [...code.get(one.file).slots].filter((name) => !name))])].map((name) => ({ name, ...clean({ description: said(line, 'slots', name)?.text }) })),
      cssParts: collect('parts').map(({ name, description }) => clean({ name, description })),
      cssProperties: collect('variables').map(({ name, description }) => {
        const value = fallback(name, reach);
        return clean({ name, default: value, description: bare(description) === value ? undefined : description });
      }),
    },
  };
}

for (const [tag, ctor] of [...defined].sort(([a], [b]) => (a < b ? -1 : 1))) {
  const own = declared.get(ctor.name);
  if (own) elements.set(tag, describe(own, ctor, tag));
  else problems.push(`${tag}: no encuentro la clase ${ctor.name}`);
}

/** Lo demás que se exporta: clases base, mixins, funciones y constantes. */
const shared = [];
for (const [file, module] of exported) {
  const tagged = new Set([...defined.values()].map(({ name }) => name));
  for (const node of file.statements) {
    if (!node.modifiers?.some((one) => one.getText(file) === 'export')) continue;
    const name = node.name?.text;
    if (declared.get(name)?.file === file) {
      const own = declared.get(name);
      if (tagged.has(name)) continue;
      // De un mixin, lo que da a una clase cualquiera.
      const ctor = own.mixin ? module[name](LitElement) : module[name];
      void ctor.observedAttributes;
      shared.push(describe(own, ctor));
    } else if (is.isFunctionDeclaration(node) && name) {
      shared.push({ own: { file }, line: [], declaration: clean({ kind: 'function', name, description: flat(comment(node, file)), ...shape(checker.getTypeOfSymbol(checker.getSymbolAtLocation(node.name))) }) });
    } else if (is.isVariableStatement(node)) {
      for (const one of node.declarationList.declarations) {
        const type = checker.getTypeOfSymbol(checker.getSymbolAtLocation(one.name));
        const about = { name: one.name.getText(file), description: flat(comment(node, file)) };
        const made = shape(type);
        if (made.return) {
          shared.push({ own: { file }, line: [], declaration: clean({ kind: 'function', ...about, ...made }) });
          continue;
        }
        // De unos estilos, las variables que leen, también a través de otros.
        const css = print(type) === 'CSSResult' ? module[about.name].cssText : '';
        const names = [...new Set([...css.matchAll(/var\(\s*(--[a-z][\w-]*)/g)].map(([, found]) => found))];
        shared.push({ own: { file }, line: [], declaration: clean({ kind: 'variable', ...about, type: { text: print(type) }, cssProperties: names.map((found) => clean({ name: found, default: fallback(found, [file]) })) }) });
      }
    }
  }
}

// «Los de `otro-elemento`», y los que ese otro tome a su vez de un tercero.
const borrowed = new Set();
function borrow({ line, declaration }) {
  if (borrowed.has(declaration)) return;
  borrowed.add(declaration);
  for (const [kind, key] of [['events', 'events'], ['variables', 'cssProperties'], ['parts', 'cssParts']]) {
    for (const tag of new Set(line.flatMap((one) => read(one).refs[kind]))) {
      const other = elements.get(tag);
      if (!other) {
        problems.push(`${declaration.tagName ?? declaration.name}: remite a \`${tag}\`, que no existe`);
        continue;
      }
      borrow(other);
      declaration[key].push(...other.declaration[key].filter((item) => !declaration[key].some((one) => one.name === item.name)));
    }
  }
}
for (const one of [...elements.values(), ...shared]) borrow(one);

/* ---------- el archivo ---------- */

const modules = new Map();
for (const { own, declaration } of [...elements.values(), ...shared]) {
  const path = moduleOf(own.file);
  if (!modules.has(path)) modules.set(path, { kind: 'javascript-module', path, declarations: [], exports: [] });
  const target = { name: declaration.name, module: path };
  modules.get(path).declarations.push(clean(declaration));
  modules.get(path).exports.push({ kind: 'js', name: declaration.name, declaration: target }, ...(declaration.tagName ? [{ kind: 'custom-element-definition', name: declaration.tagName, declaration: target }] : []));
}
const manifest = { schemaVersion: '2.1.0', modules: [...modules.values()].sort((a, b) => (a.path < b.path ? -1 : 1)) };
writeFileSync(join(outDir, 'custom-elements.json'), `${JSON.stringify(manifest)}\n`);
console.log(`custom-elements.json: ${elements.size} elementos en ${modules.size} módulos`);

/* ---------- ¿falta o sobra algo? ---------- */

const NAMES = { events: 'eventos', parts: 'partes', slots: 'ranuras', variables: 'variables' };
if (checking) {
  for (const [tag, { line, sources }] of elements) {
    for (const kind of Object.keys(NAMES)) {
      // Lo que nombran sus comentarios, los de lo que hereda y los de aquello a lo que remiten.
      const others = line.flatMap((one) => read(one).refs[kind] ?? []).flatMap((other) => elements.get(other)?.line ?? []);
      const written = new Set([...line, ...others].flatMap((one) => [...read(one)[kind], ...read(one).internal]).map((item) => item.name));
      const there = new Set(sources.flatMap((file) => [...code.get(file)[kind].keys()]));
      // De las variables, las del elemento: las del tema son de todos.
      const gone = [...there].filter((name) => name && !written.has(name) && (kind !== 'variables' || name.startsWith(`--${tag}-`)));
      if (gone.length) problems.push(`${tag}: sin documentar, ${NAMES[kind]} ${gone.join(', ')}`);
    }
  }
  // Lo que se da en una lista tiene que estar en el código de alguno de los que la usan.
  for (const one of declared.values()) {
    const users = [...elements.values()].filter(({ line }) => line.includes(one)).map(({ reach }) => reach);
    for (const kind of Object.keys(NAMES)) {
      const gone = read(one)[kind].filter(({ name, rank }) => !rank && name && !(users.length ? users : [around([one], true)]).some((sources) => there(sources, kind, name)));
      if (gone.length) problems.push(`${inside(one.file)}: documentado y no está en el código, ${NAMES[kind]} ${[...new Set(gone.map(({ name }) => name))].join(', ')}`);
    }
  }
}
for (const problem of new Set(problems)) console.log(problem);
api.close?.();
process.exit(checking && problems.length ? 1 : 0);
