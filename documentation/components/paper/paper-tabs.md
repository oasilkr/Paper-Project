Pestañas para pasar de una vista a otra sin salir de la pantalla. Una raya señala la elegida y se desliza hasta la siguiente.

## Demostración

```html playground no-bar no-slide align-bottom noink disabled scrollable --paper-tabs-selection-bar-color --paper-tab-ink --paper-tab-content --paper-tab-content-unselected
<paper-tabs selected="0">
  <paper-tab>Datos</paper-tab>
  <paper-tab>Pagos</paper-tab>
  <paper-tab>Avisos</paper-tab>
</paper-tabs>
```

## Cuándo usarlo

Para repartir en unas pocas vistas lo que es de una misma cosa: los datos, los pagos y los avisos de una cuenta.

| Si hace falta | Es mejor |
| --- | --- |
| Cambiar cómo se ve lo mismo: día, semana, mes | `paper-segmented-button` |
| Las secciones principales de una aplicación | `paper-navigation-bar` o `paper-navigation-rail` |
| Pasos que van en orden | `paper-stepper` |

## Uso básico

Con `for`, las páginas siguen a las pestañas sin script.

```html demo
<paper-tabs for="vistas" selected="0">
  <paper-tab>Datos</paper-tab>
  <paper-tab>Pagos</paper-tab>
</paper-tabs>
<iron-pages id="vistas" style="padding: 16px">
  <div>Nombre y dirección</div>
  <div>Últimos tres recibos</div>
</iron-pages>

<script type="module">
  import '@peipers/paper-tabs';
  import '@peipers/iron-pages';
</script>
```

```js check
const paginas = stage.querySelector('iron-pages');
stage.querySelectorAll('paper-tab')[1].click();
await until(() => paginas.selectedItem?.textContent.startsWith('Últimos'), 'la página');
```

## Ejemplos

### Con un nombre en vez del puesto

`attr-for-selected` dice de qué atributo sale el valor de `selected`.

```html demo
<paper-tabs selected="todas" attr-for-selected="name">
  <paper-tab name="todas">Todas</paper-tab>
  <paper-tab name="mias">Mías</paper-tab>
</paper-tabs>
```

```js check
const pestanas = stage.querySelector('paper-tabs');
stage.querySelectorAll('paper-tab')[1].click();
equal(pestanas.selected, 'mias', 'su nombre');
```

### Muchas

Con `scrollable`, cada una mide lo suyo y salen flechas en los extremos. También se arrastran.

```html demo
<paper-tabs selected="0" scrollable>
  <paper-tab>Enero</paper-tab>
  <paper-tab>Febrero</paper-tab>
  <paper-tab>Marzo</paper-tab>
  <paper-tab>Abril</paper-tab>
  <paper-tab>Mayo</paper-tab>
  <paper-tab>Junio</paper-tab>
  <paper-tab>Julio</paper-tab>
  <paper-tab>Agosto</paper-tab>
  <paper-tab>Septiembre</paper-tab>
  <paper-tab>Octubre</paper-tab>
  <paper-tab>Noviembre</paper-tab>
  <paper-tab>Diciembre</paper-tab>
</paper-tabs>
```

```js check
const pestanas = stage.querySelector('paper-tabs');
const ventana = pestanas.shadowRoot.querySelector('[part=container]');
await until(() => ventana.scrollWidth > ventana.offsetWidth, 'no caben');
pestanas.selected = 11;
await until(() => ventana.scrollLeft > 0, 'la elegida se trae a la vista');
```

### Que sean enlaces

Con `link`, la pestaña entera es el enlace que lleva dentro.

```html demo
<paper-tabs selected="0">
  <paper-tab link><a href="#demostracion">Demostración</a></paper-tab>
  <paper-tab link><a href="#ejemplos">Ejemplos</a></paper-tab>
</paper-tabs>
```

```js check
const enlace = stage.querySelector('a');
await until(() => enlace.getAttribute('tabindex') === '-1', 'el teclado es de la pestaña');
```

### Que las flechas elijan

Con `autoselect` basta con llegar a la pestaña. `autoselect-delay` espera un poco, para no cargar las que solo se cruzan.

```html demo
<paper-tabs selected="0" autoselect autoselect-delay="200">
  <paper-tab>Resumen</paper-tab>
  <paper-tab>Detalle</paper-tab>
</paper-tabs>
```

```js check
const pestanas = stage.querySelector('paper-tabs');
const [resumen, detalle] = stage.querySelectorAll('paper-tab');
resumen.focus();
key(resumen, 'keydown', 'ArrowRight');
key(detalle, 'keyup', 'ArrowRight');
await until(() => pestanas.selected === 1, 'elige sola');
```

## Anatomía

```html anatomy
<paper-tabs selected="0" style="width: 240px">
  <paper-tab>Datos</paper-tab>
  <paper-tab>Pagos</paper-tab>
</paper-tabs>
```

1. **Barra** (`:host`, izquierda): de 48 px de alto. No tiene fondo.
2. **Pestaña** (`paper-tab:last-child`, derecha): se reparten el ancho.
3. **Texto** (`paper-tab`, arriba): de 14 px. En las no elegidas, al 80 %.
4. **Raya** (`::part(selection-bar)`, abajo): de 2 px, bajo la elegida.

