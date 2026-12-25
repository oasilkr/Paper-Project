Junta datos que tienen algo en común y calcula de cada grupo cuántos son, cuánto suman o su media.

## Demostración

```html playground by=ciudad|canal|fecha:month|importe:ranges=100|200 sort=-total|key|-count aggregate precision
<iron-ajax id="ventas" auto url="ventas.json"></iron-ajax>
<iron-group from="ventas" for="resumen" by="ciudad" sort="-total"
  aggregate="total: sum(importe)" locale="es"></iron-group>
<paper-table id="resumen" aria-label="Ventas">
  <paper-column key="label" label="Grupo"></paper-column>
  <paper-column key="count" label="Ventas" format="integer"></paper-column>
  <paper-column key="total" label="Total" format="integer"></paper-column>
</paper-table>
```

## Cuándo usarlo

Para un resumen, o para poner títulos entre las filas de una lista.

| Si hace falta | Es mejor |
| --- | --- |
| Solo un total debajo de una tabla | Los totales de `paper-table` |
| Quitar lo que no interesa | `iron-filter` |
| Solo ponerlo en orden | `iron-sort` |
| Agrupar en un módulo, sin elementos | `iron-group-by` |
| Agrupar más datos de los que se cargan | El servidor |

## Uso básico

`by` dice por qué se agrupa. Cada grupo llega a la lista con `label`, `count` y sus cálculos.

```html demo
<iron-group id="por-ciudad" for="ciudades" by="ciudad"></iron-group>
<iron-list id="ciudades" aria-label="Ciudades">
  <template>
    <paper-item>[[item.label]]: [[item.count]]</paper-item>
  </template>
</iron-list>

<script type="module">
  import '@peipers/iron-group';
  import '@peipers/iron-list';
  import '@peipers/paper-item';

  document.getElementById('por-ciudad').items = [
    { nombre: 'Elena', ciudad: 'Lima' },
    { nombre: 'Ángel', ciudad: 'Bogotá' },
    { nombre: 'Bruno', ciudad: 'Lima' },
  ];
</script>
```

```js check
const filas = () => [...stage.querySelectorAll('paper-item:not([hidden])')].map((one) => one.textContent.trim()).join();
await until(() => filas() === 'Lima: 2,Bogotá: 1', 'dos grupos');
```

## Configuración

`by` lleva una propiedad y, tras dos puntos, cómo se junta.

| Se escribe | Junta |
| --- | --- |
| `ciudad` | Los de la misma ciudad |
| `ciudad, canal` | Los de la misma ciudad y el mismo canal |
| `ciudad > canal` | Por ciudad y, dentro de cada una, por canal |
| `fecha:month` | Los del mismo mes; también `year`, `quarter`, `week`, `day`, `hour` |
| `fecha:weekday` | Los del mismo día de la semana |
| `edad:range=10` | De diez en diez |
| `edad:ranges=18\|65` | Hasta 18, de 18 a 65 y desde 65 |
| `nombre:letter` | Los que empiezan por la misma letra |
| `etiquetas:each` | Uno por cada valor de una lista: un dato puede estar en varios |
| `ciudad:ci` | Sin distinguir mayúsculas ni tildes |

`aggregate` lleva los cálculos separados por comas, cada uno con su nombre: `total: sum(importe), media: avg(importe)`. Los que hay: `count`, `sum`, `avg`, `min`, `max`, `range`, `first`, `last`, `median`, `percentile`, `mode`, `variance`, `stddev`, `distinct`, `countDistinct`, `list`, `join`, `any` y `every`.

## Entrada y salida

Los datos salen de `items` o de la pieza de `from`. Los grupos van a `items` de `for`, y están en `groups`. Cada uno es un objeto:

| Propiedad | Qué es |
| --- | --- |
| `label` | El nombre del grupo, para enseñarlo |
| `key` | Su valor |
| `items` | Los datos que lo forman |
| `count` | Cuántos son |
| `groups` | Los de dentro, si hay más niveles |
| `total`, `media`… | Los cálculos, con el nombre que les dio |

`totals` lleva los mismos cálculos con todos los datos.

## Ejemplos

### Títulos entre las filas

Con `flat="items"` los grupos y sus datos salen en una sola lista. `isGroup` dice cuál es cada fila.

