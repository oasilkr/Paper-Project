import type { Candidate, CardValidationResult } from '../card-validation/types';
import {
  AVISO_CONFLICTO,
  E3_VACIA,
  E8_SIN_MARCA,
  K1_CORRECTO,
  K3_FALLO,
  M1_DESCONOCIDA,
  REDES_VISIBLES,
  avisoSolapeMatch,
  avisoSolapePartial,
  lista,
} from './texts';
import { PresentationNotDefinedError, type BrandNames, type Presentation, type PresentationOptions } from './types';

const DEFAULT_MIN_DIGITS = 10;

/**
 * Causa breve de M4 con prioridad determinista, independiente del orden de `brand.reasons` (Documento 06, regla 8).
 * Prioridad: scope-limited:<alcance> (el menor por orden alfabético) > official-scope-limited > secondary > sin causa.
 * Los conflictos y los solapes no son causas: se muestran en Avisos.
 */
function causaProvisional(reasons: readonly string[]): string {
  const conj = new Set(reasons);
  const alcances = [...conj]
    .filter((r) => r.startsWith('scope-limited:'))
    .map((r) => r.slice('scope-limited:'.length))
    .sort();
  if (alcances.length > 0) return `, con alcance limitado (${alcances[0] as string})`;
  if (conj.has('not-verified-primary:official-scope-limited')) return ', con evidencia de alcance limitado';
  if (conj.has('not-verified-primary:secondary')) return ', respaldada por fuentes secundarias';
  return '';
}

function nameOf(names: BrandNames, brand: string): string {
  const n = names[brand];
  if (n === undefined) throw new PresentationNotDefinedError(`Falta el nombre visible de la marca '${brand}'.`);
  return n;
}

function byStatus(by: Readonly<Record<string, string>>, status: string, names: BrandNames): string[] {
  return Object.keys(by)
    .sort()
    .filter((b) => by[b] === status)
    .map((b) => nameOf(names, b));
}

/**
 * Presentación pura del resultado del servicio, según el Documento 06.
 * Solo lectura respecto del contrato: no modifica `result`. No realiza E/S ni registra. No incluye el número introducido.
 */