## Estructura interna

```html structure paper-tabs
<paper-icon-button id="left" icon="paper-tabs:chevron-left"></paper-icon-button>
<div id="tabsContainer" part="container">
  <div id="tabsContent" part="content">
    <div id="selectionBar" part="selection-bar"></div>
    <slot></slot>
  </div>
</div>
<paper-icon-button id="right" icon="paper-tabs:chevron-right"></paper-icon-button>
```

Las dos flechas solo se ven con `scrollable`.

```html structure paper-tab
<div class="tab-content" part="content"><slot></slot></div>
```

## Estilos internos

<!-- css paper-tabs #selectionBar -->

El color del texto sale de la pestaña, y las no elegidas van atenuadas:

<!-- css paper-tab :host(:not(.iron-selected)) .tab-content -->

## Personalización

```html demo
<style>
  .viaje {
    background: #004d40;
    color: #fff;
    --paper-tabs-selection-bar-color: #ffd54f;
    --paper-tab-ink: #ffd54f;
  }
</style>

<paper-tabs class="viaje" selected="0">
  <paper-tab>Ida</paper-tab>
  <paper-tab>Vuelta</paper-tab>
</paper-tabs>
```

```js check
const raya = stage.querySelector('paper-tabs').shadowRoot.querySelector('[part=selection-bar]');
equal(getComputedStyle(raya).borderBottomColor, 'rgb(255, 213, 79)', 'la raya');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| No elegida | Nada | El texto, al 80 % | — | Pestaña |
| Elegida | Pulsarla, Intro, Espacio o `selected` | La raya va hasta ella | `selected`, `iron-select` | Pestaña elegida |
| Con el foco | Tabulador o las flechas | El texto, en negrita | `focusedItem` | Su texto |
| Deshabilitada | `disabled` en la pestaña | El texto, al 38 % | `disabled` | Deshabilitada |

## Accesibilidad

- **Papeles.** Son `tablist` y `tab`. Con `for`, cada página pasa a ser `tabpanel` y lleva el nombre de su pestaña. Lo que ya haya puesto la página no se cambia.
- **Iconos.** Una pestaña que solo tiene un icono necesita `aria-label`.
- **Movimiento.** Si la persona pide menos movimiento, la raya cambia de golpe.

| Tecla | Qué hace |
| --- | --- |
| Tabulador | Llega a la elegida |
| Flechas a los lados | Van a otra pestaña, sin elegirla |
| Inicio y Fin | Van a la primera y a la última |
| Intro, Espacio, y las flechas arriba y abajo | La eligen |

De derecha a izquierda, las flechas a los lados se invierten.

## Encaja con

- `iron-pages` y `paper-page-indicator`: sobre las mismas páginas, cada uno sigue a los demás. <!-- prueba: paper-card-stack dentro de unas páginas con pestañas y puntos: cada uno mueve lo suyo -->
- `app-header` y `app-toolbar`: abajo de la barra, se eligen. <!-- prueba: app-layout: barra, cabecera y cajón encajan con las demás piezas -->
- `paper-tooltip`: entre las pestañas, no cuenta como una más. <!-- prueba: un rótulo hermano se ve también en barra, sufijo, disparador, filas, pestañas y páginas -->
- `paper-color-picker`: dentro de una de sus páginas, arrastrar no cambia de pestaña. <!-- prueba: paper-color-picker en un diálogo y en pestañas: arrastrar no cierra, Escape sí -->
- Unas páginas que llegan después, o se cambian por otras con el mismo `id`: las encuentra. <!-- prueba: el destino puede llegar después, y cambiarse por otro: paper-tabs, for -->

## Dependencias

- `iron-behaviors`: qué piezas no son pestañas, y si se pide menos movimiento.
- `iron-icon`: las flechas.
- `iron-icons`: el dibujo de las flechas.
- `iron-menu-behavior`: elegir, el foco y el teclado.
- `paper-behaviors`: la onda.
- `paper-icon-button`: los botones de las flechas.
- `paper-styles`: la letra y los ajustes para los colores forzados del sistema.

## Diferencias con Polymer

Se ve y se mueve como `@polymer/paper-tabs` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| La raya y la onda, amarillas | Índigo. Con `--paper-tabs-selection-bar-color` y `--paper-tab-ink` vuelven a serlo |
| Los mixins `--paper-tabs` y `--paper-tab` | CSS normal sobre `paper-tabs` y `paper-tab` |
| Los mixins `--paper-tabs-container`, `--paper-tabs-content` y `--paper-tabs-selection-bar` | Las partes `container`, `content` y `selection-bar` |
| Los mixins `--paper-tab-content` y `--paper-tab-content-unselected` | Variables con el color; para lo demás, la parte `content` |
| Las páginas se enlazaban con un script | `for`, que además las nombra para el lector de pantalla |

## Limitaciones

- No tienen fondo: lo pone lo que las contiene.
- Las flechas de los extremos no se alcanzan con el teclado: con él se recorren las pestañas.
- Sin `scrollable`, las que no caben se cortan.
