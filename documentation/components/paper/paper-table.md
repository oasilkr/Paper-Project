Una tabla con sus columnas alineadas, para datos o para filas escritas. Ordena, elige, abre un detalle bajo cada fila, suma y se queda con la cabecera a la vista.

## Demostración

```html playground sort-by=concepto|fecha|importe|-importe columns=concepto,importe|importe,concepto select-by=checkbox multi selectable activatable no-header loading --paper-table-background --paper-table-color --paper-table-header-background --paper-table-header-color --paper-table-divider-color --paper-row-hover-background --paper-row-selected-background --paper-row-expanded-background --paper-row-expanded-bar-color --paper-table-row-height --paper-table-header-height --paper-cell-padding
<paper-table aria-label="Gastos">
  <paper-column name="concepto" label="Concepto" strong sortable></paper-column>
  <paper-column name="fecha" label="Fecha" nowrap sortable></paper-column>
  <paper-column name="importe" label="Importe" format="number:2" sortable
    footer="{sum}"></paper-column>
  <paper-row expanded>
    <paper-cell>Papel</paper-cell>
    <paper-cell value="2026-03-04">4 de marzo</paper-cell>
    <paper-cell>12,50</paper-cell>
    <div slot="detail">Dos paquetes de quinientas hojas.</div>
  </paper-row>
  <paper-row>
    <paper-cell>Tinta</paper-cell>
    <paper-cell value="2026-02-18">18 de febrero</paper-cell>
    <paper-cell>40,00</paper-cell>
  </paper-row>
  <paper-row>
    <paper-cell>Sobres</paper-cell>
    <paper-cell value="2026-03-21">21 de marzo</paper-cell>
    <paper-cell>6,20</paper-cell>
  </paper-row>
  <div slot="loading">Cargando…</div>
</paper-table>
```

```js check
const gastos = stage.querySelector('paper-table');
await until(() => gastos.shadowRoot.querySelector('.tf:last-child')?.textContent.includes('58,70'), 'el total');
gastos.shadowRoot.querySelectorAll('.sort')[2].click();
await until(() => gastos.rows[0].textContent.includes('Sobres'), 'de menos a más');
gastos.rows[1].click();
await until(() => !gastos.rows[1].expanded, 'la de papel se cierra');
gastos.rows[1].click();
await until(() => gastos.rows[1].expanded, 'y se abre');
gastos.sortBy = '';
await until(() => gastos.rows[0].textContent.includes('Papel'), 'como estaba');
```

## Cuándo usarlo

Para comparar datos que tienen los mismos campos: se leen de arriba abajo por columna.

| Si hace falta | Es mejor |
| --- | --- |
| Una lista en la que cada cosa es un renglón | `paper-listbox` con `paper-item` |
| Miles de cosas con forma propia, no en columnas | `iron-list` |
| Datos que cuelgan unos de otros | `paper-tree` |

Son cuatro etiquetas: `paper-table`, `paper-column`, `paper-row` y `paper-cell`. Con datos solo se escriben las dos primeras.

## Uso básico

Los datos van en `items`. Cada `paper-column` dice, con `key`, qué campo enseña.

```html demo
<paper-table id="socios" aria-label="Socios">
  <paper-column key="nombre" label="Nombre"></paper-column>
  <paper-column key="alta" label="Alta" format="date:long"></paper-column>
  <paper-column key="cuota" label="Cuota" format="currency:EUR"></paper-column>
</paper-table>

<script type="module">
  import '@peipers/paper-table';

  document.getElementById('socios').items = [
    { nombre: 'Marta', alta: '2025-11-03', cuota: 24 },
    { nombre: 'Iván', alta: '2026-01-20', cuota: 18.5 },
  ];
</script>
```

```js check
const socios = stage.querySelector('paper-table');
await until(() => socios.rows.length === 2, 'una fila por dato');
const [nombre, alta, cuota] = socios.rows[0].cells.map((one) => one.text);
equal(nombre, 'Marta', 'el campo');
equal(alta, '3 de noviembre de 2025', 'la fecha, en el idioma de la página');
equal(cuota, '24,00 €', 'la moneda');
```

