import { validateBrandsData } from './data';
import { passesLuhn } from './luhn';
import { matchesRange, partiallyMatchesRange } from './matching';
import type {
  BrandsData,
  BrandStatus,
  CardValidationResult,
  CardValidator,
  Candidate,
  CandidateOverlap,
  Certainty,
  ChecksResult,
  ComparisonStatus,
  InputResult,
  OverlapState,
  ProvenanceEntry,
  RangeDeclaration,
} from './types';

/** Entrada plana de rango, con la marca a la que pertenece. */
interface Entry {
  readonly brand: string;
  readonly range: RangeDeclaration;
}

interface BrandPart {
  readonly status: BrandStatus;
  readonly candidates: readonly Candidate[];
  readonly reasons: readonly string[];
}

const CERTAINTY_RANK: Readonly<Record<Certainty, number>> = {
  secondary: 0,
  'official-scope-limited': 1,
  'verified-primary': 2,
};

/** Caracteres permitidos en la entrada: dígitos, espacio y guion. */
const ALLOWED_INPUT_CHAR = /^[0-9 -]$/;

function lengthStatus(n: number, lengths: readonly number[]): ComparisonStatus {
  if (lengths.includes(n)) return 'pass';
  if (lengths.some((l) => l > n)) return 'incomplete';
  return 'fail';
}

