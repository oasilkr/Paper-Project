import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readChanges } from '../changes.mjs';
import { parse } from '../markdown.mjs';

const owner = (name) => ({ 'x-uno': 'x-uno', 'x-uno-hijo': 'x-uno', 'x-dos': 'x-dos' })[name];
const read = (source) => readChanges(parse(source, 'changes.md'), { owner, file: 'changes.md' });
const SOURCE = `# Cambios

Lo que ha cambiado.

## 1.1.0

23 de diciembre de 2026.

- \`x-uno\`, \`x-dos\`: la lista cabe.
- \`x-uno-hijo\`: más alto.
- Todos los campos dicen por qué no valen.

## 1.0.0

22 de diciembre de 2026.

- La primera versión.
`;

test('de cada paquete, lo suyo de cada versión; el de una etiqueta va a su paquete', () => {
  const changes = read(SOURCE);
  assert.deepEqual(changes.get('x-uno'), [
    { version: '1.1.0', date: '23 de diciembre de 2026', text: 'La lista cabe.' },
    { version: '1.1.0', date: '23 de diciembre de 2026', text: '`x-uno-hijo`: más alto.' },
  ]);
  assert.deepEqual(changes.get('x-dos'), [{ version: '1.1.0', date: '23 de diciembre de 2026', text: 'La lista cabe.' }]);
  assert.equal(changes.size, 2);
});

test('lo que aún no se ha publicado va en «Próxima versión»', () => {
  const next = SOURCE.replace('## 1.1.0\n\n23 de diciembre de 2026.', '## Próxima versión\n\nSin publicar.');
  assert.deepEqual(read(next).get('x-dos'), [{ version: 'Próxima versión', date: 'Sin publicar', text: 'La lista cabe.' }]);
});

test('un nombre que no existe, una versión sin fecha o un título que no es una versión son errores', () => {
  assert.throws(() => read(SOURCE.replace('`x-dos`', '`x-tres`')), /changes\.md:\d+: no hay ningún paquete ni etiqueta `x-tres`/);
  assert.throws(() => read(SOURCE.replace('22 de diciembre de 2026.\n', '')), /changes\.md:\d+: la versión 1\.0\.0 no dice su fecha/);
  assert.throws(() => read(SOURCE.replace('## 1.0.0', '## Antes')), /changes\.md:\d+: «Antes» no es una versión/);
});
