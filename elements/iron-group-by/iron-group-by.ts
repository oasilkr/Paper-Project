/**
 * `iron-group-by`: el motor de `iron-group`. Propio de Paper: no hay
 * original en Polymer. Sin Lit ni navegador: usa solo `iron-aggregate` (los
 * cálculos de cada grupo) e `iron-sort-compare` (el orden de los grupos), que
 * tampoco tienen dependencias.
 *
 *     groupItems(ventas, 'región > alta:month', { aggregate: 'total: sum(importe)', sort: '-total' });
 *     groupItems(personas, 'edad:range=10');
 *     groupItems(personas, [{ by: (p) => p.nombre[0], name: 'inicial' }]);
 */
import { compileAggregate, type AggregateSpec } from '../iron-aggregate/iron-aggregate.js';
import { compileSort, type SortSpec } from '../iron-sort-compare/iron-sort-compare.js';

/** Intervalos de fecha (en UTC, como las fechas ISO sin hora). */
export type DateInterval = 'year' | 'quarter' | 'month' | 'week' | 'day' | 'hour' | 'weekday' | 'monthOfYear';

/** Una parte de la clave de agrupamiento. */
export interface GroupKey {
  /** Ruta con puntos o función que saca el valor. */
  by?: string | ((item: unknown) => unknown) | undefined;
  /** Su nombre en `group.keys`; por defecto, la ruta. */
  name?: string | undefined;
  /** Cubos de ancho fijo: `range: 10` junta 30–40. Empiezan en `origin` (0). */
  range?: number | undefined;
  origin?: number | undefined;
  /** Cubos con límites propios: `[18, 65]` da `<18`, `18–65` y `≥65`. */
  ranges?: readonly number[] | undefined;
  /** Por intervalos de fecha. */
  date?: DateInterval | undefined;
  /** Por las primeras letras del texto (1 por defecto con `letter`). */
  letters?: number | undefined;
  /** Si el valor es un arreglo, el elemento entra en el grupo de cada valor. */
  each?: boolean | undefined;
  /** Texto sin distinguir mayúsculas ni acentos (el grupo se llama como el primero que aparece). */
  caseInsensitive?: boolean | undefined;
  /** El nombre visible de un valor de la clave. */
  label?: ((key: unknown) => string) | undefined;
}

/** Lo que acepta `groupItems`: texto (`'ciudad, rol > edad:range=10'`), una clave, o niveles de claves. */
export type GroupSpec =
  | string
  | ((item: unknown) => unknown)
  | GroupKey
  | readonly (string | GroupKey | ((item: unknown) => unknown) | readonly (string | GroupKey)[])[];

export interface GroupOptions {
  /** Cálculos de cada grupo, con la sintaxis de `iron-aggregate`: `'total: sum(importe), media: avg(edad)'`. */
  aggregate?: AggregateSpec | undefined;
  /** Redondeo de los cálculos. */
  precision?: number | undefined;
  /** Orden de los grupos, con la sintaxis de `iron-sort`: `'key'`, `'-count'`, `'-total'`. Por defecto, por aparición. */
  sort?: SortSpec | undefined;
  /** Los elementos sin valor: en un grupo al final (`last`, por defecto), al principio (`first`) o fuera (`skip`). */
  nulls?: 'first' | 'last' | 'skip' | undefined;
  /** Nombre del grupo sin valor. Por defecto «(sin valor)». */
  emptyLabel?: string | undefined;
  /** Idioma de los nombres de días y meses. */
  locale?: string | undefined;
  /** Cambia cada grupo terminado (con sus subgrupos y cálculos) por lo que devuelva. */
  transform?: ((group: Group) => unknown) | undefined;
  /** Lee una parte de un valor; por defecto, propiedades y, en elementos, atributos y `text`. */
  get?: ((value: unknown, key: string) => unknown) | undefined;
}

/** Un grupo. Los cálculos de `aggregate` van como propiedades más. */
export interface Group<T = unknown> {
  /** El valor de la clave; con clave compuesta, un arreglo. `null` en el grupo sin valor. */
  key: unknown;
  /** Cada parte de la clave por su nombre. */
  keys: Record<string, unknown>;
  label: string;
  /** Las claves de los grupos de arriba y la propia. */
  path: unknown[];
  level: number;
  items: T[];
  count: number;
  /** Los subgrupos, si hay más niveles. */
  groups?: Group<T>[];
  [aggregate: string]: unknown;
}