## Ejemplos

### Formatos y segunda línea

`format` escribe el valor; `prefix`, `suffix` y `placeholder` lo completan. `secondary` pone otro campo debajo, más pequeño.

```html demo
<paper-table id="pedidos" row-key="id" aria-label="Pedidos">
  <paper-column key="id" label="N.º" prefix="#" mono></paper-column>
  <paper-column key="cliente" label="Cliente" secondary="ciudad" strong></paper-column>
  <paper-column key="bultos" label="Bultos" format="plural:caja:cajas"></paper-column>
  <paper-column key="avance" label="Avance" format="percent"></paper-column>
  <paper-column key="nota" label="Nota" placeholder="—"></paper-column>
</paper-table>

<script type="module">
  document.getElementById('pedidos').items = [
    { id: 204, cliente: 'Lucía', ciudad: 'Vigo', bultos: 1, avance: 0.4 },
    { id: 205, cliente: 'Omar', ciudad: 'Lugo', bultos: 3, avance: 1, nota: 'Frágil' },
  ];
</script>
```

```js check
const pedidos = stage.querySelector('paper-table');
await until(() => pedidos.rows.length === 2, 'filas');
const textos = pedidos.rows[0].cells.map((one) => one.text);
equal(textos[0], '#204', 'delante');
equal(textos[2], '1 caja', 'en singular');
equal(textos[4], '—', 'sin nota');
```

### Elegir filas

`multi` pone una casilla en cada fila; `selectable`, sin casillas, elige una sola. Lo elegido está en `selectedItems`, y `selected-items-changed` avisa. Con `row-key` no se pierde al llegar datos nuevos.

```html demo
<paper-table id="tareas" multi row-key="id" aria-label="Tareas"
  select-label="Elegir tarea">
  <paper-column key="tarea" label="Tarea"></paper-column>
  <paper-column key="plazo" label="Plazo" format="unit:day"></paper-column>
  <template slot="summary"><span>[[selected]] de [[count]] elegidas</span></template>
</paper-table>

<script type="module">
  document.getElementById('tareas').items = [
    { id: 1, tarea: 'Pintar', plazo: 3 },
    { id: 2, tarea: 'Lijar', plazo: 1 },
    { id: 3, tarea: 'Barnizar', plazo: 6 },
  ];
</script>
```

```js check
const tareas = stage.querySelector('paper-table');
await until(() => tareas.rows.length === 3, 'filas');
tareas.rows[1].click();
await until(() => tareas.selectedItems[0]?.tarea === 'Lijar', 'la fila la elige');
await until(() => tareas.textContent.includes('1 de 3 elegidas'), 'la barra lo cuenta');
tareas.selectAll();
equal(tareas.selectedItems.length, 3, 'todas');
tareas.clearSelection();
equal(tareas.selectedItems.length, 0, 'ninguna');
```

### Filas que se abren

Un `<template slot="detail">` se rellena con cada dato. Hay una fila abierta a la vez, o varias con `multi-expand`.

```html demo
<paper-table id="planes" row-key="plan" aria-label="Planes">
  <paper-column key="plan" label="Plan" strong></paper-column>
  <paper-column key="precio" label="Precio" format="currency:EUR"></paper-column>
  <template slot="detail">
    <p>El plan [[item.plan]] cuesta [[text.precio]] e incluye [[item.incluye]].</p>
  </template>
</paper-table>

<script type="module">
  document.getElementById('planes').items = [
    { plan: 'Mañanas', precio: 20, incluye: 'sala y piscina' },
    { plan: 'Completo', precio: 35, incluye: 'sala, piscina y clases' },
  ];
</script>
```

```js check
const planes = stage.querySelector('paper-table');
await until(() => planes.rows.length === 2, 'filas');
planes.toggleRow(planes.items[1], true);
await until(() => planes.rows[1].expanded, 'abierta');
equal(planes.rows[1].textContent.includes('sala, piscina y clases'), true, 'su detalle');
planes.collapseAll();
```

