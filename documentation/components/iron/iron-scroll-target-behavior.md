Hace que un componente siga el desplazamiento de la página, o de otra parte de ella. Lo usan `iron-list` y las cabeceras de `app-layout`.

## Cuándo usarlo

Para hacer un componente que cambia según por dónde va la página.

| Si hace falta | Es mejor |
| --- | --- |
| Cargar más al llegar al final | `iron-scroll-threshold` |
| Una cabecera que se encoge | `app-layout` |
| Que algo se quede arriba | `position: sticky`, en CSS |

## Uso básico

`_scrollHandler()` llega con cada desplazamiento. `scroll-target` es el `id` de lo que se desplaza; sin él, la página.

```html demo
<mi-avance scroll-target="lectura"></mi-avance>
<div id="lectura" tabindex="0" role="region" aria-label="Texto"
  style="height: 96px; overflow: auto">
  <p style="height: 400px; margin: 0">Desplace este texto.</p>
</div>

<script type="module">
  import { LitElement, html } from 'lit';
  import { IronScrollTargetMixin } from '@peipers/iron-scroll-target-behavior';
  import '@peipers/paper-progress';

  class MiAvance extends IronScrollTargetMixin(LitElement) {
    static properties = { parte: { state: true } };
    constructor() { super(); this.parte = 0; }

    _scrollHandler() {
      const { scrollHeight, clientHeight } = this.scrollTarget;
      this.parte = Math.round(this._scrollTop / (scrollHeight - clientHeight) * 100);
    }

    render() {
      return html`
        <paper-progress value=${this.parte} aria-label="Leído"></paper-progress>
      `;
    }
  }
  customElements.define('mi-avance', MiAvance);
</script>
```

```js check
const avance = stage.querySelector('mi-avance');
const lectura = stage.querySelector('#lectura');
lectura.scrollTop = 1000;
await until(() => avance.parte === 100, 'al final');
lectura.scrollTop = 0;
await until(() => avance.parte === 0, 'y al principio');
```

## Ejemplos

### Volver al principio

`scroll()` lleva el destino a una posición, sea la página u otra parte.

```html demo
<mi-subir scroll-target="articulo"></mi-subir>
<div id="articulo" tabindex="0" role="region" aria-label="Artículo"
  style="height: 96px; overflow: auto">
  <p style="height: 400px; margin: 0">Desplace este artículo.</p>
</div>

<script type="module">
  import { LitElement, html } from 'lit';
  import { IronScrollTargetMixin } from '@peipers/iron-scroll-target-behavior';
  import '@peipers/paper-button';

  class MiSubir extends IronScrollTargetMixin(LitElement) {
    static properties = { arriba: { state: true } };
    constructor() { super(); this.arriba = true; }

    _scrollHandler() { this.arriba = this._scrollTop === 0; }

    render() {
      return html`<paper-button raised ?disabled=${this.arriba}
        @click=${() => this.scroll({ top: 0 })}>Al principio</paper-button>`;
    }
  }
  customElements.define('mi-subir', MiSubir);
</script>
```

```js check
const subir = stage.querySelector('mi-subir');
const boton = subir.shadowRoot.querySelector('paper-button');
const articulo = stage.querySelector('#articulo');
articulo.scrollTop = 200;
await until(() => !boton.disabled, 'ya se puede');
boton.click();
await until(() => articulo.scrollTop === 0 && boton.disabled, 'arriba');
```

## Casos límite

- **El destino llega después, o se cambia por otro.** Se da cuenta.
- **No hay destino con ese `id`.** `scrollTarget` es `null` y las medidas, 0.
- **Está fuera de la página.** No escucha.
- **Hay que dejar de escuchar un rato.** `toggleScrollListener(false)`.

## Accesibilidad

Una parte que se desplaza tiene que poder recibir el foco: `tabindex="0"`, con `role="region"` y un `aria-label`.

## Dependencias

- `iron-behaviors`: encontrar el destino por su `id`.

## Diferencias con Polymer

Hace lo de `@polymer/iron-scroll-target-behavior` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| `Polymer.IronScrollTargetBehavior` se añadía a una lista | `IronScrollTargetMixin(LitElement)` |
| El destino tenía que estar antes que el elemento | Puede llegar después |

## Limitaciones

- `_scrollHandler()` puede llegar muchas veces por segundo: haga poco en él, o espere al siguiente fotograma.
- Sigue un solo destino.