const RESERVED = new Set(['key', 'keys', 'label', 'path', 'level', 'items', 'count', 'groups']);

/* ---------- Lectura ---------- */

/** Lee una parte: propiedad; en un elemento, también `text` (su texto) y atributos. */
export function defaultGroupGet(value: unknown, key: string): unknown {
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

function readGroupPath(item: unknown, path: string, get: (value: unknown, key: string) => unknown): unknown {
  if (!path) return item;
  let value = item;
  for (const key of path.split('.')) {
    if (value === null || value === undefined) return undefined;
    value = Array.isArray(value) || typeof value === 'string' ? (value as unknown as Record<string, unknown>)[key] : get(value, key);
  }
  return value;
}

const isMissing = (value: unknown): boolean =>
  value === null ||
  value === undefined ||
  value === '' ||
  (typeof value === 'number' && Number.isNaN(value)) ||
  (value instanceof Date && Number.isNaN(value.getTime()));

const NUMERIC = /^\s*[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?\s*$/i;
const toNumber = (value: unknown): number | null =>
  typeof value === 'number'
    ? value
    : typeof value === 'bigint'
      ? Number(value)
      : typeof value === 'string' && NUMERIC.test(value)
        ? Number(value)
        : value instanceof Date
          ? value.getTime()
          : null;

function toDate(value: unknown): Date | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'number') return new Date(value);
  if (typeof value === 'string' && value.trim()) {
    const time = Date.parse(value.trim());
    return Number.isNaN(time) ? null : new Date(time);
  }
  return null;
}

/* ---------- Claves ---------- */

const pad = (n: number, size = 2): string => String(n).padStart(size, '0');
const fold = (text: string): string => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** Una parte ya preparada: da el valor (o valores con `each`) y el nombre visible. */
type Part = { name: string; values: (item: unknown) => unknown[]; label: (key: unknown) => string };

function datePart(interval: DateInterval, value: unknown): unknown {
  const date = toDate(value);
  if (!date) return null;
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth();
  switch (interval) {
    case 'year':
      return String(y);
    case 'quarter':
      return `${y}-T${Math.floor(m / 3) + 1}`;
    case 'month':
      return `${y}-${pad(m + 1)}`;
    case 'day':
      return `${y}-${pad(m + 1)}-${pad(date.getUTCDate())}`;
    case 'hour':
      return `${y}-${pad(m + 1)}-${pad(date.getUTCDate())} ${pad(date.getUTCHours())}:00`;
    case 'week': {
      // Semana ISO: la del jueves; el año puede ser el de al lado.
      const day = new Date(Date.UTC(y, m, date.getUTCDate()));
      const weekday = day.getUTCDay() || 7;
      day.setUTCDate(day.getUTCDate() + 4 - weekday);
      const start = Date.UTC(day.getUTCFullYear(), 0, 1);
      const week = Math.ceil(((day.getTime() - start) / 86400000 + 1) / 7);
      return `${day.getUTCFullYear()}-S${pad(week)}`;
    }
    case 'weekday':
      return date.getUTCDay() || 7;
    case 'monthOfYear':
      return m + 1;
  }
}

function dateLabel(interval: DateInterval, key: unknown, locale: string | undefined): string {
  if (interval === 'weekday') {
    // 2024-01-01 fue lunes.
    return new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, Number(key))));
  }
  if (interval === 'monthOfYear') return new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, Number(key) - 1, 1)));
  return String(key);
}

const formatNumber = (n: number): string => (Number.isInteger(n) ? String(n) : String(Number(n.toFixed(6))));

