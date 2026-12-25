Enseña solo lo que coincide con una búsqueda: filas de una lista o datos. Se une al campo y a la lista por su `id`, sin script.

## Demostración

Pruebe `ana`, `-ana` o `ciudad:lima`.

```html playground query fields case-sensitive diacritic-sensitive
<iron-filter for="gente"></iron-filter>
<paper-listbox id="gente" aria-label="Personas">
  <paper-item ciudad="Lima">Ana Ríos</paper-item>
  <paper-item ciudad="Quito">Ángel Mora</paper-item>
  <paper-item ciudad="Lima">Bruno Santana</paper-item>
  <paper-item ciudad="Bogotá">Carla Núñez</paper-item>
</paper-listbox>
```

## Cuándo usarlo

Cuando lo que se busca ya está en la página.

| Si hace falta | Es mejor |
| --- | --- |
| Elegir uno de la lista mientras se escribe | `paper-autocomplete` |
| Poner en orden | `iron-sort` |
| Repartir en páginas | `iron-paginate` |
| Filtrar en un módulo, sin elementos | `iron-filter-query` |
| Buscar entre más datos de los que se cargan | El servidor |

## Uso básico

```html demo
<paper-input id="buscar-ruta" label="Buscar"></paper-input>
<iron-filter for="rutas" query-from="buscar-ruta"></iron-filter>
<paper-listbox id="rutas" aria-label="Rutas">
  <paper-item>Faro</paper-item>
  <paper-item>Puerto</paper-item>
  <paper-item>Mirador del puerto</paper-item>
</paper-listbox>

<script type="module">
  import '@peipers/iron-filter';
  import '@peipers/paper-input';
</script>
```

```js check
const campo = stage.querySelector('paper-input');
const vistas = () => stage.querySelectorAll('paper-item:not([hidden])').length;
campo.value = 'puerto';
await until(() => vistas() === 2, 'las dos con puerto');
campo.value = '';
await until(() => vistas() === 3, 'todas');
```

## Configuración

La búsqueda se escribe como en un buscador. Las palabras separadas por espacios se tienen que cumplir todas.

| Se escribe | Coincide con |
| --- | --- |
| `ana lima` | Lo que tiene las dos palabras |
| `"ana ríos"` | Ese texto seguido |
| `-ana` | Lo que no la tiene |
| `ana OR bruno` | Una u otra |
| `ciudad:lima` | Lo que tiene «lima» en `ciudad` |
| `edad>=18` | Una comparación: `=`, `!=`, `>`, `>=`, `<`, `<=` |

En filas, `ciudad` es un atributo de cada una; si no lleva valor, es un sí. En datos, una propiedad, y puede ser una ruta: `dirección.ciudad`.

`where` lleva condiciones que no dependen de lo escrito, en JSON: `where='{"edad": {"$gte": 18}}'`. `where-from` las toma de otros controles.

## Entrada y salida

| Qué se filtra | De dónde sale | Qué hace con ello |
| --- | --- | --- |
| Filas | Los hijos de `for` | Oculta con `hidden` las que no cumplen |
| Datos | `items`, o la pieza de `from` | Pone los que cumplen en `items` de `for` |

En los dos casos, lo que cumple está en `filtered` y cuántos son en `count`. Si no cumple ninguno, el elemento lleva el atributo `empty`.

## Ejemplos

### Con otros controles

Cada condición de `where-from` es una propiedad, un operador y el `id` de un control. Un control vacío no filtra.

```html demo
<paper-dropdown-menu label="Ciudad">
  <paper-listbox
    id="ciudad"
    slot="dropdown-content"
    attr-for-selected="value"
    selected=""
  >
    <paper-item value="">Todas</paper-item>
    <paper-item value="Lima">Lima</paper-item>
    <paper-item value="Quito">Quito</paper-item>
  </paper-listbox>
</paper-dropdown-menu>
<paper-checkbox id="urgentes">Solo urgentes</paper-checkbox>

<iron-filter for="envios" where-from="ciudad=ciudad, urgente=urgentes"></iron-filter>
<paper-listbox id="envios" aria-label="Envíos">
  <paper-item ciudad="Lima" urgente>1042, Lima, urgente</paper-item>
  <paper-item ciudad="Lima">1045, Lima</paper-item>
  <paper-item ciudad="Quito" urgente>1043, Quito, urgente</paper-item>
</paper-listbox>

<script type="module">
  import '@peipers/paper-dropdown-menu';
  import '@peipers/paper-checkbox';
</script>
```

```js check
const vistas = () => [...stage.querySelectorAll('#envios > :not([hidden])')].map((one) => one.textContent.slice(0, 4)).join();
const ciudad = stage.querySelector('#ciudad');
ciudad.selected = 'Lima';
await until(() => vistas() === '1042,1045', 'los de Lima');
stage.querySelector('paper-checkbox').click();
await until(() => vistas() === '1042', 'y urgentes');
stage.querySelector('paper-checkbox').click();
ciudad.selected = '';
await until(() => vistas() === '1042,1045,1043', 'todos');
```

