# Plantilla de una página

Cada paquete tiene una página con las secciones que le tocan según su clase. El generador las pone en orden y no escribe nada si falta una.

## Las secciones

<!-- plantilla -->

La página empieza con un párrafo que dice qué es, sin título. El nombre, la versión y los demás datos los pone el generador.

## Cómo se escribe

- Una idea por frase, y a quien lee se le trata de usted.
- Nada que el componente no haga. Lo que no hace va en «Limitaciones».
- Solo títulos `##`, los de las secciones, y `###`, los apartados.
- Ejemplos con nombres reales, cortos, y cada uno con una sola cosa que explicar.
- Solo piezas de Paper: si hace falta una lista, es un `paper-listbox`.
- Las líneas de código, de 90 letras como mucho.

## Los bloques

### Un ejemplo

Lo que se lee es lo que corre en la página. Las importaciones de las demás piezas las añade el generador, y lo dice debajo.

````text
```html demo
<paper-button raised>Guardar</paper-button>
```
````

### Su comprobación

Va justo detrás del ejemplo y no se ve en la página. `stage` es el ejemplo en marcha.

````text
```js check
const boton = stage.querySelector('paper-button');
const clics = count(boton, 'click');
boton.click();
equal(clics(), 1, 'un clic');
```
````

| Ayuda | Qué hace |
| --- | --- |
| `equal(uno, otro, 'qué')` | Falla si no son iguales |
| `await until(() => …, 'qué')` | Espera a que se cumpla |
| `await settle(elemento)` | Espera a que se actualice |
| `await wait(ms)` | Espera un tiempo |
| `count(elemento, 'evento')` | Cuenta las veces que se emite |
| `key(elemento, 'keydown', 'Enter')` | Pulsa una tecla |
| `type(campo, 'texto')` | Escribe en un campo |
| `input(campo)` | El `<input>` de dentro de un campo |

### La demostración con controles

Detrás de `playground` van los controles. El generador sabe de qué tipo es cada uno. Tienen que dejar cambiar todo lo que se nota: los estados, la forma, las medidas y los colores principales, también el de la onda y el del texto. No hace falta repetir la API entera.

Con más de siete, van debajo del ejemplo y en columnas.

````text
```html playground raised type=button|submit texto --paper-button-ink-color
<paper-button raised>Guardar</paper-button>
```
````

| Se escribe | Sale |
| --- | --- |
| `raised` | Un interruptor, o un campo si el atributo no es booleano |
| `type=button\|submit` | Una lista con esas opciones, y la de serie ya elegida |
| `texto` | Un campo con el texto de dentro |
| `--variable` | Un color, o un campo si es una medida. Puede ser de otra pieza que esté en el ejemplo |

### La anatomía

El primer bloque es el componente; el segundo, si hace falta, lo prepara. Detrás va una lista numerada: el nombre de la parte, dónde está y de qué lado sale su número.

````text
```html anatomy
<paper-button raised>Guardar</paper-button>
```

1. **Superficie** (`:host`, arriba): el fondo y la sombra.
````

### La estructura y los estilos

La estructura se escribe y la prueba la compara con la de verdad. Los estilos no se escriben: se dice de qué selector, y el generador los saca del código.

````text
```html structure
<paper-ripple></paper-ripple>
<slot></slot>
```

<!-- css :host([raised]) -->
````

### Encaja con

Cada punto cita la prueba que lo demuestra, con su nombre exacto. Si no existe, la página no sale. Basta con contarlo en una de las dos páginas: la otra lo enlaza sola.

````text
- `paper-dialog`: lo cierra. <!-- prueba: nombre de la prueba -->
````

## Los paquetes sin etiqueta

Los que solo exportan clases, funciones o estilos, como `paper-styles`, no llevan demostración, anatomía ni estados. Su API sale del comentario que va justo antes de cada `export`, y no falta ninguno. De una clase que extiende otra del mismo paquete solo se cuenta lo que añade.

En sus ejemplos se define un elemento propio, con un nombre que empiece por `mi-`.

````text
```html demo
<mi-boton>Guardar</mi-boton>

<script type="module">
  import { PaperButtonBehavior } from '@peipers/paper-behaviors/paper-button-behavior.js';

  class MiBoton extends PaperButtonBehavior { … }
  customElements.define('mi-boton', MiBoton);
</script>
```
````

## Lo que se pide a cada sección

- «Uso básico» se puede copiar entero: lleva su importación.
- Cada apartado de «Ejemplos» lleva un ejemplo en marcha.
- «Dependencias» dice para qué sirve cada una, y no falta ninguna.
- «Anatomía» numera solo partes que existen.
- «Encaja con» no afirma nada sin prueba.
- La API no tiene nada sin describir.