### Celdas a medida

Dentro de `paper-column`, un `<template>` dibuja la celda. Una columna sin campo se nombra con `name`, y sin rótulo, con `aria-label`.

```html demo
<paper-table id="citas" row-key="hora" aria-label="Citas">
  <paper-column key="hora" label="Hora"></paper-column>
  <paper-column key="estado" label="Estado">
    <template>
      <paper-chip mini colors="Confirmada: #2e7d32, Pendiente: #c62828">
        [[item.estado]]
      </paper-chip>
    </template>
  </paper-column>
  <paper-column name="quitar" aria-label="Quitar" align="end">
    <template>
      <paper-icon-button icon="delete" alt="Quitar la cita"></paper-icon-button>
    </template>
  </paper-column>
</paper-table>

<script type="module">
  const citas = document.getElementById('citas');
  citas.items = [
    { hora: '9:00', estado: 'Confirmada' },
    { hora: '10:30', estado: 'Pendiente' },
    { hora: '12:00', estado: 'Confirmada' },
  ];
  citas.addEventListener('click', (event) => {
    if (!event.target.closest('paper-icon-button')) return;
    const { item } = event.target.closest('paper-row');
    citas.items = citas.items.filter((one) => one !== item);
  });
</script>
```

```js check
const citas = stage.querySelector('paper-table');
await until(() => citas.rows.length === 3, 'filas');
await wait(100);
const boton = citas.rows[1].querySelector('paper-icon-button');
boton.focus();
boton.click();
await until(() => citas.rows.length === 2, 'una menos');
await until(() => citas.rows[1].contains(document.activeElement), 'el foco, en la siguiente');
```

### Filtrar, ordenar y pasar páginas

Cada pieza toma los datos de la anterior con `from`. Pulsar una cabecera ordena todos los datos, no solo la página.

```html demo
<paper-input id="busca" label="Buscar"></paper-input>
<iron-filter id="cribados" query-from="busca"></iron-filter>
<iron-sort id="ordenados" from="cribados"></iron-sort>
<iron-paginate id="pagina" from="ordenados" page-size="3"></iron-paginate>

<paper-table id="rios" from="pagina" aria-label="Ríos">
  <paper-column key="rio" label="Río" sortable></paper-column>
  <paper-column key="km" label="Largo" format="unit:kilometer" sortable></paper-column>
  <div slot="empty">Ningún río se llama así.</div>
  <paper-paginator slot="summary-end" for="pagina"></paper-paginator>
</paper-table>

<script type="module">
  document.getElementById('cribados').items = [
    { rio: 'Tajo', km: 1007 },
    { rio: 'Ebro', km: 930 },
    { rio: 'Duero', km: 897 },
    { rio: 'Guadiana', km: 818 },
    { rio: 'Guadalquivir', km: 657 },
  ];
</script>
```

```js check
const rios = stage.querySelector('paper-table');
await until(() => rios.rows.length === 3, 'la primera página');
rios.shadowRoot.querySelectorAll('.sort')[1].click();
await until(() => rios.rows[0].textContent.includes('Guadalquivir'), 'el más corto de todos');
stage.querySelector('#busca').value = 'zzz';
await until(() => rios.visibleRows.length === 0, 'ninguno');
stage.querySelector('#busca').value = '';
await until(() => rios.rows.length === 3, 'otra vez todos');
```

### Cabecera y columna fijas

Con una altura, o con `--paper-table-max-height`, la cabecera y el pie se quedan. `sticky` fija una columna al desplazar de lado.

```html demo
<paper-table id="meses" style="--paper-table-max-height: 200px" aria-label="Ventas">
  <paper-column key="mes" label="Mes" sticky strong></paper-column>
  <paper-column key="norte" label="Norte" format="number" width="180px"></paper-column>
  <paper-column key="sur" label="Sur" format="number" width="180px"></paper-column>
  <paper-column key="este" label="Este" format="number" width="180px"></paper-column>
  <paper-column key="oeste" label="Oeste" format="number" width="180px"></paper-column>
</paper-table>

<script type="module">
  const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio'];
  document.getElementById('meses').items = meses.map((mes, i) => ({
    mes,
    norte: 120 + i * 7,
    sur: 98 + i * 11,
    este: 143 - i * 4,
    oeste: 110 + i,
  }));
</script>
```

