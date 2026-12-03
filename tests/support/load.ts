import { readFileSync } from 'node:fs';
import * as path from 'node:path';
import type { BrandsData } from '../../src/card-validation/types';

/**
 * Carga de datos para las pruebas. Las pruebas pueden leer archivos; el servicio no.
 * Rutas relativas a dist/tests/support/ (raíz del proyecto = tres niveles arriba).
 */
const ROOT = path.resolve(__dirname, '..', '..', '..');

function readJson<T>(relative: string): T {
  return JSON.parse(readFileSync(path.join(ROOT, relative), 'utf8')) as T;
}

export const BRANDS_PATH = 'docs/datos/card-brands.draft-0.8.json';
export const CASES_PATH = 'docs/datos/card-validation-cases.draft-0.8.json';
export const SYNTHETIC_PATH = 'docs/datos/sinteticos/card-identified-rule.synthetic.json';

export function loadBrands(): BrandsData {
  return readJson<BrandsData>(BRANDS_PATH);
}

export interface FunctionalCase {
  id: string;
  grupo: string;
  entrada: string;
  tipoEntrada?: string;
  fuente?: string;
  esperado: Record<string, unknown>;
}

export interface CasesFile {
  dataVersion: string;
  casos: FunctionalCase[];
  privacidad: Array<{ id: string; esperado: string }>;
}

export function loadCases(): CasesFile {
  return readJson<CasesFile>(CASES_PATH);
}

export interface SyntheticCase {
  id: string;
  entrada: string;
  esperado: { brand: string; reasons: string[] };
  aserciones_solape?: Array<{ candidata: string; red: string; certeza: string; estado: 'match' | 'partial' }>;
}

export interface SyntheticFile extends BrandsData {
  casos: SyntheticCase[];
}

export function loadSynthetic(): SyntheticFile {
  return readJson<SyntheticFile>(SYNTHETIC_PATH);
}

export function sha256OfFile(relative: string): string {
  // Solo para la trazabilidad de la línea base en las pruebas de integración.
  const { createHash } = require('node:crypto') as typeof import('node:crypto');
  return createHash('sha256').update(readFileSync(path.join(ROOT, relative))).digest('hex');
}
