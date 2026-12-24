// El Markdown de la documentación: un subconjunto, leído con rigor. Lo que no
// reconoce es un error con su línea, para que nada salga mal sin avisar.
//
//   ---                      cabecera: `nombre: valor`
//   ## Título                con su ancla
//   - punto, 1. punto        con una lista dentro, si hace falta
//   | tabla | con | barras |
//   > nota
//   ```html demo escala=2    código; lo que sigue al lenguaje son opciones
//   <!-- css :host -->       una orden para el generador, sola en su línea
//   <!-- prueba: … -->       al final de una frase: el nombre de la prueba que la respalda
import { escape } from './highlight.mjs';

export const slug = (text) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Una frase suelta con su mayúscula y su punto. */
export const sentence = (text) => {
  const said = text.trim();
  return said && `${said[0].toUpperCase()}${said.slice(1)}${/[.!?…]$/.test(said) ? '' : '.'}`;
};

const PROOF = /\s*<!--\s*prueba:\s*([\s\S]*?)\s*-->/g;
/** El texto, y aparte las pruebas que cita. */
function proven(text) {
  const proofs = [...text.matchAll(PROOF)].map(([, name]) => name.replace(/\s+/g, ' '));
  return { text: text.replace(PROOF, '').trim(), ...(proofs.length && { proofs }) };
}

/** Las celdas de una fila; `\|` es una barra. */
const cells = (row) =>
  row
    .trim()
    .replace(/^\||\|$/g, '')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.replaceAll('\\|', '|').trim());

