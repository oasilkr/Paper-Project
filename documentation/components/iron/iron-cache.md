Guarda lo que ya se pidió, para no pedirlo otra vez. Otras piezas la usan con su atributo `cache`.

## Demostración

Pulse varias veces: solo la primera sale a la red. Pasados unos segundos, `ttl`, lo guardado caduca.

```html playground ttl=5s|30s|10m stale=5s|30s|10m max-entries stats-format
<iron-cache id="guardada" ttl="30s" stats-to="cuentas"></iron-cache>
<iron-ajax id="pide" url="personas.json" cache="guardada"></iron-ajax>
<paper-button id="pedir" raised>Pedir</paper-button>
<paper-chip id="cuentas"></paper-chip>

<script type="module">
  document.getElementById('pedir').addEventListener('click', () => {
    document.getElementById('pide').generateRequest();
  });
</script>
```

## Cuándo usarlo

Cuando lo mismo se pide desde varios sitios, o al ir y volver, y puede servir uno de hace un momento.

| Si es | Es mejor |
| --- | --- |
| Lo que alguien escribió o eligió | `iron-localstorage` |
| Todos los datos, para seguir sin conexión | `app-indexeddb-mirror` |
| Una caché en un módulo, sin elemento | `iron-cache-core` |
| Imágenes, estilos y archivos | La del navegador |
| Un saldo, o algo que tiene que ser exacto | Ninguna: pídalo cada vez |

## Uso básico

```html demo
<iron-cache id="respuestas" ttl="5m"></iron-cache>
<iron-ajax auto url="pedido.json" cache="respuestas"></iron-ajax>
<iron-ajax auto url="pedido.json" cache="respuestas"></iron-ajax>

<script type="module">
  import '@peipers/iron-cache';
  import '@peipers/iron-ajax';
</script>
```

```js check
const cache = stage.querySelector('iron-cache');
const pedidos = [...stage.querySelectorAll('iron-ajax')];
await until(() => pedidos.every((one) => one.lastResponse), 'las dos tienen la respuesta');
equal(cache.stats.loads, 1, 'con una sola petición');
```

## Configuración

| Para | Atributos |
| --- | --- |
| Cuánto dura | `ttl`, `stale`, `stale-if-error`, `jitter` |
| Cuánto cabe | `max-entries`, `max-size`, `max-entry-size`, `policy` |
| Dónde se guarda | `persist`, `namespace`, `version` |
| Qué pasa al cargar | `timeout`, `error-ttl`, `clone` |
| Mirarla y vaciarla | `stats-to`, `stats-format`, `clear-from`, `invalidate-from`, `prune-from` |

Los tiempos se escriben `30s`, `5m`, `1h` o `2d`; los tamaños, `200KB` o `5MB`.

En `stats-format` valen `{entries}`, `{hits}`, `{misses}`, `{hitRate}`, `{staleHits}`, `{loads}`, `{coalesced}`, `{refreshes}`, `{evictions}`, `{size}` y `{pending}`.

## Entrada y salida

Lo que hace al pedirle algo depende de cuánto lleva guardado:

| Lo guardado | Qué da | Sale a la red |
| --- | --- | --- |
| Está fresco | Lo guardado | No |
| Caducó, dentro de `stale` | Lo guardado, al momento | Sí, por detrás |
| Caducó, dentro de `stale-if-error` | Lo nuevo; si falla, lo guardado | Sí |
| Caducó, o no está | Lo nuevo | Sí |

La clave es un texto, un número o una lista: `['pedido', 1042]`.

## Ejemplos

### Vaciarla con un botón

```html demo
<iron-cache id="notas" clear-from="vaciar-notas" stats-to="cuantas"
  stats-format="{entries} guardadas"></iron-cache>
<paper-button id="guardar-nota" raised>Guardar una</paper-button>
<paper-button id="vaciar-notas">Vaciar</paper-button>
<paper-chip id="cuantas"></paper-chip>

<script type="module">
  import '@peipers/paper-button';
  import '@peipers/paper-chip';

  const notas = document.getElementById('notas');
  document.getElementById('guardar-nota').addEventListener('click', () => {
    notas.set(['nota', Date.now()], 'Un texto');
  });
</script>
```

```js check
const cuantas = () => stage.querySelector('paper-chip').textContent;
stage.querySelector('#guardar-nota').click();
await until(() => cuantas() === '1 guardadas', 'una');
stage.querySelector('#vaciar-notas').click();
await until(() => cuantas() === '0 guardadas', 'ninguna');
```

