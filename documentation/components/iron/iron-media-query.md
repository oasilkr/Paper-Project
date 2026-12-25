Dice si la página cumple una consulta de medios: un ancho mínimo, el teléfono en vertical, el tema oscuro del sistema.

## Demostración

Cambie la consulta, o el ancho de la ventana.

```html playground query=min-width:600px|min-width:3000px|orientation:landscape|hover full
<div>
  <iron-media-query id="consulta" query="min-width:600px"></iron-media-query>
  <paper-chip class="cumple" icon="icons:check">Se cumple</paper-chip>
  <paper-chip class="falla" icon="icons:close">No se cumple</paper-chip>
</div>

<style>
  .cumple { display: none; }
  #consulta[query-matches] ~ .cumple { display: inline-flex; }
  #consulta[query-matches] ~ .falla { display: none; }
</style>
```

## Cuándo usarlo

Cuando lo que cambia no es solo el estilo: qué componente se pone, cuántas columnas de datos se piden.

| Si cambia | Es mejor |
| --- | --- |
| Solo el estilo | `@media`, en su CSS |
| El menú, de fijo a cajón | `app-drawer-layout`: ya lo hace |
| Según el ancho de un elemento y no de la ventana | `@container`, en su CSS |
| Algo de su código, una vez | `matchMedia()` |

## Uso básico

```html demo
<iron-media-query id="estrecha" query="max-width: 599px"></iron-media-query>
<paper-date-picker id="llegada" label="Llegada"></paper-date-picker>

<script type="module">
  import '@peipers/iron-media-query';
  import '@peipers/paper-date-picker';

  const estrecha = document.getElementById('estrecha');
  const ajusta = () => {
    document.getElementById('llegada').modal = estrecha.queryMatches;
  };
  estrecha.addEventListener('query-matches-changed', ajusta);
  ajusta();
</script>
```

```js check
const consulta = stage.querySelector('iron-media-query');
const cumple = matchMedia('(max-width: 599px)').matches;
await until(() => consulta.queryMatches === cumple, 'lo que diga la ventana');
equal(stage.querySelector('paper-date-picker').modal, cumple, 'y se aplica');
```

En una pantalla estrecha, el calendario se abre en el centro en vez de colgar del campo.

## Configuración

| Se escribe | Se consulta |
| --- | --- |
| `query="min-width: 600px"` | `(min-width: 600px)` |
| `query="(min-width: 600px) and (max-width: 899px)"` | Lo mismo: ya empieza con un paréntesis |
| `full query="print and (orientation: landscape)"` | Lo mismo: `full` la toma tal cual |

Sin `full`, a lo que no empieza con un paréntesis se le ponen. Por eso `query="screen"` no se cumple nunca: necesita `full`.

## Entrada y salida

| Sale por | Qué da |
| --- | --- |
| `queryMatches` | `true` si se cumple |
| El atributo `query-matches` | Lo mismo, para el CSS |
| `query-matches-changed` | Avisa cuando cambia |

## Ejemplos

### Desde el CSS, sin script

```html demo
<div class="panel">
  <iron-media-query query="min-width: 200px"></iron-media-query>
  <paper-card heading="Pedido"></paper-card>
  <paper-card heading="Entrega"></paper-card>
</div>

<style>
  .panel { display: grid; gap: 16px; }
  .panel:has(iron-media-query[query-matches]) { grid-template-columns: 1fr 1fr; }
</style>
```

```js check
const [pedido, entrega] = stage.querySelectorAll('paper-card');
await until(() => pedido.offsetTop === entrega.offsetTop, 'una al lado de la otra');
```

### Lo que prefiere quien usa la página

```html demo
<iron-media-query id="quieto" full query="(prefers-reduced-motion: reduce)">
</iron-media-query>
<paper-toggle-button id="mover">Mover las imágenes</paper-toggle-button>

<script type="module">
  const quieto = document.getElementById('quieto');
  const mover = document.getElementById('mover');
  await customElements.whenDefined('iron-media-query');
  mover.checked = !quieto.queryMatches;
</script>
```

```js check
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
await until(() => stage.querySelector('paper-toggle-button').checked === !quieto, 'como diga el sistema');
```

## Casos límite

- **La primera vez.** Si se cumple desde el principio, emite el evento al ponerse en la página. Lea `queryMatches` una vez, por si llegó tarde a escucharlo.
- **Sin `query`.** No consulta nada, y se queda con lo último.
- **Fuera de la página.** Deja de escuchar. Al volver, consulta de nuevo.

## Errores

Una consulta mal escrita no da error: el navegador la toma por una que no se cumple nunca.

## Complejidad

El navegador avisa cuando cambia: no mide ni pregunta. Puede haber tantos como haga falta.

## Encaja con

- El CSS de la página, por su atributo. <!-- prueba: dice si la página cumple la consulta, con o sin paréntesis -->
- Un trozo de página que se quita y se pone. <!-- prueba: al salir de la página deja de escuchar; al volver, consulta de nuevo -->

## Diferencias con Polymer

Hace lo de `@polymer/iron-media-query` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| `queryMatches`, solo como propiedad | También el atributo `query-matches`, para el CSS |

## Limitaciones

- Consulta la ventana, no el sitio donde está.
- `queryMatches` es de solo lectura.
