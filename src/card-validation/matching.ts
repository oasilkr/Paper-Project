/**
 * Coincidencia directa y coincidencia parcial entre un prefijo de dígitos y un intervalo [from, to]
 * de la misma longitud. Ver Documento 05, §3.
 */

/** Coincidencia: el número tiene al menos n dígitos y sus primeros n están entre from y to. */
export function matchesRange(digits: string, from: string, to: string): boolean {
  const n = from.length;
  if (digits.length < n) return false;
  const head = digits.slice(0, n);
  return from <= head && head <= to;
}

/** Parcial: el número tiene k < n dígitos y puede llegar a estar dentro del intervalo con más dígitos. */
export function partiallyMatchesRange(digits: string, from: string, to: string): boolean {
  const n = from.length;
  const k = digits.length;
  if (k === 0 || k >= n) return false;
  return from.slice(0, k) <= digits && digits <= to.slice(0, k);
}