```html demo
<iron-ajax id="las-ventas" auto url="ventas.json"></iron-ajax>
<iron-group from="las-ventas" for="con-titulos" by="ciudad" flat="items"
  aggregate="total: sum(importe)"></iron-group>
<iron-list id="con-titulos" aria-label="Ventas por ciudad">
  <template>
    <paper-item>
      <strong hidden$="[[!item.isGroup]]">[[item.label]], [[item.total]] €</strong>
      <span hidden$="[[item.isGroup]]">[[item.item.fecha]], [[item.item.importe]] €</span>
    </paper-item>
  </template>
</iron-list>

<script type="module">
  import '@peipers/iron-ajax';
</script>
```

```js check
const grupo = stage.querySelector('iron-group');
await until(() => grupo.groups.length === 9, 'tres ciudades y seis ventas');
await until(() => stage.querySelector('iron-list').textContent.includes('Lima, 260 €'), 'con su total');
```

### Que se elija por qué

`by-from` toma `by` de un control.

```html demo
<iron-ajax id="mis-ventas" auto url="ventas.json"></iron-ajax>
<paper-tabs id="clave" attr-for-selected="value" selected="ciudad">
  <paper-tab value="ciudad">Ciudad</paper-tab>
  <paper-tab value="canal">Canal</paper-tab>
</paper-tabs>
<iron-group from="mis-ventas" by-from="clave" for="tabla-ventas"
  aggregate="media: avg(importe)" precision="1"></iron-group>
<paper-table id="tabla-ventas" aria-label="Media de las ventas">
  <paper-column key="label" label="Grupo"></paper-column>
  <paper-column key="media" label="Media" format="number"></paper-column>
</paper-table>

<script type="module">
  import '@peipers/paper-tabs';
  import '@peipers/paper-table';
</script>
```

```js check
const grupo = stage.querySelector('iron-group');
const nombres = () => grupo.groups.map((one) => `${one.label} ${one.media}`).join();
await until(() => nombres() === 'Lima 86.7,Quito 115,Bogotá 210', 'por ciudad');
stage.querySelectorAll('paper-tab')[1].click();
await until(() => nombres() === 'Web 143.8,Tienda 62.5', 'por canal');
stage.querySelectorAll('paper-tab')[0].click();
```

### Un cálculo propio

```html demo
<iron-group id="con-propio" by="canal"></iron-group>
<paper-chip id="resultado"></paper-chip>

<script type="module">
  import '@peipers/paper-chip';

  const propio = document.getElementById('con-propio');
  propio.aggregate = {
    mayor: (ventas) => Math.max(...ventas.map((venta) => venta.importe)),
  };
  propio.addEventListener('groups-changed', () => {
    const [grupo] = propio.groups;
    if (!grupo) return;
    document.getElementById('resultado').textContent = `${grupo.label}: ${grupo.mayor}`;
  });
  propio.items = [{ canal: 'Web', importe: 120 }, { canal: 'Web', importe: 210 }];
</script>
```

```js check
await until(() => stage.querySelector('paper-chip').textContent === 'Web: 210', 'el mayor');
```

## Casos límite

- **Sin valor.** Lo que no tiene la propiedad va a un grupo aparte, al final. `nulls` lo pone delante o lo quita, y `empty-label` le da nombre.
- **Sin `by`.** No hay grupos, pero sí `totals`.
- **Vacíos en un cálculo.** No cuentan: la media es la de los que tienen valor.
- **El orden.** Sin `sort`, los grupos salen según aparecen.
- **Datos cambiados por dentro.** No se notan: ponga otra lista o llame a `regroup()`.

## Errores

Si no se entiende `by` o `aggregate`, los grupos se quedan como estaban, el porqué queda en `error` y llega `iron-group-error`.

## Complejidad

Recorre los datos una vez para agrupar y otra por cada cálculo. `median` y `percentile` además los ordenan.

## Encaja con

- `iron-filter`, `iron-sort` e `iron-list`: en cadena. <!-- prueba: encadenado: iron-filter → iron-group → iron-sort → iron-list -->
- `paper-tabs` y otros controles: eligen por qué se agrupa. <!-- prueba: by-from: la clave la elige un control, sin script -->
- Una lista: puede ir dentro, sin contar como una fila. <!-- prueba: iron-group dentro de una lista no es una fila; sus grupos llegan a iron-list -->

## Dependencias

- `iron-group-by`: el motor que agrupa.
- `iron-aggregate`: el que calcula.
- `iron-behaviors`: enlazar con otras piezas por su `id`.

## Limitaciones

- Agrupa datos, no filas escritas en la página.
- No da formato a los números: lo pone quien los enseña.
