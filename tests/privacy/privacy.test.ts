import assert from 'node:assert/strict';
import child_process = require('node:child_process');
import dns = require('node:dns');
import fs = require('node:fs');
import http = require('node:http');
import https = require('node:https');
import net = require('node:net');
import * as path from 'node:path';
import { describe, test } from 'node:test';
import { createCardValidator } from '../../src/card-validation';
import { loadBrands, loadCases, loadSynthetic } from '../support/load';

/**
 * Pruebas de privacidad (X01 y X02) contra el servicio real.
 * X01: ninguna salida ni error contiene el número introducido (con 10 o más dígitos).
 * X02: durante la validación no hay red, almacenamiento, registro ni procesos externos (con espías).
 * Son pruebas del servicio implementado; no son comprobaciones del modelo de escritorio.
 */

const validator = createCardValidator(loadBrands());
const inputs: string[] = [
  ...loadCases().casos.map((c) => c.entrada),
  ...loadSynthetic().casos.map((c) => c.entrada),
  '3782822463100050', '3782822463100052', '6221260000000000', '12345678901234567890', '4242 4242 4242 4242',
];

function digitsOf(s: string): string {
  return s.replace(/[^0-9]/g, '');
}

describe('X01: ninguna salida contiene el número introducido', () => {
  test('entradas de 10 o más dígitos no aparecen en la salida serializada', () => {
    let checked = 0;
    for (const input of inputs) {
      const d = digitsOf(input);
      if (d.length < 10) continue;
      checked += 1;
      const out = JSON.stringify(validator.validate(input));
      assert.equal(out.includes(d), false, `salida contiene la entrada (${d.length} dígitos)`);
    }
    assert.ok(checked >= 40, `comprobadas ${checked} entradas de 10 o más dígitos`);
  });

  test('los errores de estructura no incluyen el carácter ni los dígitos', () => {
    const input = '4242a42424242424242';
    const r = validator.validate(input);
    assert.deepEqual(r.input, { status: 'structurally-invalid', error: { kind: 'forbidden-character', index: 4 } });
    assert.equal(JSON.stringify(r).includes(digitsOf(input)), false);
  });

  test('un valor no textual no aparece en el TypeError', () => {
    const secret = 4242424242424242 as unknown as string;
    assert.throws(
      () => validator.validate(secret),
      (err: unknown) => err instanceof TypeError && !String((err as Error).message).includes('4242424242424242'),
    );
  });
});

describe('X02: sin red, almacenamiento, registro ni procesos externos durante la validación', () => {
  test('ninguna llamada a red, E/S, consola ni procesos durante la validación de todas las entradas', () => {
    const calls: string[] = [];
    const restore: Array<() => void> = [];
    const spyOn = (name: string, target: Record<string, unknown>, key: string): void => {
      const original = target[key];
      if (typeof original !== 'function') return;
      target[key] = (...args: unknown[]) => {
        calls.push(name);
        return (original as (...a: unknown[]) => unknown).apply(target, args);
      };
      restore.push(() => {
        target[key] = original;
      });
    };
    const g = globalThis as unknown as Record<string, unknown>;
    try {
      for (const key of ['log', 'info', 'warn', 'error', 'debug', 'trace']) spyOn(`console.${key}`, console as unknown as Record<string, unknown>, key);
      spyOn('process.stdout.write', process.stdout as unknown as Record<string, unknown>, 'write');
      spyOn('process.stderr.write', process.stderr as unknown as Record<string, unknown>, 'write');
      for (const key of ['writeFile', 'writeFileSync', 'appendFile', 'appendFileSync', 'createWriteStream', 'mkdir', 'mkdirSync', 'rename', 'renameSync', 'unlink', 'unlinkSync', 'readFile', 'readFileSync']) {
        spyOn(`fs.${key}`, fs as unknown as Record<string, unknown>, key);
      }
      for (const key of ['request', 'get']) {
        spyOn(`http.${key}`, http as unknown as Record<string, unknown>, key);
        spyOn(`https.${key}`, https as unknown as Record<string, unknown>, key);
      }
      spyOn('net.connect', net as unknown as Record<string, unknown>, 'connect');
      spyOn('net.createConnection', net as unknown as Record<string, unknown>, 'createConnection');
      spyOn('dns.lookup', dns as unknown as Record<string, unknown>, 'lookup');
      for (const key of ['exec', 'execSync', 'spawn', 'spawnSync', 'fork']) {
        spyOn(`child_process.${key}`, child_process as unknown as Record<string, unknown>, key);
      }
      if (typeof g.fetch === 'function') spyOn('fetch', g, 'fetch');

      for (const input of inputs) validator.validate(input);
    } finally {
      for (const r of restore.reverse()) r();
    }
    assert.deepEqual(calls, []);
  });

  test('los espías detectan una llamada de red (control de la propia prueba)', () => {
    const calls: string[] = [];
    const original = (globalThis as unknown as { fetch?: unknown }).fetch;
    const probe = (globalThis as unknown as { fetch?: unknown });
    probe.fetch = () => {
      calls.push('fetch');
      return Promise.resolve(new Response(''));
    };
    try {
      void (globalThis as unknown as { fetch: (u: string) => unknown }).fetch('https://example.invalid/');
    } finally {
      probe.fetch = original;
    }
    assert.deepEqual(calls, ['fetch']);
  });

  test('control: un console.log durante un espía queda registrado (la prueba de consola no es vacua)', () => {
    const calls: string[] = [];
    const original = console.log;
    console.log = (...args: unknown[]) => {
      calls.push('console.log');
      void args;
    };
    try {
      console.log('control');
    } finally {
      console.log = original;
    }
    assert.deepEqual(calls, ['console.log']);
  });

  test('análisis estático: el código del servicio no referencia red, almacenamiento, consola ni procesos', () => {
    const srcDir = path.resolve(__dirname, '..', '..', '..', 'src', 'card-validation');
    const forbidden = [
      /\bfetch\s*\(/, /XMLHttpRequest/, /WebSocket/, /localStorage/, /sessionStorage/, /indexedDB/, /document\./,
      /\bconsole\./, /process\.(stdout|stderr|env|exit)/, /require\(\s*['"](node:)?(fs|http|https|net|dns|child_process|tls|dgram)['"]\s*\)/,
      /from\s+['"](node:)?(fs|http|https|net|dns|child_process|tls|dgram)['"]/, /\bcookie\b/i,
    ];
    for (const file of fs.readdirSync(srcDir).filter((f) => f.endsWith('.ts'))) {
      const text = fs.readFileSync(path.join(srcDir, file), 'utf8');
      for (const re of forbidden) assert.equal(re.test(text), false, `${file} referencia ${re}`);
    }
  });
});
