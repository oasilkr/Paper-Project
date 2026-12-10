/**
 * `iron-flex-layout-classes` sobre Lit.
 *
 * Valores tomados de `@polymer/iron-flex-layout` 3.x, sin los prefijos de
 * navegadores viejos.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, type CSSResult } from 'lit';

/** `.layout.horizontal|vertical|inline|wrap|no-wrap|center|center-justified|center-center`, `.flex`, `.flex-auto`, `.flex-none`. */
export const ironFlex = css`
  .layout.horizontal,
  .layout.vertical {
    display: flex;
  }

  .layout.inline {
    display: inline-flex;
  }

  .layout.horizontal {
    flex-direction: row;
  }

  .layout.vertical {
    flex-direction: column;
  }

  .layout.wrap {
    flex-wrap: wrap;
  }

  .layout.no-wrap {
    flex-wrap: nowrap;
  }

  .layout.center,
  .layout.center-center {
    align-items: center;
  }

  .layout.center-justified,
  .layout.center-center {
    justify-content: center;
  }

  .flex {
    flex: 1;
    flex-basis: 0.000000001px;
  }

  .flex-auto {
    flex: 1 1 auto;
  }

  .flex-none {
    flex: none;
  }
`;

/** `.layout.horizontal-reverse`, `.layout.vertical-reverse`, `.layout.wrap-reverse`. */
export const ironFlexReverse = css`
  .layout.horizontal-reverse,
  .layout.vertical-reverse {
    display: flex;
  }

  .layout.horizontal-reverse {
    flex-direction: row-reverse;
  }

  .layout.vertical-reverse {
    flex-direction: column-reverse;
  }

  .layout.wrap-reverse {
    flex-wrap: wrap-reverse;
  }
`;

/** Alineación: `.layout.start|center|end|baseline`, `*-justified`, `.self-*`, `*-aligned`. */
export const ironFlexAlignment = css`
  .layout.start {
    align-items: flex-start;
  }

  .layout.center,
  .layout.center-center {
    align-items: center;
  }

  .layout.end {
    align-items: flex-end;
  }

  .layout.baseline {
    align-items: baseline;
  }

  .layout.start-justified {
    justify-content: flex-start;
  }

  .layout.center-justified,
  .layout.center-center {
    justify-content: center;
  }

  .layout.end-justified {
    justify-content: flex-end;
  }

  .layout.around-justified {
    justify-content: space-around;
  }

  .layout.justified {
    justify-content: space-between;
  }

  .self-start {
    align-self: flex-start;
  }

  .self-center {
    align-self: center;
  }

  .self-end {
    align-self: flex-end;
  }

  .self-stretch {
    align-self: stretch;
  }

  .self-baseline {
    align-self: baseline;
  }

  .layout.start-aligned {
    align-content: flex-start;
  }

  .layout.end-aligned {
    align-content: flex-end;
  }

  .layout.center-aligned {
    align-content: center;
  }

  .layout.between-aligned {
    align-content: space-between;
  }

  .layout.around-aligned {
    align-content: space-around;
  }
`;

/** `.flex`/`.flex-1` a `.flex-12`. */
export const ironFlexFactors = css`
  .flex,
  .flex-1 {
    flex: 1;
    flex-basis: 0.000000001px;
  }

  .flex-2 { flex: 2; }
  .flex-3 { flex: 3; }
  .flex-4 { flex: 4; }
  .flex-5 { flex: 5; }
  .flex-6 { flex: 6; }
  .flex-7 { flex: 7; }
  .flex-8 { flex: 8; }
  .flex-9 { flex: 9; }
  .flex-10 { flex: 10; }
  .flex-11 { flex: 11; }
  .flex-12 { flex: 12; }
`;

/** `.block`, `[hidden]`, `.invisible`, `.relative`, `.fit`, `body.fullbleed`, `.scroll`, `.fixed-*`. */
export const ironPositioning = css`
  .block {
    display: block;
  }

  [hidden] {
    display: none !important;
  }

  .invisible {
    visibility: hidden !important;
  }

  .relative {
    position: relative;
  }

  .fit {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
  }

  body.fullbleed {
    margin: 0;
    height: 100vh;
  }

  .scroll {
    -webkit-overflow-scrolling: touch;
    overflow: auto;
  }

  .fixed-bottom,
  .fixed-left,
  .fixed-right,
  .fixed-top {
    position: fixed;
  }

  .fixed-top {
    top: 0;
    left: 0;
    right: 0;
  }

  .fixed-right {
    top: 0;
    right: 0;
    bottom: 0;
  }

  .fixed-bottom {
    right: 0;
    bottom: 0;
    left: 0;
  }

  .fixed-left {
    top: 0;
    bottom: 0;
    left: 0;
  }
`;

/** Los cinco módulos, en el orden del original. */
export const ironFlexLayoutClasses: CSSResult[] = [ironFlex, ironFlexReverse, ironFlexAlignment, ironFlexFactors, ironPositioning];

/**
 * Las clases dentro de un componente: se añaden a sus `styles`.
 *
 *     static styles = [ironFlex, ironFlexAlignment, css`…`];
 *
 * En la página (o en otra raíz de sombra), `useLayoutClasses()` las añade
 * todas; o solo las que se pasen. No las repite si ya están.
 */
export function useLayoutClasses(root: Document | ShadowRoot = document, ...modules: CSSResult[]): void {
  const sheets = (modules.length ? modules : ironFlexLayoutClasses)
    .map((one) => one.styleSheet)
    .filter((sheet): sheet is CSSStyleSheet => Boolean(sheet) && !root.adoptedStyleSheets.includes(sheet!));
  if (sheets.length) root.adoptedStyleSheets = [...root.adoptedStyleSheets, ...sheets];
}
