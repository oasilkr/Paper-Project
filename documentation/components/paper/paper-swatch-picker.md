Un botón que abre un panel con los colores: en cuadrícula, por nombres o uno propio. También puede ir fijo en la página.

## Demostración

```html playground icon=editor:format-color-text|editor:border-color|create views=grid|list|custom view=list|custom heading palette-name keep-open no-alpha no-palettes no-palette-editing no-values noink disabled horizontal-align vertical-align --paper-swatch-picker-color-size --paper-swatch-picker-color-radius --paper-swatch-picker-list-height
<paper-swatch-picker color="#3f51b5" label="Color de la etiqueta">
</paper-swatch-picker>
```

## Cuándo usarlo

Cuando la persona elige un color entre varios ya hechos, y a veces uno suyo: el de una etiqueta, el de un pincel.

| Si hace falta | Es mejor |
| --- | --- |
| Solo un color cualquiera, sin muestras | `paper-color-picker` |
| Elegir entre tres o cuatro cosas que no son colores | `paper-radio-group` |

## Uso básico

```html demo
<paper-swatch-picker label="Color de la nota"></paper-swatch-picker>

<script type="module">
  import '@peipers/paper-swatch-picker';
</script>
```

```js check
const selector = stage.querySelector('paper-swatch-picker');
selector.scrollIntoView({ block: 'center' });
const cambios = count(selector, 'change');
selector.shadowRoot.querySelector('#trigger').click();
await until(() => selector.shadowRoot.activeElement?.matches('.swatch'), 'abre, con el foco en los colores');
selector.shadowRoot.querySelector('[data-color="#4caf50"]').click();
await until(() => !selector.opened, 'elegir lo cierra');
equal(selector.color, '#4caf50', 'el color');
equal(cambios(), 1, 'avisa una vez');
```

## Ejemplos

### Con los colores que usted diga

`color-list` cambia los de Material. Con más colores que columnas, cada columna es un color y sus tonos, de arriba abajo.

```html demo
<paper-swatch-picker inline views="grid" no-palettes no-values column-count="3"
  color="#4caf50" label="Color del equipo"
  color-list="#ef9a9a #f44336 #b71c1c #a5d6a7 #4caf50 #1b5e20 #90caf9 #2196f3 #0d47a1">
</paper-swatch-picker>
```

```js check
const selector = stage.querySelector('paper-swatch-picker');
await settle(selector);
const filas = [...selector.shadowRoot.querySelectorAll('.row')];
const primera = [...filas[0].children].map((una) => una.dataset.color).join(' ');
equal(primera, '#ef9a9a #a5d6a7 #90caf9', 'los tres tonos claros, en la primera fila');
```

### Fijo en la página

`inline` quita el botón y deja el panel a la vista. `views` dice qué vistas lleva, y `view`, cuál se ve.

```html demo
<paper-swatch-picker inline views="grid list" view="list" heading="Color del pincel"
  color="#673ab7" style="--paper-swatch-picker-list-height: 180px">
</paper-swatch-picker>
```

```js check
const selector = stage.querySelector('paper-swatch-picker');
await settle(selector);
equal(selector.shadowRoot.querySelectorAll('paper-tab').length, 2, 'dos pestañas');
selector.shadowRoot.querySelector('[data-view=grid]').click();
await until(() => selector.view === 'grid', 'cambia de vista');
equal(selector.shadowRoot.querySelector('.title').textContent, 'Color del pincel', 'el título');
```

### Junto a un campo

En el sufijo de un `paper-input`, para escribir el código o buscar el color.

```html demo
<paper-input id="codigo" label="Color de fondo" value="#009688">
  <paper-swatch-picker id="muestra" slot="suffix" color="#009688" label="Elegir el color"
    horizontal-align="right"></paper-swatch-picker>
</paper-input>

<script type="module">
  const codigo = document.getElementById('codigo');
  const muestra = document.getElementById('muestra');
  muestra.addEventListener('change', () => (codigo.value = muestra.color));
  codigo.addEventListener('change', () => (muestra.color = codigo.value));
</script>
```

```js check
const campo = stage.querySelector('paper-input');
const selector = stage.querySelector('paper-swatch-picker');
selector.scrollIntoView({ block: 'center' });
selector.open();
await until(() => selector.shadowRoot.activeElement?.matches('.swatch'), 'abre');
selector.shadowRoot.querySelector('[data-color="#ff5722"]').click();
await until(() => campo.value === '#ff5722', 'el campo lo toma');
await until(() => !selector.opened, 'y se cierra');
campo.value = 'teal';
campo.dispatchEvent(new Event('change', { bubbles: true }));
equal(selector.color, '#008080', 'y al revés');
```

### En las filas de una lista

```html demo
<paper-listbox aria-label="Etiquetas">
  <paper-item>Trabajo
    <paper-swatch-picker slot="item-action" color="#3f51b5" label="Color de Trabajo"
      horizontal-align="right"></paper-swatch-picker>
  </paper-item>
  <paper-item>Casa
    <paper-swatch-picker slot="item-action" color="#4caf50" label="Color de Casa"
      horizontal-align="right"></paper-swatch-picker>
  </paper-item>
</paper-listbox>
```

