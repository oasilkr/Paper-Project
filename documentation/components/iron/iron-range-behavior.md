La base de lo que tiene un valor entre un mínimo y un máximo: una barra de progreso, un deslizador, un volumen.

## Cuándo usarlo

Para hacer un componente de esa clase.

| Si hace falta | Es mejor |
| --- | --- |
| Elegir un valor | `paper-slider` |
| Enseñar cuánto se lleva | `paper-progress` |
| Escribir un número | `paper-input`, con `type="number"` |

## Uso básico

La clase extiende `IronRangeElement`. `ratio` dice en qué parte va, de 0 a 100.

```html demo
<mi-tanque value="30" max="60"></mi-tanque>

<script type="module">
  import { css, html } from 'lit';
  import { IronRangeElement } from '@peipers/iron-range-behavior';

  class MiTanque extends IronRangeElement {
    static styles = css`
      :host { display: block; width: 200px; background: #e0e0e0; }
      div { padding: 4px 0; background: #3f51b5; color: #fff; text-indent: 8px; }
    `;

    render() {
      return html`<div style="width: ${this.ratio}%">${this.value} l</div>`;
    }
  }
  customElements.define('mi-tanque', MiTanque);
</script>
```

```js check
const tanque = stage.querySelector('mi-tanque');
equal(tanque.ratio, 50, 'por la mitad');
tanque.value = 80;
equal(tanque.value, 60, 'no pasa del máximo');
tanque.value = 30;
```

## Configuración

| Atributo | De serie | Qué dice |
| --- | --- | --- |
| `value` | 0 | El valor |
| `min`, `max` | 0 y 100 | Los extremos |
| `step` | 1 | De cuánto en cuánto va, contando desde `min`. Con 0, cualquiera vale |

## Ejemplos

### De cuarto en cuarto

El valor se ajusta solo al escalón más cercano, y `value-changed` lo trae ya ajustado.

```html demo
<mi-racion id="racion" min="0" max="3" step="0.25" value="1"></mi-racion>
<paper-button id="mas-racion" raised>Añadir un poco</paper-button>

<script type="module">
  import { html } from 'lit';
  import { IronRangeElement } from '@peipers/iron-range-behavior';
  import '@peipers/paper-button';

  class MiRacion extends IronRangeElement {
    render() { return html`${this.value} tazas`; }
  }
  customElements.define('mi-racion', MiRacion);

  document.getElementById('mas-racion').addEventListener('click', () => {
    document.getElementById('racion').value += 0.3;
  });
</script>
```

```js check
const racion = stage.querySelector('mi-racion');
const boton = stage.querySelector('paper-button');
boton.click();
equal(racion.value, 1.25, 'al cuarto más cercano');
for (let n = 0; n < 10; n++) boton.click();
equal(racion.value, 3, 'y se detiene en el máximo');
racion.value = 1;
```

### Las cuentas, sueltas

`calcStep()` y `clampValue()` hacen lo mismo con un número cualquiera.

```html demo
<paper-chip id="ajustado"></paper-chip>

<script type="module">
  import { calcStep, clampValue } from '@peipers/iron-range-behavior';
  import '@peipers/paper-chip';

  const texto = `${calcStep(23, 0, 5)} y ${clampValue(140, 0, 100, 5)}`;
  document.getElementById('ajustado').textContent = texto;
</script>
```

```js check
equal(stage.querySelector('paper-chip').textContent, '25 y 100', 'ajustado y recortado');
```

## Casos límite

- **Algo que no es un número.** Se queda el valor anterior.
- **`min` mayor que `max`.** El valor es `max`, y `ratio` es 0.
- **Cambian los extremos.** El valor se ajusta a los nuevos.
- **Decimales.** Con pasos de 0.1 no se arrastran: `0.3`, y no `0.30000000000000004`.

## Accesibilidad

No pone papel ni valores. Si es algo que se enseña, `role="progressbar"`; si se mueve, `role="slider"`. En los dos, `aria-valuenow`, `aria-valuemin` y `aria-valuemax`.

## Diferencias con Polymer

Hace lo de `@polymer/iron-range-behavior` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| `Polymer.IronRangeBehavior` se añadía a una lista | La clase `IronRangeElement` se extiende |
| Las cuentas eran métodos privados | Se importan: `calcStep()` y `clampValue()` |

## Limitaciones

- El valor es un número: para fechas u horas, conviértalas.
- No dibuja nada ni escucha el teclado.
