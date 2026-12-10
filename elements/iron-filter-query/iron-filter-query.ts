/**
 * `iron-filter-query`: el motor de `iron-filter`, condiciones al estilo de las
 * consultas de MongoDB y una búsqueda de texto corta para lo sencillo. Propio
 * de Paper: no hay original en Polymer. Sin dependencias (ni Lit): sirve en
 * cualquier proyecto de JavaScript, en el navegador o en Node.
 *
 *     filterItems(personas, { edad: { $gte: 18 }, 'dirección.ciudad': 'Lima' });
 *     filterItems(personas, 'ana -pérez edad>=18 ciudad:lima OR rol=admin');
 */

/** Una condición: un objeto con rutas y operadores, un texto de búsqueda o una función. */
export type FilterQuery = string | Record<string, unknown> | ((item: unknown) => boolean);

/** Cómo se leen y comparan los valores. */
export interface FilterOptions {
  /** Rutas donde busca el texto libre; sin ellas, en todo el objeto (o el texto de un elemento). */
  fields?: readonly string[] | undefined;
  /** Distingue mayúsculas en `$contains`, `$startsWith`, `$endsWith`, `$search` y el texto libre. */
  caseSensitive?: boolean;
  /** Distingue acentos en esos mismos operadores. */
  diacriticSensitive?: boolean;
  /** Operadores solo para esta consulta, además de los globales. */
  operators?: Readonly<Record<string, FilterOperator>> | undefined;
  /** Lee una parte de un valor; por defecto, propiedades y, en elementos, atributos y `text`. */
  get?: ((value: unknown, key: string) => unknown) | undefined;
}

/** Contexto que recibe un operador. */
export interface OperatorContext {
  /** El elemento entero que se filtra. */
  item: unknown;
  /** Todos los operandos del mismo objeto (`$options` junto a `$regex`, por ejemplo). */
  siblings: Readonly<Record<string, unknown>>;
  options: Required<Pick<FilterOptions, 'caseSensitive' | 'diacriticSensitive'>> & FilterOptions;
  /** Igualdad, orden y texto tal como los usan los operadores propios. */
  equals(a: unknown, b: unknown): boolean;
  compare(a: unknown, b: unknown): number | null;
  text(value: unknown): string;
  /** Una condición anidada sobre un valor (como hace `$elemMatch`). */
  test(value: unknown, condition: unknown): boolean;
}

/**
 * Un operador recibe el valor del campo (un arreglo entero si el campo lo es),
 * el operando y el contexto. Con `each: true` se prueba con cada elemento de
 * un arreglo y basta con que uno cumpla, como hace `$eq`.
 */
export type FilterOperator =
  | ((value: unknown, operand: unknown, context: OperatorContext) => boolean)
  | { each?: boolean; test: (value: unknown, operand: unknown, context: OperatorContext) => boolean };

type Normalized = { each: boolean; test: (value: unknown, operand: unknown, context: OperatorContext) => boolean };
type Predicate = (item: unknown) => boolean;

const MISSING = Symbol('sin valor');
const isPlain = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value) && !(value instanceof Date) && !(value instanceof RegExp);
const isOperatorObject = (value: unknown): value is Record<string, unknown> => {
  if (!isPlain(value)) return false;
  const keys = Object.keys(value);
  return keys.length > 0 && keys.every((key) => key.startsWith('$'));
};
const ISO_DATE = /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/;
const NUMERIC = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;

/* ---------- Lectura de rutas ---------- */

