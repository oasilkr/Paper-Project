import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, test } from 'node:test';
import { renderPresentation, PresentationNotDefinedError, type Presentation } from '../../src/card-presentation';
import { createCardValidator } from '../../src/card-validation';
import type { BrandsData, CardValidationResult } from '../../src/card-validation/types';
import { deepFreeze, permutations, recordSideEffects } from '../support/spies';
import { loadBrands, loadCases, loadSynthetic } from '../support/load';

/**
 * Pruebas del renderer de presentación (Documento 06). Las expectativas son LITERALES y están fijadas en los
 * fixtures de docs/datos. Estas pruebas no importan ni ejecutan ningún generador de expectativas:
 * comparan la salida del renderer con valores predefinidos.
 */
const ROOT = path.resolve(__dirname, '..', '..', '..');
const readJson = <T>(rel: string): T => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8')) as T;
const plain = (p: Presentation): unknown => JSON.parse(JSON.stringify(p));

const brands = loadBrands();
const names: Record<string, string> = Object.fromEntries(
  (brands as unknown as { redes: Array<{ id: string; nombre: string }> }).redes.map((b) => [b.id, b.nombre]),
);
const validator = createCardValidator(brands);

interface Literal { id: string; entrada: string; esperado: Presentation }
interface MixedFixture extends BrandsData { redes: BrandsData['redes'] & Array<{ id: string; nombre: string }>; casos: Array<{ id: string; entrada: string; esperado: Presentation }> }
interface CauseFixture {
  entradaBase: string;
  casos: Array<{ id: string; reasons: string[]; esperadoMarca: string }>;
  alineacionConElServicio: Array<{ id: string; entrada: string; motivosDelServicio: string[]; esperado: { entrada: string; marca: string; luhn: string } }>;
}

describe('expectativas literales: PR01–PR12 y casos de §5.3 (26 casos)', () => {
  const lit = readJson<{ casos: Literal[] }>('docs/datos/card-presentation-expectations.draft-0.8.json').casos;
  test('hay 26 expectativas literales', () => assert.equal(lit.length, 26));
  for (const c of lit) {
    test(`${c.id}: texto exacto de Entrada, Marca, Luhn y Avisos`, () => {
      const r = validator.validate(c.entrada);
      assert.deepEqual(plain(renderPresentation(r, names)), c.esperado);
    });
  }
});

describe('escenarios mixtos de longitud: PM01–PM16 (fixture sintético)', () => {
  const fx = readJson<MixedFixture>('docs/datos/sinteticos/card-presentation-mixed-length.synthetic.json');
  const v = createCardValidator(fx);
  const nm = Object.fromEntries(fx.redes.map((b) => [b.id, (b as unknown as { nombre: string }).nombre]));
  test('hay 16 casos', () => assert.equal(fx.casos.length, 16));
  for (const c of fx.casos) {
    test(`${c.id}: ${c.entrada.length} dígitos`, () => {
      assert.deepEqual(plain(renderPresentation(v.validate(c.entrada), nm)), c.esperado);
    });
  }
  test('K2m: Luhn fallido con incompleta + incompatible conserva fail en el contrato y contextualiza el texto', () => {
    const c = fx.casos.find((x) => x.id === 'PM06') as { entrada: string };
    const r = v.validate(c.entrada);
    assert.equal(r.checks.luhn.status, 'fail');
    assert.equal(renderPresentation(r, nm).luhn, 'No concluyente: faltan dígitos para la longitud de Sint 3A. Para Sint 3B, la longitud ya no coincide.');
    assert.equal(r.checks.luhn.status, 'fail');
  });
});

describe('M2 y M3: singular, plural y lista de tres marcas (PL01–PL05, fixture sintético)', () => {
  const fx = readJson<MixedFixture>('docs/datos/sinteticos/card-presentation-plural.synthetic.json');
  const v = createCardValidator(fx);
  const nm = Object.fromEntries(fx.redes.map((b) => [b.id, (b as unknown as { nombre: string }).nombre]));
  test('hay 5 casos', () => assert.equal(fx.casos.length, 5));
  for (const c of fx.casos) {
    test(`${c.id}: ${c.entrada}`, () => {
      assert.deepEqual(plain(renderPresentation(v.validate(c.entrada), nm)), c.esperado);
    });
  }
  test('los estados de marca cubren M3 con 1, 2 y 3 parciales y M2 con y sin candidatas', () => {
    const estados = fx.casos.map((c) => {
      const r = v.validate(c.entrada);
      return `${r.brand.status}/${r.brand.candidates.filter((x) => x.role === 'match').length}/${r.brand.candidates.filter((x) => x.role === 'partial').length}`;
    });
    assert.deepEqual(estados, ['indeterminate/1/1', 'indeterminate/1/2', 'indeterminate/1/3', 'indeterminate/0/2', 'indeterminate/0/1']);
  });
});

