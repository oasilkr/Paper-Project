Datos que siguen ahí al volver: `app-localstorage-document` guarda lo que se escribe o se elige, y `app-indexeddb-mirror` guarda una copia de lo que llega de la red para verlo sin conexión.

## Demostración

Escriba algo y recargue la página.

```html playground key session-only
<app-localstorage-document key="nota-de-prueba" for="nota"></app-localstorage-document>
<paper-input id="nota" label="Una nota"></paper-input>
```

## Cuándo usarlo

| Para | Use |
| --- | --- |
| Lo que escribe o elige la persona: una preferencia, un borrador | `app-localstorage-document` |
| Lo que trae la red, para verlo sin conexión | `app-indexeddb-mirror` |
| Un valor que lee y escribe su propio código | `iron-localstorage` |
| Una contraseña o algo privado | Ninguno: cualquier programa de la página lo lee |

## Uso básico

`for` une el documento con un control, sin script.

```html demo
<app-localstorage-document key="avisos-de-prueba" for="avisos">
</app-localstorage-document>
<paper-checkbox id="avisos">Recibir avisos</paper-checkbox>

<script type="module">
  import '@peipers/app-storage/app-localstorage-document.js';
  import '@peipers/paper-checkbox';
</script>
```

```js check
const casilla = stage.querySelector('paper-checkbox');
const documento = stage.querySelector('app-localstorage-document');
await documento.transactionsComplete;
casilla.click();
await until(() => localStorage.getItem('avisos-de-prueba') === 'true', 'guardado');
casilla.click();
await until(() => localStorage.getItem('avisos-de-prueba') === 'false', 'y al quitarla');
localStorage.removeItem('avisos-de-prueba');
```

## Configuración

`app-localstorage-document`:

| Atributo | Qué hace |
| --- | --- |
| `key` | Con qué nombre se guarda. Sin él no guarda |
| `for`, `property` | Qué control, y qué propiedad suya |
| `data` | El valor de partida, en JSON, si no había nada guardado |
| `session-only` | Se olvida al cerrar la pestaña |

`app-indexeddb-mirror`:

| Atributo | Qué hace |
| --- | --- |
| `key` | El nombre de la copia |
| `from`, `from-property` | De quién toma los datos |
| `for`, `for-property` | Quién los enseña |
| `session` | De quién son. Al cambiar, se borran todas las copias |

## Entrada y salida

Los dos tienen `data`, que se lee y se escribe. Se guarda al ponerle un valor nuevo; cambiarlo por dentro no se nota.

| Qué | `app-localstorage-document` | `app-indexeddb-mirror` |
| --- | --- | --- |
| Dónde guarda | `localStorage` o `sessionStorage` | IndexedDB |
| Qué admite | Lo que quepa en JSON | Casi todo: también fechas y archivos |
| Qué enseña | `data` | `persistedData`: `data` con conexión, y la copia sin ella |

`transactionsComplete` se cumple cuando no queda nada por guardar.

## Ejemplos

### Una lista que se ve sin conexión

```html demo
<iron-ajax id="gente" url="personas.json" handle-as="json" auto></iron-ajax>
<app-indexeddb-mirror id="copia" key="gente-de-prueba" from="gente" for="lista-gente">
</app-indexeddb-mirror>
<iron-list id="lista-gente" style="height: 200px" aria-label="Personas">
  <template><paper-item>[[item.nombre]]</paper-item></template>
</iron-list>

<script type="module">
  import '@peipers/app-storage/app-indexeddb-mirror.js';
  import '@peipers/iron-ajax';
  import '@peipers/iron-list';
  import '@peipers/paper-item';
</script>
```

```js check
const copia = stage.querySelector('app-indexeddb-mirror');
await until(() => stage.querySelector('paper-item')?.textContent.trim(), 'la lista');
await copia.transactionsComplete;
equal((await copia.getStoredValue()).length, copia.data.length, 'y su copia');
await copia.destroy();
```

### Avisar de que no hay conexión

`online` dice si la hay, y `online-changed` cuándo cambia.

```html demo
<app-indexeddb-mirror id="red" key="red-de-prueba"></app-indexeddb-mirror>
<paper-chip id="estado-red"></paper-chip>

<script type="module">
  import '@peipers/app-storage/app-indexeddb-mirror.js';
  import '@peipers/paper-chip';

  const red = document.getElementById('red');
  const pinta = () => {
    const texto = red.online ? 'Con conexión' : 'Sin conexión: datos guardados';
    document.getElementById('estado-red').textContent = texto;
  };
  red.addEventListener('online-changed', pinta);
  pinta();
</script>
```

```js check
const chip = stage.querySelector('paper-chip');
equal(chip.textContent, 'Con conexión', 'al empezar');
Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
window.dispatchEvent(new Event('offline'));
const cambia = chip.textContent;
delete navigator.onLine;
window.dispatchEvent(new Event('online'));
equal(cambia, 'Sin conexión: datos guardados', 'al irse');
equal(chip.textContent, 'Con conexión', 'al volver');
```

## Casos límite

- **La misma clave en dos pestañas.** `app-localstorage-document` se pone al día solo. El espejo, no.
- **Sin conexión, cambia `data`.** El espejo no lo guarda ni lo enseña hasta que vuelva.
- **Cambia `key`.** Carga lo que haya con la nueva. Si no había nada, guarda ahí lo que tiene.
- **Sale una persona y entra otra.** Ponga su identificador en `session`: las copias de la anterior se borran.

## Errores

Si el navegador no deja guardar, por falta de sitio o porque está prohibido, los datos siguen en la página y no se avisa. Con `log` se ve en la consola. `saveValue()` y `destroy()` devuelven una promesa que falla con ese error.

## Complejidad

Cada cambio guarda `data` entero. Para listas muy largas, mejor el espejo: IndexedDB no detiene la página mientras escribe.

## Encaja con

- `paper-input` y `paper-checkbox`: guarda lo que se escribe o se marca. <!-- prueba: for enlaza data con un control -->
- `iron-ajax` e `iron-list`: los datos de uno, en el otro, con copia. <!-- prueba: app-indexeddb-mirror: from iron-ajax y for iron-list, sin script -->
- `iron-sort`: guarda la lista ya ordenada. <!-- prueba: app-indexeddb-mirror: from iron-sort toma la lista ya ordenada -->

## Dependencias

- `iron-behaviors`: encontrar las otras piezas por su `id`.

## Diferencias con Polymer

Hace lo de `@polymer/app-storage` 3, y lee lo que aquel dejó guardado. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Se enlazaba con `{{data}}` | Con `for` y `from`, o con sus propiedades y eventos |
| `set('data.nombre', …)` guardaba una parte | Se pone un objeto nuevo en `data` |
| El espejo trabajaba en un `Worker`, con un archivo aparte | En la página, sin archivo aparte |

## Limitaciones

- `localStorage` suele admitir unos 5 MB por sitio.
- El navegador puede borrar lo guardado si le falta sitio, y la persona cuando quiera.
- `online` solo dice si hay red, no si el servidor responde.
