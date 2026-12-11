/**
 * `iron-sort-compare`: el motor de `iron-sort` (y del `sort` de
 * `iron-filter`). Propio de Paper: no hay original en Polymer. Sin
 * dependencias (ni Lit): sirve en cualquier proyecto de JavaScript, en el
 * navegador o en Node.
 *
 *     sortItems(personas, '-edad, nombre');
 *     sortItems(tareas, 'prioridad:[alta|media|baja], -alta:date, título:cs');
 *     sortItems(personas, [{ by: (p) => p.apellidos.at(-1), locale: 'es' }, { by: 'edad', order: 'desc' }]);
 */

/** Cómo se comparan los valores de un criterio. */
export type SortType = 'auto' | 'string' | 'number' | 'date' | 'boolean' | 'length' | (string & {});

/** Un criterio de orden. */
export interface SortKey {
  /** Ruta con puntos (`dirección.ciudad`) o función que saca el valor. Sin ella, el propio elemento. */
  by?: string | ((item: unknown) => unknown) | undefined;
  /** `asc` (por defecto) o `desc`. */
  order?: 'asc' | 'desc' | undefined;
  /** `auto` (por defecto) mira cada par de valores; los demás convierten antes de comparar. */
  type?: SortType | undefined;
  /** Orden propio de valores: lo que no está en la lista va después (o antes, con `rest: 'first'`). */
  priority?: readonly unknown[] | undefined;
  rest?: 'first' | 'last' | undefined;
  /** Comparador propio de este criterio, sobre los valores ya leídos. */
  compare?: ((a: unknown, b: unknown) => number) | undefined;
  /** Distingue mayúsculas al comparar texto (la mayúscula antes). Por defecto no: «a» y «A» empatan. */
  caseSensitive?: boolean | undefined;
  /** Orden natural: `item2` antes de `item10`. Por defecto sí. */
  natural?: boolean | undefined;
  /** Idioma del orden alfabético (`es`, `de`, `sv`…); por defecto el del navegador. */
  locale?: string | readonly string[] | undefined;
  /** Dónde van `null`, `undefined`, `NaN` y las fechas inválidas: `last` (por defecto) o `first`. */
  nulls?: 'first' | 'last' | undefined;
}

/** Lo que acepta `sortItems`: texto (`'-edad, nombre'`), criterios, o un comparador. */
export type SortSpec = string | SortKey | readonly (string | SortKey)[] | ((a: unknown, b: unknown) => number);

/** Valores por defecto de todos los criterios. */
export interface SortOptions {
  caseSensitive?: boolean | undefined;
  natural?: boolean | undefined;
  locale?: string | readonly string[] | undefined;
  nulls?: 'first' | 'last' | undefined;
  /** Lee una parte de un valor; por defecto, propiedades y, en elementos, atributos y `text`. */
  get?: ((value: unknown, key: string) => unknown) | undefined;
}

/** Un tipo propio: compara dos valores ya leídos (sin nulos: esos los coloca el motor). */
export type SortTypeComparator = (a: unknown, b: unknown, key: Readonly<SortKey>) => number;

type Comparator = (a: unknown, b: unknown) => number;

/* ---------- Lectura ---------- */

/** Lee una parte: propiedad; en un elemento, también `text` (su texto) y atributos. */
export function defaultSortGet(value: unknown, key: string): unknown {
  if (value === null || value === undefined) return undefined;
  if (typeof Element !== 'undefined' && value instanceof Element) {
    if (key === 'text') return value.textContent?.replace(/\s+/g, ' ').trim() ?? '';
    if (key in value) return (value as unknown as Record<string, unknown>)[key];
    return value.hasAttribute(key) ? value.getAttribute(key) : undefined;
  }
  if (typeof value !== 'object' && typeof value !== 'function') return undefined;
  if (value instanceof Map) return value.get(key);
  return (value as Record<string, unknown>)[key];
}

/** El valor en la ruta; en un arreglo, `pedidos.0.total` toma el índice y `pedidos.length` su largo. */
function readSortPath(item: unknown, path: string, get: (value: unknown, key: string) => unknown): unknown {
  if (!path) return item;
  let value = item;
  for (const key of path.split('.')) {
    if (value === null || value === undefined) return undefined;
    value = Array.isArray(value) || typeof value === 'string' ? (value as unknown as Record<string, unknown>)[key] : get(value, key);
  }
  return value;
}

/* ---------- Valores ---------- */

const ISO_DATE = /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/;
const NUMERIC = /^\s*[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?\s*$/i;

const isMissing = (value: unknown): boolean =>
  value === null ||
  value === undefined ||
  (typeof value === 'number' && Number.isNaN(value)) ||
  (value instanceof Date && Number.isNaN(value.getTime()));

function toTime(value: unknown): number | null {
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim()) {
    // Una fecha sin hora es ese día aquí, no la medianoche de Greenwich.
    const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
    if (day) return new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3])).getTime();
    const time = Date.parse(value.trim());
    return Number.isNaN(time) ? null : time;
  }
  return null;
}

