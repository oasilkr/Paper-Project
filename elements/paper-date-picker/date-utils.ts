/**
 * Fechas sin hora para `paper-calendar` y `paper-date-picker`. Se escriben como
 * `AAAA-MM-DD`, igual que en `<input type="date">`, y se calculan en UTC para
 * que no las mueva el cambio de hora. Calendario gregoriano.
 */

/** Medianoche UTC del día. `month` va de 0 a 11; admite desbordes. */
export function makeDate(year: number, month: number, day: number): Date {
  const date = new Date(Date.UTC(2000, 0, 1));
  // `Date.UTC` toma los años de 0 a 99 como del siglo XX.
  date.setUTCFullYear(year, month, day);
  return date;
}

const pad = (value: number, size = 2) => String(value).padStart(size, '0');

/** Cabe en `AAAA-MM-DD`. */
export const inRange = (date: Date): boolean => date.getUTCFullYear() >= 1 && date.getUTCFullYear() <= 9999;

export const toIso = (date: Date): string =>
  `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;

/** `null` si no es `AAAA-MM-DD` o ese día no existe. */
export function fromIso(text: string | null | undefined): Date | null {
  const found = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text?.trim() ?? '');
  if (!found) return null;
  const [year, month, day] = [Number(found[1]), Number(found[2]) - 1, Number(found[3])];
  const date = makeDate(year, month, day);
  return year >= 1 && date.getUTCMonth() === month && date.getUTCDate() === day ? date : null;
}

/** El mismo texto si es una fecha válida; si no, vacío. */
export const cleanIso = (text: string | null | undefined): string => {
  const date = fromIso(text);
  return date ? toIso(date) : '';
};

/** `a/b` como intervalo ISO 8601; las partes no válidas quedan vacías. */
export function splitRange(value: string | null | undefined): [string, string] {
  const [start, end] = (value ?? '').split('/');
  return [cleanIso(start), cleanIso(end)];
}

/** Hoy según el reloj de este equipo. */
export function todayDate(): Date {
  const now = new Date();
  return makeDate(now.getFullYear(), now.getMonth(), now.getDate());
}

export const daysInMonth = (year: number, month: number): number => makeDate(year, month + 1, 0).getUTCDate();

export const addDays = (date: Date, days: number): Date =>
  makeDate(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + days);

/** El 31 de enero más un mes es el último día de febrero. */
export function addMonths(date: Date, months: number): Date {
  const first = makeDate(date.getUTCFullYear(), date.getUTCMonth() + months, 1);
  const last = daysInMonth(first.getUTCFullYear(), first.getUTCMonth());
  return makeDate(first.getUTCFullYear(), first.getUTCMonth(), Math.min(date.getUTCDate(), last));
}

export const addYears = (date: Date, years: number): Date => addMonths(date, years * 12);

/** La fecha como `Date` local a mediodía, para quien use `getDay()` y demás. */
export function localDate(date: Date): Date {
  const local = new Date(2000, 0, 1, 12);
  local.setFullYear(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  return local;
}

function canonical(tag: string | null | undefined): string | undefined {
  if (!tag) return undefined;
  try {
    const found = Intl.getCanonicalLocales(tag.replace(/_/g, '-'))[0];
    return found && Intl.DateTimeFormat.supportedLocalesOf(found).length ? found : undefined;
  } catch {
    return undefined;
  }
}

/** El idioma pedido; si no, el del marcado (`lang`), o el del navegador. */
export function resolveLocale(locale: string | null | undefined, element: Element): string {
  let lang: string | null | undefined;
  for (let one: Element | null = element; one && !lang; ) {
    lang = one.getAttribute('lang');
    one = one.parentElement ?? (one.getRootNode() as Partial<ShadowRoot>).host ?? null;
  }
  return canonical(locale) ?? canonical(lang) ?? canonical(navigator.language) ?? 'es';
}

/** Primer día de la semana del idioma: 0 domingo … 6 sábado. */
export function firstDayOfWeek(locale: string): number {
  const info = new Intl.Locale(locale) as Intl.Locale & {
    getWeekInfo?: () => { firstDay: number };
    weekInfo?: { firstDay: number };
  };
  const week = info.getWeekInfo?.() ?? info.weekInfo;
  if (week) return week.firstDay % 7;
  return /^en(-US)?$|-(US|CA|MX|BR|JP|IL)$/.test(locale) ? 0 : 1;
}

const formats = new Map<string, Intl.DateTimeFormat>();

function formatter(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${locale} ${JSON.stringify(options)}`;
  let found = formats.get(key);
  if (!found) formats.set(key, (found = new Intl.DateTimeFormat(locale, { ...options, calendar: 'gregory', timeZone: 'UTC' })));
  return found;
}

export const formatDate = (date: Date, locale: string, options: Intl.DateTimeFormatOptions): string =>
  formatter(locale, options).format(date);

/** Nombre corto sin el punto de abreviatura («dic»). */
export const monthName = (date: Date, locale: string, style: 'short' | 'long'): string =>
  formatDate(date, locale, { month: style }).replace(/\.$/, '');

