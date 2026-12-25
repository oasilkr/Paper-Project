Una lista de filas para elegir. Se maneja con el puntero o con el teclado, y puede elegirse una o varias. Las filas suelen ser `paper-item`.

## Demostración

```html playground multi disabled --paper-listbox-background-color --paper-listbox-color --paper-item-min-height --paper-item-selected-weight
<paper-listbox aria-label="Cuentas" selected="0">
  <paper-item>Personal</paper-item>
  <paper-item>Trabajo</paper-item>
  <paper-item>Compartida</paper-item>
</paper-listbox>
```

## Cuándo usarlo

Para elegir entre varias opciones que conviene tener a la vista: una cuenta, una carpeta, un destinatario.

| Si hace falta | Es mejor |
| --- | --- |
| Que ocupe una sola línea hasta que se abra | `paper-dropdown-menu`, con esta lista dentro |
| Hacer algo, y no elegir | `paper-menu` |
| Miles de filas | `iron-list` |
| Dos o tres opciones cortas | `paper-segmented-button` o `paper-radio-group` |

## Uso básico

`selected` es el puesto de la elegida, desde 0. `aria-label` es el nombre de la lista.

```html demo
<paper-listbox aria-label="Carpeta" selected="0">
  <paper-item>Recibidos</paper-item>
  <paper-item>Enviados</paper-item>
  <paper-item>Borradores</paper-item>
</paper-listbox>

<script type="module">
  import '@peipers/paper-listbox';
  import '@peipers/paper-item';
</script>
```

```js check
const lista = stage.querySelector('paper-listbox');
await settle(lista);
equal(lista.selectedItem.textContent, 'Recibidos', 'la primera');
stage.querySelectorAll('paper-item')[2].click();
equal(lista.selected, 2, 'al pulsar otra');
```

## Ejemplos

### Con el valor de cada fila

`attr-for-selected` dice de qué atributo sale el valor, para no depender del puesto.

```html demo
<paper-listbox id="idiomas" aria-label="Idioma" attr-for-selected="value" selected="es">
  <paper-item value="es">Español</paper-item>
  <paper-item value="fr">Francés</paper-item>
  <paper-item value="pt">Portugués</paper-item>
</paper-listbox>
<p id="idioma">Elegido: es</p>

<script type="module">
  const idiomas = document.getElementById('idiomas');
  idiomas.addEventListener('iron-select', () => {
    document.getElementById('idioma').textContent = `Elegido: ${idiomas.selected}`;
  });
</script>
```

```js check
stage.querySelectorAll('paper-item')[1].click();
await until(() => stage.querySelector('#idioma').textContent === 'Elegido: fr', 'el valor');
```

### Varias a la vez

Con `multi`, cada pulsación pone o quita. `checkbox` en las filas lo deja más claro.

```html demo
<paper-listbox id="dias" aria-label="Días" multi>
  <paper-item checkbox>Lunes</paper-item>
  <paper-item checkbox>Martes</paper-item>
  <paper-item checkbox>Miércoles</paper-item>
</paper-listbox>

<script type="module">
  document.getElementById('dias').selectedValues = [0, 2];
</script>
```

```js check
const dias = stage.querySelector('paper-listbox');
await until(() => dias.selectedItems.length === 2, 'dos de entrada');
stage.querySelectorAll('paper-item')[0].click();
equal(dias.selectedValues.join(), '2', 'se quita el lunes');
```

### Que sea obligatorio elegir

`validate()` lo comprueba. Al elegir, el mensaje se va solo.

```html demo
<paper-listbox id="envio" aria-label="Envío" required error-message="Elija un envío">
  <paper-item>A domicilio</paper-item>
  <paper-item>En la tienda</paper-item>
</paper-listbox>
<paper-button raised id="seguir">Seguir</paper-button>

<script type="module">
  document.getElementById('seguir').addEventListener('click', () => {
    document.getElementById('envio').validate();
  });
</script>
```

```js check
const envio = stage.querySelector('paper-listbox');
stage.querySelector('paper-button').click();
await until(() => envio.shadowRoot.querySelector('[role=alert]'), 'sale el mensaje');
stage.querySelector('paper-item').click();
await until(() => !envio.shadowRoot.querySelector('[role=alert]'), 'y se va');
```

### Con acciones en las filas

Lo que va en `slot="item-action"` se pulsa aparte: no elige la fila.

```html demo
<paper-listbox aria-label="Listas de música" selected="0">
  <paper-item>
    Mañanas
    <paper-icon-button slot="item-action" icon="delete" alt="Borrar Mañanas">
    </paper-icon-button>
  </paper-item>
  <paper-item>
    Carretera
    <paper-icon-button slot="item-action" icon="delete" alt="Borrar Carretera">
    </paper-icon-button>
  </paper-item>
</paper-listbox>
```