describe('causa de M4: invariancia al orden de brand.reasons (CO01–CO08)', () => {
  const fx = readJson<CauseFixture>('docs/datos/sinteticos/card-presentation-cause-order.synthetic.json');
  const base = validator.validate(fx.entradaBase);
  let permutaciones = 0;
  for (const c of fx.casos) {
    test(`${c.id}: todas las permutaciones dan el mismo texto`, () => {
      let first: unknown;
      for (const perm of permutations(c.reasons)) {
        permutaciones += 1;
        const r = { ...base, brand: { ...base.brand, reasons: perm } } as CardValidationResult;
        const out = renderPresentation(r, names);
        assert.equal(out.marca, c.esperadoMarca, perm.join(','));
        const json = JSON.stringify(out);
        if (first === undefined) first = json;
        else assert.equal(json, first, 'la presentación completa no debe depender del orden');
      }
    });
  }
  test('se evaluaron las 134 permutaciones esperadas', () => assert.equal(permutaciones, 134));
  for (const a of fx.alineacionConElServicio) {
    test(`${a.id}: motivos reales del servicio y texto esperado`, () => {
      const r = validator.validate(a.entrada);
      assert.deepEqual([...r.brand.reasons], a.motivosDelServicio);
      const out = renderPresentation(r, names);
      assert.equal(out.entrada, a.esperado.entrada);
      assert.equal(out.marca, a.esperado.marca);
      assert.equal(out.luhn, a.esperado.luhn);
    });
  }
});

describe('invariancia del resultado del servicio', () => {
  const inputs = loadCases().casos.filter((c) => c.tipoEntrada !== undefined).map((c) => c.entrada);
  test('presentar no modifica el objeto del servicio (resultado congelado, 91 entradas)', () => {
    for (const input of inputs) {
      const r = validator.validate(input);
      const before = JSON.stringify(r);
      const frozen = deepFreeze(structuredClone(r));
      assert.doesNotThrow(() => renderPresentation(frozen, names), input.length === 0 ? 'vacía' : `${input.length} caracteres`);
      assert.equal(JSON.stringify(frozen), before);
    }
  });
  test('en K2 y K2m, checks.luhn.status permanece fail', () => {
    for (const input of ['378282246310', '3782822463', '37828224631']) {
      const r = validator.validate(input);
      const out = renderPresentation(r, names);
      assert.match(out.luhn ?? '', /^No concluyente/);
      assert.equal(r.checks.luhn.status, 'fail');
    }
  });
});

describe('límites de la presentación', () => {
  test('identified no tiene texto: lanza PresentationNotDefinedError sin datos de la entrada', () => {
    const syn = loadSynthetic();
    const v = createCardValidator(syn);
    const r = v.validate('7');
    assert.equal(r.brand.status, 'identified');
    assert.throws(() => renderPresentation(r, { 'sint-a': 'Sint A' }), (e: unknown) => e instanceof PresentationNotDefinedError && !/\d{3,}/.test((e as Error).message));
  });
  test('un conflicto sin texto aprobado lanza PresentationNotDefinedError', () => {
    const r = validator.validate('55');
    const withUnknown = { ...r, brand: { ...r.brand, candidates: r.brand.candidates.map((c) => ({ ...c, conflicts: ['C9'] })) } } as CardValidationResult;
    assert.throws(() => renderPresentation(withUnknown, names), PresentationNotDefinedError);
  });
  test('una marca sin nombre visible lanza PresentationNotDefinedError', () => {
    assert.throws(() => renderPresentation(validator.validate('4242424242424242'), {}), PresentationNotDefinedError);
  });
  test('ningún texto afirma validez, identificación ni confirmación (solo las negaciones aprobadas)', () => {
    // Frases negadas aprobadas en el Documento 06; se retiran antes de buscar afirmaciones.
    const negacionesAprobadas = [
      /No está confirmada\./gi,
      /no una colisión confirmada\./gi,
      /No significa que el número sea inválido\./gi,
      /No confirma que la tarjeta exista ni que pueda utilizarse\./gi,
    ];
    for (const c of loadCases().casos.filter((x) => x.tipoEntrada !== undefined)) {
      const p = renderPresentation(validator.validate(c.entrada), names);
      let out = JSON.stringify(p);
      for (const re of negacionesAprobadas) out = out.replace(re, '');
      assert.ok(!/(?<!\p{L})válid[oa]s?(?!\p{L})/iu.test(out), `${c.id}: afirma validez`);
      assert.ok(!/(?<!\p{L})identificad[oa]s?(?!\p{L})/iu.test(out), `${c.id}: afirma identificación`);
      assert.ok(!/(?<!\p{L})confirmad[oa]s?(?!\p{L})/iu.test(out), `${c.id}: afirma confirmación`);
      assert.ok(!/(?<!\p{L})existe(?!\p{L})/iu.test(out), `${c.id}: afirma existencia`);
    }
  });
  test('los textos no incluyen el número introducido (10 o más dígitos)', () => {
    for (const c of loadCases().casos.filter((x) => x.tipoEntrada !== undefined)) {
      const d = c.entrada.replace(/[^0-9]/g, '');
      if (d.length < 10) continue;
      assert.equal(JSON.stringify(renderPresentation(validator.validate(c.entrada), names)).includes(d), false, c.id);
    }
  });
  test('sin red, almacenamiento, consola ni procesos durante la presentación de todas las entradas', () => {
    const results = loadCases().casos.filter((c) => c.tipoEntrada !== undefined).map((c) => validator.validate(c.entrada));
    const calls = recordSideEffects(() => {
      for (const r of results) renderPresentation(r, names);
    });
    assert.deepEqual(calls, []);
  });
  test('análisis estático: el código de presentación no referencia red, almacenamiento, consola ni procesos', () => {
    const dir = path.join(ROOT, 'src', 'card-presentation');
    const forbidden = [/\bfetch\s*\(/, /XMLHttpRequest/, /localStorage/, /sessionStorage/, /indexedDB/, /document\./, /\bconsole\./, /process\./, /from\s+['"](node:)?(fs|http|https|net|dns|child_process)['"]/];
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.ts'))) {
      const text = fs.readFileSync(path.join(dir, f), 'utf8');
      for (const re of forbidden) assert.equal(re.test(text), false, `${f} referencia ${re}`);
    }
  });
});
