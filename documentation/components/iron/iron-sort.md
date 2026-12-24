Ordena las filas de una lista o de una tabla, o una lista de datos. No dibuja nada: se le dice qué ordenar y por qué, y lo hace sin script.

## Demostración

```html playground by=text|precio:number|-precio:number reverse
<iron-sort for="frutas" by="text"></iron-sort>
<paper-listbox id="frutas" aria-label="Frutas">
  <paper-item precio="2.50">Manzana, 2,50 €</paper-item>
  <paper-item precio="12">Cerezas, 12 €</paper-item>
  <paper-item precio="0.90">Sandía, 0,90 €</paper-item>
  <paper-item precio="4.20">Uvas, 4,20 €</paper-item>
</paper-listbox>
```

## Cuándo usarlo

Cuando quien usa la página elige el orden, o los datos llegan sin él.

| Si hace falta | Es mejor |
| --- | --- |
| Quitar de la vista lo que no coincide | `iron-filter` |
| Juntar por una propiedad común | `iron-group` |
| Repartir en páginas | `iron-paginate` |
| Ordenar en un módulo, sin elementos en la página | `iron-sort-compare` |
| Ordenar más datos de los que se cargan | El servidor |

## Uso básico

```html demo
<iron-sort for="nombres" by="text"></iron-sort>
<paper-listbox id="nombres" aria-label="Nombres">
  <paper-item>Mónica</paper-item>
  <paper-item>Ángel</paper-item>
  <paper-item>Bruno</paper-item>
</paper-listbox>

<script type="module">
  import '@peipers/iron-sort';
</script>
```

```js check
const nombres = () => [...stage.querySelectorAll('paper-item')].map((one) => one.textContent).join();
await until(() => nombres() === 'Ángel,Bruno,Mónica', 'por orden alfabético, con la tilde en su sitio');
```

## Configuración

`by` lleva los criterios separados por comas. Si dos cosas empatan en el primero, decide el segundo. Cada criterio es una ruta, con un `-` delante para el orden descendente y sus modificadores detrás, tras dos puntos.

| Criterio | Qué hace |
| --- | --- |
| `text` | En filas, su texto |
| `-edad, nombre` | De mayor a menor edad; si empatan, por nombre |
| `precio:number` | Como número |
| `alta:date` | Como fecha: un `Date` o un texto ISO |
| `activo:boolean` | Primero lo falso |
| `etiquetas:length` | Por el largo de un texto o de una lista |
| `codigo:raw` | Letra a letra: `i10` va antes que `i2` |
| `nombre:cs` | Distingue mayúsculas |
| `ciudad:locale=sv` | Con el alfabeto de otro idioma |
| `edad:nulls-first` | Lo que no tiene valor, delante |

Sin tipo, `iron-sort` lo reconoce por el valor. Los atributos de una fila son siempre texto, así que un número o una fecha conviene decirlos.

Una prioridad es un orden propio: `prioridad:[alta|media|baja]`. Lo que no esté en ella va al final, o delante si acaba en `*`.

Desde JavaScript, `by` admite también una lista de objetos (`[{ by: 'edad', order: 'desc' }]`) o una función que compara dos datos.

## Entrada y salida

| Qué se ordena | De dónde sale | Dónde queda |
| --- | --- | --- |
| Filas | Los hijos de `for` | En su sitio, movidas; también en `sorted` |
| Datos | `items`, o la pieza de `from` | En la propiedad `items` de `for`, o en la de `to-property`; también en `sorted` |

- Los datos de entrada no se tocan: el resultado es una lista nueva.
- En filas, `by` lee el texto (`text`) o un atributo de cada una.
- Lo que no es una fila, como un `paper-tooltip`, se queda donde está.
- Al mover las filas se conservan el foco y la elegida.

## Ejemplos

### Elegir el orden

`by-from` toma el criterio de un control y `reverse-from` le da la vuelta con un interruptor. Con el criterio vacío, las filas vuelven a como estaban.

```html demo
<paper-dropdown-menu label="Ordenar por">
  <paper-listbox
    id="orden"
    slot="dropdown-content"
    attr-for-selected="value"
    selected="text"
  >
    <paper-item value="text">Nombre</paper-item>
    <paper-item value="prioridad:[alta|media|baja]">Prioridad</paper-item>
    <paper-item value="">Como estaban</paper-item>
  </paper-listbox>
</paper-dropdown-menu>
<paper-toggle-button id="al-reves">Al revés</paper-toggle-button>

<iron-sort for="tareas" by-from="orden" reverse-from="al-reves"></iron-sort>
<paper-listbox id="tareas" aria-label="Tareas">
  <paper-item prioridad="media">Revisar el contrato</paper-item>
  <paper-item prioridad="baja">Archivar</paper-item>
  <paper-item prioridad="alta">Llamar al banco</paper-item>
</paper-listbox>
```

```js check
const lista = stage.querySelector('#tareas');
const orden = stage.querySelector('#orden');
const filas = () => [...lista.children].map((one) => one.textContent.split(' ')[0]).join();
await until(() => filas() === 'Archivar,Llamar,Revisar', 'por nombre');
orden.selected = 'prioridad:[alta|media|baja]';
await until(() => filas() === 'Llamar,Revisar,Archivar', 'por prioridad');
stage.querySelector('paper-toggle-button').click();
await until(() => filas() === 'Archivar,Revisar,Llamar', 'al revés');
stage.querySelector('paper-toggle-button').click();
orden.selected = '';
await until(() => filas() === 'Revisar,Archivar,Llamar', 'como estaban');
orden.selected = 'text';
```

