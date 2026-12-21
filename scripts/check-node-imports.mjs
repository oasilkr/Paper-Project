// Comprueba que cada módulo de `dist/elements` se puede importar en Node, sin
// página: así no falla al cargarse en un servidor o en una prueba. No dibuja nada.
//   npm run test:elements:node
import { execFile } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const dist = fileURLToPath(new URL('../dist/elements/', import.meta.url));
const source = fileURLToPath(new URL('../elements/', import.meta.url));
const SKIP = /(^|\/)(test|demo|test-support)\//;

// Solo lo que sigue teniendo su `.ts`: `dist` puede guardar restos.
const files = readdirSync(dist, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.js') && !SKIP.test(file) && existsSync(join(source, file.replace(/\.js$/, '.ts'))))
  .sort();

/** Cada uno en su proceso: lo que prepare un módulo no debe tapar el fallo de otro. */
const load = (file) =>
  new Promise((resolve) => {
    const code = `await import(${JSON.stringify(pathToFileURL(join(dist, file)).href)})`;
    execFile(process.execPath, ['--input-type=module', '-e', code], (error, _out, stderr) => {
      const why = stderr.match(/^\w*Error.*$/m)?.[0] ?? String(error);
      const where = stderr.match(/dist\/elements\/([^\s)]+:\d+)/)?.[1] ?? '';
      resolve(error ? `${why} (${where && relative('.', where)})` : null);
    });
  });

const failures = [];
const queue = [...files];
await Promise.all(
  Array.from({ length: availableParallelism() }, async () => {
    for (let file = queue.shift(); file; file = queue.shift()) {
      const failure = await load(file);
      if (failure) failures.push(`FALLO ${file} — ${failure}`);
    }
  }),
);

console.log(`${files.length - failures.length}/${files.length} módulos se importan en Node`);
for (const line of failures.sort()) console.log(line);
if (!files.length || failures.length) process.exitCode = 1;
