Pliega y despliega un bloque, a lo alto o a lo ancho. Solo hace eso: ni el título ni el botón son suyos.

## Demostración

```html playground opened horizontal no-animation --iron-collapse-transition-duration
<iron-collapse opened>
  <paper-card style="width: 280px">
    <div class="card-content">El envío sale mañana y llega en dos días.</div>
  </paper-card>
</iron-collapse>
```

## Cuándo usarlo

| Si quiere | Es mejor |
| --- | --- |
| Un título que se pulsa y su contenido debajo | `paper-expansion-panel` |
| Ramas que se abren unas dentro de otras | `paper-tree` |
| Una parte que aparece y desaparece en su sitio | `iron-collapse` |
| Algo que sale por encima de la página | `iron-dropdown` o `paper-dialog` |
| Cambiar una vista por otra | `iron-pages` |

## Uso básico

```html demo
<paper-button id="detalles" raised>Detalles</paper-button>

<iron-collapse trigger="detalles">
  <p>Salió de Sevilla el lunes a las 9:40.</p>
</iron-collapse>

<script type="module">
  import '@peipers/iron-collapse';
  import '@peipers/paper-button';
</script>
```

```js check
const boton = stage.querySelector('paper-button');
const pliegue = stage.querySelector('iron-collapse');
await until(() => boton.getAttribute('aria-expanded') === 'false', 'el botón lo dice');
equal(pliegue.offsetHeight, 0, 'cerrado');
boton.click();
await until(() => pliegue.opened && !pliegue.transitioning, 'abierto');
equal(pliegue.offsetHeight > 0, true, 'se ve');
equal(boton.getAttribute('aria-expanded'), 'true', 'y el botón lo dice');
```

`trigger` es el `id` de lo que lo abre y lo cierra. También se abre con `opened`, o con `show()`, `hide()` y `toggle()`.

## Ejemplos

### En una tarjeta

```html demo
<paper-card heading="Reserva de sala" style="width: 300px">
  <div class="card-content">Jueves, de 10:00 a 11:30</div>
  <iron-collapse trigger="mas">
    <div class="card-content">Planta 2, con proyector y sitio para ocho.</div>
  </iron-collapse>
  <div class="card-actions">
    <paper-button id="mas">Ver más</paper-button>
  </div>
</paper-card>
```

```js check
const tarjeta = stage.querySelector('paper-card');
const pliegue = stage.querySelector('iron-collapse');
const alto = tarjeta.offsetHeight;
stage.querySelector('paper-button').click();
await until(() => pliegue.opened && !pliegue.transitioning, 'abierto');
equal(tarjeta.offsetHeight > alto, true, 'la tarjeta crece');
```

### A lo ancho

```html demo
<div style="display: flex; align-items: center; min-height: 72px">
  <paper-icon-button id="buscar" icon="search" aria-label="Buscar">
  </paper-icon-button>
  <iron-collapse trigger="buscar" horizontal>
    <paper-input label="Buscar en la lista" style="width: 200px"></paper-input>
  </iron-collapse>
</div>
```

```js check
const pliegue = stage.querySelector('iron-collapse');
equal(pliegue.offsetWidth, 0, 'cerrado');
stage.querySelector('paper-icon-button').click();
await until(() => pliegue.opened && !pliegue.transitioning, 'abierto');
equal(pliegue.offsetWidth, 200, 'el ancho de lo de dentro');
```

### Saber cuándo ha terminado

`opened-changed` llega al empezar. Para esperar al final está `transitioning-changed`.

```html demo
<paper-button id="notas" raised>Notas</paper-button>
<paper-chip id="fase">Cerrado</paper-chip>
<iron-collapse id="hoja" trigger="notas">
  <p>Llamar al taller antes del viernes.</p>
</iron-collapse>

<script type="module">
  const hoja = document.getElementById('hoja');
  hoja.addEventListener('transitioning-changed', () => {
    const quieto = hoja.opened ? 'Abierto' : 'Cerrado';
    const fase = hoja.transitioning ? 'Moviéndose' : quieto;
    document.getElementById('fase').textContent = fase;
  });
</script>
```