/** Lee una parte: propiedad; en un elemento, también `text` (su texto) y atributos. */
export function defaultFilterGet(value: unknown, key: string): unknown {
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

/**
 * Valores en `path` (con puntos: `dirección.ciudad`). Al pasar por un arreglo
 * sigue por cada elemento salvo que la parte sea un índice: `pedidos.total`
 * da el total de cada pedido; `pedidos.0.total`, solo el del primero.
 */
export function readPathValues(item: unknown, path: string, get: (value: unknown, key: string) => unknown = defaultFilterGet): unknown[] {
  if (path === '' || path === '$') return [item];
  let current: unknown[] = [item];
  for (const key of path.split('.')) {
    const next: unknown[] = [];
    for (const value of current) {
      if (Array.isArray(value) && !/^\d+$/.test(key)) {
        for (const one of value) {
          const found = get(one, key);
          if (found !== undefined) next.push(found);
        }
      } else {
        const found = get(value, key);
        if (found !== undefined) next.push(found);
      }
    }
    current = next;
    if (current.length === 0) break;
  }
  return current;
}

/** El primer valor de la ruta, o `undefined`. */
export const readPath = (item: unknown, path: string, get?: (value: unknown, key: string) => unknown): unknown =>
  readPathValues(item, path, get)[0];

/* ---------- Comparación ---------- */

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'variant' });

function toTime(value: unknown): number | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.getTime();
  if (typeof value === 'string' && ISO_DATE.test(value.trim())) {
    const time = Date.parse(value.trim());
    return Number.isNaN(time) ? null : time;
  }
  return null;
}

function toNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isNaN(value) ? null : value;
  if (typeof value === 'string' && NUMERIC.test(value.trim())) return Number(value);
  return null;
}

/** Pone dos valores en la misma especie: fechas, números o texto. */
function coerce(a: unknown, b: unknown): [unknown, unknown] {
  if (a instanceof Date || b instanceof Date) {
    const ta = toTime(a);
    const tb = toTime(b);
    if (ta !== null && tb !== null) return [ta, tb];
  }
  if (typeof a === 'number' || typeof b === 'number') {
    const na = toNumber(a);
    const nb = toNumber(b);
    if (na !== null && nb !== null) return [na, nb];
  }
  return [a, b];
}

function equals(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a === null || a === undefined || b === null || b === undefined) return a == b;
  const [x, y] = coerce(a, b);
  if (x === y) return true;
  if (Array.isArray(x) && Array.isArray(y)) return x.length === y.length && x.every((one, i) => equals(one, y[i]));
  if (isPlain(x) && isPlain(y)) {
    const keys = Object.keys(x);
    return keys.length === Object.keys(y).length && keys.every((key) => equals(x[key], y[key]));
  }
  return false;
}

/** Orden de dos valores; `null` si no se pueden comparar (número con texto, por ejemplo). */
function compare(a: unknown, b: unknown): number | null {
  if (a === null || a === undefined || b === null || b === undefined) return null;
  const [x, y] = coerce(a, b);
  if (typeof x === 'number' && typeof y === 'number') return x === y ? 0 : x < y ? -1 : 1;
  if (typeof x === 'string' && typeof y === 'string') return collator.compare(x, y);
  if (typeof x === 'boolean' && typeof y === 'boolean') return Number(x) - Number(y);
  if (typeof x === 'bigint' && typeof y === 'bigint') return x === y ? 0 : x < y ? -1 : 1;
  return null;
}

function typeOf(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (value instanceof Date) return 'date';
  if (value instanceof RegExp) return 'regexp';
  return typeof value;
}

/* ---------- Texto ---------- */

function textFor(options: FilterOptions): (value: unknown) => string {
  return (value) => {
    let text = value instanceof Date ? value.toISOString() : String(value ?? '');
    if (!options.diacriticSensitive) text = text.normalize('NFD').replace(/\p{Diacritic}/gu, '');
    if (!options.caseSensitive) text = text.toLocaleLowerCase();
    return text;
  };
}

/** Los textos y números de un valor, hasta cierta profundidad: donde busca el texto libre. */
function collectText(value: unknown, out: string[], depth = 0, seen = new Set<unknown>()): string[] {
  if (value === null || value === undefined || depth > 6) return out;
  if (typeof value === 'string') out.push(value);
  else if (typeof value === 'number' || typeof value === 'bigint' || typeof value === 'boolean') out.push(String(value));
  else if (value instanceof Date) out.push(value.toISOString());
  else if (typeof Element !== 'undefined' && value instanceof Element) out.push(String(defaultFilterGet(value, 'text')));
  else if (typeof value === 'object' && !seen.has(value)) {
    seen.add(value);
    for (const one of Array.isArray(value) ? value : Object.values(value)) collectText(one, out, depth + 1, seen);
  }
  return out;
}

