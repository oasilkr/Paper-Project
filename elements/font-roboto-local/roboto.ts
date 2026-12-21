/**
 * `font-roboto-local` sobre Lit: Roboto y Roboto Mono desde archivos propios.
 *
 * Comportamiento tomado de `@polymer/font-roboto-local` 3.x.
 * Código original: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt). Las letras de `fonts/` son de Google
 * (Apache 2.0, ver `fonts/roboto/LICENSE.txt`).
 */

const WEIGHTS: Array<[string, number]> = [
  ['Thin', 100],
  ['Light', 300],
  ['Regular', 400],
  ['Medium', 500],
  ['Bold', 700],
  ['Black', 900],
];

/** Nombre del archivo de una cara: `Roboto-Regular`, `Roboto-Italic`, `RobotoMono-BoldItalic`… */
function file(prefix: string, name: string, italic: boolean): string {
  if (!italic) return `${prefix}-${name}`;
  return `${prefix}-${name === 'Regular' ? '' : name}Italic`;
}

function faces(family: string, folder: string, prefix: string, weights: Array<[string, number]>): string {
  return weights
    .flatMap(([name, weight]) =>
      [false, true].map((italic) => {
        const url = new URL(`./fonts/${folder}/${file(prefix, name, italic)}.ttf`, import.meta.url);
        return `@font-face {
  font-family: "${family}";
  src: url("${url}") format("truetype");
  font-weight: ${weight};
  font-style: ${italic ? 'italic' : 'normal'};
  font-display: swap;
}`;
      }),
    )
    .join('\n');
}

/** Las 22 caras: Roboto de 100 a 900 y Roboto Mono de 100 a 700, con cursivas. */
export const robotoFontFaces =
  faces('Roboto', 'roboto', 'Roboto', WEIGHTS) + '\n' + faces('Roboto Mono', 'robotomono', 'RobotoMono', WEIGHTS.filter(([, w]) => w <= 700));

/**
 * Las caras solo valen en la página, no dentro de una raíz de sombra: el
 * módulo las añade a `document.head` al importarlo, una sola vez.
 *
 *     import '…/font-roboto-local/roboto.js';
 *     // después: font-family: Roboto;
 *
 * El navegador solo descarga las caras que se usan. `font-display: swap` (no
 * está en el original) muestra el texto con otra letra mientras llega.
 */
if (typeof document !== 'undefined' && !document.head.querySelector('style[data-font-roboto-local]')) {
  const style = document.createElement('style');
  style.dataset['fontRobotoLocal'] = '';
  style.textContent = robotoFontFaces;
  document.head.append(style);
}
