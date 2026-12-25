Reúne varios `paper-radio-button` y deja marcado solo uno. Se recorre con las flechas, como los del navegador.

## Demostración

```html playground allow-empty-selection disabled --paper-radio-group-item-padding --paper-radio-button-checked-color --paper-radio-button-unchecked-color --paper-radio-button-label-color --paper-radio-button-size
<paper-radio-group selected="correo" aria-label="Cómo avisar">
  <paper-radio-button name="correo">Correo</paper-radio-button>
  <paper-radio-button name="telefono">Teléfono</paper-radio-button>
  <paper-radio-button name="nada">No avisar</paper-radio-button>
</paper-radio-group>
```

## Cuándo usarlo

Para elegir uno entre dos y cinco, cuando conviene ver todas las opciones a la vez.

| Si hace falta | Es mejor |
| --- | --- |
| Elegir entre muchas | `paper-dropdown-menu` |
| Opciones cortas, en una fila de botones | `paper-segmented-button` |
| Elegir varias | `paper-checkbox` |

## Uso básico

`selected` es el `name` del elegido.

```html demo
<paper-radio-group selected="mes" aria-label="Pago">
  <paper-radio-button name="mes">Mensual</paper-radio-button>
  <paper-radio-button name="anio">Anual</paper-radio-button>
</paper-radio-group>

<script type="module">
  import '@peipers/paper-radio-group';
</script>
```

```js check
const grupo = stage.querySelector('paper-radio-group');
stage.querySelector('[name=anio]').click();
equal(grupo.selected, 'anio', 'el elegido');
```

## Ejemplos

### Una opción debajo de otra

```html demo
<style>
  .columna { display: flex; flex-direction: column; align-items: start; }
</style>

<h4 id="envio">Envío</h4>
<paper-radio-group class="columna" selected="normal" aria-labelledby="envio">
  <paper-radio-button name="normal">Normal, de tres a cinco días</paper-radio-button>
  <paper-radio-button name="rapido">Rápido, mañana</paper-radio-button>
  <paper-radio-button name="tienda" disabled>Recoger en la tienda</paper-radio-button>
</paper-radio-group>
```

```js check
const [normal, rapido, tienda] = stage.querySelectorAll('paper-radio-button');
equal(rapido.getBoundingClientRect().top > normal.getBoundingClientRect().top, true, 'en columna');
tienda.click();
equal(stage.querySelector('paper-radio-group').selected, 'normal', 'la deshabilitada no se elige');
```

### Saber qué se ha elegido

`change` llega cuando elige la persona, y `selected` ya está puesto.

```html demo
<paper-radio-group id="idioma" selected="es" aria-label="Idioma">
  <paper-radio-button name="es">Español</paper-radio-button>
  <paper-radio-button name="pt">Portugués</paper-radio-button>
</paper-radio-group>
<p id="elegido">Elegido: es</p>

<script type="module">
  const idioma = document.getElementById('idioma');
  idioma.addEventListener('change', () => {
    document.getElementById('elegido').textContent = `Elegido: ${idioma.selected}`;
  });
</script>
```

```js check
stage.querySelector('[name=pt]').click();
equal(stage.querySelector('#elegido').textContent, 'Elegido: pt', 'lo dice');
```

### En un formulario

Se envía el botón elegido, con su propio `name` y su `value`.

```html demo
<form id="talla">
  <paper-radio-group selected="mediana" aria-label="Talla">
    <paper-radio-button name="chica">Chica</paper-radio-button>
    <paper-radio-button name="mediana">Mediana</paper-radio-button>
  </paper-radio-group>
</form>
```

```js check
const form = stage.querySelector('form');
equal([...new FormData(form)].join(), 'mediana,on', 'lo que se envía');
stage.querySelector('[name=chica]').click();
form.reset();
const grupo = stage.querySelector('paper-radio-group');
await until(() => grupo.selected === 'mediana', 'al restaurar vuelve la primera');
```

### Que haya que elegir

`required` va en los botones, y lo cumple cualquiera de ellos. Al enviar sin elegir, se ponen en rojo.

```html demo
<form>
  <paper-radio-group aria-label="Turno">
    <paper-radio-button name="dia" required>Día</paper-radio-button>
    <paper-radio-button name="noche" required>Noche</paper-radio-button>
  </paper-radio-group>
  <paper-button raised type="submit">Enviar</paper-button>
</form>
```

