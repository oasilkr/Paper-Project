import assert from 'node:assert/strict';
import type { CardValidationResult } from '../../src/card-validation/types';

/**
 * Comparador estricto de lo declarado en cada caso (Documento 05 v0.8, §10.6).
 * Compara solo los campos que el caso declara. Cualquier clave desconocida falla,
 * para que nada se omita en silencio. Devuelve las claves de presentación que no se comparan.
 */
type Json = Record<string, unknown>;

const CONTRACT_KEYS = new Set(['input', 'checks', 'brand']);

export function assertMatchesContract(expected: Json, got: CardValidationResult): void {
  for (const key of Object.keys(expected)) {
    if (key === 'presentacion') continue; // no se compara: la presentación no está autorizada
    if (!CONTRACT_KEYS.has(key)) throw new Error(`Clave de expectativa no soportada: ${key}`);
  }
  if (expected.input !== undefined) compareInput(expected.input as Json, got.input as unknown as Json);
  if (expected.checks !== undefined) compareChecks(expected.checks as Json, got.checks as unknown as Json);
  if (expected.brand !== undefined) compareBrand(expected.brand as Json, got.brand as unknown as Json);
}

function compareInput(e: Json, g: Json): void {
  if (e.status !== undefined) assert.equal(g.status, e.status, 'input.status');
  if (e.error !== undefined) {
    const expErr = e.error as Json;
    const gotErr = g.error as Json;
    for (const k of Object.keys(expErr)) assert.equal(gotErr[k], expErr[k], `input.error.${k}`);
  }
}

function compareChecks(e: Json, g: Json): void {
  for (const key of Object.keys(e)) {
    const ev = e[key];
    const gv = g[key];
    if (typeof ev === 'string') {
      assert.equal(gv, ev, `checks.${key}`);
    } else if (ev !== null && typeof ev === 'object') {
      const edict = ev as Json;
      const gdict = (gv ?? {}) as Json;
      for (const sub of Object.keys(edict)) {
        if (sub === 'byCandidate') {
          const eb = edict.byCandidate as Record<string, string>;
          const gb = (gdict.byCandidate ?? {}) as Record<string, string>;
          assert.deepEqual(Object.keys(gb).sort(), Object.keys(eb).sort(), 'checks.lengthByBrand.byCandidate (claves)');
          for (const k of Object.keys(eb)) assert.equal(gb[k], eb[k], `checks.lengthByBrand.byCandidate.${k}`);
        } else {
          assert.equal(gdict[sub], edict[sub], `checks.${key}.${sub}`);
        }
      }
    }
  }
}

function compareBrand(e: Json, g: Json): void {
  if (e.status !== undefined) assert.equal(g.status, e.status, 'brand.status');
  if (e.reasons !== undefined) {
    assert.deepEqual([...(g.reasons as string[])].sort(), [...(e.reasons as string[])].sort(), 'brand.reasons (conjunto exacto)');
  }
  if (e.candidatas !== undefined) {
    const ecs = e.candidatas as Array<Json>;
    const gcs = g.candidates as Array<Json>;
    const ePairs = ecs.map((c) => `${c.brand}|${c.role}`).sort();
    const gPairs = gcs.map((c) => `${c.brand}|${c.role}`).sort();
    assert.deepEqual(gPairs, ePairs, 'brand.candidatas (marca, rol) conjunto exacto');
    for (const ec of ecs) {
      const gc = gcs.find((c) => c.brand === ec.brand) as Json;
      if (ec.certainty !== undefined) assert.equal(gc.certainty, ec.certainty, `${ec.brand}.certainty`);
      if (ec.conflicts !== undefined) {
        assert.deepEqual([...(gc.conflicts as string[])].sort(), [...(ec.conflicts as string[])].sort(), `${ec.brand}.conflicts`);
      }
      if (ec.overlaps !== undefined) {
        const eo = (ec.overlaps as Array<Json>).map((o) => `${o.red}|${o.certeza}`).sort();
        const go = (gc.overlaps as Array<Json>).map((o) => `${o.red}|${o.certeza}`).sort();
        assert.deepEqual(go, eo, `${ec.brand}.overlaps (red, certeza) conjunto exacto`);
      }
      if (ec.provenanceIds !== undefined) {
        const gids = (gc.provenance as Array<Json>).map((p) => p.rangeId as string).sort();
        assert.deepEqual(gids, [...(ec.provenanceIds as string[])].sort(), `${ec.brand}.provenanceIds conjunto exacto`);
      }
    }
  }
}

export function presentationKeys(expected: Json): string[] {
  const p = expected.presentacion as Json | undefined;
  return p === undefined ? [] : Object.keys(p);
}
