Una caché para JavaScript: guarda lo que costó conseguir, con caducidad y límite, y junta las cargas iguales. Es el motor de `iron-cache`.

## Cuándo usarlo

En un módulo, o en el servidor. No usa el navegador ni otras dependencias.

| Si hace falta | Es mejor |
| --- | --- |
| Que la usen `iron-ajax` o `iron-paginate`, con marcado | `iron-cache` |
| Recordar unos pocos valores que no caducan | Un `Map` |
| Que dure al cerrar la página | Este, con `iron-cache-adapters` |

## Uso básico

`load()` da lo guardado o llama a la función y guarda lo que devuelva.

```html demo
<paper-chip id="una-carga"></paper-chip>

<script type="module">
  import { CacheCore } from '@peipers/iron-cache-core';
  import '@peipers/paper-chip';

  const cache = new CacheCore({ ttl: 60_000 });
  let veces = 0;
  const pide = async () => ({ numero: 1042, veces: ++veces });

  await cache.load(['pedido', 1042], pide);
  const pedido = await cache.load(['pedido', 1042], pide);
  const texto = `Pedido ${pedido.numero}, ${veces} carga`;
  document.getElementById('una-carga').textContent = texto;
</script>
```

```js check
await until(() => stage.querySelector('paper-chip').textContent === 'Pedido 1042, 1 carga', 'una sola');
```

## Configuración

| Opción | Qué hace |
| --- | --- |
| `ttl` | Cuánto está fresco. Sin él, siempre |
| `stale` | Cuánto más se sirve mientras se renueva por detrás |
| `staleIfError` | Cuánto más se sirve si la carga falla |
| `jitter` | Reparte las caducidades, de 0 a 1 |
| `maxEntries`, `maxSize`, `maxEntrySize` | Cuánto cabe. De serie, 1000 entradas |
| `policy` | Qué sale cuando se llena |
| `store`, `version` | Dónde se guarda además, y de qué versión es |
| `timeout`, `errorTtl` | Cuánto se espera, y cuánto se recuerda un fallo |
| `clone` | Copia los valores al entrar y al salir |

Los tiempos van en milisegundos. `parseCacheDuration('5m')` y `parseCacheSize('2MB')` los entienden escritos.

| `policy` | Saca |
| --- | --- |
| `lru` | Lo que hace más que no se usa. Es la de serie |
| `lfu` | Lo que menos se usa |
| `fifo` | Lo que entró antes |
| `sieve` | Como `fifo`, pero perdona lo que se ha leído |
| `none` | Nada: no entra lo nuevo |

## Entrada y salida

La clave es un texto, un número o una lista con objetos simples dentro. `{ a: 1, b: 2 }` y `{ b: 2, a: 1 }` son la misma; `1` y `'1'`, no.

La función de `load()` recibe `signal`, `previous`, con lo caducado, y `ttl`, `tags` o `cacheable`, que puede cambiar según lo que responda el servidor.

`on()` avisa de `hit`, `miss`, `set`, `delete`, `invalidate`, `load`, `refresh`, `error`, `reject`, `clear` y `pending`.

## Ejemplos

### Recordar una función

`wrap()` da otra que recuerda lo que devolvió con cada argumento. Para las que no son asíncronas, `wrapSync()`.

```html demo
<paper-chip id="recordada"></paper-chip>

<script type="module">
  import { CacheCore } from '@peipers/iron-cache-core';

  let veces = 0;
  const cache = new CacheCore();
  const area = cache.wrapSync((ancho, alto) => {
    veces += 1;
    return ancho * alto;
  });
  area(6, 7);
  const texto = `${area(6, 7)}, calculado ${veces} vez`;
  document.getElementById('recordada').textContent = texto;
</script>
```

```js check
equal(stage.querySelector('paper-chip').textContent, '42, calculado 1 vez', 'la segunda no calcula');
```

### Olvidar por etiqueta

`invalidate()` da por caducado; `delete()` lo quita. Los dos aceptan una clave, `{ tag }`, `{ prefix }` o `{ where }`.

```html demo
<paper-chip id="etiquetas"></paper-chip>

<script type="module">
  import { CacheCore } from '@peipers/iron-cache-core';

  const cache = new CacheCore();
  cache.set('café', 4.5, { tags: ['precios'] });
  cache.set('horario', 'De 9 a 5');
  cache.delete({ tag: 'precios' });
  document.getElementById('etiquetas').textContent = [...cache.keys()].join();
</script>
```

```js check
equal(stage.querySelector('paper-chip').textContent, 'horario', 'el precio ya no está');
```

### Servir lo anterior mientras se renueva

```html demo
<paper-button id="leer" raised>Leer</paper-button>
<paper-chip id="leido"></paper-chip>

<script type="module">
  import { CacheCore } from '@peipers/iron-cache-core';
  import '@peipers/paper-button';

  const cache = new CacheCore({ ttl: 0, stale: 60_000 });
  let version = 0;
  document.getElementById('leer').addEventListener('click', async () => {
    const dato = await cache.load('dato', async () => `Versión ${++version}`);
    document.getElementById('leido').textContent = dato;
  });
</script>
```

```js check
const leido = () => stage.querySelector('paper-chip').textContent;
const boton = stage.querySelector('paper-button');
boton.click();
await until(() => leido() === 'Versión 1', 'la primera se espera');
await wait(20);
boton.click();
await wait(20);
equal(leido(), 'Versión 1', 'da la anterior y pide otra');
boton.click();
await until(() => leido() === 'Versión 2', 'la que pidió antes');
```

## Casos límite

- **`undefined`.** No se guarda: es lo mismo que borrar. `null` sí.
- **Se borra mientras carga.** Lo que llegue no se guarda.
- **Alguien deja de esperar.** La carga sigue si otro la espera; si no, se cancela.
- **Un fallo.** No se guarda, salvo con `errorTtl`.

## Errores

Una opción o una clave que no valen lanzan un error que lo explica. Lo que falle al guardar fuera de la memoria no interrumpe nada: llega por `on('error')`.

## Complejidad

Leer, guardar y sacar cuestan lo mismo con cualquier tamaño y cualquier `policy`. Borrar por `prefix` o `where` las recorre todas.

## Limitaciones

- Lo caducado ocupa sitio hasta que se lee, se llena la caché o se llama a `prune()`. `pruneInterval` lo hace cada cierto tiempo.
- `maxSize` es aproximado: JavaScript no dice cuánto ocupa un valor.
- Sin `clone`, si cambia por dentro lo que le dieron, cambia lo guardado.
