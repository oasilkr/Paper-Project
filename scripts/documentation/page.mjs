// La página de un paquete: lo escrito en su Markdown, en el orden de la plantilla,
// y lo que sale del código (cabecera, instalación, API, dependencias, cambios y
// pruebas). Dice todo lo que le falta de una vez, y entonces no hay página.
import { posix } from 'node:path';
import { codeBlock, heading, render, table } from './blocks.mjs';
import { pick } from './css.mjs';
import { escape } from './highlight.mjs';
import { SCOPE } from './library.mjs';
import { codeText as code, inline, sentence, slug } from './markdown.mjs';
import { arrange, parts, pin } from './template.mjs';

export const OUT = 'dist/documentation';
/** Dónde queda la página de un paquete, desde la raíz del repositorio. */
export const pagePath = ({ family, name }) => `${OUT}/components/${family}/${name}.html`;

const plural = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
const camel = (name) => name.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());

/** Los módulos que hacen falta para que funcione un trozo de HTML: sus etiquetas, sus iconos y lo que importen sus scripts. */
export function importsOf(markup, library) {
  const found = new Set([...markup.matchAll(/<([a-z]+(?:-[a-z0-9]+)+)(?=[\s>/])/g)].map(([, tag]) => library.specifier(tag)));
  for (const [, set] of markup.matchAll(/\s(?:[a-z-]+-)?icon="(?:([\w-]+):)?[\w-]+"/g)) found.add(`${SCOPE}/iron-icons${set && set !== 'icons' ? `/${set}-icons.js` : ''}`);
  for (const [, one] of markup.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*'(@peipers\/[^']+)'/g)) found.add(one);
  return [...found];
}

/* ---------- la API ---------- */

const flags = (list) => (list.length ? `<span class="flags">${list.join(', ')}</span>` : '');
/** Cómo viaja un evento. Un texto («según `bubbles`») se dice tal cual. */
const travels = ({ bubbles, composed }) => (typeof bubbles === 'string' ? inline(bubbles) : !bubbles ? 'no' : typeof composed === 'string' ? `sí; sale del shadow root ${inline(composed)}` : composed ? 'sí, y sale del shadow root' : 'sí, dentro del shadow root');
const DETAIL = '`detail(?:\\.[\\w.]+)?`';
const BUBBLES = '(?:no |sin )?burbuje(?:an?|o)';
/** Lo que un comentario dice al final de un evento y la tabla ya lleva en sus columnas: `detail` y si burbujea. */
const REPEATED = new RegExp(`(?:^|[;,.]\\s*|\\s*\\()(?:${DETAIL}(?:(?:,| y| e)\\s*${DETAIL})*(?:,? ${BUBBLES})?|${BUBBLES})\\)?\\.?$`);
const happens = ({ description = '' }) => description.trim().replace(REPEATED, '');

/** Lo que hay que saber para leer la tabla de atributos, con un ejemplo de los suyos. */
function reading(properties) {
  const dashed = properties.find(({ attribute, name }) => attribute?.includes('-') && camel(attribute) === name);
  const said = [dashed && `En JavaScript, ${code(dashed.attribute)} es ${code(dashed.name)}.`, properties.some(({ attribute, reflects }) => attribute && reflects) && 'Los que se reflejan cambian también en el HTML.'];
  return said.filter(Boolean).join(' ');
}

