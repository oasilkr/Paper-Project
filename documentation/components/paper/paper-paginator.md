Los controles para pasar las páginas de unos datos: cuántas filas se ven, cuáles son y los botones para ir a otras.

## Demostración

```html playground total page-size page-sizes page-size-label info-format first-last --paper-paginator-color --paper-paginator-size-width
<paper-paginator total="120" page-sizes="10, 25, 50"></paper-paginator>
```

## Cuándo usarlo

Debajo de una tabla o de una lista larga, cuando importa saber cuántos datos hay y volver a un sitio concreto.

| Si hace falta | Es mejor |
| --- | --- |
| Pasar unas pocas páginas con contenido distinto | `paper-page-indicator` |
| Que la lista siga sin fin | `iron-scroll-threshold` |
| Pasos que van en orden | `paper-stepper` |

## Uso básico

`iron-paginate` parte los datos y `for` lo une a los controles, sin script entre ellos.

```html demo
<iron-paginate id="trozos" page-size="3"></iron-paginate>
<paper-table from="trozos" aria-label="Rutas">
  <paper-column key="ruta" label="Ruta"></paper-column>
</paper-table>
<paper-paginator for="trozos" page-sizes="3, 5"></paper-paginator>

<script type="module">
  import '@peipers/paper-paginator';
  import '@peipers/paper-table';
  import '@peipers/iron-paginate';

  document.getElementById('trozos').items = [
    { ruta: 'Faro' }, { ruta: 'Puerto' }, { ruta: 'Playa' }, { ruta: 'Mirador' },
    { ruta: 'Mercado' }, { ruta: 'Museo' }, { ruta: 'Estación' }, { ruta: 'Parque' },
  ];
</script>
```

```js check
const paginador = stage.querySelector('paper-paginator');
await until(() => paginador.info.total === 8, 'los datos');
paginador.go('next');
await until(() => stage.querySelector('paper-table').textContent.includes('Mercado'), 'la segunda');
equal(`${paginador.info.from}-${paginador.info.to}`, '4-6', 'las filas que se ven');
```

## Ejemplos

### Pedir cada página a un servidor

Sin `for`, avisa con `page-changed` y la página pide lo que toque.

```html demo
<paper-paginator id="pedidos" total="42" page-size="10"></paper-paginator>
<p id="pedido">Página 1</p>

<script type="module">
  document.getElementById('pedidos').addEventListener('page-changed', (event) => {
    document.getElementById('pedido').textContent = `Página ${event.detail.page}`;
  });
</script>
```

```js check
stage.querySelector('paper-paginator').go('next');
equal(stage.querySelector('p').textContent, 'Página 2', 'avisa');
```

### Con otro texto

```html demo
<paper-paginator total="42" info-format="Página {page} de {pageCount}" first-last>
</paper-paginator>
```

```js check
const paginador = stage.querySelector('paper-paginator');
await settle(paginador);
equal(paginador.shadowRoot.querySelector('[part=info]').textContent, 'Página 1 de 5', 'el texto');
```

### Sin saber cuántos hay

Sin `total`, el botón de siguiente no se apaga nunca: quien sabe que no hay más es la página.

```html demo
<paper-paginator page-size="20"></paper-paginator>
```

```js check
const paginador = stage.querySelector('paper-paginator');
await settle(paginador);
equal(paginador.shadowRoot.querySelector('[part=info]').textContent, '1–20', 'sin el total');
```

## Anatomía

```html anatomy
<paper-paginator total="42" page-sizes="10, 25"></paper-paginator>
```

1. **Filas por página** (`::part(size)`, arriba): solo con `page-sizes`.
2. **Qué se ve** (`::part(info)`, arriba): de 12 px.
3. **Botones** (`::part(buttons)`, abajo): dos, o cuatro con `first-last`.

Si no cabe en una línea, pasa a dos.

## Estructura interna

```html structure
<div part="root" role="group" aria-label="…">
  <!-- con page-sizes -->
  <span class="size" part="size">
    <span></span>
    <paper-dropdown-menu no-label-float no-animations>
      <paper-listbox slot="dropdown-content" attr-for-selected="value">
        <paper-item value="10"></paper-item>
        <paper-item value="25"></paper-item>
        <paper-item value="50"></paper-item>
      </paper-listbox>
    </paper-dropdown-menu>
  </span>
  <span class="info" part="info" aria-live="polite"></span>
  <span class="buttons" part="buttons">
    <!-- con first-last -->
    <paper-icon-button aria-label="Primera página"></paper-icon-button>
    <paper-icon-button aria-label="Página anterior"></paper-icon-button>
    <paper-icon-button aria-label="Página siguiente"></paper-icon-button>
    <!-- con first-last -->
    <paper-icon-button aria-label="Última página"></paper-icon-button>
  </span>
</div>
```

## Estilos internos

<!-- css :host -->

## Personalización

```html demo
<style>
  .paginas { --paper-paginator-color: light-dark(#212121, #fff); }
  .paginas::part(info) { font-weight: 500; }
</style>

<paper-paginator class="paginas" total="42"></paper-paginator>
```

```js check
const paginador = stage.querySelector('paper-paginator');
equal(getComputedStyle(paginador).color, 'rgb(33, 33, 33)', 'el color');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| En medio | `page` | Todos los botones | `info`, `page-changed` | «11–20 de 42» al cambiar |
| En la primera | `page` es 1 | El de anterior, apagado | `info.hasPrevious` es falso | Deshabilitado |
| En la última | No hay más | El de siguiente, apagado | `info.hasNext` es falso | Deshabilitado |
| Cargando | El `iron-paginate` espera datos | Nada | — | Ocupado |

## Accesibilidad

- **Papel.** Es un grupo con nombre, el de `label`. El texto de qué se ve se anuncia al cambiar.
- **Idioma.** Los textos están en español. Se cambian con `label`, `page-size-label`, `info-format` y los de cada botón.
- **Foco.** Si el botón que lo tiene se queda sin página, el foco pasa al contrario.

| Tecla | Qué hace |
| --- | --- |
| Tabulador | Va por el selector y los botones |
| Intro y Espacio | Pulsan el botón |

## Encaja con

- `iron-paginate` y `paper-table`: en la barra de abajo, pagina sus datos. <!-- prueba: paper-paginator en la barra de una tabla: pagina sus datos y la tabla sigue entera -->
- `paper-item`: en una fila, sus botones no la eligen. <!-- prueba: paper-paginator: en una fila, sus botones y su selector no eligen la fila; con for pasa las páginas -->
- `paper-dialog`: ni los botones ni el selector lo cierran. <!-- prueba: paper-paginator en un diálogo: sus botones y su selector no lo cierran -->
- Una lista que llega después, o se cambia por otra con el mismo `id`: la encuentra. <!-- prueba: el destino puede llegar después, y cambiarse por otro: paper-paginator, for -->

## Dependencias

- `iron-behaviors`: leer la lista de tamaños.
- `iron-icon`: los iconos de los botones.
- `iron-icons`: el dibujo de esos iconos.
- `paper-dropdown-menu`: el selector de filas.
- `paper-icon-button`: los botones.
- `paper-item`: cada tamaño.
- `paper-listbox`: la lista de tamaños.
- `paper-styles`: la letra.

## Limitaciones

- No lleva a una página por su número: solo a las de al lado y a los extremos.
- No parte los datos: eso es de `iron-paginate` o del servidor.