```js check
const lista = stage.querySelector('paper-listbox');
const casa = stage.querySelectorAll('paper-swatch-picker')[1];
casa.scrollIntoView({ block: 'center' });
casa.open();
await until(() => casa.shadowRoot.activeElement?.matches('.swatch'), 'abre');
casa.shadowRoot.querySelector('[data-color="#e91e63"]').click();
await until(() => !casa.opened, 'se cierra');
equal(casa.color, '#e91e63', 'el color');
equal(lista.selected ?? null, null, 'la fila no se marca');
```

### Con paletas propias

El botón «+» del pie guarda el color en una paleta de la persona, en su navegador. Los selectores con el mismo `storage-key` comparten las suyas.

```html demo
<paper-swatch-picker inline views="grid" no-values storage-key="etiquetas"
  color="#ff7043" label="Color de la etiqueta">
</paper-swatch-picker>
```

```js check
const selector = stage.querySelector('paper-swatch-picker');
await settle(selector);
const antes = selector.palettes.length;
const nueva = selector.createPalette('Marca');
selector.saveColor();
await settle(selector);
equal(selector.palettes.length, antes + 1, 'una más');
equal(selector.currentPalette.groups[0].colors[0].color, '#ff7043', 'con el color');
equal(localStorage.getItem('etiquetas').includes(nueva.id), true, 'guardada');
selector.deletePalette();
equal(selector.palettes.length, antes, 'como estaba');
```

### En un formulario

```html demo
<form>
  <paper-swatch-picker name="color" color="#795548" label="Color de la tapa">
  </paper-swatch-picker>
  <paper-button type="reset">Restablecer</paper-button>
</form>
```

```js check
const formulario = stage.querySelector('form');
const selector = stage.querySelector('paper-swatch-picker');
await settle(selector);
const enviado = () => new FormData(formulario).get('color');
equal(enviado(), '#795548', 'lo envía');
selector.color = 'rebeccapurple';
equal(enviado(), '#663399', 'siempre en hexadecimal');
formulario.reset();
equal(enviado(), '#795548', 'vuelve al inicial');
```

## Anatomía

```html anatomy
<paper-swatch-picker inline heading="Color" views="grid list" storage-key=""
  color="#4caf50" column-count="6"
  color-list="#ef9a9a #f44336 #b71c1c #a5d6a7 #4caf50 #1b5e20 #90caf9 #2196f3 #0d47a1
    #ffe082 #ffc107 #ff6f00 #ce93d8 #9c27b0 #4a148c #bcaaa4 #795548 #3e2723"
  style="--paper-swatch-picker-color-size: 15px"></paper-swatch-picker>
```

1. **Título** (`.title`, izquierda): con `heading`. Al lado queda el menú de las paletas.
2. **Vistas** (`paper-tabs`, derecha): si hay más de una.
3. **Muestras** (`.body`, izquierda): los colores, o la lista, o el color propio.
4. **Elegido** (`.preview`, izquierda): el color, sobre cuadros si no es opaco, con su nombre y su código.
5. **Copiar y guardar** (`#copy`, derecha): copia el código; el «+» lo guarda en una paleta propia.
6. **Valores del color** (`.values`, abajo): se despliega con el color en HEX, RGB, CMYK, HSV y HSL.

## Estructura interna

```html structure
<!-- sin inline: el botón, y el panel dentro de lo que se despliega -->
<paper-menu-button id="menu">
  <paper-icon-button id="trigger" part="trigger" slot="dropdown-trigger">
  </paper-icon-button>
  <div id="popup" slot="dropdown-content">
    <!-- la primera vez que se abre -->
    <div class="panel" part="panel" role="group" aria-label="…">
      <!-- con heading, o con paletas propias -->
      <div class="header"></div>
      <!-- con más de una vista -->
      <paper-tabs></paper-tabs>
      <!-- las muestras de la vista -->
      <div class="body" role="listbox" aria-label="…">
        <div class="row" role="presentation">
          <button class="swatch" part="swatch" type="button" role="option" aria-label="…">
          </button>
        </div>
      </div>
      <div class="footer"></div>
      <!-- sin no-values -->
      <paper-expansion-panel class="values" part="values"></paper-expansion-panel>
    </div>
  </div>
</paper-menu-button>
<slot class="helpers"></slot>
```

## Estilos internos

Cada muestra:

<!-- css .swatch -->

La elegida:

<!-- css .swatch[aria-selected='true'] -->

## Personalización

Las muestras miden 20 px y son cuadradas. El botón se cambia con su parte, `trigger`.

```html demo
<style>
  .redondas {
    --paper-swatch-picker-color-size: 26px;
    --paper-swatch-picker-color-radius: 50%;
  }
</style>

<paper-swatch-picker class="redondas" inline views="grid" no-palettes no-values
  column-count="6" color="#ffc107" label="Color del grupo"
  color-list="#f44336 #ff5722 #ffc107 #4caf50 #2196f3 #673ab7">
</paper-swatch-picker>
```