function toNumber(value: unknown): number | bigint | null {
  if (typeof value === 'number' || typeof value === 'bigint') return value;
  if (typeof value === 'boolean') return Number(value);
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'string' && NUMERIC.test(value)) return Number(value);
  return null;
}

const cmp = (a: number | bigint | string, b: number | bigint | string): number => (a < b ? -1 : a > b ? 1 : 0);

/** Especies en `auto`, en este orden cuando se mezclan: números, textos, fechas, booleanos, objetos. */
function rank(value: unknown): number {
  if (typeof value === 'number' || typeof value === 'bigint') return 0;
  if (typeof value === 'string') return ISO_DATE.test(value.trim()) ? 2 : 1;
  if (value instanceof Date) return 2;
  if (typeof value === 'boolean') return 3;
  return 4;
}

/* ---------- Tipos ---------- */

const collators = new Map<string, Intl.Collator>();
function collator(key: Readonly<SortKey>, strict: boolean): Intl.Collator {
  const locales = key.locale === undefined ? undefined : typeof key.locale === 'string' ? [key.locale] : [...key.locale];
  const sensitivity = strict || key.caseSensitive ? 'variant' : 'accent';
  // Sin `caseSensitive`, mayúsculas y minúsculas valen lo mismo.
  const id = `${locales?.join(',') ?? ''}|${sensitivity}|${key.natural !== false}`;
  let found = collators.get(id);
  if (!found) {
    found = new Intl.Collator(locales, { numeric: key.natural !== false, sensitivity, caseFirst: 'upper' });
    collators.set(id, found);
  }
  return found;
}

/** Texto en orden alfabético del idioma; sin `caseSensitive`, «a» y «A» empatan y decide el siguiente criterio. */
const compareText: SortTypeComparator = (a, b, key) => {
  const x = a instanceof Date ? a.toISOString() : String(a);
  const y = b instanceof Date ? b.toISOString() : String(b);
  return collator(key, false).compare(x, y);
};

const compareNumber: SortTypeComparator = (a, b, key) => {
  const x = toNumber(a);
  const y = toNumber(b);
  if (x === null || y === null) return x === null && y === null ? compareText(a, b, key) : x === null ? 1 : -1;
  if (typeof x === 'bigint' || typeof y === 'bigint') {
    // BigInt y número juntos: si el número no es entero, se compara por su parte entera y luego la fracción.
    const big = (v: number | bigint) => (typeof v === 'bigint' ? v : BigInt(Math.trunc(v)));
    return cmp(big(x), big(y)) || cmp(typeof x === 'number' ? x % 1 : 0, typeof y === 'number' ? y % 1 : 0);
  }
  return cmp(x, y);
};

const compareDate: SortTypeComparator = (a, b, key) => {
  const x = toTime(a);
  const y = toTime(b);
  if (x === null || y === null) return x === null && y === null ? compareText(a, b, key) : x === null ? 1 : -1;
  return cmp(x, y);
};

const truthy = (value: unknown): boolean => (typeof value === 'string' ? !['', '0', 'false', 'no', 'off'].includes(value.trim().toLowerCase()) : Boolean(value));

const TYPES: Record<string, SortTypeComparator> = {
  string: compareText,
  number: compareNumber,
  date: compareDate,
  boolean: (a, b) => Number(truthy(a)) - Number(truthy(b)),
  length: (a, b) => {
    const size = (v: unknown) => (typeof v === 'string' || Array.isArray(v) ? v.length : v instanceof Map || v instanceof Set ? v.size : 0);
    return size(a) - size(b);
  },
  auto: (a, b, key) => {
    const ra = rank(a);
    const rb = rank(b);
    if (ra !== rb) return ra - rb;
    if (ra === 0) return compareNumber(a, b, key);
    if (ra === 2) return compareDate(a, b, key);
    if (ra === 3) return Number(a) - Number(b);
    if (ra === 1) return compareText(a, b, key);
    if (Array.isArray(a) && Array.isArray(b)) {
      // Arreglos: elemento a elemento, y el más corto antes.
      for (let i = 0; i < Math.min(a.length, b.length); i++) {
        const order = TYPES['auto']!(a[i], b[i], key);
        if (order) return order;
      }
      return a.length - b.length;
    }
    return 0;
  },
};

/**
 * Añade un tipo de orden que luego se usa por su nombre:
 *
 *     defineSortType('talla', (a, b) => TALLAS.indexOf(a) - TALLAS.indexOf(b));
 *     sortItems(camisas, 'talla:talla');
 */
export function defineSortType(name: string, comparator: SortTypeComparator): void {
  TYPES[name] = comparator;
}

/* ---------- Criterios ---------- */

/**
 * Lee un criterio escrito: `[-|+]ruta[:modificador…]`. Modificadores: un tipo
 * (`string`, `number`, `date`, `boolean`, `length`, `auto` o uno propio),
 * `asc`/`desc`, `cs` (distingue mayúsculas), `raw` (sin orden natural),
 * `nulls-first`/`nulls-last`, `locale=es` y una prioridad `[alta|media|baja]`
 * (con `[…|*]` lo demás va delante).
 */
