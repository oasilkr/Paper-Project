// Fragmentos del CSS de un componente, por su selector. Salen de la hoja ya
// montada (`elementStyles`), así que son los que de verdad se aplican.
//   pick(hoja, ':host([raised])')                  una regla
//   pick(hoja, ':host { display, padding }')       solo esas declaraciones
//   pick(hoja, '@media (forced-colors: active)')   una @regla entera

/** La hoja en reglas: `{ head, body }`, con textos (declaraciones) y más reglas en `body`. */
function read(sheet) {
  let at = 0;
  const flat = sheet.replace(/\/\*[\s\S]*?\*\//g, '');
  const tidy = (text) => text.replace(/\s+/g, ' ').replace(/\( | \)/g, (one) => one.trim()).trim();
  const block = () => {
    const body = [];
    let piece = '';
    let depth = 0;
    while (at < flat.length) {
      const text = /^(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/.exec(flat.slice(at, at + 2000))?.[0] ?? flat[at];
      at += text.length;
      if (text === '(') depth++;
      if (text === ')') depth--;
      if (depth || !'{};'.includes(text)) piece += text;
      else if (text === '{') {
        body.push({ head: tidy(piece), body: block() });
        piece = '';
      } else {
        if (tidy(piece)) body.push(tidy(piece));
        piece = '';
        if (text === '}') return body;
      }
    }
    if (tidy(piece)) body.push(tidy(piece));
    return body;
  };
  return block();
}

/** Una lista partida por sus comas, sin las de dentro de un paréntesis. */
function commas(text) {
  const found = [''];
  let depth = 0;
  for (const one of text) {
    if (one === '(') depth++;
    if (one === ')') depth--;
    if (one === ',' && !depth) found.push('');
    else found[found.length - 1] += one;
  }
  return found.map((one) => one.trim());
}
const selectors = commas;

const WIDTH = 80;

/** Un valor que no cabe en una línea, en varias: por sus comas y, si hace falta, por las de sus funciones. */
function wrap(text, indent, used = 0) {
  if (indent.length + used + text.length <= WIDTH) return text;
  const list = commas(text);
  if (list.length > 1) return `\n${list.map((one) => `${indent}  ${wrap(one, `${indent}  `)}`).join(',\n')}`;
  const [, name, inside] = /^([\w-]+)\(([\s\S]*)\)$/.exec(text) ?? [];
  const args = inside ? commas(inside) : [];
  return args.length > 1 ? `${name}(\n${args.map((one) => `${indent}  ${wrap(one, `${indent}  `)}`).join(',\n')}\n${indent})` : text;
}

const property = (declaration) => declaration.slice(0, declaration.indexOf(':')).trim();

function write({ head, body }, only, indent = '') {
  const shown = only ? body.filter((one) => typeof one !== 'string' || only.includes(property(one))) : body;
  const declared = (one) => {
    const name = property(one);
    const value = wrap(one.slice(name.length + 1).trim(), `${indent}  `, name.length + 3);
    return `${indent}  ${name}:${value[0] === '\n' ? '' : ' '}${value};`;
  };
  const lines = shown.map((one) => (typeof one === 'string' ? declared(one) : write(one, undefined, `${indent}  `)));
  if (shown.length < body.length) lines.push(`${indent}  /* … */`);
  const nested = body.some((one) => typeof one !== 'string');
  return `${indent}${head[0] === '@' ? head : selectors(head).join(`,\n${indent}`)} {\n${lines.join(nested ? '\n\n' : '\n')}\n${indent}}`;
}

export function pick(sheet, wanted) {
  const [, head, list] = /^([\s\S]*?)(?:\s*\{([^}]*)\})?$/.exec(wanted.trim());
  const only = list?.split(',').map((one) => one.trim());
  const found = read(sheet).filter((one) => typeof one !== 'string' && (one.head === head || (one.head[0] !== '@' && selectors(one.head).includes(head))));
  if (!found.length) return undefined;
  const missing = only?.filter((name) => !found.some(({ body }) => body.some((one) => typeof one === 'string' && property(one) === name)));
  if (missing?.length) throw new Error(`${head} no tiene ${missing.join(', ')}`);
  return found
    .filter(({ body }) => !only || body.some((one) => only.includes(property(one))))
    .map((one) => write(one, only))
    .join('\n\n');
}
