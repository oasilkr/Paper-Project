import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { passesLuhn } from '../../src/card-validation/luhn';
import { matchesRange, partiallyMatchesRange } from '../../src/card-validation/matching';

describe('Luhn', () => {
  test('números de prueba publicados (S3 y DIS-T) superan Luhn', () => {
    for (const d of [
      '4242424242424242', '4000056655665556', '5555555555554444', '2223003122003222', '378282246310005',
      '371449635398431', '6011111111111117', '3056930009020004', '36227206271667', '3566002020360505',
      '6200000000000005', '6205500000000000004', '6011000991543426', '6011950006020887', '36134900834867',
      '6559510000246645', '3550998650131033', '6262320002000067', '6559510000247148',
    ]) {
      assert.equal(passesLuhn(d), true, d);
    }
  });

  test('alterar el último dígito de un número publicado produce fallo', () => {
    assert.equal(passesLuhn('4242424242424241'), false);
  });

  test('derivado aprobado: añadir el dígito 0 a 378282246310005 falla Luhn; el dígito 2 lo supera', () => {
    assert.equal(passesLuhn('3782822463100050'), false);
    assert.equal(passesLuhn('3782822463100052'), true);
  });

  test('coincide con la implementación de referencia en 2.000 cadenas aleatorias', () => {
    const reference = (s: string): boolean => {
      let sum = 0;
      let dbl = false;
      for (let i = s.length - 1; i >= 0; i -= 1) {
        let n = Number(s[i]);
        if (dbl) {
          n *= 2;
          if (n > 9) n -= 9;
        }
        sum += n;
        dbl = !dbl;
      }
      return sum % 10 === 0;
    };
    let seed = 42;
    const next = (): number => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed;
    };
    for (let i = 0; i < 2000; i += 1) {
      const len = 10 + (next() % 10);
      let s = '';
      for (let j = 0; j < len; j += 1) s += String(next() % 10);
      assert.equal(passesLuhn(s), reference(s), s);
    }
  });
});

describe('coincidencia directa y parcial', () => {
  test('coincidencia en los límites del intervalo 810000–817199', () => {
    assert.equal(matchesRange('810000', '810000', '817199'), true);
    assert.equal(matchesRange('817199', '810000', '817199'), true);
    assert.equal(matchesRange('809999', '810000', '817199'), false);
    assert.equal(matchesRange('817200', '810000', '817199'), false);
  });

  test('un número más corto que el intervalo no es coincidencia directa', () => {
    assert.equal(matchesRange('81', '810000', '817199'), false);
    assert.equal(matchesRange('8', '81', '81'), false);
  });

  test('parcial: el número puede llegar al intervalo con más dígitos', () => {
    assert.equal(partiallyMatchesRange('8', '810000', '817199'), true);
    assert.equal(partiallyMatchesRange('81', '810000', '817199'), true);
    assert.equal(partiallyMatchesRange('9', '810000', '817199'), false);
    assert.equal(partiallyMatchesRange('', '810000', '817199'), false);
  });

  test('un número de la misma longitud que el intervalo no es parcial', () => {
    assert.equal(partiallyMatchesRange('810000', '810000', '817199'), false);
  });
});
