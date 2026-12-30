Avisa a un componente de que ha cambiado de tamaño, para que vuelva a medirse. Lo usan `iron-list`, los gráficos y todo lo que calcula su dibujo.

## Cuándo usarlo

Cuando un componente necesita saber cuánto mide.

| Si hace falta | Es mejor |
| --- | --- |
| Cambiar el aspecto según el ancho | `@container`, en CSS |
| Saber cómo es la pantalla | `iron-media-query` |
| Medir algo que no es suyo | `ResizeObserver` |

## Uso básico

`iron-resize` llega al entrar en la página y cada vez que cambia su tamaño.

```html demo
<mi-ancho id="medido" style="width: 200px"></mi-ancho>
<paper-button id="ensancha" raised>Cambiar el ancho</paper-button>

<script type="module">
  import { LitElement, css, html } from 'lit';
  import { IronResizableMixin } from '@peipers/iron-resizable-behavior';
  import '@peipers/paper-button';

  class MiAncho extends IronResizableMixin(LitElement) {
    static properties = { ancho: { state: true } };
    static styles = css`
      :host {
        display: block;
        padding: 16px;
        margin-bottom: 16px;
        background: #e8eaf6;
        color: #212121;
      }
    `;

    constructor() {
      super();
      this.addEventListener('iron-resize', () => { this.ancho = this.offsetWidth; });
    }

    render() { return html`${this.ancho} píxeles`; }
  }
  customElements.define('mi-ancho', MiAncho);

  const medido = document.getElementById('medido');
  document.getElementById('ensancha').addEventListener('click', () => {
    medido.style.width = medido.style.width === '200px' ? '150px' : '200px';
  });
</script>
```

```js check
const medido = stage.querySelector('mi-ancho');
const boton = stage.querySelector('paper-button');
const dice = () => medido.shadowRoot.textContent.trim();
await until(() => dice() === `${medido.offsetWidth} píxeles`, 'el de partida');
const antes = dice();
boton.click();
await until(() => dice() !== antes && dice() === `${medido.offsetWidth} píxeles`, 'el nuevo');
boton.click();
```

## Ejemplos

### Avisar a los de dentro

`notifyResize()` avisa a los descendientes, también a los que están dentro de un componente. Sirve cuando cambia algo que ellos no pueden notar.

```html demo
<mi-marco id="marco">
  <mi-cuenta id="cuenta"></mi-cuenta>
</mi-marco>
<paper-button id="avisa" raised>Avisar</paper-button>

<script type="module">
  import { LitElement, html } from 'lit';
  import {
    IronResizableElement, IronResizableMixin,
  } from '@peipers/iron-resizable-behavior';

  customElements.define('mi-marco', class extends IronResizableElement {
    render() { return html`<slot></slot>`; }
  });

  class MiCuenta extends IronResizableMixin(LitElement) {
    static properties = { avisos: { state: true } };
    constructor() {
      super();
      this.avisos = 0;
      this.style.display = 'block';
      this.addEventListener('iron-resize', () => { this.avisos += 1; });
    }
    render() { return html`Avisos: ${this.avisos}`; }
  }
  customElements.define('mi-cuenta', MiCuenta);

  document.getElementById('avisa').addEventListener('click', () => {
    document.getElementById('marco').notifyResize();
  });
</script>
```

```js check
const cuenta = stage.querySelector('mi-cuenta');
await until(() => cuenta.avisos > 0, 'el primero');
await wait(100);
const antes = cuenta.avisos;
stage.querySelector('paper-button').click();
equal(cuenta.avisos, antes + 1, 'uno más');
```

## Casos límite

- **Está oculto.** No llega ningún aviso. Al verse, uno.
- **Cambia la ventana.** Llega uno, aunque su tamaño sea el mismo.
- **Se anima el tamaño.** Llega uno por fotograma. Con `observesOwnResize()` que devuelva `false`, ninguno mientras dura.
- **Uno de los de dentro no lo necesita.** `resizerShouldNotify()` decide a cuáles se avisa.

## Encaja con

- `paper-dialog`: lo de dentro se mide al abrirse. <!-- prueba: dentro de un diálogo se entera al abrirse, sin tocar el diálogo -->
- `neon-animated-pages`: avisa a la página que se ve. <!-- prueba: neon-animated-pages avisa a la página elegida y no a las ocultas -->

## Diferencias con Polymer

Hace lo de `@polymer/iron-resizable-behavior` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| `Polymer.IronResizableBehavior` se añadía a una lista | `IronResizableMixin`, o la clase `IronResizableElement` |
| Solo avisaba al cambiar la ventana o al llamar a `notifyResize()` | También cuando cambia su propio tamaño |

## Limitaciones

- El elemento necesita una caja: `display: block`, `inline-block` o `flex`. Los que van en línea no se miden.
- `iron-resize` no burbujea: se escucha en el propio elemento.