```js check
const dice = () => stage.querySelector('paper-chip').textContent;
stage.querySelector('paper-button').click();
await until(() => dice() === 'Moviéndose', 'empieza');
await until(() => dice() === 'Abierto', 'termina');
```

## Anatomía

```html anatomy
<iron-collapse opened style="width: 220px">
  <paper-card style="width: 220px">
    <div class="card-content">Lo que se pliega.</div>
  </paper-card>
</iron-collapse>
```

1. **Pliegue** (`:host`, izquierda): sin fondo, borde ni relleno. Al moverse recorta lo que sobra.
2. **Contenido** (`paper-card`, derecha): lo que usted ponga, con sus propios márgenes.

## Estructura interna

```html structure
<slot></slot>
```

Lo que se mueve es el propio elemento.

## Estilos internos

<!-- css :host -->

Cerrado del todo no ocupa sitio, y nada de dentro recibe el foco:

<!-- css :host(.iron-collapse-closed), :host([hidden]) -->

Mientras se mueve, recorta. Abierto del todo, no: una sombra o una lista que sobresalgan se ven enteras.

<!-- css :host(:not(.iron-collapse-opened)) -->

## Personalización

El relleno, el margen y el borde van en lo de dentro. En el propio pliegue se quedarían a la vista hasta el último momento, y desaparecerían de golpe.

```html demo
<paper-button id="lento" raised>Más despacio</paper-button>
<iron-collapse class="lento" trigger="lento">
  <paper-card><div class="card-content">Tarda casi un segundo.</div></paper-card>
</iron-collapse>

<style>
  .lento { --iron-collapse-transition-duration: 800ms; }
</style>
```

```js check
const pliegue = stage.querySelector('iron-collapse');
stage.querySelector('paper-button').click();
await wait(400);
equal(pliegue.transitioning, true, 'a la mitad aún se mueve');
equal(getComputedStyle(pliegue).transitionDuration, '0.8s', 'lo que tarda');
await until(() => !pliegue.transitioning, 'y termina');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Cerrado | Al empezar, `hide()` o `opened` quitado | No se ve | `aria-hidden="true"` | El botón, contraído |
| Moviéndose | Cualquier cambio de `opened` | Crece o encoge | `transitioning`, `opened-changed` | Nada |
| Abierto | `opened`, `show()` o el botón de `trigger` | Se ve entero | `iron-resize` al terminar | El botón, expandido |

## Accesibilidad

- **Papel.** Es un grupo (`role="group"`), salvo que usted le ponga otro.
- **El botón.** Con `trigger` lleva `aria-controls` y `aria-expanded`. Sin él, póngalos usted en lo que lo abra.
- **Teclado.** Cerrado, nada de lo de dentro recibe el foco.
- **Movimiento.** Si la persona ha pedido menos movimiento, se abre y se cierra de golpe.

## Encaja con

- `paper-button`: lo abre con solo poner `trigger`. <!-- prueba: trigger lo alterna sin escribir JavaScript y describe el estado -->
- Un botón que se pinta más tarde: también. <!-- prueba: trigger: uno que llega después también dice si está abierto -->
- `paper-dialog`: al abrirse, el diálogo crece y se vuelve a colocar. <!-- prueba: en un diálogo, desplegar un pliegue lo agranda y lo recoloca -->
- `iron-dropdown`: dentro de uno, abrirlo no lo cierra. <!-- prueba: un pliegue dentro de un desplegable no lo cierra al abrirse -->

## Dependencias

- `iron-resizable-behavior`: avisa a lo de dentro de que ha cambiado de tamaño.

## Diferencias con Polymer

Hace lo de `@polymer/iron-collapse` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Se abría desde un script | Además, `trigger` dice qué botón lo abre |
| El `aria-expanded` del botón lo ponía cada página | Lo pone él |
| Se animaba siempre | No se anima si la persona ha pedido menos movimiento |

## Limitaciones

- El botón de `trigger` tiene que estar en la misma página o en el mismo shadow DOM.
- Lo de dentro se crea aunque esté cerrado.
- Abrir uno no cierra los demás. Eso lo hace `paper-accordion`, de `paper-expansion-panel`.
