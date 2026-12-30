Permite descartar lo que lleva dentro arrastrándolo hacia un lado: una tarjeta, un aviso, una fila.

## Demostración

```html playground swipe-style-curve disabled width-ratio opacity-rate transition
<iron-swipeable-container id="avisos">
  <paper-card dismissible heading="Copia terminada" style="margin-bottom: 16px">
    <div class="card-content">Arrástreme hacia un lado.</div>
  </paper-card>
  <paper-card dismissible heading="Hay una versión nueva">
    <div class="card-content">A mí también.</div>
  </paper-card>
</iron-swipeable-container>
<paper-button id="otra-vez">Ponerlas otra vez</paper-button>

<script type="module">
  const avisos = document.getElementById('avisos');
  const todas = [...avisos.children];
  document.getElementById('otra-vez').addEventListener('click', () => {
    avisos.append(...todas);
  });
</script>
```

## Cuándo usarlo

Para quitar de en medio algo que ya se ha visto. Ponga siempre otra manera de hacerlo: no todo el mundo puede arrastrar.

| Si | Es mejor |
| --- | --- |
| Al deslizar una fila tienen que aparecer acciones | `paper-item` con `swipe` |
| Se pasa de una cosa a otra sin quitarlas | `paper-carousel` |
| Se decide sobre una detrás de otra | `paper-card-stack` |
| Se borra algo que no se puede recuperar | Un botón, y preguntar con `paper-dialog` |

## Uso básico

Se desliza lo que lleve `dismissible`. Un botón con `dismiss` hace lo mismo sin arrastrar.

```html demo
<iron-swipeable-container>
  <paper-card dismissible heading="Factura pagada" style="margin-bottom: 16px">
    <div class="card-content">Se pagó ayer.</div>
    <div class="card-actions">
      <paper-button dismiss>Descartar</paper-button>
    </div>
  </paper-card>
  <paper-card>
    <div class="card-content">Esta no lo lleva, y se queda.</div>
  </paper-card>
</iron-swipeable-container>

<script type="module">
  import '@peipers/iron-swipeable-container';
  import '@peipers/paper-card';
  import '@peipers/paper-button';
</script>
```

```js check
const caja = stage.querySelector('iron-swipeable-container');
const fuera = count(caja, 'iron-swipe');
stage.querySelector('paper-button').click();
await until(() => caja.children.length === 1, 'se va la primera');
equal(fuera(), 1, 'y avisa');
equal(caja.querySelector('[dismissible]'), null, 'queda la otra');
```

## Ejemplos

### Deshacer

Al irse, el elemento se quita de la página. `iron-swipe` lo da en `detail.target`, para poder devolverlo.

```html demo
<iron-swipeable-container id="tareas">
  <paper-card dismissible>
    <div class="card-content">Llamar a Quito</div>
    <div class="card-actions"><paper-button dismiss>Hecho</paper-button></div>
  </paper-card>
</iron-swipeable-container>
<paper-toast id="quitada" text="Tarea hecha" duration="0">
  <paper-button id="devolver">Deshacer</paper-button>
</paper-toast>

<script type="module">
  import '@peipers/paper-toast';

  const tareas = document.getElementById('tareas');
  const quitada = document.getElementById('quitada');
  let ultima;
  tareas.addEventListener('iron-swipe', (event) => {
    ultima = event.detail.target;
    quitada.open();
  });
  document.getElementById('devolver').addEventListener('click', () => {
    tareas.append(ultima);
    quitada.close();
  });
</script>
```

```js check
const tareas = stage.querySelector('iron-swipeable-container');
const toast = stage.querySelector('paper-toast');
tareas.querySelector('paper-button').click();
await until(() => toast.opened, 'el aviso');
equal(tareas.children.length, 0, 'se fue');
toast.querySelector('paper-button').click();
await until(() => tareas.children.length === 1, 'y vuelve');
await until(() => !toast.opened, 'sin el aviso');
```

### Las filas de una lista

La lista se queda quieta y se deslizan las filas que lleven `dismissible`. Con la tecla Suprimir se descarta la que tiene el foco. Una fila no se quita de la página: queda oculta, con `dismissed`.

```html demo
<iron-swipeable-container>
  <paper-listbox aria-label="Correo">
    <paper-item>Fijado</paper-item>
    <paper-item dismissible>Oferta del lunes</paper-item>
    <paper-item dismissible>Oferta del martes</paper-item>
  </paper-listbox>
</iron-swipeable-container>

<script type="module">
  import '@peipers/paper-listbox';
  import '@peipers/paper-item';
</script>
```