function preparePart(key: GroupKey, options: GroupOptions, get: (value: unknown, k: string) => unknown): Part {
  const by = key.by;
  const read = typeof by === 'function' ? by : (item: unknown) => readGroupPath(item, by ?? '', get);
  const name = key.name ?? (typeof by === 'string' && by ? by : 'key');
  const locale = options.locale;
  let transform: (value: unknown) => unknown = (value) => value;
  let label: (k: unknown) => string = (k) => (k instanceof Date ? k.toISOString() : typeof k === 'object' && k !== null ? JSON.stringify(k) : String(k));
  const range = key.range;
  const ranges = key.ranges ? [...key.ranges].sort((a, b) => a - b) : undefined;
  if (range !== undefined && range > 0) {
    const origin = key.origin ?? 0;
    transform = (value) => {
      const n = toNumber(value);
      return n === null ? null : origin + Math.floor((n - origin) / range) * range;
    };
    label = (k) => `${formatNumber(Number(k))}–${formatNumber(Number(k) + range)}`;
  } else if (ranges?.length) {
    transform = (value) => {
      const n = toNumber(value);
      if (n === null) return null;
      let from = -Infinity;
      for (const limit of ranges) if (n >= limit) from = limit;
      return from;
    };
    label = (k) => {
      const from = Number(k);
      if (from === -Infinity) return `<${formatNumber(ranges[0]!)}`;
      const next = ranges.find((limit) => limit > from);
      return next === undefined ? `≥${formatNumber(from)}` : `${formatNumber(from)}–${formatNumber(next)}`;
    };
  } else if (key.date) {
    const interval = key.date;
    transform = (value) => datePart(interval, value);
    label = (k) => dateLabel(interval, k, locale);
  } else if (key.letters !== undefined) {
    const n = Math.max(1, key.letters);
    transform = (value) => (isMissing(value) ? null : String(value).trim().slice(0, n).toLocaleUpperCase(locale));
  }
  if (key.label) label = key.label;
  const values = (item: unknown): unknown[] => {
    const raw = read(item);
    const list = key.each && Array.isArray(raw) ? (raw.length ? raw : [null]) : [raw];
    return list.map((one) => (isMissing(one) ? null : transform(one))).map((one) => (isMissing(one) ? null : one));
  };
  return { name, values, label };
}

/**
 * Lee una parte escrita: `ruta[:modificador…]`. Modificadores: `range=10`
 * (con `origin=5`), `ranges=18|65`, un intervalo de fecha (`year`, `quarter`,
 * `month`, `week`, `day`, `hour`, `weekday`, `monthOfYear`), `letter` o
 * `letters=2`, `each`, `ci`, y `as=nombre`.
 */
function parsePart(text: string): GroupKey {
  const [path = '', ...mods] = text.split(':').map((one) => one.trim());
  const key: GroupKey = { by: path };
  for (const mod of mods) {
    const [name = '', value = ''] = mod.split('=').map((one) => one.trim());
    if (name === 'range') key.range = Number(value);
    else if (name === 'origin') key.origin = Number(value);
    else if (name === 'ranges') key.ranges = value.split('|').map(Number).filter((n) => !Number.isNaN(n));
    else if (name === 'letter') key.letters = 1;
    else if (name === 'letters') key.letters = Number(value) || 1;
    else if (name === 'each') key.each = true;
    else if (name === 'ci') key.caseInsensitive = true;
    else if (name === 'as') key.name = value;
    else if (['year', 'quarter', 'month', 'week', 'day', 'hour', 'weekday', 'monthOfYear'].includes(name)) key.date = name as DateInterval;
    else if (name) throw new Error(`iron-group: modificador desconocido «${name}»`);
  }
  return key;
}

/** Los niveles de una especificación: cada nivel, sus partes. */
export function parseGroup(spec: GroupSpec): GroupKey[][] {
  const one = (part: string | GroupKey | ((item: unknown) => unknown)): GroupKey =>
    typeof part === 'string' ? parsePart(part) : typeof part === 'function' ? { by: part } : { ...part };
  if (typeof spec === 'string') {
    return spec
      .split('>')
      .map((level) => level.split(',').map((part) => part.trim()).filter(Boolean).map(one))
      .filter((level) => level.length);
  }
  if (typeof spec === 'function' || !Array.isArray(spec)) return [[one(spec as GroupKey)]];
  return (spec as readonly unknown[]).map((level) => (Array.isArray(level) ? level.map(one) : [one(level as GroupKey)]));
}

/* ---------- Agrupar ---------- */

/** Igualdad de claves: fechas por su tiempo, objetos por su JSON. */
const identity = (value: unknown, ci: boolean): unknown =>
  value instanceof Date
    ? `date:${value.getTime()}`
    : typeof value === 'object' && value !== null
      ? `json:${JSON.stringify(value)}`
      : ci && typeof value === 'string'
        ? `ci:${fold(value)}`
        : value;

/** Todas las combinaciones de los valores de cada parte (con `each` puede haber varias). */
function combinations(lists: unknown[][]): unknown[][] {
  return lists.reduce<unknown[][]>((acc, list) => acc.flatMap((prefix) => list.map((value) => [...prefix, value])), [[]]);
}

type Level = { parts: Part[]; ci: boolean[] };

