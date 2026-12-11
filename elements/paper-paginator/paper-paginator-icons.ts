/**
 * Iconos de `paper-paginator`: primera, anterior, siguiente y última página.
 * Dibujos de `@polymer/iron-icons` 3.x: Copyright (c) 2015 The Polymer Project
 * Authors (BSD, http://polymer.github.io/LICENSE.txt).
 */
import '../iron-icon/iron-icon.js';
import { defineIconset } from '../iron-icons/define-iconset.js';

defineIconset(
  'paper-paginator',
  '<g id="first-page"><path d="M18.41 16.59L13.82 12l4.59-4.59L17 6l-6 6 6 6zM6 6h2v12H6z"></path></g>' +
    '<g id="last-page"><path d="M5.59 7.41L10.18 12l-4.59 4.59L7 18l6-6-6-6zM16 6h2v12h-2z"></path></g>' +
    '<g id="chevron-left"><path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"></path></g>' +
    '<g id="chevron-right"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"></path></g>',
);
