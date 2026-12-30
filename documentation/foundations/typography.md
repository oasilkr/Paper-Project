# Letra

Todo Paper va en Roboto, con cinco tamaños. Con ellos basta para una pantalla entera.

## Los tamaños

```html demo
<div class="letras">
  <p class="cabecera">Pedidos de enero</p>
  <p class="titulo">Pedido 1042</p>
  <p class="campo">Ana Mora</p>
  <p class="texto">Tres cajas. Llega el jueves por la mañana.</p>
  <p class="nota">Actualizado hace cinco minutos</p>
</div>

<style>
  .letras p { margin: 0 0 16px; font-family: Roboto, sans-serif; }
  .letras .cabecera { font-size: 24px; line-height: 32px; }
  .letras .titulo { font-weight: 500; font-size: 20px; line-height: 28px; }
  .letras .campo { font-size: 16px; line-height: 24px; }
  .letras .texto { font-size: 14px; line-height: 20px; }
  .letras .nota { font-size: 12px; line-height: 20px; }
</style>
```

```js check
const medidas = [...stage.querySelectorAll('p')].map((one) => getComputedStyle(one).fontSize).join();
equal(medidas, '24px,20px,16px,14px,12px', 'los cinco');
```

| Tamaño y renglón | Grueso | Para qué | Quién lo usa |
| --- | --- | --- | --- |
| 24 y 32 px | 400 | El título de una tarjeta | `paper-card` |
| 20 y 28 px | 500 | El título de un diálogo o de una barra | `paper-dialog`, `paper-toolbar` |
| 16 y 24 px | 400 | Lo que se escribe, las filas de una lista | `paper-input`, `paper-item` |
| 14 y 20 px | 400 | El texto corriente, las tablas, los botones | `paper-table`, `paper-button` |
| 12 y 20 px | 400 | Lo que acompaña: etiquetas, errores, notas | `paper-input`, `paper-item-body` |

El texto de `paper-button` va en mayúsculas y con grueso 500, como en Polymer.

## En su página

Los componentes ponen su letra solos. El texto suelto de la página toma la del navegador, así que hay que decírselo:

```css
body {
  font: 400 14px/20px Roboto, Noto, sans-serif;
}
```

La letra se carga con `font-roboto-local`, que lleva los archivos dentro, o con `font-roboto`, que los pide a Google.

## En un componente propio

`paper-styles` trae los mismos tamaños como estilos de Lit, menos el de 24 px:

```js
import { LitElement, css } from 'lit';
import {
  paperFontBody1,
  paperFontTitle,
} from '@peipers/paper-styles/typography.js';

class MiNota extends LitElement {
  static styles = css`
    :host { ${paperFontBody1} }
    h3 { ${paperFontTitle} }
  `;
}
```

| Nombre | Tamaño |
| --- | --- |
| `paperFontTitle` | 20 y 28 px. Si no cabe, se corta con puntos suspensivos |
| `paperFontSubhead` | 16 y 24 px |
| `paperFontBody1` | 14 y 20 px |
| `paperFontCaption` | 12 y 20 px. Si no cabe, se corta también |

## Cuando se agranda

Los tamaños van en píxeles, como en Polymer. Crecen con el zoom del navegador, pero no con el tamaño de letra que se elija en sus ajustes.
