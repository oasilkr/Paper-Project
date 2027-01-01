# Introducción

Paper es una biblioteca de componentes web con el aspecto de Material Design. Rehace los elementos de Polymer sobre Lit, y añade otros que Polymer no tenía.

Cada componente es una etiqueta de HTML. No hace falta ningún framework: se importa y se escribe.

```html demo
<paper-card heading="Pedido 1042">
  <div class="card-content">Tres cajas. Llega el jueves.</div>
  <div class="card-actions">
    <paper-button>Ver el pedido</paper-button>
  </div>
</paper-card>
```

```js check
const tarjeta = stage.querySelector('paper-card');
equal(tarjeta.shadowRoot.textContent.includes('Pedido 1042'), true, 'el título');
```

## Las piezas encajan

Es la idea de la biblioteca: cualquier componente se puede poner dentro de otro, solo con el marcado. Un menú va en una fila, una fila en una lista, la lista en un diálogo, y cada uno sabe qué clics, qué teclas y qué foco son suyos.

```html demo
<paper-listbox aria-label="Pedidos" selected="0">
  <paper-item>
    Pedido 1042
    <paper-toggle-button slot="item-action" aria-label="Avisar del 1042">
    </paper-toggle-button>
  </paper-item>
  <paper-item>
    Pedido 1043
    <paper-toggle-button slot="item-action" aria-label="Avisar del 1043">
    </paper-toggle-button>
  </paper-item>
</paper-listbox>
```

```js check
const lista = stage.querySelector('paper-listbox');
const segundo = stage.querySelectorAll('paper-toggle-button')[1];
await settle(lista);
segundo.click();
await until(() => segundo.checked, 'el interruptor cambia');
equal(String(lista.selected), '0', 'y la lista sigue en la primera');
segundo.checked = false;
```

Encienda el segundo interruptor: la fila elegida no cambia. Pulse la fila: cambia ella y no el interruptor.

## Las familias

| Empieza por | Qué trae |
| --- | --- |
| `paper-` | Lo que se ve: botones, campos, listas, menús, diálogos, tablas |
| `iron-` | Lo que no se ve o no tiene estilo propio: filtrar, ordenar, pedir datos, atajos de teclado |
| `app-` | La página entera: cajón y cabecera, direcciones, datos guardados, cámara |
| `neon-` | Las animaciones entre páginas |
| `xenon-` | Movimientos completos: un botón que se abre, una lista que cae |
| `font-` | La letra |

Hay además paquetes compartidos, como `paper-styles` o `iron-behaviors`. Los usan los componentes por dentro, y sirven para hacer los suyos.

## Cómo leer estas páginas

Lo que se ve en un ejemplo es el mismo código que tiene debajo, y se prueba solo cada vez que cambia la biblioteca. Las tablas de cada componente salen de su código.

Para empezar:

1. [Instalación](installation.md): cómo ponerlo en un proyecto.
2. [Uso](usage.md): atributos, eventos, huecos y enlaces entre piezas.
3. [Los colores de su aplicación](theming.md).

Si ya sabe qué busca, vaya a la [lista de componentes](../components/index.md).

## Qué conviene saber antes

- Los paquetes son privados y no tienen licencia todavía: solo los puede usar quien tenga acceso.
- Solo hay tema claro.
- Las pruebas corren en un navegador de la familia de Chrome. Lo que hace falta en los demás está en [Navegadores](../guides/browsers.md).
