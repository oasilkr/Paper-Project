/** Pruebas de `font-roboto-local` en navegador. Se abren con `test/index.html`. */
import { robotoFontFaces } from '../roboto.js';
import { equal, run, test } from '../../test-support/harness.js';

test('añade las 22 caras a la página una sola vez', async () => {
  await import('../roboto.js');
  const styles = document.head.querySelectorAll('style[data-font-roboto-local]');
  equal(styles.length, 1, 'un estilo');
  equal((robotoFontFaces.match(/@font-face/g) ?? []).length, 22, 'caras');
  equal((robotoFontFaces.match(/font-family: "Roboto Mono"/g) ?? []).length, 10, 'de Roboto Mono');
});

test('los archivos existen y Roboto carga de verdad', async () => {
  const urls = [...robotoFontFaces.matchAll(/url\("([^"]+)"\)/g)].map((match) => match[1]!);
  const answers = await Promise.all(urls.map((url) => fetch(url, { method: 'HEAD' })));
  equal(answers.filter((answer) => !answer.ok).length, 0, 'todos los archivos');
  await document.fonts.load('400 16px Roboto');
  await document.fonts.load('italic 700 16px Roboto');
  await document.fonts.load('400 16px "Roboto Mono"');
  const loaded = [...document.fonts].filter((face) => face.status === 'loaded').map((face) => `${face.family.replace(/"/g, '')} ${face.weight} ${face.style}`);
  equal(['Roboto 400 normal', 'Roboto 700 italic', 'Roboto Mono 400 normal'].every((one) => loaded.includes(one)), true, `cargadas (${loaded.join(', ')})`);
});

test('cada archivo está escrito entero, que es como lo encuentran los empaquetadores', async () => {
  // Vite y webpack siguen `new URL('…', import.meta.url)`; con partes variables, el servidor de Vite lo deja en `undefined`.
  const module = new URL('../roboto.js', import.meta.url);
  const code = await (await fetch(module)).text();
  const written = [...code.matchAll(/new URL\('([^']+\.ttf)', import\.meta\.url\)/g)].map((match) => new URL(match[1]!, module).href);
  const used = [...robotoFontFaces.matchAll(/url\("([^"]+)"\)/g)].map((match) => match[1]!);
  equal(used.filter((url) => !written.includes(url)).length, 0, 'sin escribir');
});

test('el texto cambia de ancho con Roboto', async () => {
  const probe = document.createElement('span');
  probe.textContent = 'Wwwwiiiillll Roboto 0123456789';
  probe.style.cssText = 'font: 400 20px Roboto, monospace; position: absolute; visibility: hidden';
  document.body.append(probe);
  const roboto = probe.getBoundingClientRect().width;
  probe.style.fontFamily = 'monospace';
  const mono = probe.getBoundingClientRect().width;
  probe.remove();
  equal(Math.abs(roboto - mono) > 5, true, 'distinta de la letra de reserva');
});

await run();