function parseKey(text: string): SortKey {
  const priorityMatch = /:\[([^\]]*)\]/.exec(text);
  const source = priorityMatch ? text.replace(priorityMatch[0], '') : text;
  const [head = '', ...mods] = source.split(':').map((one) => one.trim());
  const key: SortKey = {};
  let path = head;
  if (path.startsWith('-')) {
    key.order = 'desc';
    path = path.slice(1);
  } else if (path.startsWith('+')) path = path.slice(1);
  key.by = path;
  for (const mod of mods) {
    if (!mod) continue;
    if (mod === 'asc' || mod === 'desc') key.order = mod;
    else if (mod === 'cs') key.caseSensitive = true;
    else if (mod === 'ci') key.caseSensitive = false;
    else if (mod === 'raw') key.natural = false;
    else if (mod === 'natural') key.natural = true;
    else if (mod === 'nulls-first' || mod === 'nulls-last') key.nulls = mod === 'nulls-first' ? 'first' : 'last';
    else if (mod.startsWith('locale=')) key.locale = mod.slice(7);
    else key.type = mod;
  }
  if (priorityMatch) {
    const values = priorityMatch[1]!.split('|').map((one) => one.trim());
    const star = values.indexOf('*');
    if (star >= 0) {
      values.splice(star, 1);
      key.rest = 'first';
    }
    key.priority = values;
  }
  return key;
}

/** Separa por comas fuera de los corchetes de prioridad. */
function splitKeys(text: string): string[] {
  const keys: string[] = [];
  let depth = 0;
  let current = '';
  for (const char of text) {
    if (char === '[') depth++;
    if (char === ']') depth = Math.max(0, depth - 1);
    if (char === ',' && depth === 0) {
      keys.push(current);
      current = '';
    } else current += char;
  }
  keys.push(current);
  return keys.map((one) => one.trim()).filter(Boolean);
}

/** Los criterios de una especificación, ya completos con las opciones generales. */
export function parseSort(spec: Exclude<SortSpec, (a: unknown, b: unknown) => number>, options: SortOptions = {}): SortKey[] {
  const list = typeof spec === 'string' ? splitKeys(spec) : Array.isArray(spec) ? spec : [spec as SortKey];
  return list.map((one) => {
    const key = typeof one === 'string' ? parseKey(one) : { ...one };
    key.caseSensitive ??= options.caseSensitive;
    key.natural ??= options.natural;
    key.locale ??= options.locale;
    key.nulls ??= options.nulls;
    return key;
  });
}

function keyComparator(key: SortKey, get: (value: unknown, k: string) => unknown): Comparator {
  const by = key.by;
  const read = typeof by === 'function' ? by : (item: unknown) => readSortPath(item, by ?? '', get);
  const sign = key.order === 'desc' ? -1 : 1;
  const nulls = key.nulls === 'first' ? -1 : 1;
  const typeName = key.type ?? 'auto';
  const type = TYPES[typeName];
  if (!type && !key.compare) throw new Error(`iron-sort: tipo de orden desconocido «${typeName}»`);
  const priority = key.priority;
  const rest = key.rest === 'first' ? -1 : priority ? priority.length : 0;
  const place = (value: unknown): number => {
    if (!priority) return 0;
    const index = priority.findIndex((one) => one === value || (one !== null && value !== null && String(one).toLowerCase() === String(value).toLowerCase()));
    return index < 0 ? rest : index;
  };
  const compareValues = key.compare ?? ((a: unknown, b: unknown) => type!(a, b, key));
  return (a, b) => {
    const x = read(a);
    const y = read(b);
    const mx = isMissing(x);
    const my = isMissing(y);
    // Los nulos van al final (o al principio) también en orden descendente.
    if (mx || my) return mx && my ? 0 : mx ? nulls : -nulls;
    if (priority) {
      const order = place(x) - place(y);
      if (order) return order * sign;
      if (place(x) !== rest) return 0;
    }
    return (compareValues(x, y) || 0) * sign;
  };
}

/** Prepara el orden una sola vez; devuelve un comparador para `Array.prototype.sort`. */
export function compileSort(spec: SortSpec | null | undefined, options: SortOptions = {}): Comparator {
  if (spec === null || spec === undefined || spec === '') return () => 0;
  if (typeof spec === 'function') return spec;
  const get = options.get ?? defaultSortGet;
  const comparators = parseSort(spec, options).map((key) => keyComparator(key, get));
  return (a, b) => {
    for (const compare of comparators) {
      const order = compare(a, b);
      if (order) return order;
    }
    return 0;
  };
}

/** Una copia ordenada; el orden es estable (los empates conservan su orden). */
export function sortItems<T>(items: Iterable<T>, spec: SortSpec | null | undefined, options?: SortOptions): T[] {
  const list = Array.from(items);
  if (spec === null || spec === undefined || spec === '') return list;
  const compare = compileSort(spec, options);
  // Por posiciones: `sort` pone los `undefined` al final sin preguntar al comparador.
  return list
    .map((_, i) => i)
    .sort((i, j) => compare(list[i], list[j]) || i - j)
    .map((i) => list[i]!);
}

/** Los nombres de los tipos disponibles. */
export const sortTypeNames = (): string[] => Object.keys(TYPES);