```js check
const ventas = stage.querySelector('paper-table');
await until(() => ventas.rows.length === 7, 'filas');
const caja = ventas.shadowRoot.querySelector('#scroller');
const cabecera = ventas.shadowRoot.querySelector('#header');
const antes = cabecera.getBoundingClientRect().top - caja.getBoundingClientRect().top;
caja.scrollTop = 100;
await wait(50);
const despues = cabecera.getBoundingClientRect().top - caja.getBoundingClientRect().top;
equal(Math.abs(despues - antes) < 2, true, 'la cabecera no se mueve');
caja.scrollTop = 0;
```

### Miles de filas

`virtual` solo crea las filas que se ven. Ordenar, elegir y sumar cuentan todos los datos.

```html demo
<paper-table id="lecturas" virtual style="height: 260px" aria-label="Lecturas">
  <paper-column key="n" label="Lectura" format="integer" align="start"></paper-column>
  <paper-column key="grados" label="Grados" format="number:1"
    footer="{avg}"></paper-column>
</paper-table>

<script type="module">
  document.getElementById('lecturas').items = Array.from({ length: 5000 }, (_, i) => ({
    n: i + 1,
    grados: 18 + (i % 40) / 10,
  }));
</script>
```

```js check
const lecturas = stage.querySelector('paper-table');
await until(() => lecturas.rows.length > 0, 'filas');
equal(lecturas.rows.length < 60, true, 'solo las que se ven');
const ultima = lecturas.scrollToIndex(4999);
equal(ultima.item.n, 5000, 'la última');
```

## Anatomía

```html anatomy
<paper-table multi aria-label="Gastos" style="width: 250px">
  <paper-column label="Concepto" sortable></paper-column>
  <paper-column label="Importe" format="number:2" footer="{sum}"></paper-column>
  <paper-row>
    <paper-cell>Papel</paper-cell>
    <paper-cell>12,50</paper-cell>
  </paper-row>
  <paper-row selected>
    <paper-cell>Tinta</paper-cell>
    <paper-cell>40,00</paper-cell>
  </paper-row>
  <span slot="summary">2 gastos</span>
</paper-table>
```

1. **Cabecera** (`#header`, izquierda): los rótulos, y la casilla de todas. Mide 42 px.
2. **Rótulo que ordena** (`.sort`, arriba): al pulsarlo sale su flecha.
3. **Fila** (`paper-row`, derecha): 42 px como mínimo, con una raya debajo.
4. **Casilla** (`paper-checkbox`, arriba): solo con `multi`.
5. **Pie** (`#footer`, derecha): los totales, si alguna columna los pide.
6. **Barra** (`#summary`, abajo): lo que se le ponga.

## Estructura interna

Con las tres columnas de la demostración:

```html structure
<div id="scroller" part="scroller">
  <div id="grid" part="grid">
    <!-- sin no-header -->
    <div id="header" part="header" role="row">
      <div class="th" part="header-cell" role="columnheader">
        <button class="sort" part="sort-button">
          <span class="label"></span>
          <iron-icon class="arrow"></iron-icon>
        </button>
      </div>
      <div class="th" part="header-cell" role="columnheader">
        <button class="sort" part="sort-button">
          <span class="label"></span>
          <iron-icon class="arrow"></iron-icon>
        </button>
      </div>
      <div class="th" part="header-cell" role="columnheader">
        <button class="sort" part="sort-button">
          <span class="label"></span>
          <iron-icon class="arrow"></iron-icon>
        </button>
      </div>
    </div>
    <div class="state" part="loading" role="row">
      <div role="cell"><slot name="loading"></slot></div>
    </div>
    <slot></slot>
    <div class="state" part="empty" role="row">
      <div role="cell"><slot name="empty"></slot></div>
    </div>
    <!-- si alguna columna tiene footer -->
    <div id="footer" part="footer" role="row">
      <div class="tf" part="footer-cell"><span class="label"></span></div>
      <div class="tf" part="footer-cell"><span class="label"></span></div>
      <div class="tf" part="footer-cell"><span class="label"></span></div>
    </div>
  </div>
</div>
<div id="summary" part="summary" role="row">
  <div class="area" role="cell"><slot name="summary"></slot></div>
  <div class="area center" role="cell"><slot name="summary-center"></slot></div>
  <div class="area end" role="cell"><slot name="summary-end"></slot></div>
</div>
```

