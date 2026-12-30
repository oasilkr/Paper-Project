Despliega algo junto a otro elemento, por encima de la página, y lo cierra al pulsar fuera. Es la base de los menús, las listas y los calendarios.

## Demostración

```html playground animation=fade|scale|slide-down|slide-up|slide-left|slide-right horizontal-align=center|right|auto vertical-align=middle|bottom|auto no-overlap horizontal-offset vertical-offset scroll-action with-backdrop disabled
<div style="display: inline-block">
  <paper-button raised id="abrir">Cuenta</paper-button>
  <iron-dropdown id="cuenta">
    <paper-card slot="dropdown-content" tabindex="0">
      <div class="card-content">Sesión abierta desde las 9:12</div>
    </paper-card>
  </iron-dropdown>
</div>

<script type="module">
  document.getElementById('abrir').addEventListener('click', () => {
    document.getElementById('cuenta').open();
  });
</script>
```

## Cuándo usarlo

| Si despliega | Es mejor |
| --- | --- |
| Acciones | `paper-menu` |
| Una lista para elegir, en un formulario | `paper-dropdown-menu` |
| Lo que sea, desde un botón | `paper-menu-button`: pone el botón y lo abre |
| Una explicación corta al pasar por encima | `paper-tooltip` |
| Algo que hay que contestar | `paper-dialog` |
| Otra cosa, o para hacer un componente propio | `iron-dropdown` |

## Uso básico

```html demo
<div style="display: inline-block">
  <paper-button id="ver" raised>Horario</paper-button>
  <iron-dropdown id="horario" no-overlap>
    <paper-card slot="dropdown-content" tabindex="0">
      <div class="card-content">De lunes a viernes, de 9 a 14</div>
    </paper-card>
  </iron-dropdown>
</div>

<script type="module">
  import '@peipers/iron-dropdown';
  import '@peipers/paper-button';
  import '@peipers/paper-card';

  document.getElementById('ver').addEventListener('click', () => {
    document.getElementById('horario').open();
  });
</script>
```

```js check
const boton = stage.querySelector('paper-button');
const horario = stage.querySelector('iron-dropdown');
boton.scrollIntoView({ block: 'center' });
boton.click();
await until(() => horario.opened && horario.offsetHeight > 0, 'abierto');
const debajo = horario.getBoundingClientRect().top - boton.getBoundingClientRect().bottom;
equal(debajo > -2, true, 'no tapa el botón');
key(document.body, 'keydown', 'Escape');
await until(() => !horario.opened, 'cerrado con Escape');
```

Se alinea con lo que lo contiene: por eso el botón y él van juntos en un `<div>` que mide lo que el botón. Para alinearlo con otra cosa está la propiedad `positionTarget`.

## Ejemplos

### Por el otro lado

Con `horizontal-align="right"` coinciden los bordes derechos. Con `vertical-align="bottom"`, los de abajo: con `no-overlap`, sale por encima.

```html demo
<div id="esquina" style="display: inline-block; margin-left: 120px">
  <paper-button raised>Hacia arriba</paper-button>
  <iron-dropdown no-overlap horizontal-align="right" vertical-align="bottom">
    <paper-card slot="dropdown-content" tabindex="0">
      <div class="card-content">Coinciden por la derecha</div>
    </paper-card>
  </iron-dropdown>
</div>

<script type="module">
  const esquina = document.getElementById('esquina');
  esquina.querySelector('paper-button').addEventListener('click', () => {
    esquina.querySelector('iron-dropdown').open();
  });
</script>
```

```js check
const boton = stage.querySelector('paper-button');
const panel = stage.querySelector('iron-dropdown');
const caja = stage.querySelector('#esquina');
caja.scrollIntoView({ block: 'center' });
boton.click();
await until(() => panel.opened && panel.offsetHeight > 0, 'abierto');
const [suya, otra] = [panel, caja].map((one) => one.getBoundingClientRect());
equal(Math.abs(suya.right - otra.right) < 2, true, 'por la derecha');
equal(suya.bottom < otra.top + 2, true, 'por encima');
panel.close();
await until(() => !panel.offsetHeight, 'cerrado');
```

### Con movimiento

```html demo
<div id="crece" style="display: inline-block">
  <paper-button raised>Crecer</paper-button>
  <iron-dropdown animation="scale" no-overlap>
    <paper-card slot="dropdown-content" tabindex="0">
      <div class="card-content">Crece desde su esquina</div>
    </paper-card>
  </iron-dropdown>
</div>

<script type="module">
  const crece = document.getElementById('crece');
  crece.querySelector('paper-button').addEventListener('click', () => {
    crece.querySelector('iron-dropdown').open();
  });
</script>
```

```js check
const panel = stage.querySelector('iron-dropdown');
const abierto = count(panel, 'iron-overlay-opened');
stage.querySelector('paper-button').click();
await until(() => abierto() === 1, 'avisa cuando termina');
panel.close();
await until(() => !panel.offsetHeight, 'y se va');
```

### Si se desplaza la página

De serie, mientras está abierto la página no se mueve. Con `scroll-action="refit"` se mueve y él la sigue. Con `cancel`, se cierra.

