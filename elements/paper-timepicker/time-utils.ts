/**
 * Horas para `paper-timepicker`: leer lo escrito, escribir en el idioma y
 * armar la lista de opciones. Una hora es un número de minutos desde la
 * medianoche (0 a 1439); en atributos y valores, `HH:MM` de 24 horas.
 */

export const MINUTES_PER_DAY = 24 * 60;

/** `HH:MM` de 24 horas, o `null` si no es una hora. */
export function fromClock(text: string | null | undefined): number | null {
  const match = /^\s*(\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?\s*$/.exec(text ?? '');
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : null;
}

export function toClock(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

/**
 * Lo que escribe una persona: `14:30`, `14.30`, `1430`, `14h30`, `2:30 pm`,
 * `2 p. m.`, `9`. `null` si no se entiende.
 */
export function parseTime(text: string): number | null {
  const clean = text
    .trim()
    .toLowerCase()
    .replace(/[  ]/g, ' ')
    .replace(/\s+/g, ' ');
  if (!clean) return null;
  const match = /^(\d{1,2})(?:\s*[:.h]\s*(\d{1,2})|(\d{2}))?\s*(?:h(?:s|rs)?\.?)?\s*(a\.?\s?m\.?|p\.?\s?m\.?|am|pm)?$/.exec(clean);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2] ?? match[3] ?? 0);
  if (minutes > 59) return null;
  const meridiem = match[4]?.replace(/[\s.]/g, '');
  if (meridiem) {
    if (hours < 1 || hours > 12) return null;
    hours = (hours % 12) + (meridiem === 'pm' ? 12 : 0);
  } else if (hours > 23) return null;
  return hours * 60 + minutes;
}

/**
 * Un intervalo en minutos: `30`, `90m`, `1.5h`, `1h30m`, `45 min`,
 * `2 horas`. `null` si no se entiende o no es positivo.
 */
export function parseInterval(text: string | number | null | undefined): number | null {
  if (typeof text === 'number') return text > 0 ? text : null;
  const clean = (text ?? '').trim().toLowerCase().replace(',', '.');
  if (!clean) return null;
  if (/^\d+(\.\d+)?$/.test(clean)) return Number(clean) > 0 ? Number(clean) : null;
  const parts = [...clean.matchAll(/(\d+(?:\.\d+)?)\s*(h|hr|hrs|hora|horas|hour|hours|m|min|mins|minuto|minutos|minute|minutes)(?![a-z])/g)];
  if (!parts.length || parts.map((part) => part[0]).join('').replace(/\s/g, '') !== clean.replace(/\s/g, '')) return null;
  const total = parts.reduce((sum, [, amount, unit]) => sum + Number(amount) * (unit!.startsWith('h') ? 60 : 1), 0);
  return total > 0 ? total : null;
}

/** Las horas de la lista, de `min` a `max`: las de `options`, o cada `interval`. */
export function timeOptions(interval: number, min: number | null, max: number | null, options?: readonly number[]): number[] {
  const start = min ?? 0;
  const end = max ?? MINUTES_PER_DAY - 1;
  if (options?.length) return [...new Set(options)].filter((time) => time >= start && time <= end).sort((a, b) => a - b);
  const list: number[] = [];
  const step = Math.max(1, Math.round(interval));
  for (let time = start; time <= end && list.length < MINUTES_PER_DAY; time += step) list.push(time);
  return list;
}

/** La hora escrita en el idioma (`14:30`, `2:30 p. m.`). */
export function formatTime(minutes: number, locale: string, hourCycle?: '12' | '24'): string {
  const date = new Date(2000, 0, 1, Math.floor(minutes / 60), minutes % 60);
  const options: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit' };
  if (hourCycle) options.hourCycle = hourCycle === '12' ? 'h12' : 'h23';
  return new Intl.DateTimeFormat(locale, options).format(date);
}
