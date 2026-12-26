Textos en varios idiomas para un componente, con plurales, números y fechas como se escriben en cada uno.

## Cuándo usarlo

Cuando un componente propio se tiene que leer en más de un idioma.

| Si | Es mejor |
| --- | --- |
| Son los textos de los componentes de Paper | Sus atributos, como `label`; las fechas y las cifras siguen al `lang` de la página |
| Solo hay que dar formato a un número o a una fecha | `Intl`, del navegador |
| La aplicación ya tiene su biblioteca de idiomas | Esa |

## Uso básico

El componente tiene los textos en `resources` y los pide con `localize()`. Al cambiar `language` se dibuja otra vez.

```html demo
<paper-tabs id="idiomas" attr-for-selected="value" selected="es">
  <paper-tab value="es">Español</paper-tab>
  <paper-tab value="en">Inglés</paper-tab>
</paper-tabs>
<mi-saludo id="saludo" language="es"></mi-saludo>

<script type="module">
  import { LitElement, html } from 'lit';
  import { AppLocalizeMixin } from '@peipers/app-localize-behavior';
  import '@peipers/paper-tabs';

  class MiSaludo extends AppLocalizeMixin(LitElement) {
    constructor() {
      super();
      this.resources = {
        es: { hola: 'Hola, {nombre}' },
        en: { hola: 'Hello, {nombre}' },
      };
    }
    render() { return html`<p>${this.localize('hola', 'nombre', 'Ana')}</p>`; }
  }
  customElements.define('mi-saludo', MiSaludo);

  document.getElementById('idiomas').addEventListener('selected-changed', (event) => {
    document.getElementById('saludo').language = event.detail.value;
  });
</script>
```

```js check
const saludo = stage.querySelector('mi-saludo');
const dice = () => saludo.shadowRoot.textContent.trim();
await until(() => dice() === 'Hola, Ana', 'en español');
stage.querySelectorAll('paper-tab')[1].click();
await until(() => dice() === 'Hello, Ana', 'en inglés');
```

## Entrada y salida

Los mensajes siguen la sintaxis ICU, la que usan casi todas las herramientas de traducción:

| Se escribe | Da |
| --- | --- |
| `{nombre}` | El valor |
| `{total, number}`, `{parte, number, percent}` | `1234,5`, `45 %` |
| `{dia, date, long}`, `{hora, time, short}` | `4 de marzo de 2026`, `9:30` |
| `{n, plural, =0 {nada} one {# caja} other {# cajas}}` | `3 cajas` |
| `{n, selectordinal, …}` | Lo mismo, para «primero» o «segundo» |
| `{tipo, select, casa {a casa} other {a la oficina}}` | Uno u otro |

`formats` añade formatos con nombre, con las opciones de `Intl`: `{ number: { euros: { style: 'currency', currency: 'EUR' } } }` sirve para `{total, number, euros}`.

## Ejemplos

### Uno o varios

```html demo
<mi-cesta id="cesta" language="es"></mi-cesta>
<paper-button id="mas-cajas" raised>Añadir una caja</paper-button>

<script type="module">
  import { LitElement, html } from 'lit';
  import { AppLocalizeMixin } from '@peipers/app-localize-behavior';
  import '@peipers/paper-button';

  const cajas = '{n, plural, =0 {Vacía} one {Una caja} other {# cajas}}';

  class MiCesta extends AppLocalizeMixin(LitElement) {
    static properties = { cajas: { type: Number } };
    constructor() {
      super();
      this.cajas = 0;
      this.resources = { es: { cajas } };
    }
    render() { return html`<p>${this.localize('cajas', 'n', this.cajas)}</p>`; }
  }
  customElements.define('mi-cesta', MiCesta);

  document.getElementById('mas-cajas').addEventListener('click', () => {
    document.getElementById('cesta').cajas += 1;
  });
</script>
```

```js check
const cesta = stage.querySelector('mi-cesta');
const boton = stage.querySelector('paper-button');
const dice = () => cesta.shadowRoot.textContent.trim();
await until(() => dice() === 'Vacía', 'ninguna');
boton.click();
await until(() => dice() === 'Una caja', 'una');
boton.click();
await until(() => dice() === '2 cajas', 'dos');
cesta.cajas = 0;
```

### Los textos, en un archivo

Cada archivo se pide una vez, aunque lo usen varios componentes. Un segundo argumento dice de qué idioma es, si solo trae uno; con `true` en el tercero se suma a lo que había.

```html demo
<mi-portada language="fr"></mi-portada>

<script type="module">
  import { LitElement, html } from 'lit';
  import { AppLocalizeMixin } from '@peipers/app-localize-behavior';

  class MiPortada extends AppLocalizeMixin(LitElement) {
    connectedCallback() {
      super.connectedCallback();
      this.loadResources('saludos.json');
    }
    render() { return html`<p>${this.localize('bienvenida', 'nombre', 'Ana')}</p>`; }
  }
  customElements.define('mi-portada', MiPortada);
</script>
```

```js check
const portada = stage.querySelector('mi-portada');
await until(() => portada.shadowRoot.textContent.trim() === 'Bienvenue, Ana', 'del archivo');
```

## Casos límite

- **Falta el texto.** Da uno vacío; con `use-key-if-missing`, la clave.
- **Falta una variable.** Se queda a la vista: `Hola, {nombre}`.
- **Una llave que no es una variable.** Va entre apóstrofos: `'{'`.
- **Se cambia `resources` por dentro.** No se entera: ponga un objeto nuevo.

## Errores

Un mensaje mal escrito se enseña tal cual y avisa en la consola. Si un archivo no carga, sale `app-localize-resources-error`, y se puede volver a pedir. `MessageFormat`, usado suelto, lanza `SyntaxError`.

## Accesibilidad

`language` no cambia el atributo `lang`. Póngalo en el componente, o en `<html>`, para que el lector de pantalla pronuncie en ese idioma.

## Diferencias con Polymer

Hace lo de `@polymer/app-localize-behavior` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| `Polymer.AppLocalizeBehavior` se añadía a una lista | `AppLocalizeMixin(LitElement)` |
| Los mensajes los leía `intl-messageformat`, otra biblioteca | Los lee `MessageFormat`, en el mismo paquete, con el `Intl` del navegador |

## Limitaciones

- Cada componente tiene sus textos y su idioma: para cambiarlos todos, déselo a cada uno.
- Los mensajes dan texto, no HTML.
