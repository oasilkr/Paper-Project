import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createCardValidator } from '../../src/card-validation';
import { loadBrands } from '../support/load';

const v = createCardValidator(loadBrands());

describe('identified no se produce con los datos aprobados', () => {
  test('barrido exhaustivo de prefijos de 1 a 3 dígitos: ningún identified', () => {
    const alphabet = '0123456789';
    const prefixes: string[] = [];
    for (const a of alphabet) {
      prefixes.push(a);
      for (const b of alphabet) {
        prefixes.push(a + b);
        for (const c of alphabet) prefixes.push(a + b + c);
      }
    }
    assert.equal(prefixes.length, 10 + 100 + 1000);
    for (const s of prefixes) assert.notEqual(v.validate(s).brand.status, 'identified', s);
  });

  test('muestra pseudoaleatoria de 20.000 entradas de 1 a 19 dígitos: ningún identified', () => {
    let seed = 7;
    const next = (): number => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed;
    };
    for (let i = 0; i < 20000; i += 1) {
      const len = 1 + (next() % 19);
      let s = '';
      for (let j = 0; j < len; j += 1) s += String(next() % 10);
      assert.notEqual(v.validate(s).brand.status, 'identified', s);
    }
  });
});

describe('conflictos', () => {
  test('C1: prefijo 55 es Mastercard provisional con conflicto C1, nunca identified ni ambiguous', () => {
    const r = v.validate('55');
    assert.equal(r.brand.status, 'provisional');
    assert.deepEqual(r.brand.candidates.find((c) => c.brand === 'mastercard')?.conflicts, ['C1']);
    assert.ok(r.brand.reasons.includes('pending-conflict:C1'));
  });

  test('C2: 622126 y 622925 son ambiguous; la etiqueta C2 está solo en la candidata Discover', () => {
    for (const s of ['622126', '622925']) {
      const r = v.validate(s);
      assert.equal(r.brand.status, 'ambiguous', s);
      assert.deepEqual(r.brand.candidates.find((c) => c.brand === 'discover')?.conflicts, ['C2'], s);
      assert.deepEqual(r.brand.candidates.find((c) => c.brand === 'unionpay')?.conflicts, [], s);
    }
  });

  test('C2 no se resuelve por especificidad: 622125 y 622926 no son ambiguous', () => {
    assert.equal(v.validate('622125').brand.status, 'provisional');
    assert.equal(v.validate('622926').brand.status, 'provisional');
  });

  test('C4: Diners 30 es provisional con conflicto C4', () => {
    const r = v.validate('30');
    assert.equal(r.brand.status, 'provisional');
    assert.deepEqual(r.brand.candidates.find((c) => c.brand === 'diners')?.conflicts, ['C4']);
  });

  test('C6: 81 es UnionPay provisional con conflicto C6 y advertencia de RuPay', () => {
    const r = v.validate('81');
    assert.deepEqual(r.brand.candidates.find((c) => c.brand === 'unionpay')?.conflicts, ['C6']);
    assert.ok(r.brand.reasons.includes('pending-conflict:C6'));
  });

  test('C3 retirado: ninguna entrada de Discover o UnionPay lleva C3', () => {
    for (const s of ['6011111111111117', '6200000000000005', '644', '6500', '6221']) {
      const r = v.validate(s);
      for (const c of r.brand.candidates) assert.ok(!c.conflicts.includes('C3'), `${s}/${c.brand}`);
    }
  });
});

describe('Luhn y longitud por marca son independientes', () => {
  test('un fallo de longitud no oculta el resultado de Luhn (ambos se informan)', () => {
    const r = v.validate('3782822463100050');
    assert.equal(r.checks.lengthByBrand.status, 'fail');
    assert.equal(r.checks.luhn.status, 'fail');
  });

  test('un Luhn correcto con longitud fallida se informa tal cual (derivado 3782822463100052)', () => {
    const r = v.validate('3782822463100052');
    assert.equal(r.checks.lengthByBrand.status, 'fail');
    assert.equal(r.checks.luhn.status, 'pass');
  });

  test('un fallo real de Luhn no se degrada a no concluyente cuando la longitud es completa', () => {
    const r = v.validate('4242424242424241');
    assert.equal(r.checks.lengthByBrand.status, 'pass');
    assert.equal(r.checks.luhn.status, 'fail');
  });

  test('un fallo de Luhn con longitud incompleta se conserva como fail en el contrato', () => {
    const r = v.validate('378282246310');
    assert.equal(r.checks.lengthByBrand.status, 'incomplete');
    assert.equal(r.checks.luhn.status, 'fail');
  });

  test('marca desconocida: Luhn se ejecuta y no convierte un resultado en validación', () => {
    const r = v.validate('3550998650131033');
    assert.equal(r.brand.status, 'unknown');
    assert.equal(r.checks.luhn.status, 'pass');
    assert.equal(r.checks.lengthByBrand.status, 'not-run');
    assert.notEqual(r.brand.status, 'identified');
  });

  test('ninguna salida contiene un campo "valid" o "valida"', () => {
    for (const s of ['4242424242424242', '3782822463100052', '6221260000000000', '55']) {
      const r = v.validate(s);
      assert.ok(!/"(valid|valida|valido|confirmed|confirmada)"/i.test(JSON.stringify(r)), s);
    }
  });
});

describe('digitCount en las salidas', () => {
  test('digitCount coincide con el número de dígitos introducidos, separadores excluidos', () => {
    const r = v.validate('4242-4242 4242 4242');
    assert.deepEqual(r.input, { status: 'complete', digitCount: 16 });
  });
});
