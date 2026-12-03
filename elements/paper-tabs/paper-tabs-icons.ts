/**
 * Flechas de desplazamiento de `paper-tabs`.
 *
 * Comportamiento y estilos tomados de `@polymer/paper-tabs` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import '../iron-icon/iron-icon.js';
import { defineIconset } from '../iron-icons/define-iconset.js';

defineIconset(
  'paper-tabs',
  '<g id="chevron-left"><path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"></path></g>' +
    '<g id="chevron-right"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"></path></g>',
);
