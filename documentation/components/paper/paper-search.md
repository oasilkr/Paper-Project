Una barra para buscar, con sugerencias debajo mientras se escribe. En una pantalla estrecha, al entrar en ella ocupa toda la ventana.

## Demostración

```html playground placeholder no-scrim disabled --paper-search-height --paper-search-background-color --paper-search-scrim-background --paper-search-divider-color --paper-autocomplete-active-background --paper-input-container-input-color
<paper-search placeholder="Buscar en el correo">
  <paper-item>Factura de enero</paper-item>
  <paper-item>Factura de febrero</paper-item>
  <paper-item>Reunión del lunes</paper-item>
  <paper-item>Fotos del viaje</paper-item>
</paper-search>
```

## Cuándo usarlo

Para buscar en toda la aplicación o en una sección entera.

| Si hace falta | Es mejor |
| --- | --- |
| Un campo de formulario con sugerencias | `paper-autocomplete` |
| Filtrar una lista que ya está a la vista | `iron-filter` con un `paper-input` |
| Un país | `paper-country-picker` |

Es un `paper-autocomplete` con otra presentación. Sus opciones, sus datos de un servidor y su teclado son los mismos.

## Uso básico

```html demo
<paper-search placeholder="Buscar recetas">
  <paper-item>Arroz con leche</paper-item>
  <paper-item>Flan de coco</paper-item>
  <paper-item>Sopa de mariscos</paper-item>
</paper-search>

<script type="module">
  import '@peipers/paper-search';
  import '@peipers/paper-item';
</script>
```

```js check
const buscador = stage.querySelector('paper-search');
type(buscador, 'coco');
await until(() => buscador.opened, 'la lista');
equal(buscador.visibleOptions.map((one) => one.textContent).join(), 'Flan de coco', 'filtra');
stage.querySelector('[data-search-clear]').click();
await until(() => buscador.value === '', 'el botón de borrar');
input(buscador).blur();
buscador.close();
```

## Ejemplos

### Con un menú y otras acciones

`slot="prefix"` cambia la lupa por lo que se ponga. `slot="suffix"` va detrás del botón de borrar.

```html demo
<paper-search placeholder="Buscar fotos" fullscreen-below="0">
  <paper-icon-button slot="prefix" icon="menu" aria-label="Menú"></paper-icon-button>
  <paper-icon-button slot="suffix" icon="settings" aria-label="Ajustes">
  </paper-icon-button>
  <paper-item>Playa</paper-item>
  <paper-item>Montaña</paper-item>
</paper-search>
```

```js check
equal(stage.querySelector('[data-search-lead]'), null, 'sin lupa');
```

### Llevar a los resultados

`change` avisa al elegir una sugerencia y al confirmar lo escrito.

```html demo
<paper-search id="buscador" placeholder="Buscar libros" fullscreen-below="0">
  <paper-item>Ficciones</paper-item>
  <paper-item>Pedro Páramo</paper-item>
  <paper-item>Rayuela</paper-item>
</paper-search>
<p>Resultados de: <output id="busqueda">nada</output></p>

<script type="module">
  const buscador = document.getElementById('buscador');
  buscador.addEventListener('change', () => {
    document.getElementById('busqueda').textContent = buscador.value || 'nada';
  });
</script>
```

```js check
const buscador = stage.querySelector('paper-search');
type(buscador, 'rayu');
await until(() => buscador.opened, 'la lista');
key(input(buscador), 'keydown', 'ArrowDown');
key(input(buscador), 'keydown', 'Enter');
await until(() => stage.querySelector('output').textContent === 'Rayuela', 'el resultado');
equal(stage.querySelector('[data-search-clear]').hidden, false, 'se puede borrar');
input(buscador).blur();
```

### A pantalla completa

En una ventana de menos de 600 px, la lupa pasa a ser un botón de volver y la búsqueda tapa la página. `fullscreen-below` cambia esa medida, y con 0 no ocurre nunca.

```html demo
<paper-search placeholder="Buscar viajes" back-label="Volver a los viajes">
  <paper-item>Cartago</paper-item>
  <paper-item>Limón</paper-item>
</paper-search>
```

```js check
const buscador = stage.querySelector('paper-search');
buscador.fullscreenBelow = 5000;
input(buscador).focus();
await until(() => buscador.hasAttribute('fullscreen-active'), 'tapa la página');
const volver = stage.querySelector('[data-search-lead]');
equal(volver.getAttribute('aria-label'), 'Volver a los viajes', 'el botón');
key(volver, 'keydown', 'Enter');
await until(() => !buscador.hasAttribute('fullscreen-active'), 'vuelve');
buscador.fullscreenBelow = 600;
```

## Anatomía

```html anatomy
<paper-search value="factura" no-animations fullscreen-below="0" style="width: 250px">
  <paper-item>Factura de enero</paper-item>
  <paper-item>Factura de mayo</paper-item>
</paper-search>
```

