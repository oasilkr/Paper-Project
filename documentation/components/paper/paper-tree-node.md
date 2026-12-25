Un nodo de `paper-tree`: una fila con su rótulo y, si los tiene, sus hijos, que se despliegan debajo.

## Demostración

```html playground label icon expanded-icon expanded selected disabled --paper-tree-node-selected-color --paper-tree-node-selected-background --paper-tree-node-icon-color --paper-tree-node-indent --paper-tree-node-height
<paper-tree aria-label="Álbumes">
  <paper-tree-node label="Verano" icon="folder" expanded-icon="folder-open" expanded>
    <paper-tree-node label="Playa" icon="description"></paper-tree-node>
    <paper-tree-node label="Montaña" icon="description"></paper-tree-node>
  </paper-tree-node>
</paper-tree>
```

```js check
const nodo = stage.querySelector('paper-tree-node');
await settle(nodo);
nodo.shadowRoot.querySelector('.toggle').click();
await until(() => nodo.getAttribute('aria-expanded') === 'false', 'la flecha lo cierra');
```

## Cuándo usarlo

Siempre dentro de un `paper-tree`, que es quien lo elige y lleva el teclado.

| Si hace falta | Es mejor |
| --- | --- |
| Una fila suelta o de una lista | `paper-item` |
| Una sección de la aplicación | `paper-navigation-item` |

## Uso básico

`label` es el rótulo y `value`, lo que lo identifica. Los nodos de dentro son sus hijos.

```html demo
<paper-tree aria-label="Menú">
  <paper-tree-node label="Primeros" value="primeros" expanded>
    <paper-tree-node label="Sopa" value="sopa"></paper-tree-node>
  </paper-tree-node>
</paper-tree>

<script type="module">
  import '@peipers/paper-tree';
  import '@peipers/paper-tree-node';
</script>
```

```js check
const [padre, hijo] = stage.querySelectorAll('paper-tree-node');
await settle(padre);
equal(`${padre.level} ${hijo.level}`, '1 2', 'los niveles');
equal(`${padre.isBranch} ${hijo.isBranch}`, 'true false', 'quién tiene hijos');
```

## Ejemplos

### Un icono para cuando está abierto

`icon` es el de siempre y `expanded-icon`, el de cuando se abre.

```html demo
<paper-tree aria-label="Carpetas">
  <paper-tree-node label="Facturas" icon="folder" expanded-icon="folder-open">
    <paper-tree-node label="Enero" icon="description"></paper-tree-node>
  </paper-tree-node>
</paper-tree>
```

```js check
const nodo = stage.querySelector('paper-tree-node');
const icono = () => nodo.shadowRoot.querySelector('.icon').getAttribute('icon');
await settle(nodo);
equal(icono(), 'folder', 'cerrado');
nodo.expand();
await until(() => icono() === 'folder-open', 'abierto');
```

### Con algo más que texto

En `slot="label"` cabe cualquier cosa. Póngale `value` si el rótulo puede cambiar.

```html demo
<paper-tree aria-label="Buzón">
  <paper-tree-node icon="inbox" value="entrada">
    <span slot="label">Entrada <paper-chip mini>12</paper-chip></span>
  </paper-tree-node>
</paper-tree>
```

```js check
const arbol = stage.querySelector('paper-tree');
await settle(arbol);
stage.querySelector('paper-chip').click();
equal(arbol.selected, 'entrada', 'pulsar la pastilla elige el nodo');
```

### Que no se pueda abrir

Con `disabled` no se elige ni se abre, y el teclado lo salta. Si solo a veces no se puede, cancele `tree-expand`.

```html demo
<paper-tree id="permisos" aria-label="Permisos">
  <paper-tree-node label="Privado" icon="lock" disabled>
    <paper-tree-node label="Nóminas"></paper-tree-node>
  </paper-tree-node>
  <paper-tree-node label="Con permiso" icon="lock-open" value="permiso">
    <paper-tree-node label="Contratos"></paper-tree-node>
  </paper-tree-node>
</paper-tree>

<script type="module">
  document.getElementById('permisos').addEventListener('tree-expand', (event) => {
    if (event.detail.node.value === 'permiso') event.preventDefault();
  });
</script>
```

```js check
const [privado, , permiso] = stage.querySelectorAll('paper-tree-node');
await settle(permiso);
equal(privado.expand(), false, 'deshabilitado');
equal(permiso.expand(), false, 'cancelado');
```