### Buscar y ordenar datos

Se encadena con otras piezas por su `id`: `iron-ajax` trae los datos, `iron-filter` los filtra, `iron-sort` los ordena y `paper-table` los enseña.

```html demo
<iron-ajax id="personas" auto url="personas.json"></iron-ajax>
<iron-filter id="encontradas" from="personas" query-from="buscar-persona"></iron-filter>
<iron-sort from="encontradas" for="tabla" by="ciudad, -edad"></iron-sort>

<paper-input id="buscar-persona" label="Buscar"></paper-input>
<paper-table id="tabla" aria-label="Personas">
  <paper-column key="nombre" label="Nombre"></paper-column>
  <paper-column key="ciudad" label="Ciudad"></paper-column>
  <paper-column key="edad" label="Edad" format="integer" placeholder="—"></paper-column>
</paper-table>
```

```js check
const orden = stage.querySelector('iron-sort');
const nombres = () => orden.sorted.map((one) => one.nombre.split(' ')[0]).join();
await until(() => nombres() === 'Ángel,Daniel,Elena,Bruno,Carla', 'por ciudad y, en cada una, por edad');
equal(stage.querySelector('paper-table').items.length, 5, 'llegan a la tabla');
stage.querySelector('paper-input').value = 'lima';
await until(() => nombres() === 'Elena,Bruno', 'filtradas y ordenadas');
stage.querySelector('paper-input').value = '';
await until(() => orden.sorted.length === 5, 'vuelven todas');
```

### Un tipo propio

`defineSortType` añade un tipo a todos los `iron-sort` de la página.

```html demo
<iron-sort id="por-talla" for="tallas"></iron-sort>
<paper-listbox id="tallas" aria-label="Tallas">
  <paper-item>L</paper-item>
  <paper-item>S</paper-item>
  <paper-item>XL</paper-item>
  <paper-item>M</paper-item>
</paper-listbox>

<script type="module">
  import { defineSortType } from '@peipers/iron-sort';

  const TALLAS = ['S', 'M', 'L', 'XL'];
  defineSortType('talla', (a, b) => TALLAS.indexOf(a) - TALLAS.indexOf(b));
  document.getElementById('por-talla').by = 'text:talla';
</script>
```

```js check
await until(() => [...stage.querySelectorAll('paper-item')].map((one) => one.textContent).join() === 'S,M,L,XL', 'por talla');
```

## Casos límite

- **Sin valor.** `null`, `undefined`, `NaN` y las fechas que no lo son van al final, también con `-`. Con `nulls="first"` van delante. `reverse` le da la vuelta a todo, también a ellos.
- **Empates.** Conservan el orden que traían.
- **Mayúsculas y tildes.** «a» y «A» empatan, salvo con `case-sensitive`. «é» va entre «e» y «f».
- **Tipos mezclados.** Primero los números y, detrás, los textos, las fechas y los booleanos.
- **Sin `by`.** Las filas vuelven al orden en que estaban; los datos se quedan como llegan.
- **Filas nuevas.** Se colocan solas en su sitio.
- **Datos cambiados por dentro.** No se notan: hay que poner otra lista en `items` o llamar a `resort()`.

## Errores

Si `by` pide un tipo que no existe, el orden se queda como estaba, el error queda en `error` y se emite `iron-sort-error`. Un `for` que no existe no es un error: no se ordena nada.

```js
orden.addEventListener('iron-sort-error', ({ detail }) => {
  console.warn(detail.error.message); // iron-sort: tipo de orden desconocido «tallas»
});
```

## Complejidad

Con `n` elementos hace del orden de `n log n` comparaciones y una copia de la lista. Cada comparación lee los criterios uno a uno, y para en el primero que decide.

Varios cambios seguidos ordenan una sola vez, al acabar. Las filas solo se mueven si su orden cambia.

## Accesibilidad

No está a la vista ni en el árbol de accesibilidad. Al reordenar no se anuncia nada: si el cambio no es evidente, conviene decirlo en la página.

## Encaja con

- `paper-listbox`: la fila elegida sigue elegida. <!-- prueba: filas: las mueve, deja quietas las piezas aparte y sigue eligiendo la misma -->
- `paper-toggle-button` y un menú: eligen el orden sin script. <!-- prueba: filas: by-from y reverse-from, sin script -->
- `iron-filter` e `iron-list`: en cadena, en los dos sentidos. <!-- prueba: encadenado: iron-filter → iron-sort → iron-list, y al revés -->
- `iron-group`: ordena los grupos. <!-- prueba: encadenado: iron-filter → iron-group → iron-sort → iron-list -->
- `paper-table`, con datos: la cabecera le pide el orden. <!-- prueba: iron-sort en la cadena: la cabecera le pide el orden y la flecha lo sigue -->
- `paper-table`, con filas escritas: las ordena también. <!-- prueba: iron-sort e iron-filter sobre filas escritas (for) -->
- Dentro de la propia lista: no cuenta como una fila. <!-- prueba: iron-sort e iron-filter dentro de la lista: no son filas ni se mueven -->

## Dependencias

- `iron-behaviors`: enlazar con otras piezas por su `id`, y saber qué hijos no son filas.
- `iron-sort-compare`: el motor que compara y ordena.

## Limitaciones

- Trabaja en la página: solo ordena lo que ya se ha cargado.
- Mueve las filas en el HTML. Si las pinta otra biblioteca, es mejor ordenar los datos.
- Un tipo propio es de toda la página: dos con el mismo nombre se pisan.
