import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createCardValidator } from '../../src/card-validation';
import { loadBrands } from '../support/load';

const v = createCardValidator(loadBrands());

describe('entrada y política estructural (10–19 dígitos)', () => {
  test('vacía: empty, luhn not-run por entrada vacía', () => {
    const r = v.validate('');
    assert.deepEqual(r.input, { status: 'empty', digitCount: 0 });
    assert.deepEqual(r.checks.luhn, { status: 'not-run', notRunReason: 'input-empty' });
    assert.equal(r.brand.status, 'not-evaluated');
  });

  test('solo separadores: empty (no hay dígitos)', () => {
    assert.equal(v.validate(' - ').input.status, 'empty');
  });

  test('separadores permitidos (espacio y guion) no cambian el resultado', () => {
    const a = v.validate('4242-4242-4242-4242');
    const b = v.validate('4242 4242 4242 4242');
    const c = v.validate('4242424242424242');
    assert.deepEqual(a.checks, c.checks);
    assert.deepEqual(b.checks, c.checks);
    assert.deepEqual(a.brand, c.brand);
  });

  test('carácter no permitido: índice basado en cero sobre la cadena original', () => {
    assert.deepEqual(v.validate('4242a4242').input, { status: 'structurally-invalid', error: { kind: 'forbidden-character', index: 4 } });
    assert.deepEqual(v.validate('4242\t4242424242424').input, { status: 'structurally-invalid', error: { kind: 'forbidden-character', index: 4 } });
  });

  test('dígitos de otros alfabetos no se aceptan como dígitos', () => {
    assert.deepEqual(v.validate('4242٤').input, { status: 'structurally-invalid', error: { kind: 'forbidden-character', index: 4 } });
  });

  test('no se eliminan caracteres en silencio: un error no se convierte en otra entrada', () => {
    assert.equal(v.validate('42424242a42424242').input.status, 'structurally-invalid');
  });

  test('9 dígitos: incomplete, Luhn no ejecutado (restricción de producto)', () => {
    const r = v.validate('378282246');
    assert.deepEqual(r.input, { status: 'incomplete', digitCount: 9 });
    assert.deepEqual(r.checks.luhn, { status: 'not-run', notRunReason: 'input-incomplete' });
  });

  test('10 dígitos: complete, Luhn ejecutado aunque la longitud de Amex siga incompleta', () => {
    const r = v.validate('3782822463');
    assert.deepEqual(r.input, { status: 'complete', digitCount: 10 });
    assert.equal(r.checks.lengthByBrand.status, 'incomplete');
    assert.equal(r.checks.luhn.status, 'fail');
  });

  test('19 dígitos: complete, sin error estructural', () => {
    const r = v.validate('6205500000000000004');
    assert.deepEqual(r.input, { status: 'complete', digitCount: 19 });
    assert.equal(r.checks.luhn.status, 'pass');
  });

  test('20 dígitos (sintético aprobado): too-long con máximo 19, Luhn no ejecutado', () => {
    const r = v.validate('12345678901234567890');
    assert.deepEqual(r.input, { status: 'structurally-invalid', error: { kind: 'too-long', max: 19 } });
    assert.deepEqual(r.checks.luhn, { status: 'not-run', notRunReason: 'input-invalid' });
  });

  test('la política no depende de la marca: una marca desconocida con 10 dígitos ejecuta Luhn', () => {
    const r = v.validate('3566002020');
    assert.equal(r.brand.status, 'unknown');
    assert.deepEqual(r.input, { status: 'complete', digitCount: 10 });
    assert.notEqual(r.checks.luhn.status, 'not-run');
  });

  test('la entrada no es un argumento de error: un valor no textual no aparece en el mensaje', () => {
    const secret = 4242424242424242 as unknown as string;
    assert.throws(
      () => v.validate(secret),
      (err: unknown) => err instanceof TypeError && !String((err as Error).message).includes('4242424242424242'),
    );
  });
});
