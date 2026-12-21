/**
 * `font-roboto` sobre Lit: Roboto y Roboto Mono desde Google Fonts.
 *
 * Comportamiento tomado de `@polymer/font-roboto` 3.x.
 * Código original: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */

declare global {
  interface Window {
    /** `true` antes de importar el módulo: no se carga nada. */
    polymerSkipLoadingFontRoboto?: boolean;
  }
}

/** Las mismas caras que el original: Roboto 300, 400, 500 y 700 con cursivas; Roboto Mono 400 y 700. */
export const ROBOTO_STYLESHEET =
  'https://fonts.googleapis.com/css?family=Roboto+Mono:400,700|Roboto:400,300,300italic,400italic,500,500italic,700,700italic';

/**
 * Pide las letras a Google al importarlo, como el original. Para no depender
 * de un servidor externo está `font-roboto-local`, con los archivos dentro.
 *
 *     import '…/font-roboto/roboto.js';
 *
 * `window.polymerSkipLoadingFontRoboto = true` antes de importarlo lo evita.
 * `loadRoboto(documento)` lo hace en otro documento. No se repite.
 */
export function loadRoboto(target: Document = document): HTMLLinkElement {
  const existing = target.head.querySelector<HTMLLinkElement>(`link[href="${ROBOTO_STYLESHEET}"]`);
  if (existing) return existing;
  const link = target.createElement('link');
  link.rel = 'stylesheet';
  link.type = 'text/css';
  link.crossOrigin = 'anonymous';
  link.href = ROBOTO_STYLESHEET;
  target.head.append(link);
  return link;
}

if (typeof document !== 'undefined' && !window.polymerSkipLoadingFontRoboto) loadRoboto();
