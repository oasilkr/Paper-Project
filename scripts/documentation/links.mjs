// Enlaces, anclas y archivos que no llevan a ninguna parte.
import { posix } from 'node:path';

/** `pages`: el HTML de cada página por su ruta; `exists` dice si está un archivo que no se genera. Devuelve los problemas. */
export function brokenLinks(pages, exists) {
  const ids = new Map([...pages].map(([path, html]) => [path, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id))]));
  const problems = [];
  for (const [path, html] of pages) {
    const say = (message) => problems.push(`${path}: ${message}`);
    const wanted = [...html.matchAll(/<[a-z][\w-]*\s(?:[^>"]|"[^"]*")*?\b(?:href|src|url|data-index)="([^"]*)"/g)].map(([, one]) => one);
    const map = /<script type="importmap">([\s\S]*?)<\/script>/.exec(html)?.[1];
    if (map) wanted.push(...Object.values(JSON.parse(map).imports).filter((one) => !one.endsWith('/')));
    for (const one of new Set(wanted)) {
      if (/^[a-z][\w+.-]*:/i.test(one) || one.includes('{')) continue;
      const [address, hash = ''] = one.split('#');
      const [file] = address.split('?');
      const target = file ? posix.join(posix.dirname(path), file) : path;
      if (!pages.has(target)) {
        if (!exists(target)) say(`\`${file}\` no existe`);
      } else if (hash && !ids.get(target).has(decodeURIComponent(hash))) say(`no hay ningún \`#${hash}\` en ${file ? `\`${file}\`` : 'la página'}`);
    }
  }
  return problems;
}
