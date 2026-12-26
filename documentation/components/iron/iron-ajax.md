Pide datos a un servidor desde el HTML y avisa cuando llegan. En el mismo paquete, `iron-request` es cada una de esas peticiones.

## Demostración

Escriba en `url` el nombre de otro archivo, como `pedido.json`, o de uno que no exista.

```html playground url handle-as=json|text debounce-duration
<iron-ajax id="peticion" auto url="personas.json"></iron-ajax>
<paper-textarea id="respuesta" label="Respuesta" readonly max-rows="8"></paper-textarea>

<script type="module">
  const peticion = document.getElementById('peticion');
  const respuesta = document.getElementById('respuesta');
  peticion.addEventListener('response', () => {
    const { lastResponse } = peticion;
    const texto = typeof lastResponse === 'string';
    respuesta.value = texto ? lastResponse : JSON.stringify(lastResponse, null, 2);
  });
  peticion.addEventListener('iron-ajax-error', () => {
    respuesta.value = `Error ${peticion.lastError.status}`;
  });
</script>
```

## Cuándo usarlo

Para llevar datos de un servidor a otra pieza de la página, sin escribir la petición.

| Si | Es mejor |
| --- | --- |
| Se envía lo que alguien rellenó | `iron-form` |
| Se pide lo mismo muchas veces | `iron-ajax` con `iron-cache` |
| Los datos vienen en páginas | `iron-paginate` |
| Es una petición en medio de un script | `fetch()` |
| Se pregunta cada poco si hay algo nuevo | Una conexión abierta, no peticiones seguidas |

## Uso básico

Con `auto` pide sola, al empezar y cada vez que cambia `url` o `params`. Con `from`, otras piezas la escuchan por su `id`.

```html demo
<iron-ajax id="gente" auto url="personas.json"></iron-ajax>
<paper-table from="gente" aria-label="Personas">
  <paper-column key="nombre" label="Nombre"></paper-column>
  <paper-column key="ciudad" label="Ciudad"></paper-column>
</paper-table>

<script type="module">
  import '@peipers/iron-ajax';
  import '@peipers/paper-table';
</script>
```

```js check
await until(() => stage.querySelector('paper-table').items?.length === 5, 'las cinco, en la tabla');
equal(stage.querySelector('iron-ajax').loading, false, 'y ha terminado');
```

## Configuración

| Atributo | Qué hace |
| --- | --- |
| `url` y `params` | La dirección, y lo que se le añade tras `?` |
| `method`, `body` y `content-type` | Qué se envía, y en qué formato |
| `headers` | Cabeceras |
| `handle-as` | Cómo se lee la respuesta |
| `auto` y `debounce-duration` | Pide sola, juntando los cambios seguidos |
| `timeout` | Cuánto espera antes de darla por perdida |
| `cache` | El `id` de un `iron-cache` |

`params`, `headers` y `body` se escriben en JSON: `params='{"ciudad": "Lima"}'`.

## Entrada y salida

La respuesta queda en `lastResponse` y llega con el evento `response`. Según `handle-as`:

| `handle-as` | `lastResponse` |
| --- | --- |
| `json` | Un objeto o una lista |
| `text` | Un texto |
| `xml` o `document` | Un documento |
| `blob` o `arraybuffer` | Los bytes |

Una lista de `params` repite la clave: `{ "c": [1, 2] }` es `c=1&c=2`. Un `null` la deja sin valor.

## Ejemplos

### Pedir al pulsar

Sin `auto`, pide cuando se le dice.

```html demo
<iron-ajax id="consulta-pedido" url="pedido.json"></iron-ajax>
<paper-button id="consultar" raised>Consultar el pedido</paper-button>
<paper-chip id="estado-pedido">Sin consultar</paper-chip>

<script type="module">
  import '@peipers/paper-button';
  import '@peipers/paper-chip';

  const consulta = document.getElementById('consulta-pedido');
  document.getElementById('consultar').addEventListener('click', () => {
    consulta.generateRequest();
  });
  consulta.addEventListener('response', () => {
    const { numero, estado } = consulta.lastResponse;
    document.getElementById('estado-pedido').textContent = `${numero}: ${estado}`;
  });
</script>
```

```js check
const chip = stage.querySelector('paper-chip');
equal(chip.textContent, 'Sin consultar', 'no ha pedido nada');
stage.querySelector('paper-button').click();
await until(() => chip.textContent === '1042: recibido', 'ahora sí');
```

### Cuando falla

`iron-ajax-error` llega si no hay conexión, si se acaba el tiempo o si el servidor responde con un error.

```html demo
<iron-ajax id="fallida"></iron-ajax>
<paper-button id="intentar" raised>Pedir</paper-button>
<paper-toast id="aviso-fallo" duration="0">
  <paper-button id="reintentar">Reintentar</paper-button>
</paper-toast>

<script type="module">
  import '@peipers/paper-toast';

  const fallida = document.getElementById('fallida');
  const aviso = document.getElementById('aviso-fallo');
  const pide = () => {
    aviso.close();
    fallida.generateRequest();
  };
  fallida.url = 'este-archivo-no-existe.json';
  fallida.addEventListener('iron-ajax-error', ({ detail }) => {
    aviso.text = `No se ha podido pedir (${detail.request.status})`;
    aviso.open();
  });
  document.getElementById('intentar').addEventListener('click', pide);
  document.getElementById('reintentar').addEventListener('click', pide);
</script>
```

