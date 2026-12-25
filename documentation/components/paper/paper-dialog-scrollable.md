La parte de un diálogo que se desplaza cuando no cabe. El título y los botones se quedan a la vista, y una línea avisa de que hay más arriba o abajo.

## Demostración

```html playground --divider-color
<paper-button raised id="ver">Ver las condiciones</paper-button>

<paper-dialog id="condiciones" style="width: 320px; max-height: 360px">
  <h2>Condiciones</h2>
  <paper-dialog-scrollable>
    <p>La reserva se guarda durante dos días.</p>
    <p>Se puede cambiar la fecha una vez, sin coste.</p>
    <p>Si llueve, la salida pasa al día siguiente.</p>
    <p>Los menores van con una persona adulta.</p>
    <p>El equipaje no puede pasar de diez kilos.</p>
    <p>Hay que estar en el puerto media hora antes.</p>
  </paper-dialog-scrollable>
  <div class="buttons">
    <paper-button dialog-confirm>De acuerdo</paper-button>
  </div>
</paper-dialog>

<script type="module">
  document.getElementById('ver').addEventListener('click', () => {
    document.getElementById('condiciones').open();
  });
</script>
```

```js check
const dialogo = stage.querySelector('paper-dialog');
const zona = stage.querySelector('paper-dialog-scrollable');
stage.querySelector('paper-button').click();
await until(() => zona.classList.contains('can-scroll'), 'no cabe entero');
equal(getComputedStyle(dialogo.querySelector('h2')).marginTop, '24px', 'el sitio del título');
dialogo.close();
```

## Cuándo usarlo

En un `paper-dialog` cuyo contenido puede ser más alto que la pantalla. Si es corto no estorba: las líneas solo salen cuando hacen falta.

Para una página o un panel que se desplazan, basta con `overflow: auto`.

## Uso básico

Va como hijo directo del diálogo, entre el título y los botones.

```html demo
<paper-button id="abrir">Abrir</paper-button>

<paper-dialog id="notas">
  <h2>Notas</h2>
  <paper-dialog-scrollable>
    <p>Todo lo que haya aquí se desplaza si no cabe.</p>
  </paper-dialog-scrollable>
  <div class="buttons"><paper-button dialog-dismiss>Cerrar</paper-button></div>
</paper-dialog>

<script type="module">
  import '@peipers/paper-dialog-scrollable';
  import '@peipers/paper-dialog';
  import '@peipers/paper-button';

  document.getElementById('abrir').addEventListener('click', () => {
    document.getElementById('notas').open();
  });
</script>
```

```js check
const dialogo = stage.querySelector('paper-dialog');
const zona = stage.querySelector('paper-dialog-scrollable');
stage.querySelector('paper-button').click();
await until(() => dialogo.opened && zona.scrollTarget.offsetHeight > 0, 'abierto');
equal(zona.classList.contains('can-scroll'), false, 'cabe: sin líneas');
dialogo.close();
```

## Ejemplos

### Volver arriba

`scroll()` mueve su zona, y `scrollTarget` es lo que se desplaza.

```html demo
<paper-button id="historial-abrir">Historial</paper-button>

<paper-dialog id="historial" style="width: 280px; max-height: 300px">
  <h2>Historial</h2>
  <paper-dialog-scrollable>
    <paper-listbox aria-label="Historial">
      <paper-item>Lunes</paper-item>
      <paper-item>Martes</paper-item>
      <paper-item>Miércoles</paper-item>
      <paper-item>Jueves</paper-item>
      <paper-item>Viernes</paper-item>
    </paper-listbox>
  </paper-dialog-scrollable>
  <div class="buttons"><paper-button id="arriba">Volver arriba</paper-button></div>
</paper-dialog>

<script type="module">
  const historial = document.getElementById('historial');
  document.getElementById('historial-abrir').addEventListener('click', () => {
    historial.open();
  });
  document.getElementById('arriba').addEventListener('click', () => {
    historial.querySelector('paper-dialog-scrollable').scroll({ top: 0 });
  });
</script>
```

```js check
const dialogo = stage.querySelector('paper-dialog');
const zona = stage.querySelector('paper-dialog-scrollable');
stage.querySelector('paper-button').click();
await until(() => zona.classList.contains('can-scroll'), 'abierto');
zona.scrollTarget.scrollTop = 60;
await until(() => zona.classList.contains('is-scrolled'), 'sale la línea de arriba');
stage.querySelector('#arriba').click();
await until(() => !zona.classList.contains('is-scrolled'), 'vuelve');
dialogo.close();
```

