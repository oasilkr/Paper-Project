// Colores del código, sin dependencias. Corre al generar las páginas y también en
// el navegador: el código de una demostración cambia con sus controles.
//   highlight('<paper-button raised>', 'html')  →  HTML con <span class="c-tag">…
// Clases: com (comentario), str (texto), num, key (palabra del lenguaje), tag
// (etiqueta o selector), att (atributo), prop (propiedad de CSS), var (variable).

export const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const span = (name, text) => (text ? `<span class="c-${name}">${escape(text)}</span>` : '');

/** Recorre el código con reglas `[clase, expresión]`; lo que ninguna reconoce pasa tal cual. */
function scan(code, rules) {
  let out = '';
  let rest = '';
  let last = '';
  for (let i = 0; i < code.length; ) {
    let found;
    for (const [name, rule] of rules) {
      const text = typeof rule === 'function' ? rule(code, i, last) : ((rule.lastIndex = i), rule.exec(code)?.[0]);
      if (text) {
        found = { name: typeof name === 'function' ? name(text) : name, text };
        break;
      }
    }
    if (!found) {
      rest += code[i++];
      if (/\S/.test(rest.at(-1))) last = rest.at(-1);
      continue;
    }
    out += escape(rest) + (found.name ? span(found.name, found.text) : escape(found.text));
    rest = '';
    i += found.text.length;
    if (found.name !== 'com' && /\S/.test(found.text)) last = found.text.trim();
  }
  return out + escape(rest);
}

/* ---------- JavaScript ---------- */

const KEYWORDS = new Set(
  'as async await break case catch class const continue default delete do else export extends false finally for from function get if import in instanceof interface let new null of return set static super switch this throw true try type typeof undefined var void while yield'.split(' '),
);
const COMMENT = /\/\/[^\n]*|\/\*[\s\S]*?\*\//y;
const STRING = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/y;

/** Un texto entre acentos graves, con lo que lleve dentro de `${…}`. */
function template(code, start) {
  if (code[start] !== '`') return '';
  for (let i = start + 1; i < code.length; i++) {
    if (code[i] === '\\') i++;
    else if (code[i] === '`') return code.slice(start, i + 1);
    else if (code[i] === '$' && code[i + 1] === '{') {
      let depth = 1;
      for (i += 2; i < code.length && depth; i++) {
        if (code[i] === '`') i += template(code, i).length - 1;
        else depth += { '{': 1, '}': -1 }[code[i]] ?? 0;
      }
      i--;
    }
  }
  return code.slice(start);
}

/** Una barra es una expresión regular si no va detrás de un valor. */
function regular(code, start, last) {
  if (code[start] !== '/' || (/[\w$)\]'"`]$/.test(last) && !KEYWORDS.has(last))) return '';
  const found = /\/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])+\/[a-z]*/y;
  found.lastIndex = start;
  return found.exec(code)?.[0] ?? '';
}

const js = (code) =>
  scan(code, [
    ['com', COMMENT],
    ['str', STRING],
    ['str', template],
    ['str', regular],
    ['num', /(?<![\w$])\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?\b/iy],
    [(word) => (KEYWORDS.has(word) ? 'key' : ''), /[A-Za-z_$][\w$]*/y],
  ]);

/* ---------- CSS ---------- */

const VALUE = [
  ['com', /\/\*[\s\S]*?\*\//y],
  ['str', STRING],
  ['var', /--[\w-]+/y],
  ['num', /#[\da-f]{3,8}\b|(?<![\w-])[-+]?(?:\d+\.?\d*|\.\d+)(?:%|[a-z]+)?/iy],
  ['', /[a-z][\w-]*/iy],
];

function css(code) {
  let out = '';
  for (let i = 0; i < code.length; ) {
    const [gap] = /^(?:\s|[{};])*/.exec(code.slice(i));
    out += escape(gap);
    i += gap.length;
    if (i >= code.length) break;
    if (code.startsWith('/*', i)) {
      const end = code.indexOf('*/', i);
      const text = code.slice(i, end < 0 ? undefined : end + 2);
      out += span('com', text);
      i += text.length;
      continue;
    }
    // Hasta la llave, es un selector o una @regla; hasta el punto y coma, una declaración.
    const [piece] = /^(?:"[^"]*"|'[^']*'|\/\*[\s\S]*?\*\/|\((?:[^()"']|"[^"]*"|'[^']*'|\([^()]*\))*\)|[^;{}])+/.exec(code.slice(i)) ?? [code[i]];
    const [, text, space] = /^([\s\S]*?)(\s*)$/.exec(piece);
    if (text[0] === '@') out += text.replace(/^(@[\w-]+)([\s\S]*)$/, (_, name, rest) => span('key', name) + scan(rest, VALUE));
    else if (code[i + piece.length] === '{') out += span('tag', text);
    else {
      const [, name, colon, value] = /^([\w-]+)(\s*:)([\s\S]*)$/.exec(text) ?? [null, '', '', text];
      out += span(name.startsWith('--') ? 'var' : 'prop', name) + escape(colon) + scan(value, VALUE);
    }
    out += space;
    i += piece.length;
  }
  return out;
}

/* ---------- HTML ---------- */

function html(code) {
  let out = '';
  const parts = /<!--[\s\S]*?-->|<\/?[a-z][\w-]*(?:\s+[^\s=>"'/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*\s*\/?>/gi;
  let from = 0;
  for (let found; (found = parts.exec(code)); ) {
    out += escape(code.slice(from, found.index));
    from = parts.lastIndex;
    const [text] = found;
    if (text.startsWith('<!--')) {
      out += span('com', text);
      continue;
    }
    const [, open, name, rest] = /^(<\/?)([\w-]+)([\s\S]*)$/.exec(text);
    out += escape(open) + span('tag', name);
    out += rest.replace(/([^\s=>"'/]+)(\s*=\s*)?("[^"]*"|'[^']*'|[^\s>]+)?|[\s\S]/g, (all, attribute, equal, value) => (attribute && equal ? span('att', attribute) + escape(equal) + span('str', value ?? '') : attribute ? span('att', attribute) + escape(value ?? '') : escape(all)));
    if (open === '</' || !/^(?:script|style)$/i.test(name)) continue;
    const end = code.toLowerCase().indexOf(`</${name.toLowerCase()}`, from);
    const inner = code.slice(from, end < 0 ? undefined : end);
    out += /^style$/i.test(name) ? css(inner) : js(inner);
    from = parts.lastIndex = from + inner.length;
  }
  return out + escape(code.slice(from));
}

/* ---------- lo demás ---------- */

const json = (code) => scan(code, [['att', /"(?:\\.|[^"\\])*"(?=\s*:)/y], ['str', STRING], ['num', /-?\d+(?:\.\d+)?/y], ['key', /\b(?:true|false|null)\b/y]]);
const bash = (code) => scan(code, [['com', /(?<![^\s])#[^\n]*/y], ['str', STRING], ['att', /(?<=\s)--?[a-z][\w-]*/iy], ['key', /(?<=^|\n)[a-z][\w.-]*/iy], ['', /[^\s'"#]+/y]]);

const LANGUAGES = { html, css, js, ts: js, json, bash, text: escape };

export function highlight(code, lang) {
  const paint = LANGUAGES[lang];
  if (!paint) throw new Error(`No sé colorear «${lang}»: vale ${Object.keys(LANGUAGES).join(', ')}`);
  return paint(code);
}