```js check
stage.querySelector('#intentar').click();
const aviso = stage.querySelector('paper-toast');
await until(() => aviso.opened, 'lo dice');
equal(aviso.text, 'No se ha podido pedir (404)', 'y por qué');
aviso.close();
await until(() => !aviso.offsetHeight, 'se va');
```

### Enviar datos

Con `content-type="application/json"`, un objeto se convierte solo. Antes de salir, `iron-ajax-presend` deja verlo, cambiarlo o cancelarlo.

```html demo
<iron-ajax id="alta" url="pedido.json" method="POST"
  content-type="application/json"></iron-ajax>
<paper-button id="enviar-alta" raised>Enviar</paper-button>
<paper-chip id="enviado">Nada enviado</paper-chip>

<script type="module">
  const alta = document.getElementById('alta');
  alta.addEventListener('iron-ajax-presend', (event) => {
    // Aquí no hay servidor: se enseña y se cancela.
    event.preventDefault();
    const { method, body } = event.detail.options;
    document.getElementById('enviado').textContent = `${method} ${JSON.stringify(body)}`;
  });
  document.getElementById('enviar-alta').addEventListener('click', () => {
    alta.body = { cajas: 3 };
    alta.generateRequest();
  });
</script>
```

```js check
stage.querySelector('paper-button').click();
await until(() => stage.querySelector('paper-chip').textContent === 'POST {"cajas":3}', 'lo que iba a salir');
```

### Mientras llega

`loading` está también en el HTML: el CSS enseña la espera, sin script.

```html demo
<iron-ajax id="con-espera" url="personas.json"></iron-ajax>
<paper-spinner class="espera" active alt="Cargando"></paper-spinner>
<paper-button id="cargar" raised>Cargar</paper-button>

<script type="module">
  import '@peipers/paper-spinner';

  document.getElementById('cargar').addEventListener('click', () => {
    document.getElementById('con-espera').generateRequest();
  });
</script>
<style>
  iron-ajax:not([loading]) + .espera { visibility: hidden; }
</style>
```

```js check
const espera = () => getComputedStyle(stage.querySelector('paper-spinner')).visibility;
equal(espera(), 'hidden', 'no se ve');
stage.querySelector('paper-button').click();
equal(espera(), 'visible', 'mientras pide');
await until(() => espera() === 'hidden', 'y al llegar se va');
```

## Casos límite

- **Sin `url`.** Con `auto` no pide nada hasta que la tenga.
- **Varias peticiones a la vez.** `lastResponse` es siempre la de la última que salió, aunque otra llegue después. `response` llega por todas.
- **Se quita de la página.** Lo que esperaba `debounce-duration` no se pide; lo que ya salió termina.
- **El JSON no se puede leer.** `lastResponse` es `null`, sin error.
- **Una respuesta de otro dominio.** Solo llega si ese servidor lo permite. Para que vayan las cookies hace falta `with-credentials`.

## Errores

`lastError` lleva `status`, `statusText`, `response` y `error`. Sin conexión, `status` es 0. Una petición cancelada con `abort()` también llega como error, con `request.aborted`.

La promesa de `generateRequest().completes` falla con el mismo motivo: si la usa, ponga `catch()`.

## Complejidad

Una petición cada vez, sin reintentos. Con `cache`, varias piezas que piden lo mismo hacen una sola.

## Accesibilidad

Cuando llegan los datos el lector de pantalla no dice nada. Si alguien los estaba esperando, anúncielo con `iron-a11y-announcer`, y diga también los fallos.

## Encaja con

- `paper-table`: enseña los datos y la espera. <!-- prueba: from: datos de iron-ajax con loading, de iron-filter, y vacío -->
- `paper-autocomplete`: dentro de él, trae las sugerencias. <!-- prueba: iron-ajax hijo: carga una vez, cada dato es un paper-item y se filtra aquí -->
- `paper-country-picker`: dentro de él, trae los países. <!-- prueba: un iron-ajax hijo trae los países, sin script; item-value e item-label dicen dónde está cada dato -->
- `iron-cache`: no repite lo que ya se pidió. <!-- prueba: iron-ajax con cache: varias piezas a la vez hacen una sola petición; después, de la caché -->
- `app-indexeddb-mirror` e `iron-list`: enseña lo guardado sin conexión. <!-- prueba: app-indexeddb-mirror: from iron-ajax y for iron-list, sin script -->

## Dependencias

- `iron-behaviors`: hablar con la caché y dar nombre a los eventos.

## Diferencias con Polymer

Hace lo de `@polymer/iron-ajax` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| La respuesta se enlazaba con `{{…}}` | Otras piezas la toman con `from`, sin script |
| `loading` era solo una propiedad | También está en el HTML |
| No guardaba nada | `cache` usa un `iron-cache` |

## Limitaciones

- No lee la respuesta a trozos: llega entera.
- No reintenta ni renueva una sesión caducada.
- `sync` congela la página mientras espera; está por compatibilidad.
