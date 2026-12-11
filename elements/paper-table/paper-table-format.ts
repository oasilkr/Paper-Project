/**
 * Formatos de las celdas de `paper-table`: números, monedas, porcentajes,
 * fechas, horas y días que faltan o pasaron, con `Intl`. Sin dependencias.
 *
 *     formatCellValue(25000, 'number:2', { locale: 'es-419' });   // '25,000.00'
 *     formatCellValue('2026-12-16T23:59', 'datetime:24h');         // '16/12/2026 23:59'
 *     formatCellValue('2026-12-16', 'relative', { locale: 'es' }); // 'dentro de 6 días'
 */

const DAY_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;
const DAY = 86_400_000;

/** Una fecha de un valor: `Date`, `AAAA-MM-DD` (ese día aquí, no en Greenwich), ISO o milisegundos. */
export function toCellDate(value: unknown): Date | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'number') return Number.isFinite(value) ? new Date(value) : null;
  if (typeof value !== 'string') return null;
  const text = value.trim();
  const day = DAY_ONLY.exec(text);
  if (day) return new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3]));
  if (!ISO_DATE.test(text)) return null;
  const time = Date.parse(text.replace(' ', 'T'));
  return Number.isNaN(time) ? null : new Date(time);
}

/** Un número de un valor: número, o texto que sea un número (`'25000.5'`). */
export function toCellNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'bigint') return Number(value);
  if (typeof value !== 'string' || !value.trim()) return null;
  const number = Number(value.trim());
  return Number.isFinite(number) ? number : null;
}

/**
 * Un número escrito para leer: `25,000.00`, `25.000,00`, `₡3 000,00`, `-12%`.
 * El último separador con una o dos cifras detrás es el decimal; con tres,
 * si es el único, el de miles. `null` si no hay cifras.
 */
export function parseCellNumber(text: string | null | undefined): number | null {
  const clean = (text ?? '').replace(/[^\d.,-]/g, '');
  if (!/\d/.test(clean)) return null;
  const negative = clean.startsWith('-');
  const digits = clean.replace(/-/g, '');
  const separators: string[] = digits.match(/[.,]/g) ?? [];
  const last = Math.max(digits.lastIndexOf('.'), digits.lastIndexOf(','));
  const mixed = separators.includes('.') && separators.includes(',');
  // Con los dos, el último es el decimal; con uno solo, decimal salvo que
  // se repita o lleve tres cifras detrás (`25,000`, `1.234.567`).
  const decimal = last >= 0 && (mixed || (separators.length === 1 && digits.length - last - 1 !== 3));
  const whole = (decimal ? digits.slice(0, last) : digits).replace(/[.,]/g, '') || '0';
  const fraction = decimal ? digits.slice(last + 1) : '';
  const number = Number(`${negative ? '-' : ''}${whole}${fraction ? `.${fraction}` : ''}`);
  return Number.isFinite(number) ? number : null;
}

/** El formato escrito, separado: `currency:CRC:0` → `{ name: 'currency', args: ['CRC', '0'] }`. */
export interface ParsedCellFormat {
  name: string;
  args: string[];
}

export function parseCellFormat(format: string | null | undefined): ParsedCellFormat {
  const [name = '', ...args] = (format ?? '').split(':').map((part) => part.trim());
  return { name: name.toLowerCase(), args: args.filter(Boolean) };
}

/** `true` si el formato es de números: sus celdas van a la derecha. */
export const isNumericCellFormat = (format: string | null | undefined): boolean =>
  ['number', 'integer', 'currency', 'percent', 'unit', 'plural'].includes(parseCellFormat(format).name);

export interface CellFormatOptions {
  /** Idioma y región de `Intl` (`es`, `es-CR`, `es-419`); sin él, el del navegador. */
  locale?: string | null | undefined;
  /** El «hoy» de `relative`; para pruebas. */
  now?: Date | undefined;
}

const formatters = new Map<string, unknown>();

function cached<T>(key: string, make: () => T): T {
  let found = formatters.get(key) as T | undefined;
  if (found === undefined) {
    found = make();
    formatters.set(key, found);
  }
  return found;
}

const digits = (text: string | undefined): number | undefined => {
  if (text === undefined || !/^\d{1,2}$/.test(text)) return undefined;
  return Number(text);
};

const UNIT_DISPLAYS = new Set(['long', 'short', 'narrow']);

