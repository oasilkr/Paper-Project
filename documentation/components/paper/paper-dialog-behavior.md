Lo que hace diálogo a un diálogo, y su aspecto: la clase y los estilos de `paper-dialog`, para hacer otro.

## Cuándo usarlo

Para un diálogo con contenido propio que se repite: confirmar un borrado, elegir una cuenta. Si es para una sola vez, `paper-dialog` ya hace lo mismo y se escribe en la página.

| Si es | Es mejor |
| --- | --- |
| Un diálogo cualquiera | `paper-dialog` |
| Algo que sale de un lado | `paper-side-sheet` o `paper-bottom-sheet` |
| Un panel junto a un botón | `iron-dropdown` o `paper-menu` |
| Un aviso que se va solo | `paper-toast` o `paper-snackbar` |

## Uso básico

```html demo
<paper-button id="pedir" raised>Vaciar la papelera</paper-button>
<mi-confirmacion id="vaciar" modal></mi-confirmacion>

<script type="module">
  import { html } from 'lit';
  import '@peipers/paper-button';
  import {
    PaperDialogBehavior,
  } from '@peipers/paper-dialog-behavior/paper-dialog-behavior.js';
  import {
    paperDialogSharedStyles,
  } from '@peipers/paper-dialog-behavior/paper-dialog-shared-styles.js';

  class MiConfirmacion extends PaperDialogBehavior {
    static styles = paperDialogSharedStyles;

    connectedCallback() {
      super.connectedCallback();
      this.innerHTML ||= `
        <h2>¿Vaciar la papelera?</h2>
        <p>Los 12 archivos se borran del todo.</p>
        <div class="buttons">
          <paper-button dialog-dismiss autofocus>Cancelar</paper-button>
          <paper-button dialog-confirm>Vaciar</paper-button>
        </div>`;
    }

    render() {
      return html`<slot></slot>`;
    }
  }
  customElements.define('mi-confirmacion', MiConfirmacion);

  document.getElementById('pedir').addEventListener('click', () => {
    document.getElementById('vaciar').open();
  });
</script>
```

```js check
const dialogo = stage.querySelector('mi-confirmacion');
stage.querySelector('#pedir').click();
await until(() => dialogo.opened && dialogo.offsetWidth > 0, 'abierto');
equal(dialogo.getAttribute('role'), 'dialog', 'el papel');
const titulo = dialogo.querySelector('h2');
equal(dialogo.getAttribute('aria-labelledby'), titulo.id, 'el nombre, su título');
dialogo.querySelector('[dialog-confirm]').click();
await until(() => !dialogo.opened, 'cerrado');
equal(dialogo.closingReason.confirmed, true, 'y dice con cuál');
```

El título, el texto y los botones son hijos del diálogo, no parte de su shadow DOM. Los estilos los buscan ahí.

## Ejemplos

### Saber qué se contestó

Al cerrarse, `iron-overlay-closed` lleva en `detail` el motivo: `confirmed` es `true` con `dialog-confirm` y `false` con `dialog-dismiss`.

```html demo
<paper-button id="preguntar" raised>Preguntar</paper-button>
<paper-dialog id="pregunta" for="preguntar">
  <h2>¿Avisar por correo?</h2>
  <div class="buttons">
    <paper-button dialog-dismiss>No</paper-button>
    <paper-button dialog-confirm autofocus>Sí</paper-button>
  </div>
</paper-dialog>
<paper-toast id="respuesta"></paper-toast>

<script type="module">
  const pregunta = document.getElementById('pregunta');
  pregunta.addEventListener('iron-overlay-closed', ({ detail }) => {
    const dicho = { true: 'Sí', false: 'No' }[detail.confirmed] ?? 'Sin contestar';
    document.getElementById('respuesta').show(dicho);
  });
</script>
```

```js check
const pregunta = stage.querySelector('paper-dialog');
const respuesta = stage.querySelector('paper-toast');
const contesta = async (boton, dicho) => {
  stage.querySelector('#preguntar').click();
  await until(() => pregunta.opened && pregunta.offsetWidth > 0, 'abierto');
  pregunta.querySelector(boton).click();
  await until(() => respuesta.opened && respuesta.text === dicho, dicho);
};
await contesta('[dialog-confirm]', 'Sí');
await contesta('[dialog-dismiss]', 'No');
respuesta.close();
```

### Otros colores

Las tres variables valen para todo lo que use estos estilos, `paper-dialog` incluido.

```html demo
<paper-button id="noche" raised>Abrir</paper-button>
<paper-dialog class="noche" for="noche">
  <h2>Modo de lectura</h2>
  <p>El texto se ve sobre un fondo oscuro.</p>
  <div class="buttons"><paper-button dialog-confirm>Entendido</paper-button></div>
</paper-dialog>

<style>
  .noche {
    --paper-dialog-background-color: #263238;
    --paper-dialog-color: #fff;
    --paper-dialog-button-color: #80cbc4;
  }
</style>
```

```js check
const noche = stage.querySelector('paper-dialog');
stage.querySelector('paper-button').click();
await until(() => noche.opened && noche.offsetWidth > 0, 'abierto');
equal(getComputedStyle(noche).backgroundColor, 'rgb(38, 50, 56)', 'el fondo');
noche.close();
await until(() => !noche.offsetWidth, 'cerrado');
```

## Casos límite

- **Sin encabezado.** No tiene nombre. Póngale `aria-label`.
- **Un botón deshabilitado.** Aunque lleve `dialog-confirm`, no lo cierra.
- **Un diálogo dentro de otro.** Cada botón y cada Escape cierran solo el suyo.
- **Contenido que cambia de tamaño.** Se vuelve a colocar en el centro.
- **`modal` puesto y quitado.** Devuelve `with-backdrop` y los demás a como estaban.

## Accesibilidad

- **Papel.** `dialog`, salvo que lleve otro: para una advertencia, `role="alertdialog"`.
- **Nombre.** El primer encabezado que sea hijo suyo, mejor un `h2`. Si la página pone `aria-label` o `aria-labelledby`, manda la página.
- **Foco.** Al abrir va a lo que tenga `autofocus` o, si no lo hay, al diálogo.
- **Teclado.** Escape lo cierra, salvo con `modal`. Ponga entonces siempre un botón para salir.
- **Modal.** Lleva `aria-modal="true"`: lo de detrás no se lee.

## Dependencias

- `iron-behaviors`: qué piezas no cuentan como contenido, como un rótulo o una insignia.
- `iron-overlay-behavior`: abrirse encima, el fondo, el foco y Escape.
- `paper-styles`: las letras del título y del texto.

## Diferencias con Polymer

Hace lo de `@polymer/paper-dialog-behavior` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Un objeto de la lista `behaviors` | Una clase que se extiende |
| `<style include="paper-dialog-shared-styles">` | `paperDialogSharedStyles`, en `styles` |
| Sin nombre, hasta ponerle `aria-labelledby` | Lo toma de su encabezado o del título de un `paper-toolbar` |
| Si cambiaba de tamaño había que avisar con `iron-resize` | Se vuelve a colocar solo |
| Cambiaba el relleno de los botones, las casillas y las listas de dentro | Conservan el suyo y se alinean con el título |

## Limitaciones

- Hace falta Lit, y un `render()` con su `<slot>`.
- No trae animaciones: las de `paper-dialog` son suyas.
- El contenido largo no se desplaza solo. Va en un `paper-dialog-scrollable`.
