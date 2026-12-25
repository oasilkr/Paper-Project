Reparte una lista larga en páginas, o las va pidiendo a un servidor. No dibuja nada: le da a otra pieza los que tocan.

## Demostración

```html playground page page-size append info-format
<iron-paginate id="paginas" for="lista-larga" page-size="4" next-from="sigue"
  previous-from="vuelve" info-to="cuales"></iron-paginate>
<iron-list id="lista-larga" aria-label="Rutas">
  <template>
    <paper-item>[[item]]</paper-item>
  </template>
</iron-list>
<paper-button id="vuelve">Anterior</paper-button>
<paper-button id="sigue">Siguiente</paper-button>
<p id="cuales"></p>

<script type="module">
  document.getElementById('paginas').items = [
    'Faro', 'Puerto', 'Playa', 'Mirador', 'Mercado', 'Museo', 'Estación', 'Parque',
  ];
</script>
```

## Cuándo usarlo

| Si | Es mejor |
| --- | --- |
| Se quieren los controles ya hechos, debajo de una tabla | `paper-paginator`, unido a este |
| Son unas pantallas distintas, y no una lista | `iron-pages` |
| La lista es larga pero ya está cargada | `iron-list`, que solo dibuja lo que se ve |
| Se pagina en un módulo, sin elementos | `iron-paginator` |

## Uso básico

```html demo
<iron-paginate id="de-dos" for="nombres-pag" page-size="2" next-from="mas-nombres"
  previous-from="menos-nombres"></iron-paginate>
<iron-list id="nombres-pag" aria-label="Nombres">
  <template><paper-item>[[item]]</paper-item></template>
</iron-list>
<paper-button id="menos-nombres">Anterior</paper-button>
<paper-button id="mas-nombres">Siguiente</paper-button>

<script type="module">
  import '@peipers/iron-paginate';
  import '@peipers/iron-list';
  import '@peipers/paper-button';
  import '@peipers/paper-item';

  document.getElementById('de-dos').items = ['Ana', 'Bruno', 'Carla', 'Daniel', 'Elena'];
</script>
```

```js check
const paginas = stage.querySelector('iron-paginate');
const [menos, mas] = stage.querySelectorAll('paper-button');
await until(() => paginas.paged.join() === 'Ana,Bruno', 'la primera');
equal(menos.disabled, true, 'no hay anterior');
mas.click();
await until(() => paginas.paged.join() === 'Carla,Daniel', 'la segunda');
mas.click();
await until(() => mas.disabled, 'y la última');
```

## Configuración

| Para | Atributos |
| --- | --- |
| De dónde salen los datos | `from`, `src`, o las propiedades `items` y `source` |
| Cuántos y cuál | `page-size`, `page`, `keep-page` |
| Sumar en vez de cambiar | `append` |
| Pasar de una a otra | `next-from`, `previous-from`, `first-from`, `last-from`, `more-from` |
| Elegirla con un control | `page-from`, `page-size-from` |
| Decir por dónde va | `info-to`, `info-format` |
| Entender lo que responde el servidor | `items-path`, `total-path`, `next-cursor-path`, `previous-cursor-path`, `has-next-path` |

En `src` se rellenan `{page}`, `{pageSize}`, `{offset}`, `{limit}`, `{cursor}` y lo que haya en `params`.

En `info-format` valen `{from}`, `{to}`, `{total}`, `{page}`, `{pageCount}`, `{pageSize}` y `{count}`.

## Entrada y salida

La página va a `items` de `for` y está en `paged`. `info` lo dice todo de ella: `page`, `pageCount`, `total`, `from`, `to`, `hasNext`, `hasPrevious` y `pages`, los números para dibujar botones.

El elemento lleva además los atributos `loading`, `empty`, `at-start` y `at-end`, para el CSS.

## Ejemplos

### Pedir cada página

`src` es la dirección de una página. `items-path` y `total-path` dicen dónde está cada cosa en la respuesta.

```html demo
<iron-paginate id="remotas" src="pedidos/{page}.json" page-size="3"
  items-path="pedidos" total-path="total"></iron-paginate>
<paper-table from="remotas" aria-label="Pedidos">
  <paper-column key="numero" label="Pedido"></paper-column>
  <paper-column key="ciudad" label="Ciudad"></paper-column>
  <paper-column key="estado" label="Estado"></paper-column>
</paper-table>
<paper-paginator for="remotas"></paper-paginator>

<script type="module">
  import '@peipers/paper-table';
  import '@peipers/paper-paginator';
</script>
```

```js check
const paginas = stage.querySelector('iron-paginate');
const numeros = () => paginas.paged.map((one) => one.numero).join();
await until(() => numeros() === '1042,1043,1044', 'la primera');
stage.querySelector('paper-paginator').go('next');
await until(() => numeros() === '1045,1046,1047', 'la segunda');
equal(paginas.total, 7, 'y cuántos hay');
```

