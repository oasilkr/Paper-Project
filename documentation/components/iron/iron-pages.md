Enseña una sola de sus páginas, la que se elija por su puesto o por su nombre. No trae con qué cambiarla: eso lo hacen unas pestañas, un menú o su código.

## Demostración

```html playground selected=0|1|2
<iron-pages selected="0">
  <paper-card heading="Datos">
    <div class="card-content">Quién es usted.</div>
  </paper-card>
  <paper-card heading="Envío">
    <div class="card-content">Dónde lo recibe.</div>
  </paper-card>
  <paper-card heading="Pago">
    <div class="card-content">Cómo lo paga.</div>
  </paper-card>
</iron-pages>
```

## Cuándo usarlo

| Si las páginas | Es mejor |
| --- | --- |
| Entran y salen con movimiento | `neon-animated-pages` |
| Se pasan con el dedo | `paper-carousel` |
| Son pasos en orden | `paper-stepper` |
| Se pueden ver varias a la vez | `paper-expansion-panel` |
| Dependen de la dirección | `iron-pages` con `app-route` |

## Uso básico

```html demo
<paper-tabs selected="0" for="recetas">
  <paper-tab>Ingredientes</paper-tab>
  <paper-tab>Pasos</paper-tab>
</paper-tabs>
<iron-pages id="recetas" selected="0">
  <p>Harina, huevos y leche.</p>
  <p>Batir, reposar y freír.</p>
</iron-pages>

<script type="module">
  import '@peipers/iron-pages';
  import '@peipers/paper-tabs';
</script>
```

```js check
const paginas = stage.querySelector('iron-pages');
const vistas = () => [...paginas.children].map((una) => una.checkVisibility()).join();
await until(() => vistas() === 'true,false', 'la primera');
stage.querySelectorAll('paper-tab')[1].click();
await until(() => vistas() === 'false,true', 'la segunda');
```

Con `for`, las pestañas cambian de página y se enlazan con ella para los lectores de pantalla.

## Ejemplos

### Por nombre

`attr-for-selected` dice en qué atributo está el nombre. Añadir o quitar una página ya no cambia el de las demás.

```html demo
<paper-listbox id="secciones" attr-for-selected="name" selected="perfil"
  aria-label="Secciones">
  <paper-item name="perfil">Perfil</paper-item>
  <paper-item name="seguridad">Seguridad</paper-item>
</paper-listbox>
<iron-pages id="ajustes" attr-for-selected="name" selected="perfil">
  <p name="perfil">Su nombre y su foto.</p>
  <p name="seguridad">Su contraseña.</p>
</iron-pages>

<script type="module">
  const secciones = document.getElementById('secciones');
  secciones.addEventListener('selected-changed', () => {
    document.getElementById('ajustes').selected = secciones.selected;
  });
</script>
```

```js check
const ajustes = stage.querySelector('iron-pages');
await until(() => ajustes.selectedItem?.textContent === 'Su nombre y su foto.', 'el perfil');
stage.querySelector('paper-item[name="seguridad"]').click();
await until(() => ajustes.selectedItem?.textContent === 'Su contraseña.', 'la seguridad');
```

### Una página para lo que no existe

`fallback-selection` es la que se enseña si ninguna se llama como `selected`.

```html demo
<iron-pages attr-for-selected="name" selected="precios" fallback-selection="nada">
  <p name="inicio">Bienvenida.</p>
  <p name="nada">Esa página no existe.</p>
</iron-pages>
```

```js check
const paginas = stage.querySelector('iron-pages');
await until(() => paginas.selected === 'nada', 'la de reserva');
```

### Adelante y atrás

```html demo
<iron-pages id="fotos" selected="0">
  <p>Uno de tres</p>
  <p>Dos de tres</p>
  <p>Tres de tres</p>
</iron-pages>
<paper-button id="anterior">Anterior</paper-button>
<paper-button id="siguiente">Siguiente</paper-button>

<script type="module">
  const fotos = document.getElementById('fotos');
  const pulsa = (id, hace) => document.getElementById(id).addEventListener('click', hace);
  pulsa('anterior', () => fotos.selectPrevious());
  pulsa('siguiente', () => fotos.selectNext());
</script>
```

```js check
const fotos = stage.querySelector('iron-pages');
await until(() => fotos.items.length === 3, 'tres');
stage.querySelector('#anterior').click();
equal(fotos.selected, 2, 'de la primera pasa a la última');
stage.querySelector('#siguiente').click();
equal(fotos.selected, 0, 'y de la última, a la primera');
```

## Anatomía

```html anatomy
<iron-pages selected="0">
  <paper-card heading="Datos">
    <div class="card-content">Quién es usted.</div>
  </paper-card>
  <paper-card heading="Envío">
    <div class="card-content">Dónde lo recibe.</div>
  </paper-card>
</iron-pages>
```

1. **Página elegida** (`.iron-selected`, derecha): cualquier elemento. Lleva la clase `iron-selected`.

Las demás siguen en el HTML, sin dibujarse.

## Estructura interna

```html structure
<slot></slot>
```

## Estilos internos

Lo que no es la elegida no se dibuja, salvo un rótulo, un diálogo y lo demás que no cuenta como página:

<!-- css :host -->

## Personalización

No tiene aspecto propio. Mide lo que mida la página que se ve; para que no salte al cambiar, déle un `min-height`.

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Con una elegida | `selected` | Se ve esa | `selectedItem`, `iron-select` | Lo que haya en ella |
| Sin ninguna | `selected` vacío, o que no es de ninguna | No se ve nada | `selectedItem` vacío | Nada |

## Accesibilidad

- **Las ocultas** no se leen ni reciben el foco.
- **Con `paper-tabs for`** cada página es el panel de su pestaña y se llama como ella.
- **Al cambiar por código** no se anuncia nada. Si la página nueva es lo importante, lleve el foco a su título.
- **Si el foco estaba en la que se va**, se pierde: llévelo a la nueva.

## Encaja con

- `paper-tabs`: con `for`, sin script. <!-- prueba: paper-tabs for: cambia de página y las enlaza -->
- `paper-page-indicator`: igual, con sus puntos. <!-- prueba: paper-page-indicator: en una fila, sus puntos y flechas no tocan la lista; con for mueve unas iron-pages -->
- `paper-tooltip`: entre las páginas no cuenta como una. <!-- prueba: un rótulo entre las páginas no es una página ni se oculta -->
- Lo que se mide al verse, como `iron-list`: recibe `iron-resize` al llegar su página. <!-- prueba: al cambiar, avisa iron-resize dentro de la página nueva, no en las ocultas -->

## Dependencias

- `iron-behaviors`: qué hijos no cuentan como páginas.
- `iron-resizable-behavior`: avisar a la página nueva de que ya tiene tamaño.
- `iron-selector`: elegir por puesto o por nombre.

## Diferencias con Polymer

Hace lo de `@polymer/iron-pages` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Un diálogo o un rótulo entre las páginas contaba como una | No cuenta, y no se oculta |
| `iron-resize` llegaba también a lo de las páginas ocultas | Solo a la que se ve |
| Con unas pestañas hacía falta enlazar `selected` | Basta `for` en `paper-tabs` |

## Limitaciones

- Todas las páginas están creadas desde el principio, también las que no se ven.
- Sin movimiento al cambiar: para eso, `neon-animated-pages`.
- Pulsar en una página no la elige.