function toRegExp(pattern: unknown, flags?: unknown): RegExp | null {
  if (pattern instanceof RegExp) return typeof flags === 'string' ? new RegExp(pattern.source, flags) : pattern;
  if (typeof pattern !== 'string') return null;
  const literal = /^\/(.+)\/([dgimsuvy]*)$/s.exec(pattern);
  try {
    return literal ? new RegExp(literal[1]!, literal[2]) : new RegExp(pattern, typeof flags === 'string' ? flags : '');
  } catch {
    return null;
  }
}

const testRegExp = (re: RegExp, value: unknown): boolean => {
  if (typeof value !== 'string' && typeof value !== 'number') return false;
  re.lastIndex = 0;
  return re.test(String(value));
};

/* ---------- Operadores ---------- */

const normalize = (operator: FilterOperator): Normalized =>
  typeof operator === 'function' ? { each: true, test: operator } : { each: operator.each ?? false, test: operator.test };

const listOf = (operand: unknown): unknown[] => (Array.isArray(operand) ? operand : [operand]);

const BUILT_IN: Record<string, FilterOperator> = {
  $eq: { each: true, test: (value, operand) => (operand instanceof RegExp ? testRegExp(operand, value) : equals(value, operand)) },
  $gt: { each: true, test: (value, operand) => { const order = compare(value, operand); return order !== null && order > 0; } },
  $gte: { each: true, test: (value, operand) => { const order = compare(value, operand); return order !== null && order >= 0; } },
  $lt: { each: true, test: (value, operand) => { const order = compare(value, operand); return order !== null && order < 0; } },
  $lte: { each: true, test: (value, operand) => { const order = compare(value, operand); return order !== null && order <= 0; } },
  $between: {
    each: true,
    test: (value, operand) => {
      const [low, high] = listOf(operand);
      const above = low === undefined || low === null || (compare(value, low) ?? -1) >= 0;
      const below = high === undefined || high === null || (compare(value, high) ?? 1) <= 0;
      return above && below && compare(value, low ?? high) !== null;
    },
  },
  $in: {
    each: true,
    test: (value, operand) => listOf(operand).some((one) => (one instanceof RegExp ? testRegExp(one, value) : equals(value, one))),
  },
  $regex: { each: true, test: (value, operand, context) => { const re = toRegExp(operand, context.siblings['$options']); return re !== null && testRegExp(re, value); } },
  $options: { each: false, test: () => true },
  $contains: { each: true, test: (value, operand, context) => value !== null && value !== undefined && context.text(value).includes(context.text(operand)) },
  $startsWith: { each: true, test: (value, operand, context) => value !== null && value !== undefined && context.text(value).startsWith(context.text(operand)) },
  $endsWith: { each: true, test: (value, operand, context) => value !== null && value !== undefined && context.text(value).endsWith(context.text(operand)) },
  /** Como el texto libre: todas las palabras, en cualquier orden. */
  $search: {
    each: false,
    test: (value, operand, context) => {
      const haystack = collectText(value, []).map(context.text).join('\n');
      return context.text(operand).split(/\s+/).filter(Boolean).every((word) => haystack.includes(word));
    },
  },
  $type: { each: true, test: (value, operand) => listOf(operand).includes(typeOf(value)) },
  $empty: {
    each: false,
    test: (value, operand) => {
      const empty = value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0) || (isPlain(value) && Object.keys(value).length === 0);
      return empty === Boolean(operand);
    },
  },
  $size: { each: false, test: (value, operand, context) => Array.isArray(value) && context.test(value.length, operand) },
  $all: {
    each: false,
    test: (value, operand) => Array.isArray(value) && listOf(operand).every((wanted) => value.some((one) => equals(one, wanted))),
  },
  $elemMatch: { each: false, test: (value, operand, context) => Array.isArray(value) && value.some((one) => context.test(one, operand)) },
  $fn: { each: false, test: (value, operand, context) => typeof operand === 'function' && Boolean(operand(value, context.item)) },
};

