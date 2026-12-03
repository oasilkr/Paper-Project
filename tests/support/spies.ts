import child_process = require('node:child_process');
import dns = require('node:dns');
import fs = require('node:fs');
import http = require('node:http');
import https = require('node:https');
import net = require('node:net');

/** Ejecuta `fn` con espías sobre red, E/S, consola y procesos. Devuelve los nombres de las llamadas registradas. */
export function recordSideEffects(fn: () => void): string[] {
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
    fn();
  } finally {
    for (const r of restore.reverse()) r();
  }
  return calls;
}

export function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const v of Object.values(value as Record<string, unknown>)) deepFreeze(v);
  }
  return value;
}

export function permutations<T>(items: readonly T[]): T[][] {
  if (items.length <= 1) return [items.slice()];
  return items.flatMap((item, i) => permutations([...items.slice(0, i), ...items.slice(i + 1)]).map((rest) => [item, ...rest]));
}
