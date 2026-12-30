# Cómo está hecha

Paper son muchos paquetes pequeños que se conocen poco entre sí. Esta página cuenta cómo se reparten el trabajo y cómo consiguen encajar.

## Las capas

| Capa | Qué hace | Ejemplos |
| --- | --- | --- |
| Lo que se ve | Dibuja, y responde a la persona | `paper-button`, `paper-input`, `paper-table` |
| Lo que trabaja sin verse | Trata datos, teclas o direcciones | `iron-filter`, `iron-ajax`, `iron-a11y-keys` |
| Lo compartido | Elegir, abrir por encima, validar, medir | `iron-selector`, `iron-overlay-behavior`, `iron-behaviors` |
| Lit | Las plantillas y el redibujado | `lit` |

Cada una usa solo las de debajo. `lit` es la única dependencia de fuera.

## Un paquete

Un paquete es un módulo por etiqueta. Al importarlo, registra la suya y las que use por dentro:

```text
paper-item/
├── paper-item.js          <paper-item>
├── paper-icon-item.js     <paper-icon-item>
├── paper-item-body.js     <paper-item-body>
├── *.d.ts                 los tipos
└── custom-elements.json   lo que leen los editores
```

El módulo exporta además la clase, por si quiere partir de ella.

## Partir de uno que ya existe

Si a un componente le falta poco para ser lo que busca, herede de él. Se queda con sus atributos, su teclado y su aspecto:

```html demo
<boton-peligroso>Borrar todo</boton-peligroso>

<script type="module">
  import { PaperButton } from '@peipers/paper-button';
  import { css } from 'lit';

  class BotonPeligroso extends PaperButton {
    static styles = [
      PaperButton.styles,
      css`:host { background: #b71c1c; color: #fff; }`,
    ];

    constructor() {
      super();
      this.raised = true;
    }
  }
  customElements.define('boton-peligroso', BotonPeligroso);
</script>
```

```js check
const boton = stage.querySelector('boton-peligroso');
await until(() => boton.shadowRoot, 'definido');
await settle(boton);
equal(boton.getAttribute('role'), 'button', 'sigue siendo un botón');
equal(getComputedStyle(boton).backgroundColor, 'rgb(183, 28, 28)', 'con su color');
equal(boton.elevation, 1, 'y elevado');
```

## Por qué encajan

Una fila tiene que saber que el clic en un interruptor suyo no es para ella. No lo adivina por el nombre del interruptor: cada clase declara qué es suyo, y las demás lo respetan.

| Marca | Qué dice |
| --- | --- |
| `keepsOwnFocus` | Reparte el foco de lo que contiene |
| `keepsOwnChoices` | Lo que se elija dentro es suyo |
| `choosesForItself` | Lo que se elija en ella no cierra el menú en el que esté |
| `isPopup` | Se abre por encima: los clics y las teclas de dentro son suyos |
| `keepsOwnDrag` | Arrastrar dentro es suyo |
| `discardsChildren` | Desliza y descarta lo que contiene |

Son propiedades estáticas de la clase, y se heredan. Un componente propio con varios controles dentro puede llevarlas también:

```js
class MiPaleta extends LitElement {
  static keepsOwnChoices = true;
  static keepsOwnDrag = true;
}
```

Están explicadas en `iron-behaviors`.

## Unirse por el id

Las piezas sin dibujo trabajan sobre otra, que buscan por su `id`. No la buscan una sola vez: si llega más tarde o se cambia por otra, se vuelven a unir. Por eso da igual el orden en el que se escriban, y que un framework las ponga y las quite.

Entre ellas se encadenan: `iron-sort` puede tomar lo que deja `iron-filter`, y este, lo que trae `iron-ajax`. Ninguna cambia los datos de la anterior.

## Los campos

Son campos de formulario del navegador, con `ElementInternals`. Se envían con su `<form>`, se restablecen con él y un `<fieldset disabled>` los deshabilita. No hace falta ningún campo oculto.

## Lo que se abre

Diálogos, menús y listas comparten una pila. Escape cierra lo de encima y nada más, el foco vuelve a donde estaba y un clic fuera cuenta solo para el último. Se quedan donde están escritos: no se mueven al final de la página.