Una fila que se puede abrir:

```html structure paper-row
<div id="summary" part="summary">
  <!-- con multi en la tabla -->
  <div class="select" part="select">
    <paper-checkbox part="checkbox"></paper-checkbox>
  </div>
  <slot></slot>
</div>
<iron-collapse id="detail" part="detail">
  <div class="detail-content" part="detail-content"><slot name="detail"></slot></div>
</iron-collapse>
```

## Estilos internos

Las columnas son una sola rejilla, que las filas comparten: por eso quedan alineadas.

<!-- css #grid -->

<!-- css paper-row :host -->

La celda:

<!-- css paper-cell :host -->

## Personalización

Las variables de `paper-row` y `paper-cell`, puestas en la tabla, valen para todas sus filas y celdas.

```html demo
<style>
  .compacta {
    color-scheme: light;
    --paper-table-row-height: 32px;
    --paper-table-header-height: 32px;
    --paper-cell-padding: 2px 8px;
    --paper-table-header-background: #e8eaf6;
  }

  .compacta paper-cell[column='saldo'] {
    color: #c62828;
  }
</style>

<paper-table class="compacta" aria-label="Cuentas">
  <paper-column name="cuenta" label="Cuenta"></paper-column>
  <paper-column name="saldo" label="Saldo" format="number:2"></paper-column>
  <paper-row>
    <paper-cell>Luz</paper-cell>
    <paper-cell>54,10</paper-cell>
  </paper-row>
  <paper-row>
    <paper-cell>Agua</paper-cell>
    <paper-cell>21,75</paper-cell>
  </paper-row>
</paper-table>
```

