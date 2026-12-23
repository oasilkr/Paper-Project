/**
 * `font-roboto-local` sobre Lit: Roboto y Roboto Mono desde archivos propios.
 *
 * Comportamiento tomado de `@polymer/font-roboto-local` 3.x.
 * Código original: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt). Las letras de `fonts/` son de Google
 * (Apache 2.0, ver `fonts/roboto/LICENSE.txt`).
 */

/**
 * Las 22 caras: Roboto de 100 a 900 y Roboto Mono de 100 a 700, con cursivas.
 * Cada archivo, escrito entero: es lo que saben seguir los empaquetadores (Vite,
 * webpack); si la dirección se arma con variables, no lo encuentran.
 */
const FACES: ReadonlyArray<readonly [family: string, weight: number, style: string, file: URL]> = [
  ['Roboto', 100, 'normal', new URL('./fonts/roboto/Roboto-Thin.ttf', import.meta.url)],
  ['Roboto', 100, 'italic', new URL('./fonts/roboto/Roboto-ThinItalic.ttf', import.meta.url)],
  ['Roboto', 300, 'normal', new URL('./fonts/roboto/Roboto-Light.ttf', import.meta.url)],
  ['Roboto', 300, 'italic', new URL('./fonts/roboto/Roboto-LightItalic.ttf', import.meta.url)],
  ['Roboto', 400, 'normal', new URL('./fonts/roboto/Roboto-Regular.ttf', import.meta.url)],
  ['Roboto', 400, 'italic', new URL('./fonts/roboto/Roboto-Italic.ttf', import.meta.url)],
  ['Roboto', 500, 'normal', new URL('./fonts/roboto/Roboto-Medium.ttf', import.meta.url)],
  ['Roboto', 500, 'italic', new URL('./fonts/roboto/Roboto-MediumItalic.ttf', import.meta.url)],
  ['Roboto', 700, 'normal', new URL('./fonts/roboto/Roboto-Bold.ttf', import.meta.url)],
  ['Roboto', 700, 'italic', new URL('./fonts/roboto/Roboto-BoldItalic.ttf', import.meta.url)],
  ['Roboto', 900, 'normal', new URL('./fonts/roboto/Roboto-Black.ttf', import.meta.url)],
  ['Roboto', 900, 'italic', new URL('./fonts/roboto/Roboto-BlackItalic.ttf', import.meta.url)],
  ['Roboto Mono', 100, 'normal', new URL('./fonts/robotomono/RobotoMono-Thin.ttf', import.meta.url)],
  ['Roboto Mono', 100, 'italic', new URL('./fonts/robotomono/RobotoMono-ThinItalic.ttf', import.meta.url)],
  ['Roboto Mono', 300, 'normal', new URL('./fonts/robotomono/RobotoMono-Light.ttf', import.meta.url)],
  ['Roboto Mono', 300, 'italic', new URL('./fonts/robotomono/RobotoMono-LightItalic.ttf', import.meta.url)],
  ['Roboto Mono', 400, 'normal', new URL('./fonts/robotomono/RobotoMono-Regular.ttf', import.meta.url)],
  ['Roboto Mono', 400, 'italic', new URL('./fonts/robotomono/RobotoMono-Italic.ttf', import.meta.url)],
  ['Roboto Mono', 500, 'normal', new URL('./fonts/robotomono/RobotoMono-Medium.ttf', import.meta.url)],
  ['Roboto Mono', 500, 'italic', new URL('./fonts/robotomono/RobotoMono-MediumItalic.ttf', import.meta.url)],
  ['Roboto Mono', 700, 'normal', new URL('./fonts/robotomono/RobotoMono-Bold.ttf', import.meta.url)],
  ['Roboto Mono', 700, 'italic', new URL('./fonts/robotomono/RobotoMono-BoldItalic.ttf', import.meta.url)],
];

/** Las reglas `@font-face` de todas. */
export const robotoFontFaces = FACES.map(
  ([family, weight, style, file]) => `@font-face {
  font-family: "${family}";
  src: url("${file}") format("truetype");
  font-weight: ${weight};
  font-style: ${style};
  font-display: swap;
}`,
).join('\n');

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
