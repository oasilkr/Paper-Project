/**
 * Tipos del contrato de validación de tarjetas (Documento 05 v0.8, §7.1).
 * Ningún tipo contiene el número introducido.
 */

export type Certainty = 'secondary' | 'official-scope-limited' | 'verified-primary';
export type OverlapCertainty = 'secondary';
export type OverlapState = 'match' | 'partial';

/** Solape declarado con una red o producto fuera de alcance. Es una advertencia, no una identificación. */
export interface OverlapDeclaration {
  readonly id: string;
  readonly red: string;
  readonly from: string;
  readonly to: string;
  readonly fuente: string;
  readonly certeza: OverlapCertainty;
}

/** Entrada de rango de una marca. `from` y `to` tienen la misma longitud de dígitos. */
export interface RangeDeclaration {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  readonly certeza: Certainty;
  readonly alcance: string;
  readonly fuentes: readonly string[];
  readonly conflictos: readonly string[];
  readonly solapesFueraDeAlcance: readonly OverlapDeclaration[];
}

export interface BrandDeclaration {
  readonly id: string;
  readonly longitudes: readonly number[];
  readonly rangos: readonly RangeDeclaration[];
}

/** Forma de card-brands.draft-0.8.json (y de los fixtures con la misma forma). */
export interface BrandsData {
  readonly dataVersion: string;
  readonly politicaEstructural: {
    readonly minimoDigitos: number;
    readonly maximoDigitos: number;
  };
  readonly redes: readonly BrandDeclaration[];
}

export type InputResult =
  | { readonly status: 'empty'; readonly digitCount: 0 }
  | {
      readonly status: 'structurally-invalid';
      readonly error:
        | { readonly kind: 'forbidden-character'; readonly index: number }
        | { readonly kind: 'too-long'; readonly max: number };
    }
  | { readonly status: 'incomplete'; readonly digitCount: number }
  | { readonly status: 'complete'; readonly digitCount: number };

export type ComparisonStatus = 'pass' | 'incomplete' | 'fail';

export interface ChecksResult {
  readonly structure: 'pass' | 'fail' | 'not-run';
  readonly lengthPolicy: { readonly status: ComparisonStatus | 'not-run' };
  readonly lengthByBrand: {
    readonly status: ComparisonStatus | 'not-run';
    readonly byCandidate?: Readonly<Record<string, ComparisonStatus>>;
  };
  readonly luhn:
    | { readonly status: 'pass' | 'fail' }
    | { readonly status: 'not-run'; readonly notRunReason: 'input-empty' | 'input-invalid' | 'input-incomplete' };
}

export interface CandidateOverlap {
  readonly red: string;
  readonly certeza: OverlapCertainty;
  readonly estado: OverlapState;
}

export interface ProvenanceEntry {
  readonly rangeId: string;
  readonly certeza: Certainty;
  readonly alcance: string;
  readonly fuentes: readonly string[];
}

export interface Candidate {
  readonly brand: string;
  readonly role: 'match' | 'partial';
  /** Solo en candidatas 'match': mínimo de sus entradas coincidentes. */
  readonly certainty?: Certainty;
  readonly conflicts: readonly string[];
  readonly overlaps: readonly CandidateOverlap[];
  readonly provenance: readonly ProvenanceEntry[];
}

export type BrandStatus = 'not-evaluated' | 'unknown' | 'indeterminate' | 'provisional' | 'identified' | 'ambiguous';

export interface BrandResult {
  readonly status: BrandStatus;
  readonly candidates: readonly Candidate[];
  readonly reasons: readonly string[];
}

export interface CardValidationResult {
  readonly dataVersion: string;
  readonly input: InputResult;
  readonly checks: ChecksResult;
  readonly brand: BrandResult;
}

export interface CardValidator {
  validate(text: string): CardValidationResult;
}
