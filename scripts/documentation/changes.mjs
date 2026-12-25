// Lo que ha cambiado en cada versión: `documentation/changes.md`. Un título por
// versión, un párrafo con su fecha y una lista. Los puntos que empiezan por el
// nombre de un paquete o de una etiqueta salen también en la página de ese paquete.
import { sentence } from './markdown.mjs';

const NAMES = /^((?:`[\w-]+`(?:,\s+|\s+y\s+)?)+):\s+([\s\S]+)$/;

/** `owner` da el paquete de un nombre, si existe. Devuelve, de cada paquete, `[{ version, date, text }]`. */
export function readChanges({ blocks }, { owner, file = 'changes.md' }) {
  const changes = new Map();
  const problems = [];
  const fail = (line, message) => problems.push(`${file}:${line}: ${message}`);
  let version;
  for (const block of blocks) {
    if (block.type === 'heading' && block.level > 1) {
      if (version && !version.date) fail(version.line, `la versión ${version.name} no dice su fecha`);
      version = { name: block.text, line: block.line };
      if (block.text !== 'Próxima versión' && !/^\d+\.\d+\.\d+$/.test(block.text)) {
        fail(block.line, `«${block.text}» no es una versión`);
        version.date = 'sin fecha';
      }
    } else if (version && block.type === 'paragraph') version.date ??= block.text.replace(/\.$/, '');
    else if (version && block.type === 'list') {
      for (const { text } of block.items) {
        const [, named, said] = NAMES.exec(text) ?? [];
        if (!named) continue;
        for (const [, name] of named.matchAll(/`([\w-]+)`/g)) {
          const mine = owner(name);
          if (!mine) {
            fail(block.line, `no hay ningún paquete ni etiqueta \`${name}\``);
            continue;
          }
          if (!changes.has(mine)) changes.set(mine, []);
          changes.get(mine).push({ version: version.name, date: version.date, text: name === mine ? sentence(said) : `\`${name}\`: ${said}` });
        }
      }
    }
  }
  if (version && !version.date) fail(version.line, `la versión ${version.name} no dice su fecha`);
  if (problems.length) throw new Error(problems.join('\n'));
  return changes;
}
