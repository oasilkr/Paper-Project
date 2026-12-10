// Copia a `dist/elements/` lo que no es TypeScript y necesitan los módulos
// en tiempo de ejecución (las carpetas `fonts/`). Se llama tras compilar.
import { cpSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const ASSETS = ['fonts'];
for (const entry of readdirSync(join(root, 'elements'), { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  for (const folder of ASSETS) {
    const source = join(root, 'elements', entry.name, folder);
    if (!existsSync(source)) continue;
    const target = join(root, 'dist', 'elements', entry.name, folder);
    rmSync(target, { recursive: true, force: true });
    cpSync(source, target, { recursive: true });
  }
}
