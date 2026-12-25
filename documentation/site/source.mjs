// El código de un ejemplo, cambiado como lo cambiaría quien lo escribe: solo la
// etiqueta que toca, y lo demás igual. Lo usan los controles de cada demostración.

const escape = (value) => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;');
const WIDTH = 90;

/**
 * `changes`: `{ atributo: valor }`. `true` lo pone sin valor; `false` o vacío lo
 * quita. `--variable` va en `style`, y `texto` es lo de dentro.
 */
export function edit(source, tag, changes) {
  const found = new RegExp(`<${tag}(?=[\\s>/])((?:"[^"]*"|'[^']*'|[^>"'])*)>`).exec(source);
  if (!found) throw new Error(`No hay ningún <${tag}> en el ejemplo`);
  const [open, inside] = found;
  const start = found.index;
  const attributes = new Map([...inside.matchAll(/([^\s=/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|(\S+)))?/g)].map(([, name, a, b, c]) => [name, a ?? b ?? c]));
  const original = JSON.stringify([...attributes]);
  let after = source.slice(start + open.length);

  for (const [name, value] of Object.entries(changes)) {
    if (name === 'texto') {
      after = String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;') + after.slice(after.indexOf(`</${tag}>`));
    } else if (name.startsWith('--')) {
      const styles = new Map((attributes.get('style') ?? '').split(';').filter((one) => one.trim()).map((one) => [one.slice(0, one.indexOf(':')).trim(), one.slice(one.indexOf(':') + 1).trim()]));
      if (value) styles.set(name, value);
      else styles.delete(name);
      if (styles.size) attributes.set('style', [...styles].map((one) => one.join(': ')).join('; '));
      else attributes.delete('style');
    } else if (value === true) attributes.set(name, undefined);
    else if (value === false || value === '' || value === null || value === undefined) attributes.delete(name);
    else attributes.set(name, escape(value));
  }

  // Con los atributos de antes, la etiqueta se queda con sus líneas.
  if (JSON.stringify([...attributes]) === original) return source.slice(0, start) + open + after;
  const written = [...attributes].map(([name, value]) => (value === undefined ? name : `${name}="${value}"`));
  const indent = /[^\n]*$/.exec(source.slice(0, start))[0].match(/^\s*/)[0];
  const line = [`<${tag}`, ...written].join(' ');
  const opened = indent.length + line.length < WIDTH ? `${line}>` : `<${tag}\n${written.map((one) => `${indent}  ${one}`).join('\n')}\n${indent}>`;
  return source.slice(0, start) + opened + after;
}
