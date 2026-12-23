/**
 * Los países de `paper-country-picker`: código ISO 3166-1 (más `XK`, Kosovo),
 * prefijo telefónico internacional y continente. Los nombres no van aquí: los
 * pone el navegador, en el idioma que se le pida.
 */
import { foldText } from '../iron-behaviors/fold-text.js';

export interface Country {
  /** Código ISO 3166-1 de dos letras: `CR`. */
  isoCode: string;
  name: string;
  /** Prefijo telefónico, solo las cifras: `506`. */
  dialCode: string;
  /** `america`, `europe`, `asia`, `africa`, `oceania` u otro que ponga la página. */
  continent: string;
}

/** Unos países: sus códigos (`"CR, PA"`), o una lista de códigos y de datos propios. */
export type CountrySource = string | ReadonlyArray<string | (Partial<Country> & Pick<Country, 'isoCode'>)>;

export interface CountryGroup {
  continent: string;
  countries: Country[];
}

/** Código y prefijo de cada país, por continentes y en el orden en que se muestran. */
const DATA = {
  america:
    'AG1 AI1 AR54 AW297 BB1 BL590 BM1 BO591 BQ599 BR55 BS1 BZ501 CA1 CL56 CO57 CR506 CU53 CW599 DM1 DO1 EC593 FK500 ' +
    'GD1 GF594 GL299 GP590 GS500 GT502 GY592 HN504 HT509 JM1 KN1 KY1 LC1 MF590 MQ596 MS1 MX52 NI505 PA507 PE51 ' +
    'PM508 PR1 PY595 SR597 SV503 SX1 TC1 TT1 US1 UY598 VC1 VE58 VG1 VI1',
  europe:
    'AD376 AL355 AT43 AX358 BA387 BE32 BG359 BY375 CH41 CZ420 DE49 DK45 EE372 ES34 FI358 FO298 FR33 GB44 GG44 GI350 ' +
    'GR30 HR385 HU36 IE353 IM44 IS354 IT39 JE44 LI423 LT370 LU352 LV371 MC377 MD373 ME382 MK389 MT356 NL31 NO47 ' +
    'PL48 PT351 RO40 RS381 RU7 SE46 SI386 SJ47 SK421 SM378 UA380 VA39 XK383',
  asia:
    'AE971 AF93 AM374 AZ994 BD880 BH973 BN673 BT975 CN86 CY357 GE995 HK852 ID62 IL972 IN91 IQ964 IR98 JO962 JP81 ' +
    'KG996 KH855 KP850 KR82 KW965 KZ7 LA856 LB961 LK94 MM95 MN976 MO853 MV960 MY60 NP977 OM968 PH63 PK92 PS970 ' +
    'QA974 SA966 SG65 SY963 TH66 TJ992 TL670 TM993 TR90 TW886 UZ998 VN84 YE967',
  africa:
    'AO244 BF226 BI257 BJ229 BW267 CD243 CF236 CG242 CI225 CM237 CV238 DJ253 DZ213 EG20 EH212 ER291 ET251 GA241 ' +
    'GH233 GM220 GN224 GQ240 GW245 IO246 KE254 KM269 LR231 LS266 LY218 MA212 MG261 ML223 MR222 MU230 MW265 MZ258 ' +
    'NA264 NE227 NG234 RE262 RW250 SC248 SD249 SH290 SL232 SN221 SO252 SS211 ST239 SZ268 TD235 TG228 TN216 TZ255 ' +
    'UG256 YT262 ZA27 ZM260 ZW263',
  oceania:
    'AS1 AU61 CC61 CK682 CX61 FJ679 FM691 GU1 KI686 MH692 MP1 NC687 NF672 NR674 NU683 NZ64 PF689 PG675 PN64 PW680 ' +
    'SB677 TK690 TO676 TV688 VU678 WF681 WS685',
};

const KNOWN = new Map(
  Object.entries(DATA).flatMap(([continent, list]) => list.split(' ').map((one) => [one.slice(0, 2), { dialCode: one.slice(2), continent }] as const)),
);

/** Los que el navegador nombra como en un documento oficial («RAE de Hong Kong (China)»): su nombre corto es el corriente. */
const SHORT = new Set(['HK', 'MO', 'PS']);