/* Los que niegan miran el campo entero: `$ne: 'a'` no se cumple si algún elemento vale 'a'. */
const NEGATED: Record<string, string> = { $ne: '$eq', $nin: '$in', $notContains: '$contains' };

const registry: Record<string, Normalized> = Object.fromEntries(Object.entries(BUILT_IN).map(([name, op]) => [name, normalize(op)]));

/**
 * Añade un operador a todas las consultas. El nombre empieza por `$`.
 *
 *     defineOperator('$even', (value) => typeof value === 'number' && value % 2 === 0);
 *     filterItems(numeros, { n: { $even: true } });
 */
export function defineOperator(name: string, operator: FilterOperator): void {
  if (!name.startsWith('$')) throw new Error(`iron-filter: el operador «${name}» debe empezar por $`);
  registry[name] = normalize(operator);
}

/** Los nombres de los operadores disponibles. */
export const operatorNames = (): string[] => [...Object.keys(registry), ...Object.keys(NEGATED), '$exists', '$not', '$and', '$or', '$nor', '$where', '$text'];

/* ---------- Compilación ---------- */

interface Compiler {
  options: OperatorContext['options'];
  get: (value: unknown, key: string) => unknown;
  operators: Record<string, Normalized>;
  text: (value: unknown) => string;
}

function makeCompiler(options: FilterOptions): Compiler {
  const full = { ...options, caseSensitive: Boolean(options.caseSensitive), diacriticSensitive: Boolean(options.diacriticSensitive) };
  const own = Object.fromEntries(Object.entries(options.operators ?? {}).map(([name, op]) => [name, normalize(op)]));
  return { options: full, get: options.get ?? defaultFilterGet, operators: { ...registry, ...own }, text: textFor(full) };
}

function context(compiler: Compiler, item: unknown, siblings: Record<string, unknown>): OperatorContext {
  return {
    item,
    siblings,
    options: compiler.options,
    equals,
    compare,
    text: compiler.text,
    test: (value, condition) => fieldTest(compiler, condition)([value], item),
  };
}

/** Una condición sobre los valores leídos de un campo, o `MISSING` si no hay ninguno. */
type FieldTest = (values: unknown[] | typeof MISSING, item: unknown) => boolean;

function fieldTest(compiler: Compiler, condition: unknown): FieldTest {
  if (typeof condition === 'function') {
    const fn = condition as (value: unknown, item: unknown) => unknown;
    return (values, item) => values !== MISSING && values.some((one) => Boolean(fn(one, item)));
  }
  if (condition instanceof RegExp) return operatorTest(compiler, '$regex', condition, { $regex: condition });
  if (isOperatorObject(condition)) {
    const tests = Object.entries(condition).map(([name, operand]) => operatorTest(compiler, name, operand, condition));
    return (values, item) => tests.every((one) => one(values, item));
  }
  if (isPlain(condition)) {
    // Un objeto sin operadores: condiciones sobre las partes del valor.
    const nested = compileObject(compiler, condition);
    return (values) => values !== MISSING && values.some((one) => nested(one));
  }
  return operatorTest(compiler, '$eq', condition, { $eq: condition });
}

/** Con `each`, el valor del campo se prueba entero y, si es un arreglo, también cada elemento. */
function anyValue(values: unknown[], test: (one: unknown) => boolean, each: boolean): boolean {
  for (const value of values) {
    if (test(value)) return true;
    if (each && Array.isArray(value) && value.some(test)) return true;
  }
  return false;
}

function operatorTest(compiler: Compiler, name: string, operand: unknown, siblings: Record<string, unknown>): FieldTest {
  if (name === '$not') {
    const inner = fieldTest(compiler, operand);
    return (values, item) => !inner(values, item);
  }
  if (name === '$exists') return (values) => (values !== MISSING) === Boolean(operand);
  const negated = NEGATED[name];
  const operator = compiler.operators[negated ?? name];
  if (!operator) throw new Error(`iron-filter: operador desconocido «${name}»`);
  return (values, item) => {
    if (values === MISSING) return Boolean(negated);
    const ctx = context(compiler, item, siblings);
    const found = anyValue(values, (one) => operator.test(one, operand, ctx), operator.each);
    return negated ? !found : found;
  };
}

