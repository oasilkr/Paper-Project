Las rutas de una aplicación de una sola página: reparte la dirección en trozos y enseña la vista que toca, solo con marcado.

## Demostración

Cambie la dirección o el patrón, y mire qué valores salen.

```html playground pattern auto-activate
<app-route id="ruta" from="fuente" pattern="/:vista/:numero"></app-route>
<app-route-converter id="fuente" path="/pedidos/1042"></app-route-converter>
<paper-input id="escrita" label="Dirección" value="/pedidos/1042"></paper-input>
<paper-chip id="valores"></paper-chip>

<script type="module">
  const fuente = document.getElementById('fuente');
  const ruta = document.getElementById('ruta');
  const escrita = document.getElementById('escrita');
  const pinta = () => {
    const texto = ruta.active ? JSON.stringify(ruta.data) : 'No encaja';
    document.getElementById('valores').textContent = texto;
  };
  escrita.addEventListener('value-changed', () => { fuente.path = escrita.value; });
  ruta.addEventListener('data-changed', pinta);
  ruta.addEventListener('active-changed', pinta);
  pinta();
</script>
```

## Cuándo usarlo

Cuando la página tiene varias vistas, cada una con su dirección.

| Si | Es mejor |
| --- | --- |
| Solo hace falta leer o cambiar la dirección | `iron-location` |
| Ya usa un marco de trabajo con sus rutas | El suyo: dos a la vez se estorban |
| Son pestañas que no hay que compartir | `paper-tabs` con `iron-pages` |

## Uso básico

`app-location` da la ruta. `app-route` la compara con su patrón y elige en lo que diga `for`.

```html demo
<app-location id="ubicacion" use-hash-as-path url-space-regex="^/tienda/"></app-location>
<app-route from="ubicacion" pattern="/:vista" for="menu vistas"></app-route>

<paper-tabs id="menu" attr-for-selected="name">
  <paper-tab name="datos">Datos</paper-tab>
  <paper-tab name="fotos">Fotos</paper-tab>
</paper-tabs>
<iron-pages id="vistas" attr-for-selected="name">
  <p name="datos">Los datos del pedido.</p>
  <p name="fotos">Las fotos del pedido.</p>
</iron-pages>

<script type="module">
  import '@peipers/app-route';
  import '@peipers/app-route/app-location.js';
  import '@peipers/iron-pages';
  import '@peipers/paper-tabs';
</script>
```

```js check
const antes = location.href;
stage.querySelectorAll('paper-tab')[1].click();
await until(() => location.hash === '#/fotos', 'la pestaña, en la dirección');
const vistas = stage.querySelector('iron-pages');
await until(() => vistas.selected === 'fotos', 'y su vista');
history.replaceState(null, '', '#/datos');
window.dispatchEvent(new CustomEvent('location-changed'));
await until(() => vistas.selected === 'datos', 'la dirección manda también');
history.replaceState(null, '', antes);
window.dispatchEvent(new CustomEvent('location-changed'));
```

Al entrar sin ruta no hay nada elegido. Con `auto-activate`, y `fallback-selection` en las pestañas, se va a esa.

## Configuración

| Pieza | Atributo | Qué hace |
| --- | --- | --- |
| `app-route` | `pattern` | Con qué se compara. `/pedidos/:numero` encaja con `/pedidos/7` y con `/pedidos/7/fotos`; no con `/pedidos` |
| `app-route` | `from` | De quién toma la ruta. De otro `app-route`, el resto |
| `app-route` | `for`, `for-key` | Dónde se elige, y con qué valor |
| `app-route` | `auto-activate` | La ruta vacía cuenta como `/` |
| `app-location` | `use-hash-as-path` | La ruta va tras `#`, y el servidor no se entera |
| `app-location` | `url-space-regex` | Qué enlaces no recargan la página |
| `app-location` | `dwell-time` | Cuánto dura una dirección para que Atrás vuelva a ella |

`app-route-converter` hace de fuente cuando la dirección viene de otro sitio.

## Entrada y salida

Con el patrón `/:vista` y la dirección `/pedidos/1042?orden=fecha`:

| Propiedad | Vale |
| --- | --- |
| `active` | `true` |
| `data` | `{ vista: 'pedidos' }` |
| `tail.path` | `/1042` |
| `queryParams` | `{ orden: 'fecha' }` |

`data`, `tail` y `queryParams` se pueden cambiar: la dirección los sigue. Se pone un objeto nuevo, no se cambia el que hay.

## Ejemplos

### Una ruta dentro de otra

La segunda empieza donde acabó la primera.

