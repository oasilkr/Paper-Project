Una fila de puntos, uno por página. Dice en cuál se está y lleva a otra al pulsar.

## Demostración

```html playground count vertical --paper-page-indicator-size --paper-page-indicator-spacing --paper-page-indicator-color --paper-page-indicator-inactive-color
<paper-page-indicator count="4" aria-label="Fotos"></paper-page-indicator>
```

## Cuándo usarlo

Para unas pocas páginas que se pasan en orden: las fotos de un anuncio, una bienvenida.

| Si hace falta | Es mejor |
| --- | --- |
| Que cada página tenga nombre | `paper-tabs` |
| Pasar páginas de una tabla o de una búsqueda | `paper-paginator` |
| Fotos que se arrastran | `paper-carousel` |

Con más de diez páginas los puntos ya no dicen nada.

## Uso básico

`for` es el `id` de las páginas: hay tantos puntos como páginas, y no hace falta script.

```html demo
<iron-pages id="fotos" selected="0">
  <p>La playa</p>
  <p>El puerto</p>
  <p>El faro</p>
</iron-pages>
<paper-page-indicator for="fotos" aria-label="Fotos"></paper-page-indicator>

<script type="module">
  import '@peipers/paper-page-indicator';
  import '@peipers/iron-pages';
</script>
```

```js check
const puntos = stage.querySelector('paper-page-indicator');
await until(() => puntos.pageCount === 3, 'tres puntos');
await settle(puntos);
puntos.shadowRoot.querySelectorAll('[part~=dot]')[2].click();
await until(() => stage.querySelector('iron-pages').selectedItem.textContent === 'El faro', 'la tercera');
```

## Ejemplos

### Con la rueda del ratón

Con `wheel`, cada gesto de la rueda sobre las páginas pasa una. En los extremos se sigue moviendo la página entera; con `wheel-trap`, no.

```html demo
<style>
  .consejos { display: flex; align-items: center; gap: 16px; }
  .consejos iron-pages { flex: 1; padding: 24px; background: #e8eaf6; color: #212121; }
</style>

<div class="consejos">
  <iron-pages id="consejos" selected="0">
    <div>Guarde a menudo</div>
    <div>Ponga nombres claros</div>
    <div>Descanse la vista</div>
  </iron-pages>
  <paper-page-indicator for="consejos" vertical wheel aria-label="Consejos">
  </paper-page-indicator>
</div>
```

```js check
const puntos = stage.querySelector('paper-page-indicator');
await until(() => puntos.pageCount === 3, 'tres');
const giro = new WheelEvent('wheel', { deltaY: 100, bubbles: true, cancelable: true });
stage.querySelector('iron-pages').dispatchEvent(giro);
await until(() => puntos.selectedIndex === 1, 'la segunda');
```

### Sin páginas

Con `count`, la página decide qué hacer al cambiar.

```html demo
<paper-page-indicator id="pasos" count="3" aria-label="Pasos"></paper-page-indicator>
<p id="paso">Paso 1</p>

<script type="module">
  const pasos = document.getElementById('pasos');
  pasos.addEventListener('change', () => {
    document.getElementById('paso').textContent = `Paso ${pasos.selected + 1}`;
  });
</script>
```

```js check
stage.querySelector('paper-page-indicator').go(1);
equal(stage.querySelector('p').textContent, 'Paso 2', 'avisa');
```

## Anatomía

```html anatomy x3
<paper-page-indicator count="3" selected="1" aria-label="Fotos"></paper-page-indicator>
```

1. **Punto** (`::part(dot)`, izquierda): de 6 px, en un botón de 12.
2. **Elegido** (`::part(selected)`, arriba): con el color entero; los demás, al 35 %.

## Estructura interna

Hay un botón por página. Con cuatro:

```html structure
<button part="dot selected" role="tab" aria-selected="true"></button>
<button part="dot" role="tab" aria-selected="false"></button>
<button part="dot" role="tab" aria-selected="false"></button>
<button part="dot" role="tab" aria-selected="false"></button>
```

## Estilos internos

El punto se pinta dentro de su botón:

<!-- css button::before -->

## Personalización

```html demo
<style>
  .grandes {
    --paper-page-indicator-size: 12px;
    --paper-page-indicator-spacing: 24px;
    --paper-page-indicator-color: #c2185b;
  }
</style>

<paper-page-indicator class="grandes" count="4" aria-label="Láminas">
</paper-page-indicator>
```

```js check
equal(stage.querySelector('paper-page-indicator').offsetWidth, 96, 'cuatro de 24 px');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Reposo | Nada | Un punto más fuerte | `selectedIndex` | «Página 2 de 4», elegida |
| Con el puntero | Pasar por un punto | Crece un poco | — | Nada |
| Con el foco | El teclado | Un contorno | — | Su nombre |
| Sin páginas | `count` en 0, o unas páginas vacías | No se ve | `pageCount` es 0 | Nada |

## Accesibilidad

- **Papel.** Es un `tablist` y cada punto un `tab`, unido a su página.
- **Nombre.** Póngale `aria-label`. El de cada punto sale de `label`: cámbielo si la página no está en español.
- **Tamaño.** Cada botón mide 12 px. Donde se use con el dedo, agrande `--paper-page-indicator-spacing`.

| Tecla | Qué hace |
| --- | --- |
| Tabulador | Llega al punto elegido |
| Flechas | Pasan a la página siguiente o a la anterior |
| Inicio y Fin | Van a la primera y a la última |

## Encaja con

- `iron-pages` y `paper-item`: mueve las páginas y, en una fila, no la elige. <!-- prueba: paper-page-indicator: en una fila, sus puntos y flechas no tocan la lista; con for mueve unas iron-pages -->
- `paper-tabs` y `paper-card-stack`: sobre las mismas páginas, cada uno mueve lo suyo. <!-- prueba: paper-card-stack dentro de unas páginas con pestañas y puntos: cada uno mueve lo suyo -->
- `paper-dialog`: pulsar un punto no lo cierra. <!-- prueba: paper-card-stack en un diálogo: los puntos no lo cierran; en la última la rueda es del diálogo; Escape lo cierra -->
- Unas páginas que llegan después, o se cambian por otras con el mismo `id`: las encuentra. <!-- prueba: el destino puede llegar después, y cambiarse por otro: paper-page-indicator, for -->

## Dependencias

- `iron-behaviors`: pasar una página por cada gesto de la rueda.

## Limitaciones

- No desliza las páginas: solo elige otra. La animación es de quien las contiene.
- Los puntos no se agrupan: con muchas páginas se sale del ancho.
