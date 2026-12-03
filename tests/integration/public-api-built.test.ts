import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import * as path from 'node:path';
import { describe, test } from 'node:test';
import { assertMatchesContract } from '../support/compare';
import { BRANDS_PATH, CASES_PATH, loadBrands, loadCases, loadSynthetic, SYNTHETIC_PATH } from '../support/load';

/**
 * Pruebas de integración: el artefacto compilado (dist/) expuesto por su API pública, con los datos
 * leídos del archivo real, sin importar nada del código fuente. Es integración de módulo, no de red.
 * No hay interfaz ni procesador de pagos en esta fase.
 */
const ROOT = path.resolve(__dirname, '..', '..', '..');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const built = require(path.join(ROOT, 'dist', 'src', 'card-validation', 'index.js')) as typeof import('../../src/card-validation');
const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as { main: string };

describe('artefacto compilado', () => {
  test('el campo main del package apunta al artefacto compilado de la API pública', () => {
    assert.equal(pkg.main, 'dist/src/card-validation/index.js');
    assert.equal(typeof built.createCardValidator, 'function');
  });

  test('la API pública no expone nada de la implementación interna (solo createCardValidator, validateBrandsData, passesLuhn y tipos)', () => {
    assert.deepEqual(Object.keys(built).sort(), ['createCardValidator', 'passesLuhn', 'validateBrandsData']);
  });

  test('los datos de referencia no han cambiado: SHA-256 de draft-0.8 y casos coinciden con la línea base', () => {
    const sha = (rel: string) => createHash('sha256').update(readFileSync(path.join(ROOT, rel))).digest('hex');
    assert.equal(sha(BRANDS_PATH), '49439711712e2a3661522caa3f2561594ca26522c62e42aea3f81dadb6ab51e8');
    assert.equal(sha(CASES_PATH), '041c7175c6d08f777db1d274fc7b0d23640a994509534100a2f08b0f82893e36');
    assert.equal(sha(SYNTHETIC_PATH).length, 64);
  });
});

describe('91 casos mediante la API compilada con datos leídos del archivo', () => {
  test('todos los casos con entrada cumplen su contrato declarado', () => {
    const validator = built.createCardValidator(loadBrands());
    const cases = loadCases().casos.filter((c) => c.tipoEntrada !== undefined);
    assert.equal(cases.length, 91);
    for (const c of cases) assertMatchesContract(c.esperado, validator.validate(c.entrada));
  });

  test('el fixture sintético se ejecuta con la misma API compilada', () => {
    const fixture = loadSynthetic();
    const validator = built.createCardValidator(fixture);
    for (const c of fixture.casos) {
      assert.equal(validator.validate(c.entrada).brand.status, c.esperado.brand, c.id);
    }
  });
});