export type DateStyle = 'numeric' | 'medium' | 'long' | 'full';

export const DATE_FORMATS: Record<DateStyle, Intl.DateTimeFormatOptions> = {
  numeric: { day: 'numeric', month: 'numeric', year: 'numeric', numberingSystem: 'latn' } as Intl.DateTimeFormatOptions,
  medium: { day: 'numeric', month: 'short', year: 'numeric' },
  long: { day: 'numeric', month: 'long', year: 'numeric' },
  full: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' },
};

const bare = (word: string, locale: string) => word.toLocaleLowerCase(locale).replace(/\.$/, '');

interface Words {
  months: Map<string, number>;
  ignored: Set<string>;
}

const vocabulary = new Map<string, Words>();

/** Nombres de mes que se entienden al escribir, y palabras que acompañan. */
function words(locale: string): Words {
  let found = vocabulary.get(locale);
  if (found) return found;
  found = { months: new Map(), ignored: new Set(['de', 'del', 'of', 'the', 'st', 'nd', 'rd', 'th', 'º', 'ª']) };
  for (let month = 0; month < 12; month++) {
    const date = makeDate(2001, month, 15);
    for (const style of ['long', 'short'] as const) {
      // Solo y acompañado: en muchos idiomas la forma cambia.
      const inside = formatter(locale, { day: 'numeric', month: style })
        .formatToParts(date)
        .find((part) => part.type === 'month')?.value;
      for (const name of [monthName(date, locale, style), inside]) {
        if (name && !/^\d+$/.test(name)) found.months.set(bare(name, locale), month);
      }
    }
  }
  for (let day = 0; day < 7; day++) {
    for (const style of ['long', 'short'] as const) {
      found.ignored.add(bare(formatDate(makeDate(2001, 0, 7 + day), locale, { weekday: style }), locale));
    }
  }
  vocabulary.set(locale, found);
  return found;
}

/** Orden de día, mes y año del idioma. */
function order(locale: string): Array<'day' | 'month' | 'year'> {
  return formatter(locale, DATE_FORMATS.numeric)
    .formatToParts(makeDate(2001, 11, 31))
    .map((part) => part.type as string)
    .filter((type): type is 'day' | 'month' | 'year' => type === 'day' || type === 'month' || type === 'year');
}

/** Año de dos cifras: el que cae entre hace 80 años y dentro de 19. */
function fullYear(text: string): number {
  const year = Number(text);
  if (text.length > 2) return year;
  const now = new Date().getFullYear();
  const guess = now - (now % 100) + year;
  return guess > now + 19 ? guess - 100 : guess < now - 80 ? guess + 100 : guess;
}

/**
 * Lee una fecha escrita a mano en el orden del idioma, con el mes en número o en
 * letra; también `AAAA-MM-DD`. Sin año vale el actual. `null` si no se
 * entiende.
 */
export function parseDate(text: string, locale: string): Date | null {
  const written = text.trim();
  if (!written) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(written)) return fromIso(written);

  const tokens = written.toLocaleLowerCase(locale).match(/[\p{L}\p{M}]+\.?|\p{Nd}+/gu) ?? [];
  const { months, ignored } = words(locale);
  const numbers: string[] = [];
  let month: number | undefined;
  for (const token of tokens) {
    if (/^\p{Nd}/u.test(token)) {
      numbers.push(token);
      continue;
    }
    const word = token.replace(/\.$/, '');
    let named = months.get(word);
    if (named === undefined && word.length >= 3) {
      const close = new Set([...months].filter(([name]) => name.startsWith(word)).map(([, index]) => index));
      if (close.size === 1) named = [...close][0];
    }
    if (named !== undefined && month === undefined) month = named;
    else if (!ignored.has(word)) return null;
  }
  if (numbers.some((number) => !/^\d{1,4}$/.test(number))) return null;

  let day: string | undefined;
  let year: string | undefined;
  if (month !== undefined) {
    if (numbers.length < 1 || numbers.length > 2) return null;
    const long = numbers.findIndex((number) => number.length === 4);
    [day, year] = long === 0 ? [numbers[1], numbers[0]] : [numbers[0], numbers[1]];
  } else {
    if (numbers.length < 2 || numbers.length > 3) return null;
    let fields = order(locale);
    if (numbers.length === 2) fields = fields.filter((field) => field !== 'year');
    else if (numbers[0]!.length === 4) fields = ['year', 'month', 'day'];
    const read = (field: string) => numbers[fields.indexOf(field as 'day')];
    [day, year] = [read('day'), read('year')];
    month = Number(read('month')) - 1;
  }
  if (!day || day.length > 2 || year?.length === 3 || month < 0 || month > 11) return null;
  const complete = year === undefined ? new Date().getFullYear() : fullYear(year);
  const date = makeDate(complete, month, Number(day));
  return date.getUTCMonth() === month && date.getUTCDate() === Number(day) && inRange(date) ? date : null;
}