### Decir que no hay ninguno

`empty` está en el HTML: el CSS enseña el aviso.

```html demo
<paper-input id="buscar-fruta" label="Buscar una fruta"></paper-input>
<iron-filter for="frutero" query-from="buscar-fruta"></iron-filter>
<p class="ninguna">No hay ninguna</p>
<paper-listbox id="frutero" aria-label="Frutas">
  <paper-item>Manzana</paper-item>
  <paper-item>Uva</paper-item>
</paper-listbox>
<style>
  iron-filter:not([empty]) + .ninguna { display: none; }
</style>
```

```js check
const aviso = stage.querySelector('.ninguna');
const campo = stage.querySelector('paper-input');
equal(aviso.offsetHeight, 0, 'no se ve');
campo.value = 'pera';
await until(() => aviso.offsetHeight > 0, 'lo dice');
campo.value = '';
await until(() => aviso.offsetHeight === 0, 'se va');
```

### Datos de un servidor

```html demo
<paper-input id="buscar-gente" label="Buscar"></paper-input>
<iron-ajax id="todas" auto url="personas.json"></iron-ajax>
<iron-filter id="halladas" from="todas" query-from="buscar-gente"
  fields="nombre, ciudad" sort="nombre"></iron-filter>
<paper-table from="halladas" aria-label="Personas">
  <paper-column key="nombre" label="Nombre"></paper-column>
  <paper-column key="ciudad" label="Ciudad"></paper-column>
</paper-table>

<script type="module">
  import '@peipers/iron-ajax';
  import '@peipers/paper-table';
</script>
```

```js check
const filtro = stage.querySelector('iron-filter');
const campo = stage.querySelector('paper-input');
await until(() => filtro.count === 5, 'las cinco');
campo.value = 'bogota';
await until(() => filtro.count === 2, 'también sin la tilde');
equal(stage.querySelector('paper-table').items.length, 2, 'en la tabla');
campo.value = '';
await until(() => filtro.count === 5, 'otra vez todas');
```

## Casos límite

- **Mayúsculas y tildes.** No cuentan, salvo con `case-sensitive` y `diacritic-sensitive`.
- **Una fila ya oculta por la página.** Se queda oculta y no cuenta.
- **Divisores.** Se ven solo entre dos filas que se ven.
- **La fila elegida deja de coincidir.** Sigue elegida, aunque no se vea.
- **Filas nuevas, o que cambian de texto.** Se filtran solas.
- **Datos cambiados por dentro.** No se notan: ponga otra lista o llame a `refilter()`.
- **Se quita el filtro de la página.** Vuelven a verse las filas que ocultó.

## Errores

Una búsqueda a medio escribir no vacía la lista: se queda como estaba, el porqué queda en `error` y llega `iron-filter-error`. Una condición de `where-from` que no se entiende se ignora, con un aviso en la consola.

## Complejidad

Mira cada elemento una vez por cada cambio. Con miles de filas conviene `debounce="150"`, que espera a que se deje de escribir.

## Accesibilidad

- **Escape.** Borra la búsqueda; con el campo vacío hace lo de siempre, como cerrar un diálogo.
- **Las filas ocultas.** Las flechas y el lector de pantalla las saltan.
- **Cuántas quedan.** No se anuncia: puede decirlo con `iron-a11y-announcer` y `count-changed`.

## Encaja con

- `paper-listbox`: las flechas saltan las filas ocultas. <!-- prueba: filas: oculta las que no cumplen; las flechas las saltan -->
- `paper-divider`: no quedan líneas sueltas. <!-- prueba: filas con divisores: no cuentan; solo se ven entre dos filas visibles -->
- `paper-date-picker` y `paper-dropdown-menu`: ponen condiciones. <!-- prueba: where-from: fechas, lista, casilla y campo filtran sin script -->
- `iron-list`: recibe los datos que cumplen. <!-- prueba: for: pone el resultado en un iron-list -->
- `paper-table`: filtra también filas escritas. <!-- prueba: iron-sort e iron-filter sobre filas escritas (for) -->
- Dentro de la propia lista: no cuenta como una fila. <!-- prueba: iron-filter dentro de la lista que filtra no es una fila ni se oculta -->

## Dependencias

- `iron-behaviors`: enlazar con otras piezas, y saber qué hijos no son filas.
- `iron-filter-query`: el motor que entiende la búsqueda.
- `iron-sort-compare`: el orden de `sort`.

## Limitaciones

- Solo busca en lo que ya se ha cargado.
- Las filas ocultas siguen en la página: no sirve para esconder algo que no se deba leer.
- No resalta lo que coincide.
