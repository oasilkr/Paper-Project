# Colores

Un color principal, uno que llama la atención, uno para los errores y una escala de grises. Casi todo lo demás es blanco.

## Para qué es cada uno

```html demo
<paper-card class="recibo" heading="Recibo de enero">
  <div class="card-content">
    <p class="acompana">Vence el día 15</p>
    <paper-checkbox checked>Pagar solo</paper-checkbox>
    <paper-input label="Importe" value="cien" invalid
      error-message="Escriba un número"></paper-input>
    <paper-fab icon="add" aria-label="Añadir un recibo"></paper-fab>
  </div>
</paper-card>

<style>
  .recibo .acompana {
    margin-top: 0;
    color: var(--secondary-text-color, light-dark(#737373, #bcbcbc));
  }
</style>
```

```js check
equal(getComputedStyle(stage.querySelector('paper-fab')).backgroundColor, 'rgb(255, 64, 129)', 'el llamativo');
await until(() => stage.querySelector('paper-input').invalid, 'el error');
```

- **El principal**, índigo, dice qué está elegido, marcado o con el foco. Es también el fondo de las barras.
- **El llamativo**, rosa, va en una sola cosa por pantalla: el botón flotante. Y en las insignias.
- **El de error** sale solo cuando algo no vale, y se va al arreglarlo.
- **Los grises** ordenan el texto: el principal, el que acompaña y el que no se puede usar.

Qué variable pone cada uno está en [Las variables del tema](design-tokens.md), y cómo cambiarlos, en [Los colores de su aplicación](../getting-started/theming.md).

## El contraste de los de serie

Medido sobre blanco. Hacen falta 4,5 para el texto corriente y 3 para el texto grande, los iconos y los bordes.

| Color | Dónde | Contraste |
| --- | --- | --- |
| `#212121` | Texto principal | 16,10 |
| `#3f51b5` | Color principal | 6,87 |
| `#737373` | Texto que acompaña | 4,74 |
| `#dd2c00` | Errores | 4,74 |
| `#ff4081` | Color llamativo | 3,33 |
| `#9b9b9b` | Lo que no se puede usar | 2,78 |

En oscuro, medido sobre `#303030`, el fondo de una tarjeta:

| Color | Dónde | Contraste |
| --- | --- | --- |
| `#fff` | Texto principal | 13,2 |
| `#9fa8da` | Color principal | 5,71 |
| `#bcbcbc` | Texto que acompaña | 6,95 |
| `#ff8a65` | Errores | 5,70 |
| `#ff80ab` | Color llamativo | 5,61 |
| `#8a8a8a` | Lo que no se puede usar | 3,82 |

- El rosa del tema claro no llega para un texto corriente. Las insignias lo llevan debajo de un número pequeño, como en Polymer: si le importa, oscurezca `--paper-badge-background`.
- Lo deshabilitado no tiene que llegar: así lo dicen las pautas de accesibilidad.

## Que no dependa solo del color

Quien no distingue un color tiene que enterarse igual. Los componentes ya lo hacen: un campo con error lleva su mensaje, una casilla marcada lleva su marca, una pestaña elegida lleva su raya. Haga lo mismo con lo suyo: un estado en rojo o en verde necesita además una palabra o un icono.

## Con alto contraste

Si la persona pide a su sistema alto contraste, este impone sus colores y quita las sombras. Los componentes dibujan entonces bordes y contornos donde antes había un tono. No hay que hacer nada.