export function parse(source, name = 'texto') {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const fail = (line, message) => {
    throw new Error(`${name}:${line + 1}: ${message}`);
  };
  const meta = {};
  let at = 0;
  if (lines[0] === '---') {
    for (at = 1; lines[at] !== '---'; at++) {
      if (at >= lines.length) fail(0, 'cabecera sin cerrar');
      const [, key, value] = /^([\w-]+):\s*(.*)$/.exec(lines[at]) ?? fail(at, 'en la cabecera va `nombre: valor`');
      meta[key] = value.trim();
    }
    at++;
  }

  const ids = new Map();
  const anchor = (text) => {
    const id = slug(text);
    const times = (ids.get(id) ?? 0) + 1;
    ids.set(id, times);
    return times > 1 ? `${id}-${times}` : id;
  };

  const ITEM = /^(\s*)(?:[-*]|(\d+)\.)\s+(.*)$/;
  const START = /^(?:#{1,6}\s|```|\||>|<!--|\s*(?:[-*]|\d+\.)\s)/;

  /** Una lista, desde la línea `at` y con la sangría de su primer punto. */
  function list() {
    const [, indent, number] = ITEM.exec(lines[at]);
    const items = [];
    while (at < lines.length) {
      const found = ITEM.exec(lines[at]);
      if (!found || found[1].length < indent.length) break;
      if (found[1].length > indent.length) {
        items.at(-1).list = list();
        continue;
      }
      const text = [found[3]];
      for (at++; at < lines.length && lines[at].trim() && !ITEM.test(lines[at]) && /^\s/.test(lines[at]); at++) text.push(lines[at].trim());
      items.push(proven(text.join(' ')));
      // Una línea en blanco entre puntos no parte la lista.
      if (!lines[at]?.trim() && ITEM.test(lines[at + 1] ?? '')) at++;
    }
    return { type: 'list', ordered: Boolean(number), items };
  }

  const blocks = [];
  while (at < lines.length) {
    const line = at;
    const text = lines[at];
    const add = (block) => blocks.push({ ...block, line: line + 1 });
    if (!text.trim()) {
      at++;
      continue;
    }
    const fence = /^(`{3,})(\w*)\s*(.*)$/.exec(text);
    if (fence) {
      const code = [];
      for (at++; lines[at] !== fence[1]; at++) {
        if (at >= lines.length) fail(line, 'bloque de código sin cerrar');
        code.push(lines[at]);
      }
      at++;
      add({ type: 'code', lang: fence[2] || 'text', info: fence[3].split(/\s+/).filter(Boolean), code: code.join('\n') });
      continue;
    }
    const heading = /^(#{1,6})\s+(.+)$/.exec(text);
    if (heading) {
      at++;
      add({ type: 'heading', level: heading[1].length, text: heading[2].trim(), id: anchor(heading[2]) });
      continue;
    }
    if (text.startsWith('|')) {
      const head = cells(text);
      if (!/^\|(?:\s*:?-+:?\s*\|)+\s*$/.test(lines[at + 1] ?? '')) fail(at + 1, 'a la cabecera de una tabla le sigue `| --- |`');
      const rows = [];
      for (at += 2; lines[at]?.startsWith('|'); at++) {
        const row = cells(lines[at]);
        if (row.length !== head.length) fail(at, `la tabla tiene ${head.length} celdas por fila y aquí hay ${row.length}`);
        rows.push(row);
      }
      add({ type: 'table', head, rows });
      continue;
    }
    if (text.startsWith('>')) {
      const said = [];
      for (; lines[at]?.startsWith('>'); at++) said.push(lines[at].replace(/^>\s?/, ''));
      add({ type: 'note', ...proven(said.join(' ')) });
      continue;
    }
    const directive = /^<!--\s*([a-z]+)(?:\s+([\s\S]*?))?\s*-->$/.exec(text.trim());
    if (directive) {
      at++;
      add({ type: 'directive', name: directive[1], value: directive[2] ?? '' });
      continue;
    }
    if (ITEM.test(text)) {
      add(list());
      continue;
    }
    if (/^\s*<\/?[a-z]/i.test(text)) fail(at, 'HTML suelto: va en un bloque de código, o entre acentos graves');
    const said = [];
    for (; at < lines.length && lines[at].trim() && !(said.length && START.test(lines[at]) && !lines[at].startsWith('<!-- prueba:')); at++) said.push(lines[at].trim());
    add({ type: 'paragraph', ...proven(said.join(' ')) });
  }
  return { meta, blocks };
}

/** Un código entre el texto. Un nombre no se parte por sus guiones; uno largo sí puede. */
export const codeText = (text) => `<code${text.length > 32 || /\s/.test(text) ? ' class="long"' : ''}>${escape(text)}</code>`;

/**
 * Lo de dentro de una línea, en HTML. `link` cambia la dirección de un enlace;
 * `code` da la página de un nombre (`paper-fab`), si la tiene.
 */
export function inline(text, { link = (href) => href, code = () => undefined } = {}) {
  const kept = [];
  const keep = (html) => `\uE000${kept.push(html) - 1}\uE001`;
  const restore = (html) => {
    while (html.includes('\uE000')) html = html.replace(/\uE000(\d+)\uE001/g, (_, i) => kept[i]);
    return html;
  };
  const codes = (linked) => (_, _ticks, inner) => {
    const html = codeText(inner.trim());
    const page = linked && code(inner.trim());
    return keep(page ? `<a href="${escape(page)}">${html}</a>` : html);
  };
  const CODE = /(`+)(.+?)\1(?!`)/g;
  const marks = (some) =>
    escape(some)
      // Un número no se queda en una línea y su unidad en la siguiente.
      .replace(/(\d) (?=(?:px|ms|s|KB|MB|%)(?![\w]))/g, '$1\u00a0')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])/g, '<em>$1</em>');
  // Los corchetes de un código no abren un enlace: primero los códigos, sin decidir aún si enlazan.
  const parts = text.split(/((?<!`)\[(?:`[^`]*`|[^\]`])*\]\([^)\s]+\))/);
  return restore(
    parts
      .map((part, i) => {
        if (i % 2 === 0) return marks(part.replace(CODE, codes(true)));
        const [, label, href] = /^\[([\s\S]*)\]\(([^)\s]+)\)$/.exec(part);
        if (/^[a-z][\w+.-]*:/i.test(href) && !/^(?:https?|mailto):/i.test(href)) throw new Error(`Dirección no admitida: ${href}`);
        return keep(`<a href="${escape(link(href))}">${marks(label.replace(CODE, codes(false)))}</a>`);
      })
      .join(''),
  );
}