## Anatomía

A medio desplazar, entre un título y unos botones.

```html anatomy
<paper-card style="width: 200px">
  <div style="padding: 16px 24px">Condiciones</div>
  <paper-dialog-scrollable style="height: 88px">
    <div>La reserva se guarda durante dos días. Se puede cambiar la fecha una vez, sin coste.
      Si llueve, la salida pasa al día siguiente.</div>
  </paper-dialog-scrollable>
  <div style="padding: 16px 24px">De acuerdo</div>
</paper-card>
```

```js anatomy
const zona = document.querySelector('paper-dialog-scrollable');
await zona.updateComplete;
zona.scrollTarget.scrollTop = 24;
```

1. **Zona** (`::part(scrollable)`, izquierda): deja 24 px a los lados, como el título.
2. **Línea de arriba** (`paper-dialog-scrollable`, arriba): cuando ya se ha bajado.
3. **Línea de abajo** (`paper-dialog-scrollable`, abajo): mientras quede contenido.

## Estructura interna

```html structure
<div id="scrollable" class="scrollable" part="scrollable"><slot></slot></div>
```

Las dos líneas son `::before` y `::after` del propio elemento.

## Estilos internos

<!-- css .scrollable -->

## Personalización

```html demo
<style>
  .ancho::part(scrollable) { padding: 0 40px; }
</style>

<paper-button id="ancho-abrir">Con más margen</paper-button>
<paper-dialog id="ancho-dialogo">
  <paper-dialog-scrollable class="ancho">
    <p>El texto queda más adentro.</p>
  </paper-dialog-scrollable>
</paper-dialog>

<script type="module">
  document.getElementById('ancho-abrir').addEventListener('click', () => {
    document.getElementById('ancho-dialogo').open();
  });
</script>
```

```js check
const zona = stage.querySelector('paper-dialog-scrollable');
await settle(zona);
equal(getComputedStyle(zona.scrollTarget).paddingLeft, '40px', 'el margen');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Cabe todo | Poco contenido | Nada | — | Su contenido |
| Hay más abajo | No cabe | La línea de abajo | La clase `can-scroll` | Nada |
| A medias | Desplazar | Las dos líneas | La clase `is-scrolled` | Nada |
| Al final | Llegar abajo | Solo la de arriba | La clase `scrolled-to-bottom` | Nada |

Si es lo primero del diálogo no pone la línea de arriba, y si es lo último, tampoco la de abajo.

## Accesibilidad

- **Papel.** No tiene: es una caja. El nombre y el papel son del diálogo.
- **Teclado.** Si dentro no hay nada a lo que llegar con el tabulador, se llega a la propia zona y se desplaza con las flechas.

## Encaja con

- `paper-slider`: el globo del primero no se corta. <!-- prueba: en la zona desplazable de un diálogo, el globo del primer deslizador no se recorta -->
- `paper-expansion-panel` y `paper-accordion`: su sombra tiene sitio. <!-- prueba: en la zona desplazable de un diálogo, las sombras de los paneles tienen sitio -->

## Dependencias

- `iron-behaviors`: qué piezas no cuentan como contenido vecino.
- `iron-overlay-behavior`: si hace falta poder llegar a la zona con el teclado.
- `iron-scroll-target-behavior`: seguir el desplazamiento.
- `paper-dialog-behavior`: saber si está en un diálogo, y ser lo que este encoge.

## Diferencias con Polymer

Se ve como `@polymer/paper-dialog-scrollable` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| El mixin `--paper-dialog-scrollable` | La parte `scrollable` |
| Al cambiar el contenido había que llamar a `updateScrollState()` | Se entera solo |
| Con un `max-height` en el diálogo, se desplazaba entero | Se encoge la zona, y el título y los botones se quedan |
| No se llegaba a la zona con el teclado | Se llega, si dentro no hay otra cosa |

## Limitaciones

- Tiene que ser hijo directo del diálogo. Si hay algo en medio, dígale cuál es con `dialogElement`.
- Fuera de un diálogo no tiene alto propio: déselo con CSS.