/** Estado de un solape frente al número: coincidencia directa, posible coincidencia parcial o ninguno. */
function overlapState(digits: string, from: string, to: string): OverlapState | undefined {
  if (matchesRange(digits, from, to)) return 'match';
  if (partiallyMatchesRange(digits, from, to)) return 'partial';
  return undefined;
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Crea el validador a partir de los datos de marcas.
 * Servicio puro: no realiza E/S, no registra, no almacena y no conserva la entrada.
 * Los resultados y los errores no contienen el número introducido.
 */
export function createCardValidator(data: BrandsData): CardValidator {
  validateBrandsData(data);
  const { minimoDigitos: minDigits, maximoDigitos: maxDigits } = data.politicaEstructural;
  const brandLengths = new Map<string, readonly number[]>(data.redes.map((b) => [b.id, b.longitudes]));
  const entries: readonly Entry[] = data.redes.flatMap((b) => b.rangos.map((range) => ({ brand: b.id, range })));

  const finish = (input: InputResult, checks: ChecksResult, brand: BrandPart): CardValidationResult => ({
    dataVersion: data.dataVersion,
    input,
    checks,
    brand,
  });

  const notEvaluated = (): BrandPart => ({ status: 'not-evaluated', candidates: [], reasons: [] });

  function validate(text: string): CardValidationResult {
    if (typeof text !== 'string') {
      // No se incluye el valor recibido en el mensaje.
      throw new TypeError('La entrada debe ser una cadena de texto.');
    }

    // 1) Estructura: índice basado en cero sobre la cadena original.
    for (let i = 0; i < text.length; i += 1) {
      if (!ALLOWED_INPUT_CHAR.test(text.charAt(i))) {
        return finish(
          { status: 'structurally-invalid', error: { kind: 'forbidden-character', index: i } },
          {
            structure: 'fail',
            lengthPolicy: { status: 'not-run' },
            lengthByBrand: { status: 'not-run' },
            luhn: { status: 'not-run', notRunReason: 'input-invalid' },
          },
          notEvaluated(),
        );
      }
    }

    const digits = text.replace(/[^0-9]/g, '');
    const n = digits.length;

    if (n > maxDigits) {
      return finish(
        { status: 'structurally-invalid', error: { kind: 'too-long', max: maxDigits } },
        {
          structure: 'fail',
          lengthPolicy: { status: 'fail' },
          lengthByBrand: { status: 'not-run' },
          luhn: { status: 'not-run', notRunReason: 'input-invalid' },
        },
        notEvaluated(),
      );
    }
    if (n === 0) {
      return finish(
        { status: 'empty', digitCount: 0 },
        {
          structure: 'not-run',
          lengthPolicy: { status: 'not-run' },
          lengthByBrand: { status: 'not-run' },
          luhn: { status: 'not-run', notRunReason: 'input-empty' },
        },
        notEvaluated(),
      );
    }

    // 2) Política estructural de Polymorph, independiente de las marcas.
    const complete = n >= minDigits;
    const input: InputResult = complete
      ? { status: 'complete', digitCount: n }
      : { status: 'incomplete', digitCount: n };

    // 3) Coincidencias directas y parciales por entrada, agrupadas por marca.
    const matched = entries.filter((e) => matchesRange(digits, e.range.from, e.range.to));
    const partial = entries.filter(
      (e) => !matchesRange(digits, e.range.from, e.range.to) && partiallyMatchesRange(digits, e.range.from, e.range.to),
    );
    const brandIds = [...new Set([...matched, ...partial].map((e) => e.brand))].sort(compareText);
    const candidates = brandIds.map((brand) => buildCandidate(brand, digits, matched, partial));
    const M = candidates.filter((c) => c.role === 'match');
    const P = candidates.filter((c) => c.role === 'partial');

    // 4) Estado de marca, en el orden de §7.4.
    const reasons: string[] = [];
    let status: BrandStatus;
    if (M.length >= 2) {
      status = 'ambiguous';
      reasons.push('overlapping-match');
    } else if (M.length === 1) {
      const c = M[0] as Candidate;
      if (P.length > 0) {
        // a) Otra marca parcial: indeterminate, antes de evaluar identified.
        status = 'indeterminate';
        reasons.push(`other-brand-may-match:${P.map((p) => p.brand).join(',')}`);
      } else {
        // b) Cinco condiciones de identified.
        const own = matched.filter((e) => e.brand === c.brand);
        const cond1 = M.length === 1;
        const cond2 = P.length === 0;
        const cond3 = own.every((e) => e.range.certeza === 'verified-primary' && e.range.alcance === 'global');
        const cond4 = own.every((e) => e.range.conflictos.length === 0);
        const cond5 = c.overlaps.length === 0; // ninguna advertencia aplicable: ni match ni partial
        if (cond1 && cond2 && cond3 && cond4 && cond5) {
          // c) Todas se cumplen.
          status = 'identified';
        } else {
          // d) Provisional, con las razones correspondientes.
          status = 'provisional';
          if (!cond3) {
            reasons.push(
              c.certainty !== 'verified-primary'
                ? `not-verified-primary:${c.certainty as Certainty}`
                : `scope-limited:${own.map((e) => e.range.alcance).sort(compareText)[0] as string}`,
            );
          }
          if (c.conflicts.length > 0) reasons.push(`pending-conflict:${c.conflicts.join(',')}`);
          // Advertencias independientes de las demás causas de provisionalidad.
          for (const o of c.overlaps) {
            if (o.estado === 'match') reasons.push(`overlap-out-of-scope:${o.red}:${o.certeza}`);
          }
          for (const o of c.overlaps) {
            if (o.estado === 'partial') reasons.push(`overlap-partial-out-of-scope:${o.red}:${o.certeza}`);
          }
        }
      }
    } else if (P.length > 0) {
      status = 'indeterminate';
      reasons.push('prefix-incomplete');
    } else {
      status = 'unknown';
      reasons.push('no-known-rule');
    }

    // 5) Longitud por marca y Luhn: resultados independientes.
    const byCandidate: Record<string, ComparisonStatus> = {};
    for (const c of M) {
      byCandidate[c.brand] = lengthStatus(n, brandLengths.get(c.brand) ?? []);
    }
    const values = Object.values(byCandidate);
    const lengthByBrand: ChecksResult['lengthByBrand'] =
      M.length === 0
        ? { status: 'not-run' }
        : {
            status: values.includes('pass') ? 'pass' : values.includes('incomplete') ? 'incomplete' : 'fail',
            byCandidate,
          };
    const luhn: ChecksResult['luhn'] = complete
      ? { status: passesLuhn(digits) ? 'pass' : 'fail' }
      : { status: 'not-run', notRunReason: 'input-incomplete' };

    return finish(
      input,
      { structure: 'pass', lengthPolicy: { status: complete ? 'pass' : 'incomplete' }, lengthByBrand, luhn },
      { status, candidates, reasons },
    );
  }

  return { validate };
}

function buildCandidate(brand: string, digits: string, matched: readonly Entry[], partial: readonly Entry[]): Candidate {
  const own = matched.filter((e) => e.brand === brand);
  const ownPartial = partial.filter((e) => e.brand === brand);

  const provenance: ProvenanceEntry[] = own.map((e) => ({
    rangeId: e.range.id,
    certeza: e.range.certeza,
    alcance: e.range.alcance,
    fuentes: [...e.range.fuentes],
  }));
  const conflicts = [...new Set(own.flatMap((e) => e.range.conflictos))].sort(compareText);

  // Advertencias de solape de las entradas que coinciden o pueden coincidir con el número.
  const overlapMap = new Map<string, CandidateOverlap>();
  for (const e of [...own, ...ownPartial]) {
    for (const o of e.range.solapesFueraDeAlcance) {
      const estado = overlapState(digits, o.from, o.to);
      if (estado === undefined) continue;
      overlapMap.set(`${o.red}|${o.certeza}|${estado}`, { red: o.red, certeza: o.certeza, estado });
    }
  }
  const overlaps = [...overlapMap.values()].sort(
    (a, b) => compareText(a.red, b.red) || compareText(a.certeza, b.certeza) || compareText(a.estado, b.estado),
  );

  if (own.length > 0) {
    // Certeza agregada por mínimo, solo sobre las entradas que coinciden directamente.
    const certainty = own
      .map((e) => e.range.certeza)
      .reduce((min, c) => (CERTAINTY_RANK[c] < CERTAINTY_RANK[min] ? c : min));
    return { brand, role: 'match', certainty, conflicts, overlaps, provenance };
  }
  return { brand, role: 'partial', conflicts, overlaps, provenance };
}
