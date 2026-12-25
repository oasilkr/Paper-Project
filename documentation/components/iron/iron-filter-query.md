Escoge de una lista los datos que cumplen unas condiciones, desde JavaScript. Es el motor de `iron-filter`.

## Cuándo usarlo

En un módulo, o en el servidor.

| Si hace falta | Es mejor |
| --- | --- |
| Filtrar filas, o datos, con marcado | `iron-filter` |
| Una condición corta y fija | `Array.prototype.filter()` |
| Buscar en una base de datos | Lo que ella tenga |

## Uso básico

```html demo
<paper-chip id="adultos-lima"></paper-chip>

<script type="module">
  import { filterItems } from '@peipers/iron-filter-query';
  import '@peipers/paper-chip';

  const personas = [
    { nombre: 'Ana', edad: 34, ciudad: 'Lima' },
    { nombre: 'Bruno', edad: 15, ciudad: 'Lima' },
    { nombre: 'Carla', edad: 41, ciudad: 'Quito' },
  ];
  const hallados = filterItems(personas, { ciudad: 'Lima', edad: { $gte: 18 } });
  const nombres = hallados.map((p) => p.nombre);
  document.getElementById('adultos-lima').textContent = nombres.join(', ');
</script>
```

```js check
equal(stage.querySelector('paper-chip').textContent, 'Ana', 'la única');
```

## Configuración

Las condiciones pueden ser un texto, como el de `iron-filter`, una función o un objeto con operadores:

| Para | Operadores |
| --- | --- |
| Comparar | `$eq`, `$ne`, `$gt`, `$gte`, `$lt`, `$lte`, `$between` |
| Uno de varios | `$in`, `$nin` |
| Texto | `$contains`, `$notContains`, `$startsWith`, `$endsWith`, `$regex`, `$search` |
| Listas | `$size`, `$all`, `$elemMatch` |
| Si hay algo, y qué | `$exists`, `$empty`, `$type` |
| Juntar condiciones | `$and`, `$or`, `$nor`, `$not` |
| Una función | `$fn` con el valor, `$where` con el elemento entero |

El tercer argumento dice cómo se busca: `fields`, `caseSensitive` y `diacriticSensitive`.

## Entrada y salida

`filterItems()` recibe un arreglo, un `Set` o un generador, y devuelve un arreglo nuevo, en el mismo orden. `matchesFilter()` dice si un solo elemento cumple. `parseSearch()` da el objeto de un texto.

## Ejemplos

### Un texto escrito

```html demo
<paper-chip id="buscados"></paper-chip>

<script type="module">
  import { filterItems } from '@peipers/iron-filter-query';

  const rutas = [
    { nombre: 'Faro', km: 4 },
    { nombre: 'Faro viejo', km: 12 },
    { nombre: 'Puerto', km: 3 },
  ];
  const hallados = filterItems(rutas, 'faro km<10 OR puerto');
  const nombres = hallados.map((r) => r.nombre);
  document.getElementById('buscados').textContent = nombres.join(', ');
</script>
```

```js check
equal(stage.querySelector('paper-chip').textContent, 'Faro, Puerto', 'un faro cerca, o el puerto');
```

### Un operador propio

`defineOperator()` lo deja para todas las consultas, también las de `iron-filter`.

```html demo
<paper-chip id="pares"></paper-chip>

<script type="module">
  import { defineOperator, filterItems } from '@peipers/iron-filter-query';

  defineOperator('$multiplo', (valor, de) => valor % de === 0);
  const mesas = [{ n: 1 }, { n: 2 }, { n: 3 }, { n: 4 }];
  const pares = filterItems(mesas, { n: { $multiplo: 2 } });
  document.getElementById('pares').textContent = pares.map(({ n }) => n).join(', ');
</script>
```

```js check
equal(stage.querySelector('paper-chip').textContent, '2, 4', 'las pares');
```

## Casos límite

- **Una consulta vacía.** Cumplen todos.
- **Rutas.** `dirección.ciudad` entra en el objeto. Si hay una lista en el camino, basta con que cumpla uno de sus elementos.
- **Tipos distintos.** `'34'` y `34` son iguales, y `'true'` y `true` también. Un número y una palabra no se pueden comparar: no cumple.
- **Tildes y mayúsculas.** No cuentan al buscar texto. Con `$eq` sí: tiene que ser igual.

## Errores

Un operador que no existe lanza un error que lo nombra. El nombre de uno propio tiene que empezar por `$`.

## Complejidad

Mira cada elemento una vez, y se detiene en la primera condición que no cumple. Para usar muchas veces la misma consulta, `compileFilter()` la prepara una sola vez.

## Limitaciones

- No ordena ni da puntos por parecido: un elemento cumple o no.
- No corrige lo mal escrito.
- Una expresión regular que venga de otra persona puede tardar mucho: no la acepte sin más.
