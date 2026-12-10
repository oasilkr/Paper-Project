/**
 * `iron-flex-layout` sobre Lit: los antiguos mixins `--layout-*`.
 *
 * Valores tomados de `@polymer/iron-flex-layout` 3.x, sin los prefijos de
 * navegadores viejos.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css } from 'lit';

export * from './iron-flex-layout-classes.js';

/**
 * Los mixins `--layout-*` del original como fragmentos de CSS. `@apply` ya no
 * existe; en su lugar se ponen dentro de una regla de `css```:
 *
 *     import { layout } from '…/iron-flex-layout/iron-flex-layout.js';
 *     static styles = css`
 *       :host { ${layout.horizontal} ${layout.center} }
 *       .titulo { ${layout.flex} }
 *     `;
 *
 * Los nombres van en camelCase: `--layout-center-justified` es
 * `layout.centerJustified`; `--layout-flex-2`, `layout.flex2`; `--layout`,
 * `layout.layout`.
 */
export const layout = {
  /** `--layout` */
  layout: css`display: flex;`,
  /** `--layout-inline` */
  inline: css`display: inline-flex;`,
  /** `--layout-horizontal` */
  horizontal: css`display: flex; flex-direction: row;`,
  /** `--layout-horizontal-reverse` */
  horizontalReverse: css`display: flex; flex-direction: row-reverse;`,
  /** `--layout-vertical` */
  vertical: css`display: flex; flex-direction: column;`,
  /** `--layout-vertical-reverse` */
  verticalReverse: css`display: flex; flex-direction: column-reverse;`,
  /** `--layout-wrap` */
  wrap: css`flex-wrap: wrap;`,
  /** `--layout-wrap-reverse` */
  wrapReverse: css`flex-wrap: wrap-reverse;`,
  /** `--layout-flex-auto` */
  flexAuto: css`flex: 1 1 auto;`,
  /** `--layout-flex-none` */
  flexNone: css`flex: none;`,
  /** `--layout-flex` */
  flex: css`flex: 1; flex-basis: 0.000000001px;`,
  /** `--layout-flex-2` */
  flex2: css`flex: 2;`,
  /** `--layout-flex-3` */
  flex3: css`flex: 3;`,
  /** `--layout-flex-4` */
  flex4: css`flex: 4;`,
  /** `--layout-flex-5` */
  flex5: css`flex: 5;`,
  /** `--layout-flex-6` */
  flex6: css`flex: 6;`,
  /** `--layout-flex-7` */
  flex7: css`flex: 7;`,
  /** `--layout-flex-8` */
  flex8: css`flex: 8;`,
  /** `--layout-flex-9` */
  flex9: css`flex: 9;`,
  /** `--layout-flex-10` */
  flex10: css`flex: 10;`,
  /** `--layout-flex-11` */
  flex11: css`flex: 11;`,
  /** `--layout-flex-12` */
  flex12: css`flex: 12;`,
  /** `--layout-start` */
  start: css`align-items: flex-start;`,
  /** `--layout-center` */
  center: css`align-items: center;`,
  /** `--layout-end` */
  end: css`align-items: flex-end;`,
  /** `--layout-baseline` */
  baseline: css`align-items: baseline;`,
  /** `--layout-start-justified` */
  startJustified: css`justify-content: flex-start;`,
  /** `--layout-center-justified` */
  centerJustified: css`justify-content: center;`,
  /** `--layout-end-justified` */
  endJustified: css`justify-content: flex-end;`,
  /** `--layout-around-justified` */
  aroundJustified: css`justify-content: space-around;`,
  /** `--layout-justified` */
  justified: css`justify-content: space-between;`,
  /** `--layout-center-center` */
  centerCenter: css`align-items: center; justify-content: center;`,
  /** `--layout-self-start` */
  selfStart: css`align-self: flex-start;`,
  /** `--layout-self-center` */
  selfCenter: css`align-self: center;`,
  /** `--layout-self-end` */
  selfEnd: css`align-self: flex-end;`,
  /** `--layout-self-stretch` */
  selfStretch: css`align-self: stretch;`,
  /** `--layout-self-baseline` */
  selfBaseline: css`align-self: baseline;`,
  /** `--layout-start-aligned` */
  startAligned: css`align-content: flex-start;`,
  /** `--layout-end-aligned` */
  endAligned: css`align-content: flex-end;`,
  /** `--layout-center-aligned` */
  centerAligned: css`align-content: center;`,
  /** `--layout-between-aligned` */
  betweenAligned: css`align-content: space-between;`,
  /** `--layout-around-aligned` */
  aroundAligned: css`align-content: space-around;`,
  /** `--layout-block` */
  block: css`display: block;`,
  /** `--layout-invisible` */
  invisible: css`visibility: hidden !important;`,
  /** `--layout-relative` */
  relative: css`position: relative;`,
  /** `--layout-fit` */
  fit: css`position: absolute; top: 0; right: 0; bottom: 0; left: 0;`,
  /** `--layout-scroll` */
  scroll: css`-webkit-overflow-scrolling: touch; overflow: auto;`,
  /** `--layout-fullbleed` */
  fullbleed: css`margin: 0; height: 100vh;`,
  /** `--layout-fixed-top` */
  fixedTop: css`position: fixed; top: 0; left: 0; right: 0;`,
  /** `--layout-fixed-right` */
  fixedRight: css`position: fixed; top: 0; right: 0; bottom: 0;`,
  /** `--layout-fixed-bottom` */
  fixedBottom: css`position: fixed; right: 0; bottom: 0; left: 0;`,
  /** `--layout-fixed-left` */
  fixedLeft: css`position: fixed; top: 0; bottom: 0; left: 0;`,
} as const;

export type LayoutFragment = keyof typeof layout;
