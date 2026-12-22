/** Listas escritas en un atributo y listas partidas en filas. */

/** Los elementos de un atributo que admite varios, separados por espacios o comas. */
export const splitList = (list: string | null | undefined): string[] => (list ?? '').split(/[\s,]+/).filter(Boolean);

/** `items` en filas de `size`; la última, con lo que quede. */
export const chunks = <T>(items: readonly T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, index) => items.slice(index * size, (index + 1) * size));
