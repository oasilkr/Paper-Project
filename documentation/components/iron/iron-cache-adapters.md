Hace que una caché dure al cerrar la página: en `localStorage`, en `sessionStorage` o en IndexedDB. Se une a `iron-cache-core`.

## Cuándo usarlo

Con `new CacheCore()`, para que lo guardado siga en la próxima visita.

| Si hace falta | Es mejor |
| --- | --- |
| Lo mismo con marcado | `iron-cache`, con `persist` |
| Guardar algo que se eligió, sin caducidad | `iron-localstorage` |
| Que dure solo mientras la página está abierta | `iron-cache-core`, sin nada más |

## Uso básico

```html demo
<paper-chip id="de-antes"></paper-chip>

<script type="module">
  import { CacheCore } from '@peipers/iron-cache-core';
  import { webStorageStore } from '@peipers/iron-cache-adapters';
  import '@peipers/paper-chip';

  const abre = () => new CacheCore({
    store: webStorageStore({ storage: sessionStorage, namespace: 'ejemplo' }),
  });
  abre().set('visto', new Date(2026, 2, 14));

  const visto = abre().get('visto');
  const texto = `Otra caché lo lee: ${visto.getFullYear()}`;
  document.getElementById('de-antes').textContent = texto;
</script>
```

```js check
equal(stage.querySelector('paper-chip').textContent, 'Otra caché lo lee: 2026', 'y sigue siendo una fecha');
```

## Configuración

| Dónde | Cuánto dura | Cuánto cabe | Qué guarda |
| --- | --- | --- | --- |
| `webStorageStore()` | Siempre | Unos 5 MB | Lo que `cacheJsonCodec` sabe escribir |
| `webStorageStore({ storage: sessionStorage })` | Hasta cerrar la pestaña | Unos 5 MB | Lo mismo |
| `indexedDbStore()` | Siempre | Mucho más | También archivos y búferes |
| `mapStore()` | Hasta cerrar la página | La memoria | Cualquier cosa |

`namespace` separa unas cachés de otras. Vaciar una no toca las demás ni lo que guarde el resto de la página.

## Entrada y salida

Cada función devuelve un almacén, un objeto con `get`, `set`, `delete`, `clear` y `keys`, para la opción `store` de `CacheCore`.

`cacheJsonCodec` pasa a texto y de vuelta. Además de lo que cabe en JSON, conserva fechas, `Map`, `Set`, `BigInt`, `undefined`, `NaN` e infinitos.

## Ejemplos

### Compartir entre dos cachés

```html demo
<paper-chip id="compartido"></paper-chip>

<script type="module">
  import { CacheCore } from '@peipers/iron-cache-core';
  import { mapStore } from '@peipers/iron-cache-adapters';

  const store = mapStore();
  const una = new CacheCore({ store });
  const otra = new CacheCore({ store });
  una.set('saludo', 'Hola');
  document.getElementById('compartido').textContent = otra.get('saludo');
</script>
```

```js check
equal(stage.querySelector('paper-chip').textContent, 'Hola', 'la otra lo encuentra');
```

### Un almacén propio

Basta con cumplir los mismos métodos. `sync: true` dice que no devuelven promesas.

```html demo
<paper-chip id="almacen-propio"></paper-chip>

<script type="module">
  import { CacheCore } from '@peipers/iron-cache-core';
  import { cacheJsonCodec } from '@peipers/iron-cache-adapters';

  const textos = new Map();
  const store = {
    sync: true,
    get(clave) {
      const texto = textos.get(clave);
      return texto && cacheJsonCodec.decode(texto);
    },
    set(clave, registro) { textos.set(clave, cacheJsonCodec.encode(registro)); },
    delete(clave) { textos.delete(clave); },
    clear() { textos.clear(); },
    keys() { return textos.keys(); },
  };
  new CacheCore({ store }).set('ruta', 'Faro');
  const texto = `${[...textos.keys()]}: ${new CacheCore({ store }).get('ruta')}`;
  document.getElementById('almacen-propio').textContent = texto;
</script>
```

```js check
equal(stage.querySelector('paper-chip').textContent, 'ruta: Faro', 'guardado como texto');
```

## Casos límite

- **Se llena.** `webStorageStore()` quita una cuarta parte de lo suyo, lo más viejo, y lo intenta otra vez.
- **Otra pestaña lo cambia.** La caché se entera y deja de dar lo anterior.
- **Un registro dañado.** Se descarta, y se carga de nuevo.
- **Cambia la forma de los datos.** Suba `version` en `CacheCore`: lo de antes se descarta.

## Errores

Una función o una instancia de una clase no se pueden pasar a texto. Si algo no se puede guardar, la caché sigue en memoria y avisa con `error`.

## Complejidad

`webStorageStore()` escribe en el momento y puede frenar la página si los valores son grandes. `indexedDbStore()` trabaja por detrás; por eso `get()` no mira en él: use `load()` o `read()`.

## Dependencias

- `iron-cache-core`: la forma que tiene que cumplir un almacén.

## Limitaciones

- Cualquier script de la página puede leer lo guardado. No guarde contraseñas ni nada delicado, o use `persist: false`.
- En una ventana privada, el navegador lo borra al cerrarla. En otras puede borrarlo si le falta sitio.