```js anatomy
// Con sitio debajo, para que la lista no salga encima.
frameElement?.style.setProperty('height', '400px');
const buscador = document.querySelector('paper-search');
buscador.open();
const lista = buscador.shadowRoot.querySelector('.popup');
while (!lista.offsetHeight) await new Promise(requestAnimationFrame);
```

1. **Lo de delante** (`[data-search-lead]`, izquierda): una lupa, o lo que lleve `slot="prefix"`.
2. **Barra** (`::part(field)`, arriba): de 56 px de alto, con lo que se escribe.
3. **Borrar** (`[data-search-clear]`, derecha): sale cuando hay algo escrito.
4. **Sugerencia** (`paper-item`, izquierda): una de las opciones.
5. **Lista** (`.popup`, abajo): unida a la barra, con una línea fina entre las dos.

Con la lista abierta, una capa transparente cubre el resto de la página: es la parte `scrim`.

## Estructura interna

```html structure
<!-- con la lista abierta, salvo con no-scrim -->
<div id="scrim" part="scrim"></div>
<paper-input class="field" part="field" exportparts="input, label, error, outline">
  <slot name="prefix" slot="prefix"></slot>
  <slot name="suffix" slot="suffix"></slot>
</paper-input>
<iron-dropdown class="surface">
  <div class="popup" slot="dropdown-content">
    <paper-listbox class="list" aria-label="…">
      <slot></slot>
    </paper-listbox>
    <div class="loading"><slot name="loading"></slot></div>
    <div class="empty" role="status"><slot name="empty"></slot></div>
  </div>
</iron-dropdown>
<slot name="helpers"></slot>
```

La lupa y el botón de borrar los añade como hijos suyos, con `data-search-lead` y `data-search-clear`.

## Estilos internos

<!-- css .popup -->

## Personalización

```html demo
<style>
  .clara {
    --paper-search-background-color: #e8f5e9;
    --paper-search-height: 48px;
    --paper-search-scrim-background: rgba(0, 0, 0, 0.2);
  }
</style>

<paper-search class="clara" placeholder="Buscar plantas" fullscreen-below="0">
  <paper-item>Albahaca</paper-item>
  <paper-item>Romero</paper-item>
</paper-search>
```

```js check
const buscador = stage.querySelector('paper-search');
await settle(buscador);
const barra = buscador.shadowRoot.querySelector('.field');
equal(barra.offsetHeight, 48, 'el alto');
equal(getComputedStyle(barra).backgroundColor, 'rgb(232, 245, 233)', 'el fondo');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| En reposo | Nada | La barra, con su ayuda | `value`, vacío | El nombre del campo |
| Con texto | Escribir, elegir o `value` | El botón de borrar | `value`; `input`, `change` | Lo escrito |
| Con sugerencias | Entrar, escribir o las flechas | La lista, unida a la barra | `opened`; `opened-changed` | `aria-expanded="true"` |
| A pantalla completa | Entrar, en una ventana estrecha | Tapa la página, con un botón de volver | `search-back` al volver | El botón, con `back-label` |

## Accesibilidad

- **Nombre.** Es el texto de `placeholder`. Con `aria-label` se le da otro.
- **Botones.** Se llaman «Borrar» y «Volver». `clear-label` y `back-label` los cambian.
- **Foco.** Al borrar, vuelve al campo. Volver lo suelta.

| Tecla | Qué hace |
| --- | --- |
| Flechas arriba y abajo | Abren la lista y van de una sugerencia a otra |
| Intro | Elige la marcada; si no hay, envía el formulario |
| Escape | Cierra la lista; después borra lo escrito |
| Tabulador | Pasa a volver, a borrar y a lo que lleven los lados |

## Encaja con

- `paper-dialog`: Escape cierra primero las sugerencias. <!-- prueba: paper-search en un diálogo: Escape cierra primero las sugerencias y luego el diálogo -->
- `paper-icon-button`: delante o detrás, a media altura. <!-- prueba: el texto y los iconos quedan a media altura de la barra, también con otra altura y con botones -->
- `paper-card`: sus esquinas son las mismas. <!-- prueba: la barra y su lista tienen las esquinas de paper-card, y la lista deja lo mismo arriba que abajo -->

## Dependencias

- `iron-icon`: dibujar la lupa.
- `iron-icons`: la forma de definir sus tres iconos.
- `paper-autocomplete`: escribir, filtrar, elegir y la lista.
- `paper-icon-button`: el botón de borrar.
- `paper-styles`: el borde con los colores forzados del sistema.

## Limitaciones

- Con un `slot="prefix"` propio no sale el botón de volver a pantalla completa. Se vuelve con Escape o al soltar el foco.
- No busca: avisa de lo escrito, y los resultados los pone la página.