### Cargar más

Con `append` lo nuevo se suma. El botón se desactiva mientras llega y cuando no queda nada.

```html demo
<iron-paginate id="sumando" append src="pedidos/{page}.json" page-size="3"
  items-path="pedidos" total-path="total" for="sumados"
  more-from="carga-mas" info-to="van" info-format="{count} de {total}"></iron-paginate>
<iron-list id="sumados" aria-label="Pedidos">
  <template>
    <paper-item>[[item.numero]], [[item.ciudad]]</paper-item>
  </template>
</iron-list>
<paper-button id="carga-mas" raised>Cargar más</paper-button>
<paper-chip id="van"></paper-chip>

<script type="module">
  import '@peipers/paper-chip';
</script>
```

```js check
const van = () => stage.querySelector('paper-chip').textContent;
const boton = stage.querySelector('paper-button');
await until(() => van() === '3 de 7', 'tres');
boton.click();
await until(() => van() === '6 de 7', 'seis');
await until(() => !boton.disabled, 'aún quedan');
boton.click();
await until(() => van() === '7 de 7', 'todos');
equal(boton.disabled, true, 'y no hay más');
```

### Buscar y paginar

Al cambiar los datos vuelve a la primera página.

```html demo
<paper-input id="buscar-pag" label="Buscar una persona"></paper-input>
<iron-ajax id="personas-pag" auto url="personas.json"></iron-ajax>
<iron-filter id="filtradas-pag" from="personas-pag" query-from="buscar-pag"></iron-filter>
<iron-paginate id="trozo-pag" from="filtradas-pag" page-size="2"></iron-paginate>
<paper-table from="trozo-pag" aria-label="Personas">
  <paper-column key="nombre" label="Nombre"></paper-column>
  <paper-column key="ciudad" label="Ciudad"></paper-column>
</paper-table>
<paper-paginator for="trozo-pag"></paper-paginator>

<script type="module">
  import '@peipers/paper-input';
  import '@peipers/iron-ajax';
  import '@peipers/iron-filter';
</script>
```

```js check
const paginas = stage.querySelector('iron-paginate');
const campo = stage.querySelector('paper-input');
await until(() => paginas.total === 5, 'las cinco');
stage.querySelector('paper-paginator').go('next');
await until(() => paginas.page === 2, 'en la segunda');
campo.value = 'lima';
await until(() => paginas.total === 2 && paginas.page === 1, 'dos, y desde el principio');
campo.value = '';
await until(() => paginas.total === 5, 'todas');
```

## Casos límite

- **Una página que no existe.** Va a la última que hay.
- **Se cambia `page-size`.** Sigue a la vista lo primero que se veía.
- **Se piden dos seguidas.** La primera se cancela.
- **El servidor no dice cuántos hay.** `total` y `pageCount` son `null`, y hay siguiente mientras lleguen páginas llenas.
- **Cursores.** Con `cursor` no se puede ir a una página suelta ni a la última: solo adelante y atrás.
- **Volver a una ya vista.** No la pide otra vez, salvo con `no-cache` o `reload()`.

## Errores

Si una página falla se queda la que había, el porqué queda en `error` y llega `iron-paginate-error`. Para intentarlo otra vez, `reload()`.

## Complejidad

En la página, cada cambio copia solo los que se ven. Con `src`, una petición por página; con `prefetch`, otra más por adelantado.

## Accesibilidad

Al cambiar de página el lector de pantalla no dice nada. `paper-paginator` sí anuncia por dónde va; con botones propios, dé `role="status"` al elemento de `info-to`.

## Encaja con

- `paper-button` e `iron-scroll-threshold`: pasan de página o cargan más. <!-- prueba: cargar más: botón e iron-scroll-threshold -->
- `paper-paginator`: sus controles, y cuántos van en cada una. <!-- prueba: page-sizes: el selector cambia page-size de iron-paginate y respeta el de ahora -->
- `paper-input` y `paper-listbox`: eligen la página y el tamaño. <!-- prueba: page-from y page-size-from: controles sin script, en los dos sentidos -->
- `iron-filter`: un filtro nuevo vuelve a la primera. <!-- prueba: encadenado: un filtro nuevo vuelve a la primera página; keep-page no -->
- `iron-cache`: comparte las páginas entre listas. <!-- prueba: iron-paginate con cache: dos listas con la misma fuente comparten las páginas -->
- Una lista: puede ir dentro, sin contar como una fila. <!-- prueba: iron-paginate dentro de una lista no es una fila; los botones de Paper se desactivan -->

## Dependencias

- `iron-paginator`: el motor.
- `iron-behaviors`: enlazar con otras piezas y con la caché.

## Limitaciones

- La respuesta de `src` tiene que ser JSON.
- La página no queda en la dirección: para compartirla, únalo a `iron-location`.
- Con `append`, los que ya se cargaron siguen en memoria.