/** Las tablas de una etiqueta: `{ title, columns, rows, note }`, sin las vacías; y sus nombres, para el buscador: `[nombre, qué es, qué hace]`. */
function tables({ properties, methods, events, slots, parts: own, variables }, text) {
  const phrase = (one = '') => text(sentence(one));
  const named = (list, kind) => list.map((one) => [one.name, kind, one.description]);
  return [
    {
      title: 'Atributos y propiedades',
      names: properties.map((one) => [one.attribute ?? one.name, one.attribute ? 'Atributo' : 'Propiedad', one.description]),
      columns: ['Nombre', 'Tipo', 'De serie', 'Descripción'],
      rows: properties.map((one) => [
        code(one.attribute ?? one.name) +
          flags([
            ...(one.attribute ? [] : ['solo propiedad']),
            // Un atributo con guiones es una propiedad sin ellos: solo se dice lo que se sale de eso.
            ...(one.attribute && one.name && camel(one.attribute) !== one.name ? [`propiedad ${code(one.name)}`] : []),
            ...(one.reflects && one.attribute ? ['se refleja'] : []),
            ...(one.readonly ? ['solo lectura'] : []),
          ]),
        code(one.type),
        one.default === undefined ? '—' : code(one.default),
        phrase(one.description),
      ]),
      note: reading(properties),
    },
    { title: 'Métodos', names: named(methods, 'Método'), columns: ['Nombre', 'Devuelve', 'Descripción'], rows: methods.map((one) => [code(`${one.name}(${one.parameters.map(({ name, type, optional }) => `${name}${optional ? '?' : ''}: ${type}`).join(', ')})`), code(one.returns), phrase(one.description)]) },
    {
      title: 'Eventos',
      names: events.map((one) => [one.name, 'Evento', happens(one)]),
      columns: ['Nombre', 'Tipo', 'Burbujea', 'Descripción'],
      rows: events.map((one) => [code(one.name) + flags(one.cancelable ? [one.cancelable === true ? 'se puede cancelar' : `se puede cancelar ${inline(one.cancelable)}`] : []), code(one.type) + flags(one.detail ? [code(`detail: ${one.detail}`)] : []), travels(one), phrase(happens(one))]),
    },
    { title: 'Slots', names: named(slots.filter(({ name }) => name), 'Slot'), columns: ['Nombre', 'Descripción'], rows: slots.map((one) => [one.name ? code(one.name) : 'sin nombre', phrase(one.description)]) },
    { title: 'Partes', names: named(own, 'Parte'), columns: ['Nombre', 'Elemento', 'Descripción'], rows: own.map((one) => [code(one.name), one.owner ? text(`\`${one.owner}\``) : '—', phrase(one.description)]) },
    { title: 'Variables CSS', names: named(variables, 'Variable'), columns: ['Nombre', 'De serie', 'Descripción'], rows: variables.map((one) => [code(one.name), one.default === undefined ? '—' : code(one.default), phrase(one.description)]) },
  ].filter(({ rows }) => rows.length);
}

/** Lo que falta por decir en la API de una etiqueta. */
export function undescribed(tag, api) {
  const kinds = [
    [api.properties, (one) => (one.attribute ? `el atributo \`${one.attribute}\`` : `la propiedad \`${one.name}\``)],
    [api.methods, (one) => `el método \`${one.name}()\``],
    [api.events, (one) => `el evento \`${one.name}\``],
    [api.slots, (one) => (one.name ? `el slot \`${one.name}\`` : 'el slot sin nombre')],
    [api.parts, (one) => `la parte \`${one.name}\``],
    [api.variables, (one) => `la variable \`${one.name}\``],
  ];
  return kinds.flatMap(([list, called]) =>
    list.flatMap((one) => [
      ...((list === api.events ? happens(one) : one.description?.trim()) ? [] : [`${tag}: ${called(one)} no tiene descripción: se escribe en su comentario`]),
      ...(list === api.events && one.bubbles === undefined ? [`${tag}: no sé si ${called(one)} burbujea: no encuentro dónde se lanza`] : []),
    ]),
  );
}

/* ---------- los controles de la demostración ---------- */

const listbox = (options, selected) => `<paper-listbox slot="dropdown-content" attr-for-selected="value" selected="${escape(selected)}">${options.map(([value, label]) => `<paper-item value="${escape(value)}">${escape(label)}</paper-item>`).join('')}</paper-listbox>`;