function groupLevel<T>(items: T[], levels: Level[], depth: number, path: unknown[], options: GroupOptions, calc: ((items: Iterable<unknown>) => Record<string, unknown>) | null): unknown[] {
  const level = levels[depth]!;
  const emptyLabel = options.emptyLabel ?? '(sin valor)';
  const buckets = new Map<string, { values: unknown[]; items: T[] }>();
  for (const item of items) {
    for (const values of combinations(level.parts.map((part) => part.values(item)))) {
      const empty = values.every((value) => value === null);
      if (empty && options.nulls === 'skip') continue;
      const id = JSON.stringify(values.map((value, i) => {
        const found = identity(value, level.ci[i]!);
        return typeof found === 'number' && !Number.isFinite(found) ? String(found) : found;
      }));
      let bucket = buckets.get(id);
      if (!bucket) {
        bucket = { values, items: [] };
        buckets.set(id, bucket);
      }
      if (bucket.items.at(-1) !== item) bucket.items.push(item);
    }
  }
  let groups: Group<T>[] = [];
  for (const { values, items: members } of buckets.values()) {
    const empty = values.every((value) => value === null);
    const keys: Record<string, unknown> = {};
    level.parts.forEach((part, i) => (keys[part.name] = values[i]));
    const key = values.length === 1 ? values[0] : values;
    const label = empty
      ? emptyLabel
      : level.parts.map((part, i) => (values[i] === null ? emptyLabel : part.label(values[i]))).join(' · ');
    const group: Group<T> = { key, keys, label, path: [...path, key], level: depth, items: members, count: members.length };
    if (calc) {
      for (const [name, value] of Object.entries(calc(members))) {
        if (RESERVED.has(name)) throw new Error(`iron-group: «${name}» es una propiedad del grupo; usa otro nombre`);
        group[name] = value;
      }
    }
    groups.push(group);
  }
  if (options.sort) groups.sort(compileSort(options.sort, { locale: options.locale }));
  // El grupo sin valor va al final (o al principio), también tras ordenar.
  const isEmpty = (group: Group<T>) => (Array.isArray(group.key) ? group.key.every((value) => value === null) : group.key === null);
  const without = groups.filter((group) => !isEmpty(group));
  const nulls = groups.filter(isEmpty);
  groups = options.nulls === 'first' ? [...nulls, ...without] : [...without, ...nulls];
  if (depth + 1 < levels.length) {
    for (const group of groups) group.groups = groupLevel(group.items, levels, depth + 1, group.path, options, calc) as Group<T>[];
  }
  return options.transform ? groups.map((group) => options.transform!(group as Group)) : groups;
}

/** Prepara el agrupamiento una sola vez; devuelve la función que agrupa una colección. */
export function compileGroup(spec: GroupSpec, options: GroupOptions = {}): <T>(items: Iterable<T>) => Group<T>[] {
  const get = options.get ?? defaultGroupGet;
  const levels: Level[] = parseGroup(spec).map((level) => ({
    parts: level.map((key) => preparePart(key, options, get)),
    ci: level.map((key) => Boolean(key.caseInsensitive)),
  }));
  const calc = options.aggregate ? compileAggregate(options.aggregate, { precision: options.precision, get }) : null;
  return <T>(items: Iterable<T>) => (levels.length ? (groupLevel(Array.from(items), levels, 0, [], options, calc) as Group<T>[]) : []);
}

/** Agrupa una colección (arreglo, `Set`, generador…). */
export function groupItems<T>(items: Iterable<T>, spec: GroupSpec, options?: GroupOptions): Group<T>[] {
  return compileGroup(spec, options)(items);
}

/** Una fila de `flattenGroups`: un grupo (cabecera) o, con `items`, uno de sus elementos. */
export type GroupRow<T = unknown> = (Group<T> & { isGroup: true; isItem: false }) | { isGroup: false; isItem: true; item: T; group: Group<T>; level: number };

/**
 * Los grupos de todos los niveles en una sola lista, cada uno seguido de sus
 * subgrupos; con `items: true`, también sus elementos. Para dibujarlos con
 * una lista (`iron-list`) con cabeceras.
 */
export function flattenGroups<T>(groups: readonly Group<T>[], options: { items?: boolean | undefined } = {}): GroupRow<T>[] {
  const rows: GroupRow<T>[] = [];
  const walk = (list: readonly Group<T>[]) => {
    for (const group of list) {
      rows.push({ ...group, isGroup: true, isItem: false });
      if (group.groups) walk(group.groups);
      else if (options.items) for (const item of group.items) rows.push({ isGroup: false, isItem: true, item, group, level: group.level + 1 });
    }
  };
  walk(groups);
  return rows;
}