```js check
const cuentas = stage.querySelector('paper-table');
await until(() => cuentas.rows[0].cells[1].getAttribute('column') === 'saldo', 'lista');
await until(() => Math.abs(cuentas.rows[0].offsetHeight - 33) < 2, '32 px y la raya');
equal(getComputedStyle(cuentas.rows[0].cells[1]).color, 'rgb(198, 40, 40)', 'su columna');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Cargando | `loading`, o la pieza de `from` | Sale lo de `slot="loading"` | `loading` | Ocupada |
| Sin filas | Datos vacíos, o un filtro que no deja ninguna | Sale lo de `slot="empty"` | `visibleRows` vacío | Lo que diga ese texto |
| Ordenada | Pulsar una cabecera, o `sort-by` | La flecha, hacia arriba o hacia abajo | `sortBy`, `sort-by-changed` | Ascendente o descendente |
| Fila con el puntero encima | Que la fila haga algo al pulsarla | Un velo gris | — | Nada |
| Fila elegida | La fila o su casilla | Un velo del color principal | `selectedItems`, `selected-items-changed` | Elegida |
| Fila abierta | La fila, si tiene detalle | Fondo gris y una raya del color principal | `expanded`, `row-toggle` | Expandida |
| Fila que no se elige | `no-select` en ella | Su casilla, gris | `noSelect` | La casilla, no disponible |
| Fila deshabilitada | `disabled` en ella | El texto, gris | `disabled` | No disponible |

## Accesibilidad

- **Papel.** Es una `table`. Si sus filas se eligen o se pulsan, un `grid`; si se abren, un `treegrid`.
- **Nombre.** Póngale `aria-label`, o `aria-labelledby` con el título que tenga encima.
- **Foco.** El tabulador entra en una sola fila, la última en la que se estuvo. Si esa fila se va, el foco pasa a la que ocupa su lugar.
- **Desplazamiento.** Si no cabe y no hay nada que enfocar dentro, el tabulador llega a ella y las flechas la mueven.
- **Muchos datos.** Con `virtual`, cada fila dice qué puesto ocupa entre todos.

| Tecla | Qué hace |
| --- | --- |
| Flecha arriba y flecha abajo | La fila de antes y la siguiente |
| Inicio, Fin, Re Pág y Av Pág | La primera, la última, y de diez en diez |
| Espacio | Elige la fila; si no se eligen, la abre |
| Intro | Como pulsarla |
| Flecha derecha y flecha izquierda | Abren y cierran su detalle |

Las teclas son para las filas que se eligen, se abren o se activan. En una tabla que solo se lee, no hacen falta.

## Encaja con

- `iron-ajax`: con `from`, enseña lo que trae y que está cargando. <!-- prueba: from: datos de iron-ajax con loading, de iron-filter, y vacío -->
- `iron-sort`: la cabecera le pide el orden. <!-- prueba: iron-sort en la cadena: la cabecera le pide el orden y la flecha lo sigue -->
- `iron-filter`: con `for`, filtra también filas escritas. <!-- prueba: iron-sort e iron-filter sobre filas escritas (for) -->
- `paper-paginator`: va en la barra de abajo y pasa sus páginas. <!-- prueba: paper-paginator en la barra de una tabla: pagina sus datos y la tabla sigue entera -->
- `paper-tabs` y `paper-listbox`: con `columns-from`, eligen qué columnas se ven. <!-- prueba: columns y columns-from: cuáles y en qué orden -->
- `paper-input`, `paper-menu-button` y `paper-checkbox`: en una celda, lo que se hace en ellos no toca la fila. <!-- prueba: paper-table: lo que va en sus celdas y en su detalle es suyo -->
- `paper-dialog`: dentro de un diálogo, elegir, abrir y ordenar no lo cierran. <!-- prueba: paper-table en un diálogo: elegir, abrir y ordenar no lo cierran; Escape sí -->
- `iron-form`: los campos de sus celdas se envían; las casillas de elegir, no. <!-- prueba: paper-table en un formulario: se envían los campos de sus celdas, no sus casillas de elegir -->
- `iron-pages`: en una página que no se veía, al mostrarse coloca bien sus columnas fijas. <!-- prueba: paper-table en unas páginas: al mostrarse fija bien sus columnas -->
- Un origen de datos que llega después, o se cambia por otro con el mismo `id`: lo encuentra. <!-- prueba: el destino puede llegar después, y cambiarse por otro: paper-table, from -->

## Dependencias

- `iron-aggregate`: los totales del pie y de la barra.
- `iron-behaviors`: lee los datos de `from`, rellena las plantillas y distingue lo que se pulsa en una celda de lo que es de la fila.
- `iron-collapse`: el detalle que se abre.
- `iron-filter-query`: encuentra el valor de `key` dentro de cada dato.
- `iron-icon`: la flecha que ordena y los iconos de las columnas.
- `iron-icons`: el dibujo de esa flecha.
- `iron-media-query`: `media`, en las columnas.
- `iron-overlay-behavior`: qué se puede enfocar dentro de una fila.
- `iron-sort-compare`: el orden.
- `paper-checkbox`: las casillas.
- `paper-item`: la celda de dos líneas.
- `paper-styles`: la letra.

## Limitaciones

- Los datos se comparan por referencia: después de cambiar uno por dentro, llame a `requestUpdate()` o asigne la lista otra vez.
- Con `virtual`, todas las filas miden lo mismo, no se abren y las escritas no cuentan.
- No se cambia el ancho de las columnas arrastrando.
- No se edita en la celda por sí sola: ponga dentro un `paper-input`.
- En una pantalla estrecha se desplaza de lado. `media`, en una columna, la esconde si no cabe.