/** Un control: `raised`, `sort=a|b` (con esas opciones), `texto` (lo de dentro) o `--variable`. */
function control(wanted, tag, source, api) {
  const [name, given] = wanted.split(/=(.*)/s);
  const opening = new RegExp(`<${tag}(?=[\\s>])((?:"[^"]*"|[^>"])*)>`).exec(source);
  const now = new RegExp(`(?:^|\\s)${name}(?:="([^"]*)")?(?=\\s|$)`).exec(opening[1]);
  const value = now ? (now[1] ?? '') : '';
  const data = `data-control="${escape(name)}"`;
  const field = (type, label, current, hint) => `<paper-input ${data}${type === 'text' ? '' : ` type="${type}"`} label="${escape(label)}" value="${escape(current)}"${hint ? ` placeholder="${escape(hint)}"` : ''} always-float-label></paper-input>`;
  if (name === 'texto') return field('text', 'Texto', source.slice(opening.index + opening[0].length, source.indexOf(`</${tag}>`)).trim());
  if (name.startsWith('--')) {
    const known = api.variables.find((one) => one.name === name);
    if (!known) return undefined;
    return /color|background/.test(name) ? `<paper-swatch-picker ${data} label="${escape(name)}" storage-key="" no-alpha></paper-swatch-picker>${code(name)}` : field('text', name, '', known.default);
  }
  const known = api.properties.find(({ attribute }) => attribute === name);
  if (!known || known.readonly) return undefined;
  if (known.type === 'boolean') return `<paper-toggle-button ${data}${now ? ' checked' : ''}>${code(name)}</paper-toggle-button>`;
  const basic = known.default?.replace(/^'|'$/g, '') ?? '';
  const literals = /^'[^']*'(?: \| '[^']*')*$/.test(known.type) ? [...known.type.matchAll(/'([^']*)'/g)].map(([, one]) => one) : undefined;
  const menu = (options, selected, rest = '') => `<paper-dropdown-menu ${data}${rest} label="${escape(name)}" always-float-label>${listbox(options, selected)}</paper-dropdown-menu>`;
  if (given) return menu([['', 'sin ponerlo'], ...given.split('|').map((one) => [one, one])], value);
  if (literals) return menu(literals.map((one) => [one, one || 'ninguno']), value || basic, ` data-default="${escape(basic)}"`);
  return field(known.type === 'number' ? 'number' : 'text', name, value, basic);
}

/* ---------- los ejemplos ---------- */

/** Los `id` que ya usa el marco. */
const RESERVED = ['contenido', 'indice', 'aviso'];

/** Los ejemplos de una página: cada uno corre tal como se lee, y dice qué más hay que importar. `own`: las etiquetas de la página. */
function examples({ library, own = [], fail }) {
  const checks = [];
  const ids = new Map();
  let count = 0;
  const unique = (id, line) => {
    if (RESERVED.includes(id)) fail(line, `el id «${id}» es del marco`);
    else if (ids.has(id)) fail(line, `el id «${id}» está dos veces`);
    ids.set(id, line);
  };
  /** Los módulos de un trozo de HTML; lo que no exista, con su línea. */
  const needed = (block) => {
    try {
      return importsOf(block.code, library);
    } catch (error) {
      fail(block.line, error.message);
      return [];
    }
  };
  /** Un ejemplo: funcionando y, debajo, su código. `beside`: lo que va a su lado. */
  const card = (block, { attributes = 'class="example"', beside = '' } = {}) => {
    for (const [, id] of block.code.matchAll(/\sid="([^"]*)"/g)) unique(id, block.line);
    // Lo que el ejemplo ya importa no se repite.
    const more = needed(block).filter((one) => !own.some((tag) => library.specifier(tag) === one) && !block.code.includes(`'${one}'`));
    const stage = `<div class="stage">\n${block.code}\n</div>`;
    return [
      `<paper-card ${attributes} data-example="${++count}">`,
      beside ? `<div class="bench">${stage}\n${beside}</div>` : stage,
      codeBlock(block.code, block.lang) + (more.length ? `\n<p class="needs">Además, importa ${more.map(code).join(', ').replace(/, (?=[^,]*$)/, ' y ')}.</p>` : ''),
      '</paper-card>',
    ].join('\n');
  };
  const special = (block) => {
    const [kind] = block.info ?? [];
    if (block.type !== 'code') return undefined;
    if (kind === 'demo') return card(block);
    if (kind === 'check') {
      checks.push({ type: 'example', example: count, code: block.code });
      return '';
    }
    return undefined;
  };
  return { checks, unique, needed, card, special };
}

