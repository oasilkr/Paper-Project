/**
 * `iron-aggregate`: cálculos estadísticos sobre una colección. Lo usa
 * `iron-group` para cada grupo. Propio de Paper: no hay original en Polymer.
 * Sin dependencias (ni Lit): sirve en cualquier proyecto de JavaScript, en el
 * navegador o en Node.
 *
 *     aggregate(ventas, 'n: count, total: sum(importe), media: avg(importe), p90: percentile(importe, 90)');
 *     aggregate(personas, { mayor: 'max(edad)', ciudades: 'distinct(dirección.ciudad)', jóvenes: (list) => list.filter(…).length });
 */

/** Un cálculo propio: recibe los valores ya leídos (sin vacíos), los elementos y los argumentos extra. */
export type Aggregator = (values: unknown[], items: readonly unknown[], args: readonly string[]) => unknown;

/** Un cálculo: texto (`sum(precio)`), `[operación, ruta, …argumentos]`, o una función sobre los elementos. */
export type AggregateField = string | readonly [string, string?, ...string[]] | ((items: readonly unknown[]) => unknown);

/** Lo que acepta `aggregate`: texto (`'n: count, total: sum(precio)'`) o un objeto nombre → cálculo. */
export type AggregateSpec = string | Readonly<Record<string, AggregateField>>;

export interface AggregateOptions {
  /** Redondea los resultados numéricos que no son enteros a estos decimales. */
  precision?: number | undefined;
  /** Lee una parte de un valor; por defecto, propiedades y, en elementos, atributos y `text`. */
  get?: ((value: unknown, key: string) => unknown) | undefined;
}

/* ---------- Lectura ---------- */

function defaultGet(value: unknown, key: string): unknown {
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

/** Los valores en la ruta; los arreglos del camino se recorren (`pedidos.total` da el de cada pedido). */
function readValues(item: unknown, path: string, get: (value: unknown, key: string) => unknown): unknown[] {
  let current: unknown[] = [item];
  if (path) {
    for (const key of path.split('.')) {
      const next: unknown[] = [];
      for (const value of current) {
        if (Array.isArray(value)) {
          if (/^\d+$/.test(key) || key === 'length') next.push((value as unknown as Record<string, unknown>)[key]);
          else for (const one of value) next.push(get(one, key));
        } else next.push(get(value, key));
      }
      current = next;
    }
  }
  return current.flatMap((value) => (Array.isArray(value) && path ? value : [value]));
}

/* ---------- Valores ---------- */

const NUMERIC = /^\s*[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?\s*$/i;

const isMissing = (value: unknown): boolean =>
  value === null ||
  value === undefined ||
  value === '' ||
  (typeof value === 'number' && Number.isNaN(value)) ||
  (value instanceof Date && Number.isNaN(value.getTime()));

/** Número de un valor, o `null`. Las fechas valen su tiempo. */
function toNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'bigint') return Number(value);
  if (typeof value === 'boolean') return Number(value);
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'string' && NUMERIC.test(value)) return Number(value);
  return null;
}

const numbers = (values: unknown[]): number[] => values.map(toNumber).filter((one): one is number => one !== null);

/** Orden para mínimo, máximo, mediana: números, fechas (también en texto ISO) y textos. */
const ISO_DATE = /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/;
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
function order(a: unknown, b: unknown): number {
  const date = (v: unknown) => (v instanceof Date ? v.getTime() : typeof v === 'string' && ISO_DATE.test(v.trim()) ? Date.parse(v) : null);
  const da = date(a);
  const db = date(b);
  if (da !== null && db !== null) return da - db;
  if (typeof a === 'bigint' && typeof b === 'bigint') return a < b ? -1 : a > b ? 1 : 0;
  const na = toNumber(a);
  const nb = toNumber(b);
  if (na !== null && nb !== null && typeof a !== 'string' && typeof b !== 'string') return na - nb;
  if (na !== null && nb !== null && NUMERIC.test(String(a)) && NUMERIC.test(String(b))) return na - nb;
  return collator.compare(String(a), String(b));
}

const sorted = (values: unknown[]): unknown[] => [...values].sort(order);