function numberFormat(name: string, args: string[], locale: string | undefined): Intl.NumberFormat {
  const options: Intl.NumberFormatOptions = {};
  let places: number | undefined;
  if (name === 'integer') places = 0;
  else if (name === 'currency') {
    options.style = 'currency';
    options.currency = (args[0] ?? 'USD').toUpperCase();
    places = digits(args[1]);
  } else if (name === 'unit') {
    options.style = 'unit';
    options.unit = args[0] ?? 'day';
    options.unitDisplay = (args.find((arg) => UNIT_DISPLAYS.has(arg)) ?? 'long') as Intl.NumberFormatOptions['unitDisplay'];
    places = digits(args.find((arg) => /^\d{1,2}$/.test(arg)));
  } else {
    if (name === 'percent') options.style = 'percent';
    places = digits(args[0]);
  }
  if (places !== undefined) {
    options.minimumFractionDigits = places;
    options.maximumFractionDigits = places;
  }
  return cached(`n|${locale}|${JSON.stringify(options)}`, () => {
    try {
      return new Intl.NumberFormat(locale, options);
    } catch {
      // Una unidad que `Intl` no conoce: el número solo.
      return new Intl.NumberFormat(locale, { maximumFractionDigits: options.maximumFractionDigits ?? 3 });
    }
  });
}

const DATE_STYLES = new Set(['short', 'medium', 'long', 'full']);

function formatDate(name: string, args: string[], date: Date, locale: string | undefined): string {
  const style = args.find((arg) => DATE_STYLES.has(arg)) as Intl.DateTimeFormatOptions['dateStyle'] | undefined;
  const cycle = args.includes('24h') ? 'h23' : args.includes('12h') ? 'h12' : undefined;
  const day = (): string => {
    const options: Intl.DateTimeFormatOptions = style ? { dateStyle: style } : { day: '2-digit', month: '2-digit', year: 'numeric' };
    return cached(`d|${locale}|${style}`, () => new Intl.DateTimeFormat(locale, options)).format(date);
  };
  const time = (): string => {
    const options: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' };
    if (args.includes('seconds')) options.second = '2-digit';
    if (cycle) options.hourCycle = cycle;
    return cached(`t|${locale}|${JSON.stringify(options)}`, () => new Intl.DateTimeFormat(locale, options)).format(date);
  };
  if (name === 'date') return day();
  if (name === 'time') return time();
  return `${day()} ${time()}`;
}

/** Días entre el día de `date` y el de `now`, aquí: `dentro de 6 días`, `hace 41 días`, `mañana`. */
function relativeDays(date: Date, locale: string | undefined, now: Date): string {
  const start = (one: Date) => new Date(one.getFullYear(), one.getMonth(), one.getDate()).getTime();
  const days = Math.round((start(date) - start(now)) / DAY);
  return cached(`r|${locale}`, () => new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })).format(days, 'day');
}

/** `3 vencidas`, `1 vencida`: el número y la palabra que le toca en ese idioma. */
function plural(number: number, args: string[], locale: string | undefined): string {
  const [one = '', other = one] = args;
  const rules = cached(`p|${locale}`, () => new Intl.PluralRules(locale));
  const word = rules.select(number) === 'one' ? one : other;
  const shown = cached(`n|${locale}|plural`, () => new Intl.NumberFormat(locale)).format(number);
  return word ? `${shown} ${word}` : shown;
}

function plain(value: unknown, locale: string | undefined): string {
  if (value instanceof Date) return formatDate('datetime', [], value, locale);
  if (Array.isArray(value)) return value.map((one) => plain(one, locale)).join(', ');
  return String(value);
}

/**
 * El texto de un valor con un formato:
 *
 * - `number` (`number:2`, con dos decimales), `integer`, `percent` (`0.25` es
 *   25 %; `percent:1`), `currency:CRC` (`currency:USD:0`, sin decimales),
 *   `unit:day` (`1 día`, `3 días`; también `unit:kilogram:short:1` y las
 *   demás unidades de `Intl`).
 * - `plural:vencida:vencidas`: el número con la palabra que le toca
 *   (`1 vencida`, `3 vencidas`).
 * - `date`, `datetime`, `time`: día con dos cifras (`16/12/2026`), o el estilo
 *   de `Intl` (`date:long`); `24h` o `12h` fijan el reloj; `seconds`.
 * - `relative`: los días que faltan o pasaron (`mañana`, `hace 41 días`).
 * - Sin formato, el valor como texto; una lista, separada por comas.
 *
 * Vacío (`null`, `undefined`, `''`) da `''`. Lo que no se puede leer con ese
 * formato va como texto, tal cual.
 */
export function formatCellValue(value: unknown, format: string | null | undefined, options: CellFormatOptions = {}): string {
  if (value === null || value === undefined || value === '') return '';
  const { name, args } = parseCellFormat(format);
  const locale = options.locale || undefined;
  switch (name) {
    case 'number':
    case 'integer':
    case 'currency':
    case 'percent':
    case 'unit': {
      const number = toCellNumber(value);
      return number === null ? plain(value, locale) : numberFormat(name, args, locale).format(number);
    }
    case 'date':
    case 'datetime':
    case 'time': {
      const date = toCellDate(value);
      return date ? formatDate(name, args, date, locale) : plain(value, locale);
    }
    case 'plural': {
      const number = toCellNumber(value);
      return number === null ? plain(value, locale) : plural(number, args, locale);
    }
    case 'relative': {
      const date = toCellDate(value);
      return date ? relativeDays(date, locale, options.now ?? new Date()) : plain(value, locale);
    }
    default:
      return plain(value, locale);
  }
}