```html demo
<div id="sigue" style="display: inline-block">
  <paper-button raised>Seguir al botón</paper-button>
  <iron-dropdown scroll-action="refit" no-overlap>
    <paper-card slot="dropdown-content" tabindex="0">
      <div class="card-content">Desplace la página</div>
    </paper-card>
  </iron-dropdown>
</div>

<script type="module">
  const sigue = document.getElementById('sigue');
  sigue.querySelector('paper-button').addEventListener('click', () => {
    sigue.querySelector('iron-dropdown').open();
  });
</script>
```

```js check
const boton = stage.querySelector('paper-button');
const panel = stage.querySelector('iron-dropdown');
boton.scrollIntoView({ block: 'center' });
boton.click();
await until(() => panel.opened && panel.offsetHeight > 0, 'abierto');
const separa = () => panel.getBoundingClientRect().top - boton.getBoundingClientRect().top;
const antes = separa();
document.scrollingElement.scrollBy(0, 40);
await wait(100);
equal(Math.abs(separa() - antes) < 2, true, 'sigue a su lado');
panel.close();
await until(() => !panel.offsetHeight, 'cerrado');
```

## Anatomía

```html anatomy
<paper-card style="width: 230px; height: 150px">
  <div class="card-content">
    <paper-button raised>Horario</paper-button>
    <iron-dropdown no-overlap no-auto-focus vertical-offset="4">
      <paper-card slot="dropdown-content" style="margin: 4px">
        <div class="card-content">De 9 a 14</div>
      </paper-card>
    </iron-dropdown>
  </div>
</paper-card>
```

```js anatomy
document.querySelector('iron-dropdown').open();
```

1. **Aquello con lo que se alinea** (`paper-button`, arriba): lo que lo contiene, o `positionTarget`.
2. **Contenido** (`iron-dropdown`, abajo): un solo elemento, con su propio fondo y su sombra.

## Estructura interna

```html structure
<div id="contentWrapper">
  <slot name="dropdown-content"></slot>
</div>
```

## Estilos internos

<!-- css :host -->

Si no cabe, se desplaza lo de dentro:

<!-- css #contentWrapper ::slotted(*) -->

## Personalización

No tiene colores ni variables: lo que se ve es el contenido. El tamaño también es el suyo.

```html demo
<style>
  .aviso { background: #263238; color: #fff; padding: 16px; width: 200px; }
</style>

<div id="oscuro" style="display: inline-block">
  <paper-button raised>Novedades</paper-button>
  <iron-dropdown no-overlap vertical-offset="8">
    <div slot="dropdown-content" class="aviso" tabindex="0">
      Ya se pueden exportar las listas.
    </div>
  </iron-dropdown>
</div>

<script type="module">
  const oscuro = document.getElementById('oscuro');
  oscuro.querySelector('paper-button').addEventListener('click', () => {
    oscuro.querySelector('iron-dropdown').open();
  });
</script>
```

```js check
const panel = stage.querySelector('iron-dropdown');
stage.querySelector('paper-button').click();
await until(() => panel.opened && panel.offsetHeight > 0, 'abierto');
equal(panel.offsetWidth, stage.querySelector('.aviso').offsetWidth, 'mide lo que él');
panel.close();
await until(() => !panel.offsetHeight, 'cerrado');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Cerrado | Nada | No se ve | `aria-hidden="true"` | Nada |
| Abriéndose | `open()` u `opened` | Entra, con su animación | `opened-changed` | — |
| Abierto | Al terminar | Encima de la página | `iron-overlay-opened`, `focused` | Lo que recibe el foco |
| Cancelado | Escape o pulsar fuera | Se va | `iron-overlay-canceled` y `canceled` | — |
| Deshabilitado | `disabled` | No se abre | `aria-disabled="true"` | — |

## Accesibilidad

- **Papel y nombre.** No pone ninguno: son del contenido. Una lista lleva el suyo; a un panel póngale `role` y `aria-label`.
- **El botón.** Ponga `aria-haspopup` y `aria-expanded` en lo que lo abre. `paper-menu-button` ya lo hace.
- **Foco.** Al abrir va al contenido, que por eso necesita `tabindex` si no es un control. Con `restore-focus-on-close` vuelve al botón al cerrar.
- **Teclado.** Escape lo cierra.

## Encaja con

- `paper-slider`: dentro, deja sitio a su globo. <!-- prueba: en un desplegable, el deslizador deja sitio a su globo y cubre el botón -->
- `iron-collapse`: dentro, abrirlo no lo cierra. <!-- prueba: un pliegue dentro de un desplegable no lo cierra al abrirse -->
- Un campo que crece: lo sigue. <!-- prueba: abierto, si aquello de lo que cuelga cambia de alto, lo sigue -->
- Su propio componente: el contenido puede llegar de fuera, por un `slot`. <!-- prueba: el contenido puede llegar por un slot reenviado -->

## Dependencias

- `iron-overlay-behavior`: abrirse, cerrarse, el foco y la pila.
- `iron-behaviors`: `disabled` y `focused`.
- `neon-animation`: las animaciones.

## Diferencias con Polymer

Hace lo de `@polymer/iron-dropdown` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Una animación pedía importar otro paquete y escribir su configuración | Basta con `animation="scale"` |
| Si lo que tenía al lado cambiaba de alto, se quedaba donde estaba | Lo sigue |

Las configuraciones de antes, `openAnimationConfig` y `closeAnimationConfig`, siguen funcionando.

## Limitaciones

- El contenido es un solo elemento.
- No se abre solo: lo abre su botón, o la página.
- Dentro de un elemento con `transform` o `filter` se coloca mal, porque el navegador deja de contar desde la ventana.