export function renderPresentation(result: CardValidationResult, names: BrandNames, options: PresentationOptions = {}): Presentation {
  const minDigits = options.minDigits ?? DEFAULT_MIN_DIGITS;
  const { input, checks, brand } = result;

  // E1, E2 y E3: exclusivos.
  if (input.status === 'structurally-invalid') {
    const entrada =
      input.error.kind === 'forbidden-character'
        ? `Carácter no permitido en la posición ${input.error.index + 1}. Use solo dígitos, espacios o guiones.`
        : `Hay más de ${input.error.max} dígitos.`;
    return { entrada, marca: null, luhn: null, avisos: [], avisosPrefijo: null };
  }
  if (input.status === 'empty') {
    return { entrada: E3_VACIA, marca: null, luhn: null, avisos: [], avisosPrefijo: null };
  }

  const candidates: readonly Candidate[] = brand.candidates;
  const matches = candidates.filter((c) => c.role === 'match');
  const partials = candidates.filter((c) => c.role === 'partial');
  const byCandidate: Readonly<Record<string, string>> = checks.lengthByBrand.byCandidate ?? {};

  // Entrada.
  let entrada: string;
  if (input.status === 'incomplete') {
    entrada = `Faltan dígitos para cumplir la política (mínimo ${minDigits}).`; // E4
  } else if (matches.length === 0) {
    entrada = E8_SIN_MARCA; // E8, antes de los segmentos
  } else {
    const I = byStatus(byCandidate, 'incomplete', names);
    const F = byStatus(byCandidate, 'fail', names);
    const P = byStatus(byCandidate, 'pass', names);
    if (I.length === 0 && F.length === 0) {
      entrada = `La longitud es compatible con ${lista(P)}.`; // E7
    } else {
      const seg: string[] = ['Cumple la política.'];
      if (I.length > 0) seg.push(`Faltan dígitos para la longitud de ${lista(I)}.`); // E5
      if (F.length > 0) seg.push(`La longitud no coincide con la de ${lista(F)}.`); // E6
      if (P.length > 0) seg.push(`La longitud es compatible con ${lista(P)}.`); // E9
      entrada = seg.join(' ');
    }
  }

  // Marca.
  let marca: string | null = null;
  switch (brand.status) {
    case 'unknown':
      marca = M1_DESCONOCIDA;
      break;
    case 'indeterminate': {
      if (brand.reasons.includes('prefix-incomplete')) {
        const base = 'Marca aún no determinada. Siga introduciendo dígitos.';
        marca = partials.length > 0 ? `${base} Posibles: ${lista(partials.map((c) => nameOf(names, c.brand)))}.` : base;
      } else {
        const A = nameOf(names, (matches[0] as Candidate).brand);
        const B = partials.map((c) => nameOf(names, c.brand));
        marca = `Marca aún no determinada. Por ahora coincide con ${A}, pero ${lista(B)} ${B.length === 1 ? 'sigue siendo posible' : 'siguen siendo posibles'}.`;
      }
      break;
    }
    case 'provisional':
      marca = `Marca provisional: ${nameOf(names, (matches[0] as Candidate).brand)}${causaProvisional(brand.reasons)}. No está confirmada.`;
      break;
    case 'ambiguous': {
      const n = matches.map((c) => nameOf(names, c.brand));
      marca = `Varias marcas posibles: ${lista(n)}. El número coincide con ${n.length === 2 ? 'ambas' : 'todas'}.`;
      break;
    }
    case 'identified':
      throw new PresentationNotDefinedError("El estado 'identified' no tiene texto aprobado (decisión D7).");
    case 'not-evaluated':
      marca = null;
      break;
  }

  // Luhn: K4 y K5 sin línea.
  let luhn: string | null = null;
  if (checks.luhn.status === 'pass') {
    luhn = K1_CORRECTO;
  } else if (checks.luhn.status === 'fail') {
    const I = byStatus(byCandidate, 'incomplete', names);
    const F = byStatus(byCandidate, 'fail', names);
    const hasPass = Object.values(byCandidate).includes('pass');
    if (I.length > 0 && !hasPass) {
      luhn = `No concluyente: faltan dígitos para la longitud de ${lista(I)}.`; // K2
      if (F.length > 0) luhn += ` Para ${lista(F)}, la longitud ya no coincide.`; // K2m
    } else {
      luhn = K3_FALLO;
    }
  }

  // Avisos: conflictos visibles (uno por identificador); solapes en el control expandible, sin descartar ninguno.
  const conflictos = [...new Set(candidates.flatMap((c) => c.conflicts))].sort();
  const avisos = conflictos.map((id) => {
    const text = AVISO_CONFLICTO[id];
    if (text === undefined) throw new PresentationNotDefinedError(`El conflicto '${id}' no tiene texto aprobado.`);
    return text;
  });
  const pares = new Map<string, { red: string; estado: 'match' | 'partial' }>();
  for (const c of candidates) for (const o of c.overlaps) pares.set(`${o.red}|${o.estado}`, { red: o.red, estado: o.estado });
  const ordenados = [...pares.values()].sort((a, b) => (a.red < b.red ? -1 : a.red > b.red ? 1 : (a.estado === 'match' ? 0 : 1) - (b.estado === 'match' ? 0 : 1)));
  const lineas = ordenados.map((p) => {
    const visible = REDES_VISIBLES[p.red] ?? p.red;
    return p.estado === 'match' ? avisoSolapeMatch(visible) : avisoSolapePartial(visible);
  });

  return {
    entrada,
    marca,
    luhn,
    avisos,
    avisosPrefijo: lineas.length > 0 ? { etiqueta: `Avisos de prefijo (${lineas.length})`, lineas } : null,
  };
}
