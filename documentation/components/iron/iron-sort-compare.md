Pone en orden listas de datos desde JavaScript, por uno o varios criterios. Es el motor de `iron-sort`.

## Cuándo usarlo

En un módulo, o en el servidor. Entiende tildes, números dentro de un texto, fechas y lo que no tiene valor.

| Si hace falta | Es mejor |
| --- | --- |
| Ordenar filas, o datos, con marcado | `iron-sort` |
| Que se ordene pulsando la cabecera | `paper-table` |
| Ordenar un arreglo de números | `sort((a, b) => a - b)` |

## Uso básico

```html demo
<paper-chip id="en-orden"></paper-chip>

<script type="module">
  import { sortItems } from '@peipers/iron-sort-compare';
  import '@peipers/paper-chip';

  const personas = [
    { nombre: 'Bruno', edad: 28 },
    { nombre: 'Ángel', edad: 45 },
    { nombre: 'Ana', edad: 28 },
  ];
  const orden = sortItems(personas, '-edad, nombre');
  document.getElementById('en-orden').textContent = orden.map((p) => p.nombre).join(', ');
</script>
```

```js check
equal(stage.querySelector('paper-chip').textContent, 'Ángel, Ana, Bruno', 'por edad y por nombre');
```

## Configuración

Los criterios se escriben como el `by` de `iron-sort`: `-edad`, `alta:date`, `nombre:cs` o `prioridad:[alta|media|baja]`.

También pueden ser objetos, con más opciones:

| Propiedad | Qué dice |
| --- | --- |
| `by` | Una ruta, o una función que saca el valor |
| `order` | `asc` o `desc` |
| `type` | `auto`, `string`, `number`, `date`, `boolean`, `length` o uno propio |
| `priority`, `rest` | Un orden propio, y dónde va lo que no está en él |
| `compare` | Una función que compara dos valores |
| `caseSensitive`, `natural`, `locale` | Cómo se compara el texto |
| `nulls` | Dónde va lo que no tiene valor: `last` o `first` |

El tercer argumento de `sortItems()` pone `caseSensitive`, `natural`, `locale` y `nulls` en todos los criterios.

## Entrada y salida

Recibe un arreglo, un `Set` o un generador, y devuelve un arreglo nuevo. El suyo no cambia.

`compileSort()` devuelve un comparador, para `Array.prototype.sort`.

## Ejemplos

### Por algo que se calcula

```html demo
<paper-chip id="por-apellido"></paper-chip>

<script type="module">
  import { sortItems } from '@peipers/iron-sort-compare';

  const nombres = ['Ana Ríos', 'Bruno Alba', 'Carla Mora'];
  const orden = sortItems(nombres, { by: (nombre) => nombre.split(' ')[1] });
  document.getElementById('por-apellido').textContent = orden.join(', ');
</script>
```

```js check
equal(stage.querySelector('paper-chip').textContent, 'Bruno Alba, Carla Mora, Ana Ríos', 'por el apellido');
```

### Un tipo de orden propio

`defineSortType()` le da nombre. Sirve también en `iron-sort`.

```html demo
<paper-chip id="tallas"></paper-chip>

<script type="module">
  import { defineSortType, sortItems } from '@peipers/iron-sort-compare';

  const TALLAS = ['S', 'M', 'L', 'XL'];
  defineSortType('talla', (a, b) => TALLAS.indexOf(a) - TALLAS.indexOf(b));
  const orden = sortItems([{ t: 'XL' }, { t: 'S' }, { t: 'M' }], 't:talla');
  document.getElementById('tallas').textContent = orden.map(({ t }) => t).join(', ');
</script>
```

```js check
equal(stage.querySelector('paper-chip').textContent, 'S, M, XL', 'por talla');
```

## Casos límite

- **Empates.** Se quedan en el orden en que estaban.
- **Sin valor.** `null`, `undefined`, `NaN` y las fechas que no existen van al final, también con `-`.
- **Números en un texto.** `caja 2` va antes que `caja 10`, salvo con `natural: false`.
- **Una fecha sin hora.** Es ese día donde está quien mira, no en Greenwich.

## Errores

Un tipo que no existe lanza un error que lo nombra. Una ruta que no existe no da error: cuenta como sin valor.

## Complejidad

La de ordenar: `n log n` comparaciones. Cada una lee los dos valores, así que conviene que `by` haga poco. Para usar muchas veces los mismos criterios, `compileSort()` los prepara una sola vez.

## Limitaciones

- El orden alfabético es el del idioma del navegador si no se da `locale`: puede cambiar de una persona a otra.
- No ordena mientras llegan los datos: hacen falta todos.
