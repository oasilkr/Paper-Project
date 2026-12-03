import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createCardValidator } from '../../src/card-validation';
import type { CardValidationResult, CardValidator } from '../../src/card-validation/types';
import { loadSynthetic, type SyntheticCase } from '../support/load';

/**
 * Fixture sintético de la regla identified (SI01–SI12). Datos ficticios, aislados del conjunto aprobado.
 * Prueba exclusivamente la clasificación de marca y la regla de identified. No es validación estructural
 * completa: las entradas tienen entre uno y dos dígitos.
 */

interface Failure { id: string; what: string }

/** Comprueba estado, razones y, además, el campo de salida estado de los solapes. */
export function checkSynthetic(validator: CardValidator, c: SyntheticCase): Failure[] {
  const r: CardValidationResult = validator.validate(c.entrada);
  const failures: Failure[] = [];
  if (r.brand.status !== c.esperado.brand) failures.push({ id: c.id, what: `brand.status ${r.brand.status} != ${c.esperado.brand}` });
  const got = [...r.brand.reasons].sort().join('|');
  const exp = [...c.esperado.reasons].sort().join('|');
  if (got !== exp) failures.push({ id: c.id, what: `brand.reasons [${got}] != [${exp}]` });
  for (const a of c.aserciones_solape ?? []) {
    const cand = r.brand.candidates.find((x) => x.brand === a.candidata);
    const hits = (cand?.overlaps ?? []).filter((o) => o.red === a.red && o.certeza === a.certeza);
    if (hits.length !== 1 || hits[0]?.estado !== a.estado) {
      failures.push({ id: c.id, what: `overlaps ${a.candidata}/${a.red}/${a.certeza}: esperado estado ${a.estado}, obtenido ${JSON.stringify(hits.map((h) => h.estado))}` });
    }
  }
  return failures;
}

/** Mutantes para comprobar que la prueba detecta estados incorrectos. */
function flipEstado(v: CardValidator): CardValidator {
  return {
    validate(text) {
      const r = structuredClone(v.validate(text));
      for (const cand of r.brand.candidates) {
        for (const o of cand.overlaps) {
          (o as { estado: string }).estado = o.estado === 'match' ? 'partial' : 'match';
        }
      }
      return r;
    },
  };
}
function dropEstado(v: CardValidator): CardValidator {
  return {
    validate(text) {
      const r = structuredClone(v.validate(text));
      for (const cand of r.brand.candidates) {
        for (const o of cand.overlaps) delete (o as { estado?: string }).estado;
      }
      return r;
    },
  };
}

const fixture = loadSynthetic();
const validator = createCardValidator(fixture);

describe('fixture sintético de identified (SI01–SI12)', () => {
  test('todos los casos cumplen estado, razones y estado de solape', () => {
    const failures = fixture.casos.flatMap((c) => checkSynthetic(validator, c));
    assert.deepEqual(failures, []);
  });

  test('se ejecutan 12 casos', () => {
    assert.equal(fixture.casos.length, 12);
  });

  test('identified se produce en SI01 y SI04, con razones vacías', () => {
    for (const id of ['SI01', 'SI04']) {
      const c = fixture.casos.find((x) => x.id === id) as SyntheticCase;
      const r = validator.validate(c.entrada);
      assert.equal(r.brand.status, 'identified', id);
      assert.deepEqual(r.brand.reasons, [], id);
    }
  });

  test('SI02 y SI11 informan solape parcial (estado partial) y no identified', () => {
    for (const [id, red, cand] of [['SI02', 'sint-x', 'sint-b'], ['SI11', 'sint-y', 'sint-j']] as const) {
      const c = fixture.casos.find((x) => x.id === id) as SyntheticCase;
      const r = validator.validate(c.entrada);
      assert.notEqual(r.brand.status, 'identified', id);
      const o = r.brand.candidates.find((x) => x.brand === cand)?.overlaps.find((x) => x.red === red);
      assert.equal(o?.estado, 'partial', id);
    }
  });

  test('SI03 y SI12 informan coincidencia directa (estado match) y no identified', () => {
    for (const [id, red, cand] of [['SI03', 'sint-x', 'sint-b'], ['SI12', 'sint-y', 'sint-j']] as const) {
      const c = fixture.casos.find((x) => x.id === id) as SyntheticCase;
      const r = validator.validate(c.entrada);
      assert.notEqual(r.brand.status, 'identified', id);
      const o = r.brand.candidates.find((x) => x.brand === cand)?.overlaps.find((x) => x.red === red);
      assert.equal(o?.estado, 'match', id);
    }
  });

  test('SI11 y SI12: la advertencia se informa aunque la candidata sea provisional por certeza limitada', () => {
    for (const id of ['SI11', 'SI12']) {
      const c = fixture.casos.find((x) => x.id === id) as SyntheticCase;
      const r = validator.validate(c.entrada);
      assert.equal(r.brand.status, 'provisional', id);
      assert.ok(r.brand.reasons.includes('not-verified-primary:official-scope-limited'), id);
      assert.ok(r.brand.candidates.find((x) => x.brand === 'sint-j')?.overlaps.length, id);
    }
  });

  test('el comprobador detecta un estado de solape invertido aunque las razones sean correctas (mutante 1)', () => {
    const mutant = flipEstado(validator);
    const failures = fixture.casos.flatMap((c) => checkSynthetic(mutant, c));
    const ids = [...new Set(failures.map((f) => f.id))].sort();
    assert.deepEqual(ids, ['SI02', 'SI03', 'SI11', 'SI12']);
    assert.ok(failures.every((f) => f.what.startsWith('overlaps')), 'solo deben fallar las aserciones de estado');
  });

  test('el comprobador detecta un campo estado ausente aunque las razones sean correctas (mutante 2)', () => {
    const mutant = dropEstado(validator);
    const failures = fixture.casos.flatMap((c) => checkSynthetic(mutant, c));
    const ids = [...new Set(failures.map((f) => f.id))].sort();
    assert.deepEqual(ids, ['SI02', 'SI03', 'SI11', 'SI12']);
  });
});
