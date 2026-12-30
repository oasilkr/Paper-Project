Lo que tiene en común todo lo que se abre encima de la página: abrirse y cerrarse, la pila, el foco, Escape, los clics fuera y la capa oscura.

## Cuándo usarlo

Para hacer un componente que se abra encima de la página y que no se parezca a ninguno de los que ya hay.

| Si es | Es mejor |
| --- | --- |
| Un diálogo | `paper-dialog`, o `paper-dialog-behavior` para uno propio |
| Algo junto a un botón | `iron-dropdown` o `paper-menu-button` |
| Un panel que entra por un lado | `paper-side-sheet`, `paper-bottom-sheet` o `app-drawer` |
| Un aviso | `paper-toast` o `paper-snackbar` |
| Otra cosa | `IronOverlayBehavior` |

## Uso básico

```html demo
<paper-button id="abrir" raised>Abrir</paper-button>
<mi-panel id="panel" with-backdrop aria-label="Bienvenida">
  <p>Ya puede empezar.</p>
  <paper-button id="cerrar">Entendido</paper-button>
</mi-panel>

<script type="module">
  import { css, html } from 'lit';
  import '@peipers/paper-button';
  import { IronOverlayBehavior } from '@peipers/iron-overlay-behavior';

  class MiPanel extends IronOverlayBehavior {
    static styles = css`
      :host { position: fixed; background: #fff; padding: 16px 24px; }
    `;

    connectedCallback() {
      super.connectedCallback();
      this.setAttribute('role', 'dialog');
    }

    render() {
      return html`<slot></slot>`;
    }
  }
  customElements.define('mi-panel', MiPanel);

  const panel = document.getElementById('panel');
  const pulsar = (id, que) => {
    document.getElementById(id).addEventListener('click', que);
  };
  pulsar('abrir', () => panel.open());
  pulsar('cerrar', () => panel.close());
</script>
```

```js check
const panel = stage.querySelector('mi-panel');
equal(panel.offsetHeight, 0, 'cerrado');
const abierto = count(panel, 'iron-overlay-opened');
stage.querySelector('#abrir').click();
await until(() => abierto() === 1, 'abierto');
equal(panel.backdropElement.opened, true, 'con su capa oscura');
key(document.body, 'keydown', 'Escape');
await until(() => !panel.offsetHeight, 'Escape lo cierra');
equal(panel.canceled, true, 'y consta como cancelado');
```

Con `position: fixed` y sin decir dónde, sale centrado. El papel, el nombre y el aspecto los pone usted: la clase solo se ocupa de lo que hace.

## Ejemplos

### No dejar que se cierre

`iron-overlay-canceled` llega antes de cerrarse por Escape o por un clic fuera. Si se anula, sigue abierto.

```html demo
<paper-button id="escribir" raised>Escribir</paper-button>
<mi-hoja id="hoja" aria-label="Nota">
  <paper-input label="Nota"></paper-input>
  <paper-button id="guardar">Guardar</paper-button>
</mi-hoja>

<script type="module">
  import { css, html } from 'lit';
  import { IronOverlayBehavior } from '@peipers/iron-overlay-behavior';

  customElements.define('mi-hoja', class extends IronOverlayBehavior {
    static styles = css`
      :host {
        position: fixed;
        background: #fff;
        padding: 16px 24px;
        box-shadow: 0 8px 10px 1px rgba(0, 0, 0, 0.14);
      }
    `;

    connectedCallback() {
      super.connectedCallback();
      this.setAttribute('role', 'dialog');
    }

    render() {
      return html`<slot></slot>`;
    }
  });

  const hoja = document.getElementById('hoja');
  hoja.addEventListener('iron-overlay-canceled', (event) => {
    if (hoja.querySelector('paper-input').value) event.preventDefault();
  });
  document.getElementById('escribir').addEventListener('click', () => {
    hoja.open();
  });
  document.getElementById('guardar').addEventListener('click', () => {
    hoja.close();
  });
</script>
```

```js check
const hoja = stage.querySelector('mi-hoja');
const nota = hoja.querySelector('paper-input');
stage.querySelector('#escribir').click();
await until(() => hoja.offsetHeight > 0, 'abierta');
nota.value = 'Llamar';
key(document.body, 'keydown', 'Escape');
await wait(50);
equal(hoja.opened, true, 'con algo escrito no se cierra');
stage.querySelector('#guardar').click();
await until(() => !hoja.offsetHeight, 'con su botón, sí');
equal(hoja.closingReason.canceled, false, 'y no consta como cancelada');
nota.value = '';
```

### Saber qué hay abierto

`IronOverlayManager` lleva la pila de toda la página. Escape cierra solo la de encima.

```html demo
<paper-button id="fuera" raised>Abrir uno</paper-button>
<paper-dialog id="uno" for="fuera">
  <h2>El primero</h2>
  <p>Desde aquí se abre otro.</p>
  <div class="buttons"><paper-button id="dentro">Abrir otro</paper-button></div>
</paper-dialog>
<paper-dialog id="otro" for="dentro">
  <h2>El segundo</h2>
  <p id="cual"></p>
</paper-dialog>

<script type="module">
  import '@peipers/paper-dialog';
  import {
    IronOverlayManager,
  } from '@peipers/iron-overlay-behavior/iron-overlay-manager.js';

  const otro = document.getElementById('otro');
  otro.addEventListener('iron-overlay-opened', () => {
    const encima = IronOverlayManager.currentOverlay();
    document.getElementById('cual').textContent = `Encima está «${encima.id}».`;
  });
</script>
```

```js check
const [uno, otro] = stage.querySelectorAll('paper-dialog');
stage.querySelector('#fuera').click();
await until(() => uno.offsetHeight > 0, 'el primero');
stage.querySelector('#dentro').click();
const dice = () => stage.querySelector('#cual').textContent;
await until(() => dice() === 'Encima está «otro».', 'el segundo');
key(document.body, 'keydown', 'Escape');
await until(() => !otro.opened, 'Escape cierra el de encima');
equal(uno.opened, true, 'y el otro sigue');
key(document.body, 'keydown', 'Escape');
await until(() => !uno.offsetHeight, 'y luego el otro');
```

### El color de la capa oscura

Las variables van en el `body`, donde se pone la capa.

```html demo
<style>
  body {
    --iron-overlay-backdrop-background-color: #1a237e;
    --iron-overlay-backdrop-opacity: 0.4;
  }
</style>

<paper-button id="azul" raised>Con la capa azul</paper-button>
<paper-dialog for="azul" with-backdrop>
  <h2>Sobre azul</h2>
  <p>La capa es una para todas las que la pidan.</p>
</paper-dialog>
```

```js check
const dialogo = stage.querySelector('paper-dialog');
stage.querySelector('paper-button').click();
await until(() => dialogo.offsetHeight > 0, 'abierto');
const capa = dialogo.backdropElement;
equal(getComputedStyle(capa).backgroundColor, 'rgb(26, 35, 126)', 'azul');
await until(() => getComputedStyle(capa).opacity === '0.4', 'y más clara');
dialogo.close();
await until(() => !dialogo.offsetHeight, 'cerrado');
```

### Llegar con el tabulador a una zona que se desplaza

`syncScrollerStop` hace que el tabulador llegue a ella, para moverla con las flechas, solo si hace falta: cuando no cabe entera y dentro no hay ningún control.

```html demo
<div id="zona" class="zona">
  <p>Uno</p><p>Dos</p><p>Tres</p><p>Cuatro</p>
</div>

<style>
  .zona { height: 80px; overflow: auto; border: 1px solid #bdbdbd; }
</style>

<script type="module">
  import {
    syncScrollerStop,
  } from '@peipers/iron-overlay-behavior/iron-focusables-helper.js';

  syncScrollerStop(document.getElementById('zona'), null, { role: 'region' });
  document.getElementById('zona').setAttribute('aria-label', 'Los pasos');
</script>
```

```js check
const zona = stage.querySelector('#zona');
equal(zona.getAttribute('tabindex'), '0', 'no cabe: Tab llega');
equal(zona.getAttribute('role'), 'region', 'con su papel');
```

## Casos límite

| Si | Pasa esto |
| --- | --- |
| Se abre otra encima | Escape, el tabulador y los clics fuera son de la de encima |
| La de debajo lleva `always-on-top` | Sigue encima |
| Se abre una dentro de otra | La capa oscura va entre las dos |
| Se pulsa dentro y se suelta fuera | No cuenta como un clic fuera |
| Se quita del documento estando abierta | Sale de la pila, y la capa oscura se va |
| Hay un aviso encima de un diálogo | El diálogo conserva el foco, y el aviso se puede usar |

## Accesibilidad

- **Papel y nombre.** No pone ninguno: `role`, `aria-label` y `aria-modal` son cosa suya.
- **Foco.** Al abrir va a lo que lleve `autofocus`; si no hay nada, al propio elemento. Con `restore-focus-on-close` vuelve a donde estaba.
- **Teclado.** Escape lo cierra. Con `with-backdrop`, el tabulador da la vuelta dentro.
- **Cerrado.** Lleva `aria-hidden="true"` y no se ve.

## Encaja con

- `paper-dialog`: uno dentro de otro, con la capa oscura en medio. <!-- prueba: un diálogo con fondo dentro de otro queda delante del fondo, que vuelve al cerrarlo -->
- `paper-toast`: un aviso no le quita el foco al diálogo. <!-- prueba: con un aviso encima, el diálogo modal retiene el foco y el aviso se puede usar -->

## Dependencias

- `iron-fit-behavior`: dónde sale, y que quepa.
- `iron-behaviors`: seguir una pulsación por dentro de los shadow DOM.

## Diferencias con Polymer

Hace lo de `@polymer/iron-overlay-behavior` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Era un comportamiento que se añadía a una lista | Es una clase que se extiende |
| La capa oscura iba siempre en el `body` | Si está dentro de otra superposición, va en su mismo plano |
| `--iron-overlay-backdrop` y `--iron-overlay-backdrop-opened` (`@apply`) | `--iron-overlay-backdrop-background-color` y `--iron-overlay-backdrop-opacity` |
| Un aviso le quitaba el foco al diálogo de debajo | Con `passive`, no |

## Limitaciones

- Se coloca respecto de la ventana. Dentro de algo con `transform` sale desplazado: póngalo al final del `body`.
- Con `scroll-action="lock"` la barra de desplazamiento de la página sigue a la vista, y arrastrándola se mueve.
- La capa oscura es una para todas: no puede haber dos de distinto color.
