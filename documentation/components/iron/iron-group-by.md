Junta los datos que tienen algo en común, desde JavaScript, con sus cálculos y varios niveles. Es el motor de `iron-group`.

## Cuándo usarlo

En un módulo, o en el servidor.

| Si hace falta | Es mejor |
| --- | --- |
| Agrupar y enseñarlo con marcado | `iron-group` |
| Solo los totales de una lista | `iron-aggregate` |
| Juntar por una clave, sin más | `Object.groupBy()` |

## Uso básico

```html demo
<paper-chip id="por-canal"></paper-chip>

<script type="module">
  import { groupItems } from '@peipers/iron-group-by';
  import '@peipers/paper-chip';

  const ventas = [
    { canal: 'Web', importe: 120 },
    { canal: 'Tienda', importe: 80 },
    { canal: 'Web', importe: 210 },
  ];
  const grupos = groupItems(ventas, 'canal', { aggregate: 'total: sum(importe)' });
  const texto = grupos.map(({ label, total }) => `${label}: ${total}`).join(', ');
  document.getElementById('por-canal').textContent = texto;
</script>
```

```js check
equal(stage.querySelector('paper-chip').textContent, 'Web: 330, Tienda: 80', 'los dos canales');
```

## Configuración

La clave se escribe como el `by` de `iron-group`: `región, canal`, `región > canal`, `alta:month` o `edad:range=10`. También puede ser un objeto, con una función en `by`:

| Propiedad | Qué dice |
| --- | --- |
| `by` | Una ruta, o una función que saca el valor |
| `name` | Su nombre en `keys` |
| `range`, `origin` | Tramos del mismo ancho, y desde dónde |
| `ranges` | Tramos con sus límites: `[18, 65]` |
| `date` | Un intervalo: `year`, `quarter`, `month`, `week`, `day`, `hour`, `weekday` o `monthOfYear` |
| `letters` | Cuántas letras del principio |
| `each` | Un grupo por cada valor de una lista |
| `caseInsensitive` | Sin distinguir mayúsculas ni tildes |
| `label` | Una función que da el nombre visible |

El tercer argumento lleva `aggregate`, `precision`, `sort`, `nulls`, `emptyLabel`, `locale` y `transform`, como los atributos de `iron-group`.

## Entrada y salida

Recibe un arreglo, un `Set` o un generador, y devuelve un arreglo de grupos. Cada uno lleva `key`, `keys`, `label`, `path`, `level`, `items`, `count`, sus cálculos y, si hay más niveles, `groups`.

## Ejemplos

### Por algo que se calcula

```html demo
<paper-chip id="iniciales"></paper-chip>

<script type="module">
  import { groupItems } from '@peipers/iron-group-by';

  const nombres = ['Ana', 'Bruno', 'Alba', 'Carla'];
  const grupos = groupItems(nombres, { by: (nombre) => nombre[0], name: 'inicial' });
  const textos = grupos.map(({ label, items }) => `${label}: ${items.join(' y ')}`);
  document.getElementById('iniciales').textContent = textos.join('; ');
</script>
```

```js check
equal(stage.querySelector('paper-chip').textContent, 'A: Ana y Alba; B: Bruno; C: Carla', 'por la inicial');
```

### Los niveles en una sola lista

`flattenGroups()` pone cada grupo seguido de los de dentro. Con `items: true`, también sus elementos.

```html demo
<paper-listbox id="niveles" aria-label="Ventas"></paper-listbox>

<script type="module">
  import { flattenGroups, groupItems } from '@peipers/iron-group-by';
  import '@peipers/paper-listbox';
  import '@peipers/paper-item';

  const ventas = [
    { ciudad: 'Lima', canal: 'Web' },
    { ciudad: 'Lima', canal: 'Tienda' },
    { ciudad: 'Quito', canal: 'Web' },
  ];
  const filas = flattenGroups(groupItems(ventas, 'ciudad > canal')).map((grupo) => {
    const fila = document.createElement('paper-item');
    fila.style.paddingInlineStart = `${16 + grupo.level * 24}px`;
    fila.textContent = `${grupo.label}: ${grupo.count}`;
    return fila;
  });
  document.getElementById('niveles').append(...filas);
</script>
```

```js check
const filas = [...stage.querySelectorAll('paper-item')].map((one) => one.textContent).join();
equal(filas, 'Lima: 2,Web: 1,Tienda: 1,Quito: 1,Web: 1', 'cada ciudad y sus canales');
```

## Casos límite

- **Sin valor.** Va a un grupo aparte, al final. Con `nulls: 'skip'` se queda fuera.
- **Con `each`.** Un elemento puede estar en varios grupos: la suma de `count` puede pasar del total.
- **Fechas.** Los intervalos van en UTC, como las fechas escritas sin hora.
- **El orden.** Sin `sort`, según aparecen.

## Errores

Un modificador que no existe lanza un error que lo nombra. Un cálculo no se puede llamar como algo que el grupo ya tiene, como `count` o `items`.

## Complejidad

Recorre los datos una vez por nivel, y otra por cada cálculo. Para usar muchas veces la misma clave, `compileGroup()` la prepara una sola vez.

## Dependencias

- `iron-aggregate`: los cálculos de cada grupo.
- `iron-sort-compare`: el orden de los grupos.

## Limitaciones

- Hacen falta todos los datos: no agrupa mientras llegan.
- Los grupos guardan los elementos, no una copia: si cambia uno, cambia en los dos sitios.