/** Lee la ruta y prueba la condición sobre sus valores (o `MISSING` si no hay ninguno). */
function pathTest(compiler: Compiler, path: string, condition: unknown): Predicate {
  const test = fieldTest(compiler, condition);
  return (item) => {
    const values = readPathValues(item, path, compiler.get);
    return test(values.length ? values : MISSING, item);
  };
}

function compileList(compiler: Compiler, list: unknown): Predicate[] {
  return listOf(list).map((one) => compile(compiler, one as FilterQuery));
}

function compileObject(compiler: Compiler, query: Record<string, unknown>): Predicate {
  const parts: Predicate[] = [];
  for (const [key, condition] of Object.entries(query)) {
    if (condition === undefined) continue;
    if (key === '$and') {
      const all = compileList(compiler, condition);
      parts.push((item) => all.every((one) => one(item)));
    } else if (key === '$or') {
      const any = compileList(compiler, condition);
      parts.push((item) => any.some((one) => one(item)));
    } else if (key === '$nor') {
      const any = compileList(compiler, condition);
      parts.push((item) => !any.some((one) => one(item)));
    } else if (key === '$not') {
      const inner = compile(compiler, condition as FilterQuery);
      parts.push((item) => !inner(item));
    } else if (key === '$where') {
      if (typeof condition !== 'function') throw new Error('iron-filter: $where necesita una función');
      parts.push((item) => Boolean(condition(item)));
    } else if (key === '$text') {
      parts.push(compile(compiler, String(condition)));
    } else if (key.startsWith('$')) {
      // Un operador sobre el propio elemento: `{ $contains: 'x' }` en una lista de textos.
      parts.push(pathTest(compiler, '', { [key]: condition }));
    } else {
      parts.push(pathTest(compiler, key, condition));
    }
  }
  return (item) => parts.every((one) => one(item));
}

function compile(compiler: Compiler, query: FilterQuery | null | undefined): Predicate {
  if (query === null || query === undefined || query === '') return () => true;
  if (typeof query === 'function') return (item) => Boolean(query(item));
  if (typeof query === 'string') return compile(compiler, parseSearch(query, compiler.options.fields));
  if (Array.isArray(query)) {
    const all = compileList(compiler, query);
    return (item) => all.every((one) => one(item));
  }
  if (isPlain(query)) return compileObject(compiler, query);
  throw new Error('iron-filter: consulta no válida');
}

/** Prepara una consulta una sola vez; la función que devuelve dice si un elemento la cumple. */
export function compileFilter(query: FilterQuery | null | undefined, options: FilterOptions = {}): Predicate {
  return compile(makeCompiler(options), query);
}

/** `true` si `item` cumple la consulta. */
export const matchesFilter = (item: unknown, query: FilterQuery | null | undefined, options?: FilterOptions): boolean =>
  compileFilter(query, options)(item);

/** Los elementos que cumplen la consulta, en su orden. */
export function filterItems<T>(items: Iterable<T>, query: FilterQuery | null | undefined, options?: FilterOptions): T[] {
  const test = compileFilter(query, options);
  return Array.from(items).filter((item) => test(item));
}

/* ---------- Orden ---------- */

/**
 * Compara por rutas, en orden: `'-edad, nombre'` (con `-`, de mayor a menor).
 * Lo que no tiene valor va al final.
 */
export function filterComparator(spec: string, get: (value: unknown, key: string) => unknown = defaultFilterGet): (a: unknown, b: unknown) => number {
  const keys = spec
    .split(',')
    .map((one) => one.trim())
    .filter(Boolean)
    .map((one) => (one.startsWith('-') ? { path: one.slice(1), sign: -1 } : { path: one.replace(/^\+/, ''), sign: 1 }));
  return (a, b) => {
    for (const { path, sign } of keys) {
      const x = readPath(a, path, get);
      const y = readPath(b, path, get);
      const missingX = x === undefined || x === null;
      const missingY = y === undefined || y === null;
      if (missingX || missingY) {
        if (missingX !== missingY) return missingX ? 1 : -1;
        continue;
      }
      const order = compare(x, y) ?? collator.compare(String(x), String(y));
      if (order) return order * sign;
    }
    return 0;
  };
}

