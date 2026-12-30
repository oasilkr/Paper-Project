// Lo que encuentra el buscador, de más a menos parecido.
const fold = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Cuánto se parece un título a una palabra; más bajo, más. */
function distance(title, text, word) {
  if (title === word) return 0;
  if (title.startsWith(word)) return 1;
  if (title.split(/[\s-]+/).some((one) => one.startsWith(word))) return 2;
  if (title.includes(word)) return 3;
  return text.includes(word) ? 4 : Infinity;
}

/** Una página que se llama así va antes que lo que hay dentro de otras. */
const page = ({ title, url }, words) => !url.includes('#') && words.every((word) => fold(title).includes(word));

/** `index`: `{ title, text, url }`. Todas las palabras tienen que estar, en el título o en el texto. */
export function search(index, query, limit = 8) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return index
    .map((entry, order) => ({ entry, order, far: words.reduce((sum, word) => sum + distance(fold(entry.title), fold(entry.text), word), 0) }))
    .filter(({ far }) => Number.isFinite(far))
    .sort((a, b) => page(b.entry, words) - page(a.entry, words) || a.far - b.far || a.order - b.order)
    .slice(0, limit)
    .map(({ entry }) => entry);
}
