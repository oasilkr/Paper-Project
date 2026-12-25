La dirección de la página, en propiedades: `path`, `query` y `hash`. Al cambiarlas cambia la dirección sin recargar, y al revés.

## Demostración

Escriba y mire la dirección del navegador.

```html playground dwell-time encode-space-as-plus-in-query
<iron-location id="direccion" url-space-regex="^/pedidos/"></iron-location>
<paper-input id="consulta" label="query"></paper-input>

<script type="module">
  const direccion = document.getElementById('direccion');
  const consulta = document.getElementById('consulta');
  consulta.value = direccion.query;
  consulta.addEventListener('value-changed', () => {
    direccion.query = consulta.value;
  });
</script>
```

## Cuándo usarlo

Cuando lo que se ve en la página depende de la dirección: así se puede compartir, y Atrás funciona.

| Si | Es mejor |
| --- | --- |
| Hay varias vistas, cada una con su ruta | `app-location` con `app-route` |
| Ya usa un marco de trabajo con sus rutas | El suyo: dos a la vez se estorban |
| No hace falta que esté en la dirección | `iron-localstorage`, para recordarlo |

## Uso básico

```html demo
<iron-location id="donde" url-space-regex="^/pedidos/"></iron-location>
<paper-tabs id="secciones" attr-for-selected="name">
  <paper-tab name="datos">Datos</paper-tab>
  <paper-tab name="fotos">Fotos</paper-tab>
</paper-tabs>

<script type="module">
  import '@peipers/iron-location';
  import '@peipers/paper-tabs';

  const donde = document.getElementById('donde');
  const secciones = document.getElementById('secciones');
  secciones.addEventListener('iron-select', () => {
    donde.hash = secciones.selected;
  });
</script>
```

```js check
const antes = location.href;
stage.querySelectorAll('paper-tab')[1].click();
await until(() => location.hash === '#fotos', 'la pestaña, en la dirección');
history.replaceState(null, '', antes);
```

## Configuración

| Atributo | Qué hace |
| --- | --- |
| `url-space-regex` | Qué enlaces no recargan la página. Vacío, todos los del sitio |
| `dwell-time` | Los milisegundos que tiene que durar una dirección para que Atrás vuelva a ella |
| `encode-space-as-plus-in-query` | Escribe `a+b` en vez de `a%20b` |

Mientras `iron-location` está en la página, un clic en un enlace que cumpla `url-space-regex` solo cambia la dirección. Si el sitio tiene también páginas de verdad, dígale cuáles son las suyas.

## Entrada y salida

Con la dirección `/buscar?q=caja#detalle`:

| Propiedad | Vale |
| --- | --- |
| `path` | `/buscar` |
| `query` | `q=caja` |
| `hash` | `detalle` |

Se leen y se escriben. Cada una avisa con su evento: `path-changed`, `query-changed` y `hash-changed`. Además, `window` recibe `location-changed`.

`iron-query-params`, en el mismo paquete, pasa `query` a un objeto y al revés.

## Ejemplos

### Los parámetros, en un objeto

```html demo
<iron-location id="sitio" url-space-regex="^/pedidos/"></iron-location>
<iron-query-params id="parametros"></iron-query-params>
<paper-input id="ciudad" label="Ciudad"></paper-input>

<script type="module">
  import '@peipers/iron-location/iron-query-params.js';
  import '@peipers/paper-input';

  const sitio = document.getElementById('sitio');
  const parametros = document.getElementById('parametros');
  const ciudad = document.getElementById('ciudad');
  const lee = () => {
    parametros.paramsString = sitio.query;
    ciudad.value = parametros.paramsObject.ciudad ?? '';
  };
  sitio.addEventListener('query-changed', lee);
  lee();
  ciudad.addEventListener('change', () => {
    const { value } = ciudad;
    parametros.paramsObject = { ...parametros.paramsObject, ciudad: value };
    sitio.query = parametros.paramsString;
  });
</script>
```

```js check
const antes = location.href;
const ciudad = stage.querySelector('paper-input');
ciudad.value = 'San José';
ciudad.dispatchEvent(new CustomEvent('change'));
await until(() => location.search.includes('ciudad=San%20Jos%C3%A9'), 'en la dirección');
history.replaceState(null, '', antes);
window.dispatchEvent(new CustomEvent('location-changed'));
await until(() => ciudad.value === '', 'y de vuelta');
```

### Enlaces que no recargan

```html demo
<iron-location id="pedidos" url-space-regex="\?pedido="></iron-location>
<a href="?pedido=1042">Pedido 1042</a>
<paper-chip id="cual">Ninguno</paper-chip>

<script type="module">
  import '@peipers/paper-chip';

  const pedidos = document.getElementById('pedidos');
  pedidos.addEventListener('query-changed', (event) => {
    document.getElementById('cual').textContent = event.detail.value || 'Ninguno';
  });
</script>
```

```js check
const antes = location.href;
stage.querySelector('a').click();
await until(() => stage.querySelector('paper-chip').textContent === 'pedido=1042', 'sin recargar');
history.replaceState(null, '', antes);
window.dispatchEvent(new CustomEvent('location-changed'));
```

## Casos límite

- **Varios cambios seguidos.** Con `dwell-time`, Atrás no pasa por cada letra: vuelve a la última dirección que duró.
- **Un enlace a otro sitio, con `target="_blank"` o con `download`.** Hace lo de siempre. También con Control, Comando o Mayúsculas.
- **Alguien cambia la dirección con `history.pushState()`.** No se entera: lance `location-changed` en `window`.
- **Dos en la página.** Van a la par.
- **Letras con tilde y espacios.** En `path` y `hash` se leen ya descifrados.

## Errores

Un `url-space-regex` mal escrito falla al pulsar el primer enlace, y se ve en la consola. Una dirección con un `%` suelto se da tal cual.

## Complejidad

Una escucha de clics en la página y tres de la ventana, mientras esté puesto.

## Accesibilidad

Al cambiar de vista sin recargar, el lector de pantalla no dice nada. Lleve el foco al título de la vista nueva y cambie `document.title`.

## Encaja con

- Los enlaces de la página: no recargan. <!-- prueba: un enlace del sitio no recarga; otro sitio, _blank, Ctrl o fuera de url-space-regex, sí -->
- `iron-query-params`: los parámetros, en un objeto. <!-- prueba: iron-query-params: de texto a objeto y de vuelta -->

## Diferencias con Polymer

Hace lo de `@polymer/iron-location` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Se enlazaba con `{{path}}` | Con sus propiedades y sus eventos |
| Con `dwell-time` negativo aún se saltaba la primera dirección | Las guarda todas |

## Limitaciones

- El servidor tiene que responder a cualquier dirección que se pueda compartir o recargar.
- Un cambio de `query` no dice qué parámetro cambió.
