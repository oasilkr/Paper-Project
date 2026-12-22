/**
 * Lo que comparten las piezas que guardan lo que piden en una caché
 * (`cache="id"` de un `iron-cache`): `iron-ajax` e `iron-paginate`.
 */

/** Lo que recibe quien carga: puede impedir que se guarde, o que salga de la memoria. */
export interface CacheLoadContext {
  readonly signal: AbortSignal;
  cacheable: boolean;
  persist: boolean;
}

/** Lo que hace falta de una caché: vale cualquier elemento que lo tenga. */
export interface CacheProvider extends HTMLElement {
  load(
    key: unknown,
    loader: (context: CacheLoadContext) => unknown,
    options?: { signal?: AbortSignal; persist?: boolean; revalidate?: boolean },
  ): Promise<unknown>;
  keyOf(key: unknown): string;
  delete(target: unknown): number;
}

/** Cabeceras que no dicen quién pide. */
const PUBLIC_HEADERS = new Set(['accept', 'accept-language', 'content-type', 'content-language']);

/**
 * La petición dice quién la hace (con credenciales o con otra cabecera, como
 * `Authorization`): su respuesta solo se guarda en memoria, nunca en el disco.
 */
export const isPersonalRequest = (headers: Readonly<Record<string, string>>, credentials: boolean): boolean =>
  credentials || Object.keys(headers).some((name) => !PUBLIC_HEADERS.has(name.toLowerCase()));

/** Lo que manda el servidor con `Cache-Control`: no guardar la respuesta, o no sacarla de la memoria. */
export function applyCacheControl(context: CacheLoadContext, header: string | null): void {
  const control = (header ?? '').toLowerCase();
  if (/\b(no-store|no-cache)\b/.test(control)) context.cacheable = false;
  if (/\bprivate\b/.test(control)) context.persist = false;
}
