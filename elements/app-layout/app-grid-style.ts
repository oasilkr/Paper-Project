/**
 * `app-grid-style` sobre Lit: rejilla de columnas iguales con la clase
 * `app-grid`. Al importarlo se añade a la página; para una raíz de sombra,
 * `useAppGrid(raíz)` o `static styles = [appGridStyles]`.
 *
 * Variables: `--app-grid-columns` (1), `--app-grid-gutter` (0px),
 * `--app-grid-item-height`, `--app-grid-expandible-item-columns` (1).
 * Atributo `has-aspect-ratio` en la rejilla: la altura de cada pieza es ese
 * porcentaje de su ancho. Atributo propio `expandible` en una pieza: ocupa
 * `--app-grid-expandible-item-columns` columnas (en el original era la
 * mezcla `--app-grid-expandible-item`, que el CSS de hoy no tiene).
 *
 * Valores tomados de `@polymer/app-layout` 3.x.
 * Valores originales: Copyright (c) 2016 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css } from 'lit';

export const appGridStyles = css`
  .app-grid {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    padding-top: var(--app-grid-gutter, 0px);
    padding-left: var(--app-grid-gutter, 0px);
    box-sizing: border-box;
  }
  .app-grid > * {
    flex: 1;
    flex-basis: calc((100% - 0.1px - (var(--app-grid-gutter, 0px) * var(--app-grid-columns, 1))) / var(--app-grid-columns, 1));
    max-width: calc((100% - 0.1px - (var(--app-grid-gutter, 0px) * var(--app-grid-columns, 1))) / var(--app-grid-columns, 1));
    margin-bottom: var(--app-grid-gutter, 0px);
    margin-right: var(--app-grid-gutter, 0px);
    height: var(--app-grid-item-height);
    box-sizing: border-box;
  }
  .app-grid > [expandible] {
    flex-basis: calc((100% - 0.1px) / var(--app-grid-columns, 1) * var(--app-grid-expandible-item-columns, 1) - var(--app-grid-gutter, 0px)) !important;
    max-width: calc((100% - 0.1px) / var(--app-grid-columns, 1) * var(--app-grid-expandible-item-columns, 1) - var(--app-grid-gutter, 0px)) !important;
  }
  .app-grid[has-aspect-ratio] > * {
    position: relative;
  }
  .app-grid[has-aspect-ratio] > *::before {
    display: block;
    content: '';
    padding-top: var(--app-grid-item-height, 100%);
  }
  .app-grid[has-aspect-ratio] > * > * {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
  }
`;

/** Añade la rejilla a una raíz (la página si no se indica). No la repite. */
export function useAppGrid(root: Document | ShadowRoot = document): void {
  const sheet = appGridStyles.styleSheet;
  if (sheet && !root.adoptedStyleSheets.includes(sheet)) root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
}

if (typeof document !== 'undefined') useAppGrid();