function namer(locale: string): (isoCode: string) => string {
  const names = new Intl.DisplayNames(locale, { type: 'region' });
  const short = new Intl.DisplayNames(locale, { type: 'region', style: 'short' });
  return (isoCode) => (/^[A-Z]{2}$/.test(isoCode) ? (SHORT.has(isoCode) ? short : names).of(isoCode) : undefined) ?? isoCode;
}

/** La lista entera en cada idioma pedido: no cambia, y la comparten todos los selectores. */
const all = new Map<string, Map<string, Country>>();

/**
 * Los países de `source`, por su código, con lo que falte puesto. Sin `source`,
 * o vacío (una lista que aún no ha llegado), todos.
 */
export function readCountries(source: CountrySource | null | undefined, locale: string): Map<string, Country> {
  const given = typeof source === 'string' ? source.split(/[\s,]+/).filter(Boolean) : (source ?? []);
  if (!given.length && all.has(locale)) return all.get(locale)!;
  const nameOf = namer(locale);
  const found = new Map<string, Country>();
  for (const one of given.length ? given : KNOWN.keys()) {
    const own = typeof one === 'string' ? { isoCode: one } : one;
    // Lo que llega de un servidor puede venir sin código: ese no es un país.
    const isoCode = String(own.isoCode ?? '').trim().toUpperCase();
    if (!isoCode) continue;
    const known = KNOWN.get(isoCode);
    found.set(isoCode, {
      isoCode,
      name: own.name ?? nameOf(isoCode),
      dialCode: String(own.dialCode ?? known?.dialCode ?? '').replace(/\D/g, ''),
      continent: own.continent ?? known?.continent ?? '',
    });
  }
  if (!given.length) all.set(locale, found);
  return found;
}

/** Por continentes, en su orden, y dentro de cada uno por nombre. */
export function groupCountries(countries: Iterable<Country>, locale: string): CountryGroup[] {
  const groups = new Map<string, Country[]>(Object.keys(DATA).map((continent) => [continent, []]));
  for (const country of countries) {
    const group = groups.get(country.continent);
    if (group) group.push(country);
    else groups.set(country.continent, [country]);
  }
  const { compare } = new Intl.Collator(locale);
  return [...groups]
    .filter(([, group]) => group.length)
    .map(([continent, group]) => ({ continent, countries: group.sort((a, b) => compare(a.name, b.name)) }));
}

/**
 * Cómo responde un país a lo buscado: 2, si es su código o empieza así su
 * prefijo (con o sin `+`) o su nombre; 1, si su nombre solo lo contiene; 0, nada.
 */
export function matchCountry({ isoCode, name, dialCode }: Country, text: string): 0 | 1 | 2 {
  const query = foldText(text);
  if (/^[+\d\s()-]+$/.test(query)) return dialCode.startsWith(query.replace(/\D/g, '')) ? 2 : 0;
  const place = foldText(name).indexOf(query);
  return isoCode.toLowerCase() === query || place === 0 ? 2 : place > 0 ? 1 : 0;
}

/** La bandera de un país, a partir de su código: `CR` → 🇨🇷. */
export const countryFlag = (isoCode: string): string =>
  /^[a-z]{2}$/i.test(isoCode) ? String.fromCodePoint(...[...isoCode.toUpperCase()].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65)) : '';

function textMeter(): ((text: string) => number) | undefined {
  const pen = typeof OffscreenCanvas === 'undefined' ? null : new OffscreenCanvas(1, 1).getContext('2d');
  return pen ? (text) => pen.measureText(text).width : undefined;
}

let drawn: boolean | undefined;

/**
 * Si el sistema dibuja las banderas. Windows no las trae: escribe las dos letras
 * del código, que aquí ya van al lado. Se sabe por el ancho: una bandera ocupa
 * menos que sus dos letras sueltas.
 */
export function drawsFlags(measure?: (text: string) => number): boolean {
  if (!measure && drawn !== undefined) return drawn;
  const width = measure ?? textMeter();
  const flag = countryFlag('CR');
  const letters = [...flag];
  const found = !width || width(flag) * 1.5 < letters.reduce((sum, letter) => sum + width(letter), 0);
  if (!measure) drawn = found;
  return found;
}
