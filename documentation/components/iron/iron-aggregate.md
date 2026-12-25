Sumas, medias, medianas y otros cálculos sobre una lista de datos, desde JavaScript. Es el motor de `iron-group`.

## Cuándo usarlo

En un módulo, o en el servidor, cuando no hace falta un elemento en la página.

| Si hace falta | Es mejor |
| --- | --- |
| Agrupar y enseñar los grupos, con marcado | `iron-group` |
| Agrupar desde JavaScript | `iron-group-by` |
| Un total debajo de una tabla | Los totales de `paper-table` |

## Uso básico

Cada cálculo es un nombre, una operación y la propiedad de la que toma los valores.

```html demo
<paper-chip id="resumen-ventas"></paper-chip>

<script type="module">
  import { aggregate } from '@peipers/iron-aggregate';
  import '@peipers/paper-chip';

  const ventas = [{ importe: 120 }, { importe: 80 }, { importe: 100 }];
  const { total, media } = aggregate(ventas, 'total: sum(importe), media: avg(importe)');
  const texto = `${total} en total, ${media} de media`;
  document.getElementById('resumen-ventas').textContent = texto;
</script>
```

```js check
equal(stage.querySelector('paper-chip').textContent, '300 en total, 100 de media', 'los dos');
```

## Configuración

| Para | Operaciones |
| --- | --- |
| Contar | `count`, `countDistinct` |
| Sumar y promediar | `sum`, `avg` |
| Extremos | `min`, `max`, `range`, `first`, `last` |
| Repartos | `median`, `percentile(precio, 90)`, `mode`, `variance`, `stddev`, `varianceSample`, `stddevSample` |
| Reunir | `list`, `distinct`, `join(nombre)` |
| Preguntar | `any`, `every` |

La propiedad puede ser una ruta, como `dirección.ciudad`. Si en el camino hay una lista, entra cada uno de sus elementos: `sum(pedidos.total)`.

`precision` redondea a esos decimales.

## Entrada y salida

Recibe un arreglo, un `Set` o un generador, y devuelve un objeto con un valor por cálculo. Los cálculos se dan como texto o como un objeto: `{ total: 'sum(importe)' }`.

## Ejemplos

### Un cálculo propio

Una función recibe todos los elementos.

```html demo
<paper-chip id="mayores"></paper-chip>

<script type="module">
  import { aggregate } from '@peipers/iron-aggregate';

  const personas = [{ edad: 15 }, { edad: 34 }, { edad: 52 }];
  const { adultos } = aggregate(personas, {
    adultos: (lista) => lista.filter(({ edad }) => edad >= 18).length,
  });
  document.getElementById('mayores').textContent = `${adultos} mayores de edad`;
</script>
```

```js check
equal(stage.querySelector('paper-chip').textContent, '2 mayores de edad', 'cuenta dos');
```

### Una operación con nombre

`defineAggregator()` la deja lista para usarla por su nombre, también en `iron-group`.

```html demo
<paper-chip id="producto"></paper-chip>

<script type="module">
  import { aggregate, defineAggregator } from '@peipers/iron-aggregate';

  defineAggregator('producto', (valores) => valores.reduce((a, b) => a * b, 1));
  const { p } = aggregate([{ n: 2 }, { n: 3 }, { n: 7 }], 'p: producto(n)');
  document.getElementById('producto').textContent = p;
</script>
```

```js check
equal(stage.querySelector('paper-chip').textContent, '42', '2 × 3 × 7');
```

## Casos límite

- **Sin valor.** `null`, `undefined`, el texto vacío y `NaN` no cuentan, salvo en `count` sin propiedad, que cuenta los elementos.
- **Una lista vacía.** `count` y `sum` dan 0; los demás, `null` o una lista vacía.
- **Números escritos como texto.** Valen como números.
- **Fechas.** `min` y `max` las comparan, también escritas `2026-03-14`.

## Errores

Una operación que no existe, o un texto que no se entiende, lanza un error que dice cuál es.

## Complejidad

Recorre los datos una vez por cálculo. `median` y `percentile` además los ordenan. Para repetir los mismos cálculos, `compileAggregate()` los prepara una sola vez.

## Limitaciones

- No espera promesas: los datos tienen que estar ya.
- Los números se suman como los de JavaScript: `0.1 + 0.2` no da `0.3` exacto. Use `precision`, o céntimos.