```html demo
<app-route-converter id="origen" path="/pedidos/ana"></app-route-converter>
<app-route id="raiz" from="origen" pattern="/:vista"></app-route>
<app-route from="raiz" pattern="/:cliente" for="clientes"></app-route>

<paper-listbox id="clientes" attr-for-selected="value" aria-label="Clientes">
  <paper-item value="ana">Ana Mora</paper-item>
  <paper-item value="bruno">Bruno Rojas</paper-item>
</paper-listbox>
<paper-chip id="direccion-actual">/pedidos/ana</paper-chip>

<script type="module">
  import '@peipers/app-route';
  import '@peipers/app-route/app-route-converter.js';
  import '@peipers/paper-chip';
  import '@peipers/paper-listbox';

  document.getElementById('origen').addEventListener('path-changed', (event) => {
    document.getElementById('direccion-actual').textContent = event.detail.value;
  });
</script>
```

```js check
const clientes = stage.querySelector('paper-listbox');
await until(() => clientes.selected === 'ana', 'el de la dirección');
stage.querySelectorAll('paper-item')[1].click();
const chip = stage.querySelector('paper-chip');
await until(() => chip.textContent === '/pedidos/bruno', 'y al elegir otro');
```

### Pedir los datos de la vista

`data-changed` avisa cada vez que cambia un valor.

```html demo
<app-route-converter id="ficha" path="/pedidos/1042"></app-route-converter>
<app-route id="pedido" pattern="/pedidos/:numero"></app-route>
<paper-button id="siguiente" raised>Siguiente</paper-button>
<paper-chip id="titulo-pedido"></paper-chip>

<script type="module">
  import '@peipers/paper-button';

  const pedido = document.getElementById('pedido');
  pedido.addEventListener('data-changed', () => {
    const { numero } = pedido.data;
    document.getElementById('titulo-pedido').textContent = `Pedido ${numero}`;
  });
  pedido.from = 'ficha';
  document.getElementById('siguiente').addEventListener('click', () => {
    pedido.data = { numero: String(Number(pedido.data.numero) + 1) };
  });
</script>
```

```js check
const chip = stage.querySelector('paper-chip');
await until(() => chip.textContent === 'Pedido 1042', 'el de la dirección');
stage.querySelector('paper-button').click();
await until(() => chip.textContent === 'Pedido 1043', 'el siguiente');
equal(stage.querySelector('app-route-converter').path, '/pedidos/1043', 'y la dirección');
```

## Casos límite

- **La ruta no encaja.** `active` es `false` y `data` conserva lo último: no se borra lo que se estaba viendo.
- **Se elige algo con la ruta inactiva.** La activa, si se conocen todos los valores del patrón.
- **Cambia `data`.** El resto se suelta: `/pedidos/7/fotos` pasa a `/pedidos/8`.
- **Los trozos van enteros.** `/pedido` no encaja con `/pedidos`.

## Errores

No lanza ninguno. Un `from` o un `for` que no está en la página se espera hasta que llegue. Para una dirección que no existe, compruebe si `active` es `false` en todas las rutas y enseñe su propio aviso.

## Complejidad

Cada cambio de dirección recorre la cadena de rutas una vez, y cada una compara su patrón trozo a trozo.

## Accesibilidad

Al cambiar de vista sin recargar, el lector de pantalla no dice nada. Lleve el foco al título de la vista nueva y cambie `document.title`.

## Encaja con

- `iron-pages` y `paper-tabs`: siguen la ruta, y elegir la cambia. <!-- prueba: for: páginas y pestañas siguen la ruta, y elegir cambia la ruta -->
- Unas páginas que llegan después, o se cambian por otras con el mismo `id`: las encuentra. <!-- prueba: el destino puede llegar después, y cambiarse por otro: app-route, for -->

## Dependencias

- `iron-behaviors`: encontrar las otras piezas por su `id`.
- `iron-location`: leer y cambiar la dirección.

## Diferencias con Polymer

Hace lo de `@polymer/app-route` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Las piezas se unían con `route="{{route}}"` | Con `from`, y con `for` lo que se elige |
| `Polymer.AppRouteConverterBehavior` se añadía a una lista | `AppRouteConverterMixin(LitElement)` |

## Limitaciones

- Sin `use-hash-as-path`, el servidor tiene que responder a cualquier dirección que se pueda recargar.
- El patrón no admite trozos opcionales ni expresiones: ponga dos rutas.
- `app-location` se queda con los clics en los enlaces del sitio. Si hay páginas de verdad, dígale cuáles son las suyas con `url-space-regex`.
