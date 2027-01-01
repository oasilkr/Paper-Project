# Avisos de terceros

Los componentes de `elements/` toman comportamiento y valores visuales de los
elementos originales del proyecto Polymer. Los módulos `*-icons.ts` de la
carpeta `iron-icons` contienen además los dibujos de los iconos, copiados sin
cambios de `@polymer/iron-icons`, que se declara BSD-3-Clause. Cada archivo
indica su origen.

`paper-expansion-panel` y `paper-accordion` no vienen de Polymer: toman el
funcionamiento, no el código ni los estilos, de `mat-expansion-panel` y
`mat-accordion` de Angular Material (MIT, Google LLC).

`paper-calendar`, `paper-date-picker` y `paper-date-picker-range` tampoco
vienen de Polymer: toman el funcionamiento, no el código ni los estilos, de
`mat-datepicker` y `mat-date-range-picker` de Angular Material (MIT, Google
LLC).

`paper-stepper`, `paper-bottom-sheet`, `paper-divider` y `paper-timepicker`
tampoco vienen de Polymer: toman el funcionamiento, no el código ni los
estilos, de `mat-stepper`, `MatBottomSheet`, `mat-divider` y `mat-timepicker`
de Angular Material (MIT, Google LLC).

`paper-autocomplete`, `paper-chip` y `paper-table` tampoco vienen de Polymer:
toman el funcionamiento, no el código ni los estilos, de `mat-autocomplete`,
`mat-chip`, y `mat-table` con `mat-sort`, de Angular Material (MIT, Google
LLC). `paper-paginator` toma de `mat-paginator` (también de Angular Material)
las filas por página, «1–10 de 100» y los botones de página; el scroll virtual
de `paper-table` toma de `cdk-virtual-scroll` (CDK de Angular, MIT) la idea de
dibujar solo la ventana visible entre dos huecos. En ambos, ni código ni
estilos. `paper-page-indicator` y `paper-card-stack` son propios.

`paper-country-picker` también es propio, sobre `paper-autocomplete`; su icono
es de `@polymer/iron-icons` (BSD, Copyright (c) 2015 The Polymer Project
Authors). Los nombres de los países los da el navegador. Las banderas son las
de `country-flag-icons` 1.6.22 (MIT); su licencia está al final.

`paper-navigation-bar`, `paper-navigation-rail`, `paper-navigation-drawer`
(con `paper-navigation-item`), `paper-side-sheet`, `paper-carousel`,
`paper-app-bar` y `paper-search` tampoco vienen de Polymer: toman el
funcionamiento, no el código ni los estilos, de la barra, el riel y el cajón de
navegación, las hojas laterales, el carrusel, las barras de herramientas y la
búsqueda de las especificaciones de Material Design 3 (guías públicas de
m3.material.io). El aspecto es el de Paper; los iconos que traen
(`paper-side-sheet`, `paper-search`, `paper-app-bar`) son de `@polymer/iron-icons`
(BSD, Copyright (c) 2015 The Polymer Project Authors).

`paper-avatar`, `paper-segmented-button` (con `paper-segment`), `paper-snackbar`,
`paper-menu`, `paper-tree` (con `paper-tree-node`) y `paper-color-picker`
tampoco vienen de Polymer: toman el funcionamiento, no el código ni los
estilos, de las especificaciones de Material Design 3 (guías públicas de
m3.material.io) y, en el árbol, del patrón «tree view» de WAI-ARIA Authoring
Practices (W3C). El anillo de `paper-progress` (`circular`) es igual. El aspecto
es el de Paper; los iconos que traen son de `@polymer/iron-icons` (BSD,
Copyright (c) 2015 The Polymer Project Authors).

`font-roboto-local` incluye los archivos de las letras Roboto y Roboto Mono,
copiados sin cambios de `@polymer/font-roboto-local`. Son de Google
(Copyright 2011 Google Inc.) y se distribuyen con la licencia Apache 2.0, cuyo
texto completo va junto a ellos en `fonts/roboto/LICENSE.txt` y
`fonts/robotomono/LICENSE.txt`. `font-roboto` no incluye letras: las pide a
Google Fonts.

Esta es la licencia de Polymer, tal como la distribuye el
paquete `@polymer/polymer`:

```
// Copyright (c) 2017 The Polymer Authors. All rights reserved.
//
// Redistribution and use in source and binary forms, with or without
// modification, are permitted provided that the following conditions are
// met:
//
//    * Redistributions of source code must retain the above copyright
// notice, this list of conditions and the following disclaimer.
//    * Redistributions in binary form must reproduce the above
// copyright notice, this list of conditions and the following disclaimer
// in the documentation and/or other materials provided with the
// distribution.
//    * Neither the name of Google Inc. nor the names of its
// contributors may be used to endorse or promote products derived from
// this software without specific prior written permission.
//
// THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS
// "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT
// LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR
// A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT
// OWNER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
// SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT
// LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE,
// DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY
// THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
// (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
// OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

## Licencia de `country-flag-icons`

```
(The MIT License)

Copyright (c) 2020 @catamphetamine <purecatamphetamine@gmail.com>

Permission is hereby granted, free of charge, to any person obtaining
a copy of this software and associated documentation files (the
'Software'), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to
the following conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED 'AS IS', WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT,
TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```
