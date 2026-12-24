// Los números de un lado del dibujo, separados lo justo para que no se pisen.

/**
 * `wanted`: dónde querría estar cada uno. Devuelve dónde queda: lo más cerca
 * posible, con `gap` entre cada dos y sin salirse de `min` y `max`.
 */
export function spread(wanted, gap, min = -Infinity, max = Infinity) {
  const order = wanted.map((_, i) => i).sort((a, b) => wanted[a] - wanted[b] || a - b);
  // Descontando a cada uno el sitio de los de delante, basta con que ninguno
  // baje: los que lo harían se quedan juntos en su media.
  const groups = [];
  order.forEach((one, place) => {
    let group = { sum: wanted[one] - place * gap, count: 1 };
    while (groups.length && groups.at(-1).sum / groups.at(-1).count > group.sum / group.count) {
      const last = groups.pop();
      group = { sum: last.sum + group.sum, count: last.count + group.count };
    }
    groups.push(group);
  });
  const end = max - (wanted.length - 1) * gap;
  const starts = groups.flatMap(({ sum, count }) => Array(count).fill(Math.max(min, Math.min(end, sum / count))));
  const placed = [];
  order.forEach((one, place) => (placed[one] = starts[place] + place * gap));
  return placed;
}
