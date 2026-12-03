import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createCardValidator } from '../../src/card-validation';
import { validateBrandsData } from '../../src/card-validation/data';
import type { BrandsData } from '../../src/card-validation/types';
import { loadBrands } from '../support/load';

const data = loadBrands();
const v = createCardValidator(data);

function cand(r: ReturnType<typeof v.validate>, brand: string) {
  const c = r.brand.candidates.find((x) => x.brand === brand);
  assert.ok(c, `candidata ${brand} ausente`);
  return c;
}

describe('datos de marcas', () => {
  test('card-brands.draft-0.8.json supera la validación de forma', () => {
    assert.doesNotThrow(() => validateBrandsData(data));
  });

  test('los datos aprobados no contienen ninguna entrada verified-primary', () => {
    const certs = data.redes.flatMap((b) => b.rangos.map((r) => r.certeza));
    assert.equal(certs.filter((c) => c === 'verified-primary').length, 0);
  });

  test('rechaza una entrada con longitudes distintas en from y to', () => {
    const bad = structuredClone(data) as unknown as { redes: Array<{ rangos: Array<{ to: string }> }> };
    bad.redes[0]!.rangos[0]!.to = '45';
    assert.throws(() => validateBrandsData(bad as unknown as BrandsData), /misma longitud/);
  });

  test('rechaza un valor de certeza no permitido', () => {
    const bad = structuredClone(data) as unknown as { redes: Array<{ rangos: Array<{ certeza: string }> }> };
    bad.redes[0]!.rangos[0]!.certeza = 'verified';
    assert.throws(() => validateBrandsData(bad as unknown as BrandsData), /certeza/);
  });

  test('rechaza identificadores de marca duplicados y política con mínimo mayor que máximo', () => {
    const dup = structuredClone(data) as unknown as { redes: unknown[] };
    dup.redes.push(structuredClone(dup.redes[0]));
    assert.throws(() => validateBrandsData(dup as unknown as BrandsData), /duplicado/);
    const pol = structuredClone(data);
    (pol.politicaEstructural as { minimoDigitos: number }).minimoDigitos = 20;
    assert.throws(() => validateBrandsData(pol), /maximoDigitos/);
  });
});

describe('certeza y procedencia (agregación por mínimo sobre coincidencias directas)', () => {
  test('810000: dos entradas coinciden directamente; certeza secondary (mínimo) y procedencia de ambas', () => {
    const c = cand(v.validate('810000'), 'unionpay');
    assert.equal(c.role, 'match');
    assert.equal(c.certainty, 'secondary');
    assert.deepEqual(c.provenance.map((p) => p.rangeId).sort(), ['unionpay-81', 'unionpay-810000-817199']);
  });

  test('817200: solo coincide la entrada 81; certeza official-scope-limited', () => {
    const c = cand(v.validate('817200'), 'unionpay');
    assert.equal(c.certainty, 'official-scope-limited');
    assert.deepEqual(c.provenance.map((p) => p.rangeId), ['unionpay-81']);
  });

  test('una coincidencia parcial no reduce la certeza de la coincidencia actual', () => {
    const r = v.validate('622');
    const u = cand(r, 'unionpay');
    assert.equal(u.role, 'match');
    assert.equal(u.certainty, 'official-scope-limited');
    const d = cand(r, 'discover');
    assert.equal(d.role, 'partial');
    assert.equal(d.certainty, undefined);
    assert.deepEqual(d.provenance, []);
  });

  test('la procedencia incluye sus campos de alcance y fuentes, sin valores de la entrada', () => {
    const c = cand(v.validate('622124'), 'unionpay');
    const p = c.provenance[0]!;
    assert.equal(p.rangeId, 'unionpay-62');
    assert.equal(p.certeza, 'official-scope-limited');
    assert.ok(p.alcance.length > 0);
    assert.ok(p.fuentes.includes('UP-BRAND'));
  });
});

describe('advertencias de solape: estado match y partial, independientes de otras causas', () => {
  test('"4": Dankort es posible (partial) y la candidata Visa es provisional por certeza secondary', () => {
    const r = v.validate('4');
    const visa = cand(r, 'visa');
    assert.deepEqual(visa.overlaps.filter((o) => o.red === 'dankort'), [{ red: 'dankort', certeza: 'secondary', estado: 'partial' }]);
    assert.equal(r.brand.status, 'provisional');
    assert.ok(r.brand.reasons.includes('not-verified-primary:secondary'));
    assert.ok(r.brand.reasons.includes('overlap-partial-out-of-scope:dankort:secondary'));
  });

  test('"4571": coincidencia directa con Dankort (match)', () => {
    const r = v.validate('4571');
    assert.deepEqual(cand(r, 'visa').overlaps.filter((o) => o.red === 'dankort'), [{ red: 'dankort', certeza: 'secondary', estado: 'match' }]);
    assert.ok(r.brand.reasons.includes('overlap-out-of-scope:dankort:secondary'));
  });

  test('"65": RuPay y Troy son coincidencias directas; el prefijo no se identifica', () => {
    const r = v.validate('65');
    const d = cand(r, 'discover');
    assert.deepEqual(d.overlaps.map((o) => `${o.red}|${o.estado}`).sort(), ['rupay|match', 'troy|match']);
    assert.notEqual(r.brand.status, 'identified');
  });

  test('"60": la candidata Discover es parcial y RuPay (60) es coincidencia directa de su advertencia', () => {
    const r = v.validate('60');
    assert.equal(r.brand.status, 'indeterminate');
    const d = cand(r, 'discover');
    assert.equal(d.role, 'partial');
    assert.deepEqual(d.overlaps, [{ red: 'rupay', certeza: 'secondary', estado: 'match' }]);
  });

  test('"81": UnionPay provisional con advertencia de RuPay; el solape no produce ambiguous', () => {
    const r = v.validate('81');
    assert.equal(r.brand.status, 'provisional');
    assert.ok(r.brand.reasons.includes('overlap-out-of-scope:rupay:secondary'));
    assert.notEqual(r.brand.status, 'ambiguous');
  });

  test('en un resultado ambiguo, las advertencias de las candidatas aparecen en candidates[].overlaps', () => {
    const r = v.validate('622126');
    assert.equal(r.brand.status, 'ambiguous');
    assert.deepEqual(r.brand.reasons, ['overlapping-match']);
    assert.ok(cand(r, 'discover').overlaps.some((o) => o.red === 'gpn' && o.estado === 'match'));
  });

  test('las advertencias de solape no incluyen el número introducido', () => {
    const r = v.validate('6559510000246645');
    assert.equal(JSON.stringify(r).includes('6559510000246645'), false);
  });
});