```js check
stage.querySelectorAll('paper-icon-button')[1].click();
await wait(30);
equal(stage.querySelector('paper-listbox').selected, '0', 'sigue la primera');
```

## Anatomía

```html anatomy
<paper-listbox aria-label="Envío" required invalid error-message="Elija uno" style="width: 200px">
  <paper-item>A domicilio</paper-item>
  <paper-item>En la tienda</paper-item>
</paper-listbox>
```

1. **Lista** (`:host`, izquierda): deja 8 px por encima y por debajo de las filas.
2. **Fila** (`paper-item`, derecha): cada hijo se puede elegir.
3. **Mensaje** (`::part(error)`, abajo): solo cuando no es válida.

## Estructura interna

```html structure
<slot></slot>
<!-- si no es válida, aquí va <div class="error" part="error" role="alert"> -->
```

## Estilos internos

<!-- css :host -->

El mensaje de error:

<!-- css .error -->

## Personalización

No tiene sombra ni borde. Para que se despegue de la página, métala en un `paper-card`.

```html demo
<style>
  .noche {
    --paper-listbox-background-color: #263238;
    --paper-listbox-color: #eceff1;
  }
</style>

<paper-listbox class="noche" aria-label="Turno" selected="1">
  <paper-item>Mañana</paper-item>
  <paper-item>Noche</paper-item>
</paper-listbox>
```

```js check
const { backgroundColor, color } = getComputedStyle(stage.querySelector('paper-listbox'));
equal(backgroundColor, 'rgb(38, 50, 56)', 'el fondo');
equal(color, 'rgb(236, 239, 241)', 'la letra');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Reposo | Nada | Filas normales | `selected` vacío | Su nombre y cuántas filas hay |
| Con una elegida | Pulsar, Intro, Espacio o `selected` | La fila, en negrita | `selected`, `selectedItem`, `iron-select` | La fila, como elegida |
| Con el foco | Tabulador o las flechas | Un velo gris en la fila | `focusedItem`, `focused-item-changed` | La fila |
| No válida | `validate()` sin nada elegido, con `required` | El mensaje, debajo | `invalid` | El mensaje, al salir |
| Deshabilitada | `disabled` | Sin mano ni foco | `disabled` | Lista deshabilitada |

## Accesibilidad

- **Papel.** Es un `listbox` y sus filas, `option`. Con `multi` dice que admite varias.
- **Nombre.** Póngale `aria-label` o `aria-labelledby`: no toma ninguno por su cuenta.
- **Foco.** Con el tabulador se entra a una sola fila: la última que lo tuvo, la elegida o la primera.

| Tecla | Qué hace |
| --- | --- |
| Flechas arriba y abajo | Van a otra fila; dan la vuelta en los extremos |
| Inicio y Fin | Van a la primera y a la última |
| Intro y Espacio | Eligen la fila |
| Una letra o varias | Van a la fila que empieza así |
| Flechas a los lados | Entran en las acciones de la fila y salen de ellas |
| Escape | Vuelve de la acción a la fila; en la fila, quita el foco |

Mover el foco no elige: hace falta Intro o Espacio. Las filas deshabilitadas, las cerradas y las ocultas se saltan.

## Encaja con

- `iron-form` y `paper-stepper`: la validan con lo demás, sin script. <!-- prueba: paper-listbox required: el stepper linear y el iron-form la validan solo con el marcado -->
- `iron-sort` e `iron-filter`: dentro de la lista la ordenan y la filtran, y no cuentan como filas. <!-- prueba: iron-sort e iron-filter dentro de la lista: no son filas ni se mueven -->
- `iron-swipeable-container`: solo se desliza la fila que lo pide. <!-- prueba: una lista dentro de un contenedor deslizable: solo se desliza la fila que lo pide -->
- `paper-tooltip`: entre las filas o dentro de una, se ve y no es una fila más. <!-- prueba: un rótulo hermano se ve también en barra, sufijo, disparador, filas, pestañas y páginas -->
- `paper-menu`: puesto en una fila, abre y se usa sin elegirla. <!-- prueba: paper-menu en una fila: el botón abre el menú sin elegir la fila; elegir una acción la cierra -->

## Dependencias

- `iron-menu-behavior`: elegir, el teclado, el foco y las acciones de las filas.

## Diferencias con Polymer

Se ve y se maneja como `@polymer/paper-listbox` 3.0.1. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| El mixin `--paper-listbox` | CSS normal sobre `paper-listbox` |
| No se validaba | `required`, `validate()` y `error-message` |
| Un botón en una fila también la elegía | Las acciones van aparte, con su recorrido de teclado |

## Limitaciones

- No envía su valor en un formulario. Para eso, `paper-dropdown-menu`.
- No pinta la fila elegida: solo la pone en negrita. El color lo pone la página, con `paper-item.iron-selected`.
- Pone todas las filas en la página. Con miles, use `iron-list`.