/** Las direcciones de una página: relativas, y de `.md` a `.html`. Un nombre de paquete entre acentos lleva a su página. */
function addresses(here, pages) {
  const to = (path) => posix.relative(posix.dirname(here), path);
  const link = (href) => (/^(?:https?:|mailto:|#)/.test(href) ? href : href.replace(/\.md(?=#|$)/, '.html'));
  const linked = (one) => (pages.has(one) && pages.get(one) !== here ? to(pages.get(one)) : undefined);
  const text = (one = '') => inline(one, { link, code: linked });
  return { to, link, linked, text };
}

/* ---------- una página de texto ---------- */

/** `directives`: lo que pone el generador donde dice `<!-- nombre -->`. */
export function textPage(parsed, { path, library, pages, file, directives = {} }) {
  const [head, ...blocks] = parsed.blocks;
  if (head?.type !== 'heading' || head.level !== 1) throw new Error(`${file}: empieza por su título: \`# …\``);
  const title = head.text;
  const problems = [];
  const live = examples({ library, fail: (line, message) => problems.push(`${file}:${line}: ${message}`) });
  const { link, linked, text } = addresses(path, pages);
  const first = blocks[0]?.type === 'paragraph' ? blocks[0] : undefined;
  const index = [];
  for (const one of blocks) {
    if (one.type !== 'heading') continue;
    live.unique(one.id, one.line);
    const entry = { id: one.id, title: one.text.replaceAll('`', '') };
    if (one.level === 2) index.push({ ...entry, children: [] });
    else index.at(-1)?.children.push(entry);
  }
  const special = (block) => (block.type === 'directive' ? directives[block.name]?.(block.value) : live.special(block));
  const body = [`<header class="title">\n<h1>${escape(title)}</h1>${first ? `\n<p class="lead">${text(first.text)}</p>` : ''}\n</header>`, render(first ? blocks.slice(1) : blocks, { file, label: title, special, link, code: linked })];
  if (problems.length) throw new Error(problems.join('\n'));
  const entries = [{ title, text: first?.text ?? '', hash: '' }, ...index.flatMap((one) => [one, ...one.children]).map((one) => ({ title: one.title, text: `En «${title}»`, hash: `#${one.id}` }))];
  return { name: title, title, description: first?.text ?? '', path, body: body.join('\n'), index, checks: live.checks, entries };
}

/* ---------- la página de un paquete ---------- */

/** Las letras de una línea de código: con más, pasa por debajo del botón de copiar. */
const WIDEST = 90;
const NPMRC = `${SCOPE}:registry=https://npm.pkg.github.com\n//npm.pkg.github.com/:_authToken=SU_TOKEN`;

/**
 * `site`: `library`, `changes` (de cada paquete, lo que cambió en cada versión),
 * `pages` (la página de cada uno, desde la raíz) y `proof` (el archivo de una prueba).
 */
export async function componentPage(parsed, name, { library, changes, pages, proof, file = `${name}.md` }) {
  const about = library.packages.get(name);
  const here = pagePath(about);
  const { to, link, linked, text } = addresses(here, new Map([...pages, [name, here]]));
  const problems = [];
  const fail = (line, message) => problems.push(`${file}:${line}: ${message}`);

  let sections = [];
  try {
    sections = arrange(parsed, about, { file, proof });
  } catch (error) {
    problems.push(error.message);
  }
  const apis = new Map(about.tags.map((tag) => [tag, library.api(tag)]));
  for (const [tag, api] of apis) problems.push(...undescribed(tag, api));
  const written = sections.flatMap(({ blocks }) => blocks);
  const sheets = new Map();
  if (written.some((one) => (one.type === 'directive' && one.name === 'css') || one.info?.[0] === 'playground')) for (const tag of about.tags) sheets.set(tag, await library.sheet(tag));
  for (const { type, info, code: shown, line } of written) {
    if (type !== 'code' || info[0] === 'check' || info[0] === 'anatomy') continue;
    const over = shown.split('\n').find((one) => one.length > WIDEST);
    if (over) fail(line, `una línea de código pasa de ${WIDEST} letras: «${over.trim().slice(0, 40)}…»`);
  }

  const live = examples({ library, own: about.tags, fail });
  const { checks, unique } = live;
  let anatomy;

  const special = (block) => {
    const [kind, ...options] = block.info ?? [];
    if (block.type === 'directive' && block.name === 'css') {
      const [, own, selector] = /^(?:([a-z][\w]*-[\w-]+)\s+(?=[:.@#[a-z]))?([\s\S]+)$/.exec(block.value);
      const tag = own && sheets.has(own) ? own : about.tags[0];
      let css;
      try {
        css = pick(sheets.get(tag), own && !sheets.has(own) ? `${own} ${selector}` : selector);
        if (css === undefined) fail(block.line, `no hay ninguna regla «${selector}» en \`${tag}\``);
      } catch (error) {
        fail(block.line, error.message);
      }
      return codeBlock(css ?? '', 'css');
    }
    if (block.type !== 'code') return undefined;
    if (kind === 'playground') {
      const tag = about.tags.map((one) => [one, block.code.search(new RegExp(`<${one}(?=[\\s>])`))]).filter(([, at]) => at >= 0).sort((a, b) => a[1] - b[1])[0]?.[0];
      if (!tag) {
        fail(block.line, `la demostración no tiene ninguna etiqueta de \`${name}\``);
        return '';
      }
      const controls = options.map((one) => {
        const made = control(one, tag, block.code, apis.get(tag));
        if (!made) fail(block.line, `\`${one}\` no es un atributo ni una variable de \`${tag}\` que se pueda cambiar`);
        return `<div class="control">${made}</div>`;
      });
      const wide = !/:host\s*\{[^}]*\b(display:\s*inline|position:\s*absolute|width:\s*fit-content)/.test(sheets.get(tag));
      return live.card(block, {
        attributes: `class="example playground${wide ? ' wide' : ''}" data-tag="${tag}"`,
        beside: `<div class="controls" role="group" aria-label="Controles">\n${controls.join('\n')}\n</div>`,
      });
    }
    if (kind === 'anatomy') {
      if (block.lang !== 'html') {
        anatomy = { ...anatomy, setup: block.code };
        return '';
      }
      // `x3`: ampliado tres veces, con su cuadrícula.
      const scale = Number(/^x(\d)$/.exec(options[0])?.[1]) || undefined;
      anatomy = { ...anatomy, url: here.replace(/\.html$/, '.anatomy.html'), title: `Anatomía de ${name}`, markup: block.code, scale };
      live.needed(block);
      return `<iframe class="anatomy" src="${name}.anatomy.html" title="Anatomía de ${name}" loading="lazy"></iframe>`;
    }
    if (kind === 'structure') {
      const tag = options[0] ?? about.tags[0];
      checks.push({ type: 'structure', tag, code: block.code });
      if (!block.code.trim()) return '';
      return `<p>Lo que ${code(`<${tag}>`)} lleva en su shadow DOM. No es lo que se escribe para usarlo: eso está en «Uso básico».</p>\n${codeBlock(block.code, 'html')}`;
    }
    return live.special(block);
  };
  const write = (blocks, label) => render(blocks, { file, label, special, link, code: linked });

  /* Las secciones que pone el generador. */

  const automatic = {
    Instalación: () => {
      const own = about.tags.length ? [...new Set(about.tags.map((tag) => library.specifier(tag)))] : [`${SCOPE}/${name}`];
      const whole = own.map((one) => `${SCOPE}/paper/${one.endsWith('.js') ? one.split('/').at(-1) : `${name}.js`}`);
      const lines = (list) => codeBlock(list.map((one) => `import '${one}';`).join('\n'), 'js');
      return [
        codeBlock(`npm install ${SCOPE}/${name}`, 'bash'),
        `<p>Los paquetes son privados. La primera vez hace falta un token de GitHub con el permiso ${code('read:packages')} en su ${code('~/.npmrc')}:</p>`,
        codeBlock(NPMRC, 'text'),
        '<p>Se importa una vez, en cualquier módulo de la página:</p>',
        lines(own),
        `<p>Con la biblioteca entera instalada (${code(`${SCOPE}/paper`)}), es:</p>`,
        lines(whole),
      ].join('\n');
    },
    API: (children) => {
      let told = false;
      return [...apis]
        .map(([tag, api]) => {
          const several = apis.size > 1;
          const own = tables(api, text).map(({ title, columns, rows, names, note }) => {
            const id = several ? `${tag}-${slug(title)}` : slug(title);
            unique(id, 1);
            entries.push(...names.map(([one, kind, does = '']) => ({ title: one, text: `${kind} de ${tag}. ${sentence(does)}`.trim(), hash: `#${id}` })));
            if (!several) children.push({ id, title });
            // Con una vez basta, en la primera etiqueta que la necesite.
            const after = note && !told ? `\n<p>${note}</p>` : '';
            told ||= Boolean(note);
            return `${heading(several ? 4 : 3, id, title)}\n${table(columns, rows, `${title} de ${tag}`)}${after}`;
          });
          if (!several) return own.join('\n');
          unique(tag, 1);
          children.push({ id: tag, title: tag });
          return `${heading(3, tag, tag, code(`<${tag}>`))}\n${own.join('\n')}`;
        })
        .join('\n');
    },
    Procedencia: () => `<p>No viene de Polymer: es propio de Paper.${about.adapted ? ` Su funcionamiento sigue a ${text(about.adapted)}; ni su código ni sus estilos.` : ''}</p>`,
    Cambios: () => {
      const mine = changes.get(name) ?? [];
      return mine.length ? `<ul>\n${mine.map((one) => `<li><strong>${one.version}</strong>, ${one.date}. ${text(one.text)}</li>`).join('\n')}\n</ul>` : '<p>Sin cambios desde la primera versión.</p>';
    },
    Pruebas: () => {
      const { page, names } = about.tests;
      if (!names.length) return '<p>No tiene pruebas propias: lo prueban las de quienes lo usan.</p>';
      const count = plural(names.length, 'prueba propia', 'pruebas propias');
      return `<p>Tiene ${count}${page ? `, que corren en <a href="${to(`${library.folder(name)}/test/index.html`)}">su página de pruebas</a>` : ''}.</p>\n<paper-expansion-panel heading="Lo que comprueban">\n<ul>\n${names.map((one) => `<li>${escape(one)}</li>`).join('\n')}\n</ul>\n</paper-expansion-panel>`;
    },
  };

  /** El árbol de lo que necesita; lo que ya se abrió más arriba no se repite. `seen`: todo lo que sale. */
  const tree = (from, seen) =>
    [...library.packages.get(from).needs.keys()]
      .map((one) => {
        const again = seen.has(one);
        seen.add(one);
        const inside = again || !library.packages.has(one) ? '' : tree(one, seen);
        return `<paper-tree-node label="${one}"${inside ? ' expanded' : ''}>${inside && `\n${inside}\n`}</paper-tree-node>`;
      })
      .join('\n');

  const index = [];
  const [intro, ...rest] = sections.length ? sections : [{ blocks: [] }];
  const lead = intro.blocks.find(({ type }) => type === 'paragraph')?.text ?? '';
  const entries = [{ title: name, text: lead, hash: '' }];
  const facts = [
    ['Paquete', code(`${SCOPE}/${name}`)],
    ['Estado', `${escape(parsed.meta.status ?? 'Publicado')}, versión ${library.version}`],
    ['Categoría', escape(about.category)],
    ['Procedencia', about.origin === 'Polymer' ? 'Polymer' : 'Propio de Paper'],
    ['Necesita', [about.needs.size && plural(about.needs.size, 'paquete'), about.lit && code('lit')].filter(Boolean).join(' y ') || 'Nada'],
  ];
  const body = [
    `<header class="title">\n<h1>${name}</h1>\n<p class="lead">${text(lead)}</p>\n<dl class="facts">\n${facts.map(([term, value]) => `<div><dt>${term}</dt><dd>${value}</dd></div>`).join('\n')}\n</dl>\n</header>`,
    write(intro.blocks.slice(1), name),
  ];
  for (const { title, id, blocks, auto, line } of rest) {
    unique(id, line ?? 1);
    const children = title === 'Ejemplos' ? parts(blocks).map((one) => ({ id: one.id, title: one.title.replaceAll('`', '') })) : [];
    for (const one of blocks) if (one.type === 'heading') unique(one.id, one.line);
    let html = auto ? automatic[title](children) : write(blocks, title);
    if (title === 'Ejemplos') entries.push(...children.map((one) => ({ title: one.title, text: `Ejemplo de ${name}`, hash: `#${one.id}` })));
    if (title === 'Anatomía' && anatomy) {
      anatomy.pins = blocks.filter(({ type }) => type === 'list').flatMap(({ items }) => items.map(pin)).map(({ target, side }) => ({ target, ...(side && { side }) }));
      // El lado es para el dibujo; quien lee no lo necesita.
      html = html.replace('<ol>', '<ol class="legend">').replace(/(<code>[^<]*<\/code>(?:<\/a>)?), [a-z]+\)/g, '$1)');
    }
    if (title === 'Demostración' && about.demo) html += `\n<p><a href="${to(`${library.folder(name)}/demo/index.html`)}">Abrir su demostración completa</a></p>`;
    if (title === 'Dependencias') {
      const all = new Set();
      const nodes = tree(name, all);
      // Si no trae nada más que lo de la lista, el árbol no dice nada nuevo.
      if (all.size > about.needs.size) html += `\n<paper-expansion-panel heading="Todo lo que trae" description="${plural(all.size, 'paquete')}">\n<paper-tree aria-label="Todo lo que trae ${name}">\n${nodes}\n</paper-tree>\n</paper-expansion-panel>`;
    }
    index.push({ id, title, children });
    body.push(`<section aria-labelledby="${id}">\n${heading(2, id, title)}\n${html}\n</section>`);
  }
  if (problems.length) throw new Error(problems.join('\n'));
  return { name, title: name, description: lead, path: here, body: body.filter(Boolean).join('\n'), index, checks, anatomy, entries };
}
