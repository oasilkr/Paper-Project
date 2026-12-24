// Los bloques de una página, en HTML. Las tablas son `paper-table` en una
// `paper-card`, y el código lleva su botón de copiar.
import { escape, highlight } from './highlight.mjs';
import { inline } from './markdown.mjs';

export const codeBlock = (code, lang) =>
  `<div class="code"><pre><code class="${lang}">${highlight(code, lang)}</code></pre><paper-icon-button class="copy" icon="content-copy" aria-label="Copiar el código"></paper-icon-button></div>`;

export const heading = (level, id, text, html = escape(text)) => `<h${level} id="${id}">${html} <a class="anchor" href="#${id}" aria-label="${escape(`Enlace a «${text}»`)}">#</a></h${level}>`;

/** Los caracteres a partir de los que una columna ocupa varias líneas. */
const LONG = 36;
/** En px: lo que mide una tabla en la página, y el aire de una celda. */
const PAGE = 832;
const AIR = 32;
/** Lo más que se le guarda a un código largo: ese se puede partir. */
const MOST = 240;

/** Las letras del renglón más largo de una celda, si no se partiera. Lo que va en `flags` tiene el suyo. */
const letters = (cell) => Math.max(...cell.split('<span class="flags">').map((line) => line.replace(/<[^>]*>/g, '').replace(/&\w+;/g, '.').length));

/** Lo que mide, más o menos, el trozo más largo que no se parte. Una letra de código es más ancha. */
function solid(cell) {
  let letter = 6.8;
  let limit = Infinity;
  let width = 0;
  let most = 0;
  for (const [piece] of cell.matchAll(/<[^>]*>|&\w+;|[^<&]/g)) {
    if (piece.startsWith('<code')) [letter, limit] = [7.4, piece.includes('long') ? MOST - AIR : Infinity];
    else if (piece === '</code>') [letter, limit] = [6.8, Infinity];
    else if (piece === '<span class="flags">' || piece === ' ') width = 0;
    else if (!piece.startsWith('<')) most = Math.max(most, Math.min(limit, (width += letter)));
  }
  return Math.ceil(most) + AIR;
}

/**
 * El ancho de cada columna. Las de textos cortos miden lo suyo, y las de textos
 * largos se reparten el resto según lo que llevan, sin partir un nombre y de modo
 * que la tabla quepa en la página. Sin ninguna larga, el resto es de la última.
 */
function widths(columns, rows) {
  const cells = columns.map((said, i) => rows.map((row) => row[i]));
  const most = cells.map((list) => Math.max(0, ...list.map(letters)));
  const long = most.filter((one) => one > LONG);
  const solids = cells.map((list, i) => Math.max(solid(columns[i]), ...list.map(solid)));
  if (!long.length) return most.map((_, i) => (i && i === columns.length - 1 ? `minmax(${Math.max(200, solids[i])}px, 1fr)` : undefined));
  const taken = solids.reduce((sum, one, i) => (most[i] > LONG ? sum : sum + one), 0);
  const even = Math.max(144, Math.min(200, Math.floor((PAGE - taken) / long.length)));
  const least = Math.min(...long);
  return most.map((one, i) => (one > LONG ? `minmax(${Math.max(even, solids[i])}px, ${Math.min(3, Math.round(one / least))}fr)` : undefined));
}

/** Una tabla. `columns`: los rótulos; `rows`: celdas ya en HTML. */
export function table(columns, rows, label) {
  const wide = widths(columns, rows);
  const heads = columns.map((said, i) => `<paper-column label="${escape(said)}"${wide[i] ? ` width="${wide[i]}"` : ''}></paper-column>`);
  const lines = rows.map((row) => `<paper-row>${row.map((cell) => `<paper-cell>${cell}</paper-cell>`).join('')}</paper-row>`);
  return `<paper-card class="table"><paper-table aria-label="${escape(label)}">\n${heads.join('')}\n${lines.join('\n')}\n</paper-table></paper-card>`;
}

/**
 * `link` y `code` son los de `inline`. `label`: el nombre de sus tablas, si no hay
 * un título antes. `special`: pinta los bloques con un significado propio (código
 * con opciones, órdenes); los que no conoce nadie son un error.
 */
export function render(blocks, { file = 'texto', label = '', special = () => undefined, link, code } = {}) {
  const text = (one) => inline(one, { link, code });
  const proven = ({ text: said, proofs = [] }) => text(said) + proofs.map((name) => `<span class="proof">Lo comprueba «${escape(name)}»</span>`).join('');
  const list = ({ ordered, items }) => {
    const tag = ordered ? 'ol' : 'ul';
    return `<${tag}>\n${items.map((one) => `<li>${proven(one)}${one.list ? `\n${list(one.list)}` : ''}</li>`).join('\n')}\n</${tag}>`;
  };
  let title = label;
  return blocks
    .map((block) => {
      const own = special(block);
      if (own !== undefined) return own;
      const unknown = (what) => {
        throw new Error(`${file}:${block.line}: no sé qué hacer con «${what}»`);
      };
      switch (block.type) {
        case 'heading':
          title = block.text.replaceAll('`', '');
          return heading(block.level, block.id, title, text(block.text));
        case 'paragraph':
          return `<p>${proven(block)}</p>`;
        case 'note':
          return `<div class="note"><iron-icon icon="info-outline" aria-hidden="true"></iron-icon><p>${proven(block)}</p></div>`;
        case 'list':
          return list(block);
        case 'table':
          return table(block.head, block.rows.map((row) => row.map(text)), title);
        case 'code':
          return block.info.length ? unknown(block.info[0]) : codeBlock(block.code, block.lang);
        default:
          return unknown(block.name);
      }
    })
    .join('\n');
}