/** Textos propios de los dos elementos. */
export interface DateLabels {
  calendar: string;
  chooseDate: string;
  openCalendar: string;
  chooseMonthYear: string;
  backToDays: string;
  previousMonth: string;
  nextMonth: string;
  previousYear: string;
  nextYear: string;
  previousYears: string;
  nextYears: string;
  previousWeek: string;
  nextWeek: string;
  showWeek: string;
  showMonth: string;
  start: string;
  end: string;
  moreOptions: string;
  lastSevenDays: string;
  lastThirtyDays: string;
  thisMonth: string;
  pastMonth: string;
  clear: string;
  today: string;
  cancel: string;
  accept: string;
  marked: string;
  /** Mensajes de error; `{date}` se sustituye por la fecha límite. */
  badInput: string;
  valueMissing: string;
  rangeUnderflow: string;
  rangeOverflow: string;
  unavailable: string;
  incomplete: string;
  reversed: string;
}

const SPANISH: DateLabels = {
  calendar: 'Calendario',
  chooseDate: 'Elegir fecha',
  openCalendar: 'Abrir el calendario',
  chooseMonthYear: 'Elegir mes y año',
  backToDays: 'Volver a los días',
  previousMonth: 'Mes anterior',
  nextMonth: 'Mes siguiente',
  previousYear: 'Año anterior',
  nextYear: 'Año siguiente',
  previousYears: 'Años anteriores',
  nextYears: 'Años siguientes',
  previousWeek: 'Semana anterior',
  nextWeek: 'Semana siguiente',
  showWeek: 'Mostrar solo la semana',
  showMonth: 'Mostrar el mes entero',
  start: 'Inicio',
  end: 'Final',
  moreOptions: 'Más opciones',
  lastSevenDays: 'Últimos 7 días',
  lastThirtyDays: 'Últimos 30 días',
  thisMonth: 'Este mes',
  pastMonth: 'El mes pasado',
  clear: 'Borrar',
  today: 'Hoy',
  cancel: 'Cancelar',
  accept: 'Aceptar',
  marked: 'señalado',
  badInput: 'Fecha no válida',
  valueMissing: 'Falta la fecha',
  rangeUnderflow: 'No puede ser anterior al {date}',
  rangeOverflow: 'No puede ser posterior al {date}',
  unavailable: 'Fecha no disponible',
  incomplete: 'Faltan el inicio o el final',
  reversed: 'El final es anterior al inicio',
};

const ENGLISH: DateLabels = {
  calendar: 'Calendar',
  chooseDate: 'Choose date',
  openCalendar: 'Open calendar',
  chooseMonthYear: 'Choose month and year',
  backToDays: 'Back to days',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  previousYear: 'Previous year',
  nextYear: 'Next year',
  previousYears: 'Previous years',
  nextYears: 'Next years',
  previousWeek: 'Previous week',
  nextWeek: 'Next week',
  showWeek: 'Show only the week',
  showMonth: 'Show the whole month',
  start: 'Start',
  end: 'End',
  moreOptions: 'More options',
  lastSevenDays: 'Last 7 days',
  lastThirtyDays: 'Last 30 days',
  thisMonth: 'This month',
  pastMonth: 'Last month',
  clear: 'Clear',
  today: 'Today',
  cancel: 'Cancel',
  accept: 'OK',
  marked: 'marked',
  badInput: 'Invalid date',
  valueMissing: 'Date required',
  rangeUnderflow: 'Cannot be before {date}',
  rangeOverflow: 'Cannot be after {date}',
  unavailable: 'Date not available',
  incomplete: 'Start or end is missing',
  reversed: 'The end is before the start',
};

/** En inglés para `en`; en español para lo demás. `own` sustituye lo que diga. */
export const dateLabels = (locale: string, own?: Partial<DateLabels>): DateLabels => ({
  ...(/^en\b/.test(locale) ? ENGLISH : SPANISH),
  ...own,
});

/** Lo que limita qué días se pueden elegir. */
export interface DateLimits {
  min?: string | undefined;
  max?: string | undefined;
  /** Días de la semana no disponibles, `0` domingo, separados por espacios. */
  disabledWeekdays?: string | undefined;
  /** Fechas `AAAA-MM-DD` no disponibles, separadas por espacios. */
  disabledDates?: string | undefined;
  /** `false` quita el día. Recibe la fecha local y su texto ISO. */
  dateFilter?: ((date: Date, iso: string) => boolean) | undefined;
}

const listed = (list: string | undefined, item: string) => Boolean(list) && list!.split(/[\s,]+/).includes(item);

export type DateProblem = 'rangeUnderflow' | 'rangeOverflow' | 'unavailable';

/** Por qué no se puede elegir el día, o `null`. */
export function dateProblem(date: Date, limits: DateLimits): DateProblem | null {
  const iso = toIso(date);
  const min = cleanIso(limits.min);
  const max = cleanIso(limits.max);
  if (min && iso < min) return 'rangeUnderflow';
  if (max && iso > max) return 'rangeOverflow';
  if (listed(limits.disabledWeekdays, String(date.getUTCDay())) || listed(limits.disabledDates, iso)) return 'unavailable';
  return limits.dateFilter && !limits.dateFilter(localDate(date), iso) ? 'unavailable' : null;
}
