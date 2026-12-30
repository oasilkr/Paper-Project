Un árbol de nodos que se despliegan, con uno elegido: carpetas, categorías o un índice. Cada nodo es un `paper-tree-node`.

## Demostración

```html playground --paper-tree-node-selected-color --paper-tree-node-selected-background --paper-tree-node-icon-color --paper-tree-node-indent --paper-tree-node-height
<paper-tree aria-label="Archivos" selected="indice">
  <paper-tree-node label="Proyecto" icon="folder" expanded-icon="folder-open" expanded>
    <paper-tree-node label="Textos" icon="folder" expanded-icon="folder-open" expanded>
      <paper-tree-node label="Índice" icon="description" value="indice"></paper-tree-node>
      <paper-tree-node label="Prólogo" icon="description"></paper-tree-node>
    </paper-tree-node>
    <paper-tree-node label="Fotos" icon="folder" expanded-icon="folder-open">
      <paper-tree-node label="Puerto" icon="description"></paper-tree-node>
    </paper-tree-node>
  </paper-tree-node>
</paper-tree>
```

```js check
const arbol = stage.querySelector('paper-tree');
await settle(arbol);
equal(arbol.selectedItem.label, 'Índice', 'el elegido');
equal(arbol.visibleNodes.length, 5, 'los que se ven');
arbol.expandAll();
await until(() => arbol.visibleNodes.length === 6, 'todos');
```

## Cuándo usarlo

Cuando lo que se elige está ordenado en varios niveles y conviene ver dónde está cada cosa.

| Si hace falta | Es mejor |
| --- | --- |
| Un solo nivel | `paper-listbox` |
| Enseñar contenido largo al desplegar | `paper-expansion-panel` |
| Las secciones de una aplicación | `paper-navigation-drawer` |
| Filas con varias columnas | `paper-table` |

## Uso básico

Unos nodos van dentro de otros. `selected` es el `value` del elegido.

```html demo
<paper-tree aria-label="Categorías" selected="te">
  <paper-tree-node label="Bebidas" value="bebidas" expanded>
    <paper-tree-node label="Café" value="cafe"></paper-tree-node>
    <paper-tree-node label="Té" value="te"></paper-tree-node>
  </paper-tree-node>
  <paper-tree-node label="Dulces" value="dulces"></paper-tree-node>
</paper-tree>

<script type="module">
  import '@peipers/paper-tree';
</script>
```

```js check
const arbol = stage.querySelector('paper-tree');
await settle(arbol);
equal(arbol.selectedItem.label, 'Té', 'de entrada');
stage.querySelector('[value=dulces]').shadowRoot.getElementById('row').click();
equal(arbol.selected, 'dulces', 'al pulsar otro');
```

## Ejemplos

### Hacer algo al elegir

`tree-select` lleva el nodo y su valor.

```html demo
<paper-tree id="provincias" aria-label="Lugares">
  <paper-tree-node label="Galicia" value="galicia" expanded>
    <paper-tree-node label="Lugo" value="lugo"></paper-tree-node>
    <paper-tree-node label="Vigo" value="vigo"></paper-tree-node>
  </paper-tree-node>
</paper-tree>
<p id="lugar" role="status">Sin elegir</p>

<script type="module">
  document.getElementById('provincias').addEventListener('tree-select', (event) => {
    document.getElementById('lugar').textContent = event.detail.node.label;
  });
</script>
```

```js check
await settle(stage.querySelector('paper-tree'));
stage.querySelector('[value=vigo]').shadowRoot.getElementById('row').click();
await until(() => stage.querySelector('#lugar').textContent === 'Vigo', 'avisa');
```

### Abrir y cerrar todo

```html demo
<paper-button id="abrir-todo">Abrir todo</paper-button>
<paper-button id="cerrar-todo">Cerrar todo</paper-button>

<paper-tree id="plantas" aria-label="Plantas">
  <paper-tree-node label="Árboles">
    <paper-tree-node label="Roble"></paper-tree-node>
  </paper-tree-node>
  <paper-tree-node label="Flores">
    <paper-tree-node label="Rosa"></paper-tree-node>
  </paper-tree-node>
</paper-tree>

<script type="module">
  const plantas = document.getElementById('plantas');
  document.getElementById('abrir-todo').onclick = () => plantas.expandAll();
  document.getElementById('cerrar-todo').onclick = () => plantas.collapseAll();
</script>
```

```js check
const arbol = stage.querySelector('paper-tree');
await settle(arbol);
stage.querySelector('#abrir-todo').click();
equal(arbol.visibleNodes.length, 4, 'abiertos');
stage.querySelector('#cerrar-todo').click();
equal(arbol.visibleNodes.length, 2, 'cerrados');
```

### Cargar los hijos al abrir