### Guardar lo que tarda

`load()` da lo guardado o, si no está, llama a la función y guarda lo que devuelva.

```html demo
<iron-cache id="cuentas-largas"></iron-cache>
<paper-button id="calcular" raised>Calcular</paper-button>
<paper-chip id="calculado">Sin calcular</paper-chip>

<script type="module">
  const largas = document.getElementById('cuentas-largas');
  let veces = 0;
  const tarda = async () => {
    veces += 1;
    await new Promise((listo) => setTimeout(listo, 200));
    return 42;
  };
  document.getElementById('calcular').addEventListener('click', async () => {
    const total = await largas.load('total', tarda);
    const texto = `${total}, calculado ${veces} vez`;
    document.getElementById('calculado').textContent = texto;
  });
</script>
```

```js check
const boton = stage.querySelector('paper-button');
const texto = () => stage.querySelector('paper-chip').textContent;
boton.click();
boton.click();
await until(() => texto() === '42, calculado 1 vez', 'dos clics, un cálculo');
```

### Olvidar una parte

Con etiquetas se dan por caducadas varias cosas a la vez.

```html demo
<iron-cache id="tienda"></iron-cache>
<paper-button id="cambiar-precios" raised>Cambiar los precios</paper-button>
<paper-chip id="quedan">2 frescas</paper-chip>

<script type="module">
  const tienda = document.getElementById('tienda');
  tienda.set('café', 4.5, { tags: ['precios'] });
  tienda.set('horario', 'De 9 a 5');
  document.getElementById('cambiar-precios').addEventListener('click', () => {
    tienda.invalidate({ tag: 'precios' });
    const frescas = ['café', 'horario'].filter((clave) => tienda.has(clave));
    document.getElementById('quedan').textContent = `Queda: ${frescas}`;
  });
</script>
```

```js check
stage.querySelector('paper-button').click();
equal(stage.querySelector('paper-chip').textContent, 'Queda: horario', 'solo los precios');
```

## Casos límite

- **Varias piezas piden lo mismo a la vez.** Se hace una sola petición, y todas reciben la respuesta.
- **Una deja de esperar.** Las demás siguen. Si no queda ninguna, la petición se cancela.
- **Se llena.** Quita lo que diga `policy`. Con `none`, no entra nada nuevo.
- **Un valor `undefined`.** No se guarda; `null` sí.
- **La caché llega después que la pieza que la usa.** Lo que se pida antes de que esté en la página va a la red.
- **Los botones de `clear-from` llegan después.** También funcionan.

## Errores

Una carga que falla no se guarda: falla para quien la pidió y llega `iron-cache-error`. Con `error-ttl` no se vuelve a intentar durante ese tiempo.

Un valor mal escrito en un atributo se avisa con el mismo evento, y sigue valiendo el de antes. Si no deja guardar fuera de la memoria, sigue en ella.

## Complejidad

Buscar y guardar cuestan lo mismo con diez entradas que con diez mil. `delete()` e `invalidate()` con `{ prefix }` o `{ where }` las recorren todas.

## Encaja con

- `iron-ajax`: guarda las respuestas de `GET`. <!-- prueba: iron-ajax con cache: varias piezas a la vez hacen una sola petición; después, de la caché -->
- `iron-paginate`: guarda las páginas que ya se vieron. <!-- prueba: iron-paginate con cache: volver a una página no la pide otra vez; reload sí -->
- `paper-button`: la vacía, sin script. <!-- prueba: sin script: clear-from, invalidate-from, prune-from y stats-to -->
- Una lista: puede ir dentro, sin contar como una fila. <!-- prueba: iron-cache dentro de una lista no es una fila; iron-paginate e iron-ajax la usan solo con el marcado -->

## Dependencias

- `iron-behaviors`: encontrar los botones por su `id`.
- `iron-cache-core`: el motor.
- `iron-cache-adapters`: guardar fuera de la memoria.

## Limitaciones

- Con `persist`, lo guardado queda en el navegador y cualquier script de la página puede leerlo. Vacíela al salir de la sesión.
- Fuera de la memoria solo se guarda lo que cabe en JSON; con `indexeddb`, también fechas y archivos.
- Dos pestañas no comparten lo que tienen en memoria.