```js check
const selector = stage.querySelector('paper-swatch-picker');
await settle(selector);
const una = selector.shadowRoot.querySelector('.swatch');
equal(una.offsetWidth, 26, 'el lado');
equal(getComputedStyle(una).borderRadius, '50%', 'redonda');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Sin color | Nada | El icono, del color del texto | `color` sin valor | El nombre del botón |
| Con color | `color` o elegir uno | El icono, de ese color | `change`, `color-changed` | «Color de la nota: Verde 500» |
| Abierto | Pulsar el botón u `open()` | Sale el panel, con el elegido a la vista | `opened`, `opened-changed` | El color que tiene el foco |
| Elegido | Pulsar una muestra | Un borde en la muestra, y el panel se cierra | `color-picker-selected` | El foco vuelve al botón |
| Copiado o guardado | Los botones del pie | «Copiado» dos segundos, en lugar del código | — | Lo mismo |
| Deshabilitado | `disabled`, o un `fieldset` deshabilitado | El icono, gris | `disabled` | «No disponible» |

## Accesibilidad

- **Papel.** Cada grupo de muestras es una lista de opciones, y la elegida se anuncia.
- **Nombre.** Póngale `label` o `aria-label`: el botón lo dice junto con el color. Cada muestra tiene el suyo, como «Verde 500»; una que no es de Material se llama por su código.
- **Color.** El código del elegido está escrito al pie: no hace falta distinguirlo.
- **Foco.** Al abrir va al color elegido, o al primero. Al cerrar vuelve al botón.

| Tecla | Qué hace |
| --- | --- |
| Flechas | Van de una muestra a otra |
| Inicio y Fin | La primera y la última de la fila; con Control, de todas |
| Intro y Espacio | Eligen |
| Suprimir | Quita la muestra de una paleta propia |
| Escape | Cierra el panel. Al renombrar o eliminar una paleta, solo cancela eso |

En la vista de lista, el tirador de abajo cambia el alto con las flechas.

## Encaja con

- `paper-color-picker`: dentro de él es su paleta. <!-- prueba: paper-color-picker con un paper-swatch-picker dentro: elegir un color de la paleta lo pasa al selector -->
- `paper-item`: en una fila se llega a él con las flechas, y elegir no marca la fila. <!-- prueba: un selector de color en una fila: se llega con las flechas y lo suyo no mueve la lista -->
- `paper-dialog`: elegir no cierra el diálogo, y Escape cierra antes el panel. <!-- prueba: en un diálogo, elegir un color no lo cierra y Escape cierra antes el selector -->
- `paper-menu-button`: fijo dentro de un menú, elegir o cambiar de vista no lo cierra. <!-- prueba: un selector fijo dentro de un menú: elegir y cambiar de pestaña no lo cierran -->
- `paper-toolbar`: abierto desde una barra, el panel conserva sus colores. <!-- prueba: abierto desde una barra, el panel no toma sus colores -->
- `iron-swipeable-container`: arrastrar en la rueda o en el tirador no descarta la tarjeta. <!-- prueba: arrastrar la rueda o el tirador de un selector no descarta su tarjeta ni su fila -->

## Dependencias

- `iron-behaviors`: el formulario, `disabled`, el idioma y arrastrar el tirador.
- `iron-collapse`: los grupos de la lista, que se pliegan.
- `iron-fit-behavior`: los nombres de las alineaciones.
- `iron-icon`: la flecha de los grupos.
- `iron-icons`: los iconos de los botones.
- `iron-resizable-behavior`: avisar cuando el panel cambia de alto.
- `paper-button`: los botones al renombrar o eliminar una paleta.
- `paper-color-picker`: la vista «Personalizado».
- `paper-dropdown-menu`: elegir la paleta.
- `paper-expansion-panel`: los valores del color.
- `paper-icon-button`: el botón que lo abre y los del pie.
- `paper-input`: el nombre de la paleta y los códigos.
- `paper-item`: las filas de sus listas.
- `paper-listbox`: las paletas, y el menú que las gestiona.
- `paper-menu-button`: lo que se despliega.
- `paper-tabs`: las vistas.

## Diferencias con Polymer

Se abre y se maneja como `@polymer/paper-swatch-picker` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Solo una cuadrícula | También una lista por nombres y un color propio; con `views="grid"`, solo la cuadrícula |
| 180 colores, sin los acentos | Los 254 de Material, con los acentos y el gris azulado |
| `defaultColors()` los daba | `currentPalette`, con sus nombres |
| `color` se quedaba como se escribió | Siempre en hexadecimal |
| Las muestras decían su código | Dicen su nombre |
| El mixin `--paper-swatch-picker-icon` | CSS normal sobre la parte `trigger` |
| Cerca del borde de la ventana salía recortado | Se abre hacia el otro lado, o se corre |
| No enviaba nada en un formulario | Envía el color con `name` |

## Limitaciones

- `color` da siempre un código hexadecimal, aunque se escriba de otra manera.
- No tiene `required`: ponga un color inicial si hace falta uno.
- Las paletas propias se quedan en ese navegador. Para llevarlas a otro sitio, léalas de `palettes`.
- Los textos solo están en español y en inglés. Para otro idioma, use `labels`.