/* ---------- Búsqueda de texto ---------- */

const TOKEN = /\s*(-|!)?(?:([\p{L}\p{N}_$.@-]+?)(:|>=|<=|!=|=|>|<))?("(?:[^"\\]|\\.)*"|\/(?:[^/\\]|\\.)+\/[a-z]*|\S+)/uy;

function literal(raw: string): unknown {
  if (raw.startsWith('"')) return raw.slice(1, -1).replace(/\\(.)/g, '$1');
  if (raw === 'true' || raw === 'false') return raw === 'true';
  if (raw === 'null') return null;
  if (NUMERIC.test(raw)) return Number(raw);
  return raw;
}

function freeText(value: string | RegExp, fields: readonly string[] | undefined): Record<string, unknown> {
  const condition = value instanceof RegExp ? { $regex: value } : { $contains: value };
  if (fields && fields.length) return { $or: fields.map((field) => ({ [field]: condition })) };
  // Sin campos, en todo el elemento: la ruta vacía es el propio elemento.
  if (value instanceof RegExp) return { '': { $fn: (whole: unknown) => collectText(whole, []).some((one) => testRegExp(value, one)) } };
  return { '': { $search: value } };
}

function term(sign: string | undefined, field: string | undefined, op: string | undefined, raw: string, fields?: readonly string[]): Record<string, unknown> {
  const regex = raw.startsWith('/') && raw.length > 2 ? toRegExp(raw) : null;
  let condition: Record<string, unknown>;
  if (!field) {
    condition = freeText(regex ?? String(literal(raw)), fields);
  } else if (op === ':') {
    const range = /^([^.]*)\.\.([^.]*)$/.exec(raw);
    if (regex) condition = { [field]: { $regex: regex } };
    else if (range && (range[1] || range[2])) condition = { [field]: { $between: [range[1] ? literal(range[1]) : null, range[2] ? literal(range[2]) : null] } };
    else condition = { [field]: { $contains: String(literal(raw)) } };
  } else {
    const ops: Record<string, string> = { '=': '$eq', '!=': '$ne', '>': '$gt', '>=': '$gte', '<': '$lt', '<=': '$lte' };
    condition = { [field]: { [ops[op!]!]: regex ?? literal(raw) } };
  }
  return sign ? { $not: condition } : condition;
}

/**
 * Convierte una búsqueda escrita en una consulta:
 *
 * - `ana pérez`: cada palabra en algún campo (sin mayúsculas ni acentos);
 *   `"ana pérez"`, la frase junta; `/^an/i`, una expresión regular.
 * - `ciudad:lima` contiene; `rol=admin` igual; `edad>18`, `>=`, `<`, `<=`, `!=`.
 * - `edad:18..30` entre dos valores; `precio:..100` hasta 100.
 * - `-texto` o `!rol=admin` niega; `OR` (o `|`) separa alternativas.
 */
export function parseSearch(text: string, fields?: readonly string[]): Record<string, unknown> {
  const groups: Record<string, unknown>[][] = [[]];
  TOKEN.lastIndex = 0;
  const source = text.trim();
  while (TOKEN.lastIndex < source.length) {
    const start = TOKEN.lastIndex;
    const match = TOKEN.exec(source);
    if (!match) break;
    if (TOKEN.lastIndex === start) TOKEN.lastIndex++;
    const [, sign, field, op, raw] = match;
    if (!sign && !field && (raw === 'OR' || raw === '|')) {
      groups.push([]);
      continue;
    }
    if (raw === undefined || raw === '' || (raw === '-' && !field)) continue;
    groups[groups.length - 1]!.push(term(sign, field, op, raw!, fields));
  }
  const alternatives = groups.filter((group) => group.length).map((group) => (group.length === 1 ? group[0]! : { $and: group }));
  if (alternatives.length === 0) return {};
  return alternatives.length === 1 ? alternatives[0]! : { $or: alternatives };
}