```js check
const lista = stage.querySelector('paper-listbox');
key(lista.children[1], 'keydown', 'Delete');
await until(() => lista.children[1].dismissed, 'se va la del foco');
equal(lista.children[2].dismissed, false, 'queda la otra');
```

### Desde el código

`swipeAway()` lo descarta como si se arrastrara, hacia el lado que se diga.

```html demo
<iron-swipeable-container id="nota" swipe-style-curve>
  <paper-card dismissible>
    <div class="card-content">Salgo describiendo una curva.</div>
  </paper-card>
</iron-swipeable-container>
<paper-button id="fuera" raised>Descartar</paper-button>

<script type="module">
  const nota = document.getElementById('nota');
  document.getElementById('fuera').addEventListener('click', () => {
    const tarjeta = nota.firstElementChild;
    if (tarjeta) nota.swipeAway(tarjeta, 'left');
  });
</script>
```

```js check
const nota = stage.querySelector('iron-swipeable-container');
let lado;
nota.addEventListener('iron-swipe', (event) => {
  lado = event.detail.direction;
});
stage.querySelector('paper-button').click();
await until(() => lado, 'se va');
equal(lado, 'left', 'por la izquierda');
```

## Anatomía

```html anatomy
<iron-swipeable-container
  style="width: 220px; padding: 8px; outline: 1px dashed #9e9e9e">
  <paper-card dismissible style="width: 200px">
    <div class="card-content">Copia terminada</div>
  </paper-card>
</iron-swipeable-container>
```

1. **Contenedor** (`:host`, izquierda): no se ve; aquí lleva una línea para señalarlo.
2. **Lo que se desliza** (`[dismissible]`, derecha): a cualquier profundidad. Con el ratón encima sale la mano.

## Estructura interna

```html structure
<slot></slot>
```

## Estilos internos

<!-- css :host -->

## Personalización

No tiene aspecto propio. El movimiento se ajusta con atributos:

| Atributo | Qué cambia |
| --- | --- |
| `swipe-style-curve` | Sale en curva y girando |
| `transition` | Lo que dura al soltarlo, como en CSS |
| `width-ratio` | Lo lejos que se va, en veces su ancho |
| `opacity-rate` | Cuándo empieza a desvanecerse: con `0.5`, a la mitad de su ancho |

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Quieto | De entrada | La mano, sobre lo que se desliza | — | Nada |
| Arrastrando | Mover a un lado | Sigue al dedo y se vuelve translúcido | — | Nada |
| Vuelve | Soltar antes de la mitad | Regresa a su sitio | — | Nada |
| Descartado | Soltar pasada la mitad, Suprimir en una fila, `dismiss` o `swipeAway()` | Sale, y su hueco se cierra | `iron-swipe` | Lo que diga usted |
| Deshabilitado | `disabled` | No sale la mano | `disabled` | Nada |

## Accesibilidad

- **Otra manera.** Arrastrar no puede ser la única: ponga un botón con `dismiss`. En las filas también vale Suprimir.
- **Lo que se ha ido.** No se anuncia. `paper-toast`, con «Deshacer», lo dice y permite volver atrás.
- **Movimiento.** Con el movimiento reducido del sistema, lo descartado se quita sin recorrido.

## Encaja con

- `paper-listbox`: solo se desliza la fila que lo pide. <!-- prueba: una lista dentro de un contenedor deslizable: solo se desliza la fila que lo pide -->
- `paper-expansion-panel`: pulsarlo lo abre y arrastrarlo lo descarta. <!-- prueba: un panel en un contenedor deslizable: pulsar lo abre y arrastrarlo lo descarta sin abrirlo -->
- `paper-slider`: moverlo no descarta la tarjeta. <!-- prueba: un deslizador de dentro se lleva su arrastre -->

## Dependencias

- `iron-behaviors`: qué se arrastra y qué es un botón de dentro.

## Diferencias con Polymer

Hace lo de `@polymer/iron-swipeable-container` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Se deslizaban todos los hijos, salvo los de la clase `disable-swipe` | Se desliza lo que lleve `dismissible`, a cualquier profundidad |
| `swipe-style="curve"` | `swipe-style-curve` |
| Solo se descartaba arrastrando | También con un botón `dismiss`, con Suprimir en una fila y con `swipeAway()` |
| Un deslizador de dentro movía también la tarjeta | Solo se mueve el deslizador |
| Se empezaba a desvanecer a la quinta parte del recorrido | Desde que se mueve; `opacity-rate` lo retrasa |
| Podía aparecer una barra horizontal en la página | No aparece |

## Limitaciones

- Solo hacia los lados.
- El elemento se quita de la página, salvo que sea una fila: guarde `detail.target` si puede hacer falta.