`branch` pone la flecha antes de que haya hijos, y `tree-expand` avisa de que se va a abrir.

```html demo
<paper-tree id="correo" aria-label="Correo">
  <paper-tree-node label="Etiquetas" icon="label" branch></paper-tree-node>
</paper-tree>

<script type="module">
  document.getElementById('correo').addEventListener('tree-expand', (event) => {
    const { node } = event.detail;
    if (node.childNodesList.length) return;
    for (const label of ['Trabajo', 'Viajes']) {
      const child = document.createElement('paper-tree-node');
      child.label = label;
      node.append(child);
    }
  });
</script>
```

```js check
const nodo = stage.querySelector('paper-tree-node');
await settle(nodo);
nodo.shadowRoot.querySelector('.toggle').click();
await until(() => nodo.expanded && nodo.childNodesList.length === 2, 'los dos hijos');
```

## Anatomía

```html anatomy
<paper-tree aria-label="Archivos" selected="Índice" style="width: 200px">
  <paper-tree-node label="Textos" expanded>
    <paper-tree-node label="Índice"></paper-tree-node>
  </paper-tree-node>
  <paper-tree-node label="Fotos"></paper-tree-node>
</paper-tree>
```

1. **Árbol** (`:host`, arriba): no pinta nada; reparte el foco y la elección.
2. **Nodo** (`paper-tree-node[expanded]`, derecha): su fila y, debajo, sus hijos.
3. **Nodo elegido** (`paper-tree-node[selected]`, izquierda): un tinte del color principal en la fila entera.

Las partes de cada fila están en `paper-tree-node`.

## Estructura interna

```html structure
<slot></slot>
```

## Estilos internos

<!-- css :host -->

## Personalización

Los colores y las medidas son de los nodos. Puestos en el árbol valen para todos.

```html demo
<style>
  .compacto {
    --paper-tree-node-height: 28px;
    --paper-tree-node-indent: 16px;
    --paper-tree-node-selected-color: light-dark(#00695c, #80cbc4);
  }
</style>

<paper-tree class="compacto" aria-label="Capítulos" selected="Dos">
  <paper-tree-node label="Libro" expanded>
    <paper-tree-node label="Uno"></paper-tree-node>
    <paper-tree-node label="Dos"></paper-tree-node>
  </paper-tree-node>
</paper-tree>
```

```js check
const arbol = stage.querySelector('paper-tree');
await until(() => arbol.selectedItem, 'el elegido');
const fila = arbol.selectedItem.shadowRoot.getElementById('row');
equal(fila.offsetHeight, 28, 'el alto');
equal(getComputedStyle(fila).color, 'rgb(0, 105, 92)', 'el color');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Sin elegir | De serie | Filas normales | `selected` vacío | Su nombre |
| Con uno elegido | Pulsar un nodo, Intro o Espacio | La fila, teñida | `selected-changed`, `tree-select` | El nodo, como elegido |
| Nodo abierto | La flecha, dos clics o el teclado | Sus hijos | `expanded-changed` | El nodo, expandido |
| Nodo con el foco | Tabulador o las flechas | Un borde en la fila | — | El nodo, su nivel y si está abierto |

## Accesibilidad

- **Papel.** `tree`, y cada nodo, `treeitem` con su nivel.
- **Nombre.** Póngale `aria-label` o `aria-labelledby`: no toma ninguno por su cuenta.
- **Foco.** Con el tabulador se entra a un solo nodo: el último que lo tuvo, el elegido o el primero.

| Tecla | Qué hace |
| --- | --- |
| Flechas arriba y abajo | Van de un nodo a otro, de los que se ven |
| Flecha derecha | Abre el nodo o, si ya lo está, entra en su primer hijo |
| Flecha izquierda | Lo cierra o, si ya lo está, sube al de arriba |
| Inicio y Fin | Van al primero y al último |
| Intro y Espacio | Lo eligen |
| Una letra o varias | Van al nodo que empieza así |
| `*` | Abre todos los de su nivel |

De derecha a izquierda, las flechas de los lados se cambian. Los nodos deshabilitados se saltan.

## Encaja con

- `paper-card` y `paper-listbox`: en una tarjeta o en una fila, elegir y desplegar son del árbol. <!-- prueba: paper-tree en una tarjeta, en pestañas y en una fila: elegir y desplegar son del árbol -->
- `paper-tree-node`: se pueden añadir nodos con el árbol en marcha. <!-- prueba: branch: la flecha sin hijos, y tree-expand cancelable para cargarlos -->

## Dependencias

- `paper-tree-node`: cada nodo.

## Limitaciones

- Se elige un solo nodo.
- Elegir por `selected` un nodo que está dentro de otro cerrado no lo abre.
- Pone todos los nodos en la página. Con miles, cárguelos al abrir.
- No se arrastran los nodos de un sitio a otro.