/** Igualdad para `distinct` y `mode`: fechas por su tiempo, objetos por su JSON. */
function identity(value: unknown): unknown {
  if (value instanceof Date) return `date:${value.getTime()}`;
  if (typeof value === 'object' && value !== null) return `json:${JSON.stringify(value)}`;
  return value;
}

function distinct(values: unknown[]): unknown[] {
  const seen = new Set<unknown>();
  return values.filter((value) => {
    const id = identity(value);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

/** Percentil `p` (0–100) con interpolación lineal, como Excel `PERCENTILE.INC` y NumPy. */
function percentile(list: number[], p: number): number | null {
  if (!list.length) return null;
  const values = [...list].sort((a, b) => a - b);
  const rank = (Math.min(100, Math.max(0, p)) / 100) * (values.length - 1);
  const low = Math.floor(rank);
  const high = Math.ceil(rank);
  return values[low]! + (values[high]! - values[low]!) * (rank - low);
}

function variance(values: unknown[], sample: boolean): number | null {
  const list = numbers(values);
  if (list.length < (sample ? 2 : 1)) return null;
  const mean = list.reduce((a, b) => a + b, 0) / list.length;
  return list.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (list.length - (sample ? 1 : 0));
}

function sum(values: unknown[]): number | bigint {
  if (values.length && values.every((value) => typeof value === 'bigint')) return (values as bigint[]).reduce((a, b) => a + b, 0n);
  // Suma de Kahan: 0.1 + 0.2 + … sin el error que se acumula.
  let total = 0;
  let carry = 0;
  for (const value of numbers(values)) {
    const y = value - carry;
    const t = total + y;
    carry = t - total - y;
    total = t;
  }
  return total;
}

/* ---------- Operaciones ---------- */

const OPERATIONS: Record<string, Aggregator> = {
  /** Sin ruta, cuántos elementos; con ruta, cuántos tienen valor. */
  count: (values, items, args) => (args.length ? values.length : items.length),
  sum: (values) => sum(values),
  avg: (values) => {
    const list = numbers(values);
    return list.length ? (sum(list) as number) / list.length : null;
  },
  min: (values) => (values.length ? sorted(values)[0] : null),
  max: (values) => (values.length ? sorted(values).at(-1) : null),
  range: (values) => {
    const list = numbers(values);
    return list.length ? Math.max(...list) - Math.min(...list) : null;
  },
  first: (values) => values[0] ?? null,
  last: (values) => values.at(-1) ?? null,
  median: (values) => percentile(numbers(values), 50),
  percentile: (values, _items, args) => percentile(numbers(values), Number(args[1] ?? 50)),
  mode: (values) => {
    const counts = new Map<unknown, { value: unknown; n: number }>();
    for (const value of values) {
      const id = identity(value);
      const entry = counts.get(id) ?? { value, n: 0 };
      entry.n++;
      counts.set(id, entry);
    }
    let best: { value: unknown; n: number } | null = null;
    for (const entry of counts.values()) if (!best || entry.n > best.n) best = entry;
    return best ? best.value : null;
  },
  variance: (values) => variance(values, false),
  stddev: (values) => {
    const v = variance(values, false);
    return v === null ? null : Math.sqrt(v);
  },
  varianceSample: (values) => variance(values, true),
  stddevSample: (values) => {
    const v = variance(values, true);
    return v === null ? null : Math.sqrt(v);
  },
  distinct: (values) => distinct(values),
  countDistinct: (values) => distinct(values).length,
  list: (values) => values,
  join: (values, _items, args) => values.map(String).join(args[1] ?? ', '),
  any: (values) => values.some((value) => (typeof value === 'string' ? !['0', 'false', 'no', 'off'].includes(value.toLowerCase()) : Boolean(value))),
  every: (values) => values.every((value) => (typeof value === 'string' ? !['0', 'false', 'no', 'off'].includes(value.toLowerCase()) : Boolean(value))),
};

/** `first` y `last` sin ruta dan el elemento entero; el resto, sus valores. */
const ITEM_WHEN_NO_PATH = new Set(['first', 'last', 'list']);

/**
 * Añade una operación que luego se usa por su nombre:
 *
 *     defineAggregator('geomean', (values) => …);
 *     aggregate(datos, 'g: geomean(precio)');
 */
export function defineAggregator(name: string, aggregator: Aggregator): void {
  OPERATIONS[name] = aggregator;
}

/** Los nombres de las operaciones disponibles. */
export const aggregatorNames = (): string[] => Object.keys(OPERATIONS);

/* ---------- Especificación ---------- */

type Compiled = { name: string; run: (items: readonly unknown[]) => unknown };

/** `count`, `sum(precio)`, `percentile(edad, 90)`, `join(nombre, " / ")`. */
function parseCall(text: string): [string, string[]] {
  const match = /^\s*([\p{L}_$][\p{L}\p{N}_$]*)\s*(?:\((.*)\))?\s*$/u.exec(text);
  if (!match) throw new Error(`iron-aggregate: no se entiende «${text}»`);
  // Argumentos separados por comas; entre comillas pueden llevarlas.
  const inner = match[2] ?? '';
  const args = (inner.trim() ? splitTop(inner, true) : []).map((arg) => (/^(["']).*\1$/s.test(arg) ? arg.slice(1, -1) : arg));
  return [match[1]!, args];
}

/** Separa por comas fuera de paréntesis y comillas. */
function splitTop(text: string, keepEmpty = false): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote = '';
  let current = '';
  for (const char of text) {
    if (quote) {
      if (char === quote) quote = '';
    } else if (char === '"' || char === "'") quote = char;
    else if (char === '(') depth++;
    else if (char === ')') depth = Math.max(0, depth - 1);
    else if (char === ',' && depth === 0) {
      parts.push(current);
      current = '';
      continue;
    }
    current += char;
  }
  parts.push(current);
  const trimmed = parts.map((one) => one.trim());
  return keepEmpty ? trimmed : trimmed.filter(Boolean);
}

/** El nombre por defecto de un cálculo: `count`, `sum_precio`, `avg_dirección_edad`. */
const defaultName = (op: string, path: string | undefined): string => (path ? `${op}_${path.replace(/\./g, '_')}` : op);

function compileCall(op: string, args: string[], get: (value: unknown, key: string) => unknown): (items: readonly unknown[]) => unknown {
  const run = OPERATIONS[op];
  if (!run) throw new Error(`iron-aggregate: operación desconocida «${op}»`);
  const path = args[0] ?? '';
  const whole = !path && ITEM_WHEN_NO_PATH.has(op);
  return (items) => {
    const values = whole ? [...items] : items.flatMap((item) => readValues(item, path, get)).filter((value) => !isMissing(value));
    return run(values, items, args);
  };
}

/** Prepara los cálculos una sola vez; devuelve la función que los hace sobre una lista. */
export function compileAggregate(spec: AggregateSpec | null | undefined, options: AggregateOptions = {}): (items: Iterable<unknown>) => Record<string, unknown> {
  const get = options.get ?? defaultGet;
  const compiled: Compiled[] = [];
  if (typeof spec === 'string') {
    for (const part of splitTop(spec)) {
      const named = /^\s*([\p{L}_$][\p{L}\p{N}_$]*)\s*:(?!:)\s*(.+)$/u.exec(part);
      const [op, args] = parseCall(named ? named[2]! : part);
      compiled.push({ name: named ? named[1]! : defaultName(op, args[0]), run: compileCall(op, args, get) });
    }
  } else if (spec) {
    for (const [name, field] of Object.entries(spec)) {
      if (typeof field === 'function') compiled.push({ name, run: field });
      else if (typeof field === 'string') {
        const [op, args] = parseCall(field);
        compiled.push({ name, run: compileCall(op, args, get) });
      } else {
        const [op, ...args] = field as readonly string[];
        compiled.push({ name, run: compileCall(op!, args.filter((one) => one !== undefined), get) });
      }
    }
  }
  const precision = options.precision;
  const round = (value: unknown): unknown =>
    precision !== undefined && typeof value === 'number' && !Number.isInteger(value) ? Number(value.toFixed(precision)) : value;
  return (items) => {
    const list = Array.isArray(items) ? items : Array.from(items);
    const result: Record<string, unknown> = {};
    for (const one of compiled) result[one.name] = round(one.run(list));
    return result;
  };
}

/** Los cálculos sobre una colección (arreglo, `Set`, generador…). */
export function aggregate(items: Iterable<unknown>, spec: AggregateSpec, options?: AggregateOptions): Record<string, unknown> {
  return compileAggregate(spec, options)(items);
}
