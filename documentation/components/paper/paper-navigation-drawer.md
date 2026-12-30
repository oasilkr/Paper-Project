La lista de destinos de un cajón lateral, con un título, secciones y separadores.

## Demostración

```html playground disabled --paper-navigation-drawer-background-color --paper-navigation-item-color --paper-navigation-item-selected-color --paper-navigation-item-selected-background --paper-navigation-item-ink
<paper-navigation-drawer aria-label="Correo" style="width: 256px">
  <span slot="headline">Correo</span>
  <paper-navigation-item icon="inbox" badge="12">Recibidos</paper-navigation-item>
  <paper-navigation-item icon="send">Enviados</paper-navigation-item>
  <paper-divider></paper-divider>
  <span section>Etiquetas</span>
  <paper-navigation-item icon="label">Trabajo</paper-navigation-item>
</paper-navigation-drawer>
```

## Cuándo usarlo

Para una aplicación con más de cinco secciones, o que se agrupan. Pone la lista; abrir, cerrar y deslizar es cosa de `app-drawer`.

| Si hace falta | Es mejor |
| --- | --- |
| De tres a cinco destinos en un teléfono | `paper-navigation-bar` |
| Pocos destinos, siempre a la vista | `paper-navigation-rail` |
| Una lista de cosas que se eligen | `paper-listbox` |

## Uso básico

Dentro de un `app-drawer` con `close-on-activate`, elegir un destino lo cierra.

```html demo
<paper-button raised drawer-toggle="cajon">Abrir el menú</paper-button>

<app-drawer id="cajon" close-on-activate aria-label="Menú">
  <paper-navigation-drawer aria-label="Biblioteca">
    <span slot="headline">Biblioteca</span>
    <paper-navigation-item icon="book">Libros</paper-navigation-item>
    <paper-navigation-item icon="history">Préstamos</paper-navigation-item>
  </paper-navigation-drawer>
</app-drawer>

<script type="module">
  import '@peipers/paper-navigation-drawer';
  import '@peipers/paper-button';
  import '@peipers/app-layout';
</script>
```

```js check
const cajon = stage.querySelector('app-drawer');
stage.querySelector('paper-button').click();
await until(() => cajon.opened, 'abierto');
stage.querySelectorAll('paper-navigation-item')[1].click();
await until(() => !cajon.opened, 'elegir lo cierra');
equal(stage.querySelector('paper-navigation-drawer').selected, 1, 'el segundo');
```

## Ejemplos

### Que siga a la dirección de la página

Con `attr-for-selected`, un valor que no es de ninguno los deja a todos sin activar.

```html demo
<paper-navigation-drawer
  aria-label="Tienda"
  attr-for-selected="value"
  selected="pedidos"
  style="max-width: 280px"
>
  <paper-navigation-item value="catalogo" icon="store">Catálogo</paper-navigation-item>
  <paper-navigation-item value="pedidos" icon="receipt">Pedidos</paper-navigation-item>
</paper-navigation-drawer>
```

```js check
const lista = stage.querySelector('paper-navigation-drawer');
await until(() => lista.selectedItem?.value === 'pedidos', 'el suyo');
lista.selected = 'ayuda';
await until(() => !lista.selectedItem, 'ninguno');
```

## Anatomía

```html anatomy
<paper-navigation-drawer aria-label="Correo" style="width: 232px">
  <span slot="headline">Correo</span>
  <paper-navigation-item icon="inbox" badge="12">Recibidos</paper-navigation-item>
  <paper-divider></paper-divider>
  <span section>Etiquetas</span>
  <paper-navigation-item icon="label">Trabajo</paper-navigation-item>
</paper-navigation-drawer>
```

1. **Título** (`::part(headline)`, arriba): de 16 px. Sin él no queda hueco.
2. **Destino** (`paper-navigation-item`, derecha): de 48 px de alto.
3. **Separador** (`paper-divider`, izquierda): un `paper-divider`.
4. **Rótulo de sección** (`[section]`, derecha): cualquier elemento con el atributo `section`.

## Estructura interna

```html structure
<div id="headline" part="headline"><slot name="headline"></slot></div>
<div id="items" part="items"><slot></slot></div>
```

## Estilos internos

Los rótulos de sección:

<!-- css #items ::slotted([section]) -->

## Personalización

```html demo
<style>
  .lavanda {
    color-scheme: light;
    --paper-navigation-drawer-background-color: #ede7f6;
    --paper-navigation-item-color: #4a4a4a;
  }
  .lavanda::part(headline) { font-size: 20px; }
</style>

<paper-navigation-drawer class="lavanda" aria-label="Jardín" style="max-width: 280px">
  <span slot="headline">Jardín</span>
  <paper-navigation-item icon="today">Riego</paper-navigation-item>
  <paper-navigation-item icon="list">Plantas</paper-navigation-item>
</paper-navigation-drawer>
```

```js check
const lista = stage.querySelector('paper-navigation-drawer');
equal(getComputedStyle(lista).backgroundColor, 'rgb(237, 231, 246)', 'el fondo');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Reposo | Nada | El primero, activo | `selected` | Navegación, página actual |
| Otro activo | Pulsarlo, Intro, Espacio o `selected` | Cambia el color | `selected-changed`, `iron-select` | Página actual |
| Se pulsa el activo | Pulsarlo otra vez | Vuelve arriba, con `reselect-scroll` | `navigation-reselect` | Nada |
| No caben | Muchos destinos | Se desplaza por dentro | — | Nada |

## Accesibilidad

- **Papel.** Es `navigation`. Póngale `aria-label`: el título no le da nombre.
- **Secciones.** Los rótulos y los separadores no cuentan como destinos.

| Tecla | Qué hace |
| --- | --- |
| Tabulador | Llega al destino activo |
| Flechas arriba y abajo | Van a otro, sin activarlo |
| Inicio y Fin | Van al primero y al último |
| Intro y Espacio | Lo activan |

## Encaja con

- `app-drawer`: elegir un destino lo cierra. <!-- prueba: modal: elegir un destino cierra el cajón; el teclado recorre y Intro elige -->
- `paper-divider`: separa grupos sin contar como destino. <!-- prueba: lista vertical con un destino activo; separadores y secciones no cuentan como destinos -->
- `paper-dialog`: dentro no se aplasta ni se sale. <!-- prueba: en un diálogo, el calendario, el riel, los destinos, el mazo y el contenedor de campo no se aplastan ni se salen -->

## Dependencias

- `paper-navigation-item`: los destinos, y lo que comparte con la barra y el riel.
- `paper-styles`: la letra.

## Limitaciones

- Las secciones no se pliegan. Para eso, `paper-expansion-panel` o `paper-tree`.
- No se abre ni se cierra: eso es de `app-drawer`.