```js check
const form = stage.querySelector('form');
const [dia, noche] = stage.querySelectorAll('paper-radio-button');
equal(form.checkValidity(), false, 'falta elegir');
await until(() => dia.invalid && noche.invalid, 'los dos en rojo');
noche.click();
await until(() => !dia.invalid && !noche.invalid, 'ninguno');
equal(form.checkValidity(), true, 'se puede enviar');
```

## Anatomía

```html anatomy x2
<paper-radio-group selected="mes" aria-label="Pago">
  <paper-radio-button name="mes">Mensual</paper-radio-button>
  <paper-radio-button name="anio">Anual</paper-radio-button>
</paper-radio-group>
```

1. **Grupo** (`:host`, abajo): va en línea y mide lo que sus botones.
2. **Opción** (`paper-radio-button`, arriba): cada una con 12 px alrededor.

## Estructura interna

```html structure
<slot></slot>
```

## Estilos internos

Solo pone el espacio de cada opción. Un rótulo o una insignia puestos dentro no lo llevan.

<!-- css :host { display } -->

<!-- css :host([disabled]) -->

## Personalización

```html demo
<style>
  .junto { --paper-radio-group-item-padding: 4px; }
</style>

<paper-radio-group class="junto" selected="a" aria-label="Letra">
  <paper-radio-button name="a">Pequeña</paper-radio-button>
  <paper-radio-button name="b">Grande</paper-radio-button>
</paper-radio-group>
```

```js check
equal(getComputedStyle(stage.querySelector('paper-radio-button')).paddingTop, '4px', 'más juntas');
```

Los colores y el tamaño son los de `paper-radio-button`: puestos en el grupo valen para todos.

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Sin elegir | No poner `selected` | Ninguno marcado | `selected` está vacío | Grupo de opciones, con su nombre |
| Con uno elegido | Pulsarlo, o llegar a él con las flechas | Ese, marcado | `selected`; `change`, `paper-radio-group-changed` y `selected-changed` | La opción, marcada |
| Deshabilitado | `disabled` | Todo, más tenue | `disabled` | `aria-disabled="true"` |

## Accesibilidad

`role="radiogroup"`. Póngale un nombre con `aria-label` o `aria-labelledby`: sin él no se sabe qué se elige.

| Tecla | Qué hace |
| --- | --- |
| Tabulador | Entra en el elegido, o en el primero; otra vez, sale del grupo |
| Flechas | Eligen la anterior o la siguiente, dando la vuelta |
| Inicio y Fin | Eligen la primera y la última |
| Espacio e Intro | Eligen la que tiene el foco |

Las deshabilitadas se saltan. En una página de derecha a izquierda, las flechas laterales van al revés.

## Encaja con

- `paper-item`: al final de una fila conserva su recorrido. <!-- prueba: un grupo de opciones en una fila conserva su recorrido -->
- `iron-pages`: puesto en una de sus páginas, elegir no cambia de página. <!-- prueba: en unas páginas, los botones de opción no cambian de página -->
- `iron-form`: vuelve al que estaba elegido al llamar a `saveResetValues()`. <!-- prueba: con saveResetValues() de iron-form vuelve al que estaba elegido entonces -->

## Dependencias

- `iron-behaviors`: distingue las opciones de un rótulo o una insignia puestos dentro.
- `iron-menu-behavior`: el recorrido con el teclado.
- `iron-selector`: la elección.
- `paper-radio-button`: las opciones.

## Diferencias con Polymer

Se ve y se maneja como `@polymer/paper-radio-group` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| No emitía `change` | Lo emite el botón elegido, como los del navegador |
| Al restaurar el formulario cada botón iba por su lado | Vuelve la elección inicial |
| Con `required` en los botones, había que marcarlos todos | Basta con elegir uno |
| Cada botón se importaba aparte | Vienen con el grupo |

## Limitaciones

- No tiene `required` propio: póngalo en sus botones.
- `name` es a la vez lo que distingue a la opción y el nombre con el que se envía. Para enviar siempre el mismo, use `attr-for-selected="value"` y el mismo `name` en todos.