## Anatomía

```html anatomy
<paper-tree-node label="Verano" icon="folder" expanded selected style="width: 200px">
  <paper-tree-node label="Playa" icon="description"></paper-tree-node>
</paper-tree-node>
```

1. **Flecha** (`::part(toggle)`, izquierda): gira al abrirse. Sin hijos, queda el hueco.
2. **Icono** (`::part(icon)`, arriba): opcional, de 20 px.
3. **Rótulo** (`::part(label)`, derecha): en una línea; si no cabe, acaba en puntos.
4. **Hijos** (`paper-tree-node`, abajo): otros nodos, 24 px más adentro.

## Estructura interna

```html structure
<div id="row" part="row">
  <span class="toggle" part="toggle" aria-hidden="true">
    <!-- con hijos o con branch -->
    <iron-icon icon="paper-tree:chevron-right"></iron-icon>
  </span>
  <!-- con icon -->
  <iron-icon class="icon" part="icon" icon="…"></iron-icon>
  <span id="label" part="label"><slot name="label"></slot></span>
</div>
<iron-collapse role="group">
  <slot></slot>
</iron-collapse>
```

## Estilos internos

La fila:

<!-- css #row -->

La del elegido:

<!-- css :host([selected]) > #row -->

El rótulo:

<!-- css #label -->

## Personalización

```html demo
<style>
  .bosque {
    --paper-tree-node-selected-background: #1b5e20;
    --paper-tree-node-selected-color: #fff;
    --paper-tree-node-icon-color: #2e7d32;
  }

  .bosque paper-tree-node::part(label) {
    font-weight: 500;
  }
</style>

<paper-tree class="bosque" aria-label="Árboles" selected="Roble">
  <paper-tree-node label="Roble" icon="folder"></paper-tree-node>
  <paper-tree-node label="Pino" icon="folder"></paper-tree-node>
</paper-tree>
```

```js check
const nodo = stage.querySelector('paper-tree-node');
await until(() => nodo.selected, 'elegido');
const { backgroundColor, color } = getComputedStyle(nodo.shadowRoot.getElementById('row'));
equal(backgroundColor, 'rgb(27, 94, 32)', 'el fondo');
equal(color, 'rgb(255, 255, 255)', 'la letra');
```

Si solo se cambia `--paper-tree-node-selected-color`, el fondo es un tinte suyo.

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Cerrado | De serie | La flecha, hacia el lado | `expanded` falso | Contraído |
| Abierto | La flecha, dos clics, `expand()` | La flecha hacia abajo, y sus hijos | `tree-expand`, `expanded-changed` | Expandido |
| Con el puntero encima | El puntero | Un velo gris | — | — |
| Elegido | `selected` en el árbol | Un tinte del color principal | `selected` | Seleccionado |
| Con el foco | Las flechas | Un borde del color principal | — | Su rótulo y su nivel |
| Deshabilitado | `disabled` | Medio transparente | `disabled` | No disponible |

## Accesibilidad

- **Papel.** `treeitem`, con `aria-level`, `aria-selected` y, si tiene hijos, `aria-expanded`.
- **Nombre.** Su rótulo. Los iconos no se anuncian: si uno dice algo, dígalo también con palabras.
- **Teclado.** Lo lleva `paper-tree`.
- **Movimiento.** Con «reducir movimiento» en el sistema, la flecha no gira poco a poco.

## Encaja con

- `paper-tree`: elegir, el foco y el teclado. <!-- prueba: teclado: arriba y abajo, derecha e izquierda, Inicio, Fin, búsqueda, Intro -->
- `paper-card` y `paper-listbox`: con su árbol, en una tarjeta o en una fila. <!-- prueba: paper-tree en una tarjeta, en pestañas y en una fila: elegir y desplegar son del árbol -->

## Dependencias

- `iron-collapse`: el movimiento al abrir y cerrar.
- `iron-icon`: la flecha y el icono.
- `iron-icons`: registrar el dibujo de la flecha.
- `paper-styles`: la letra.

## Limitaciones

- Fuera de un `paper-tree` no se elige ni atiende al teclado.
- El rótulo no pasa de renglón.
- Los iconos del conjunto normal los importa la página, con `@peipers/iron-icons`.
