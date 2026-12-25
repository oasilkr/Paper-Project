Un conjunto de iconos sacado de una sola imagen. Se dice en qué orden están y `iron-icon` enseña el trozo de cada uno.

## Demostración

```html playground size width icons
<iron-iconset name="formas" src="../../../../elements/demo-assets/iconset-shapes.svg"
  width="96" size="24" icons="circulo cuadro monte estrella amor rombo"></iron-iconset>
<iron-icon icon="formas:circulo"></iron-icon>
<iron-icon icon="formas:estrella"></iron-icon>
<iron-icon icon="formas:amor"></iron-icon>
```

## Cuándo usarlo

Cuando los iconos ya vienen así, en un PNG. Para los nuevos es mejor `iron-iconset-svg`: toman el color del texto y se ven nítidos a cualquier tamaño.

## Uso básico

```html demo
<iron-iconset name="figuras" src="../../../../elements/demo-assets/iconset-shapes.svg"
  width="96" size="24" icons="circulo cuadro monte estrella"></iron-iconset>

<iron-icon icon="figuras:monte"></iron-icon>

<script type="module">
  import '@peipers/iron-iconset';
  import '@peipers/iron-icon';
</script>
```

```js check
const icono = stage.querySelector('iron-icon');
await until(() => icono.style.backgroundPosition === '-48px 0px', 'el tercero');
```

## Configuración

| Se escribe | Qué hace |
| --- | --- |
| `name` | El nombre del conjunto. Sin él no se puede usar |
| `src` | La imagen |
| `icons` | Los nombres, en el orden de la imagen: de izquierda a derecha y de arriba abajo |
| `size` | El lado de cada icono. De serie, 24 |
| `width` | El ancho de la imagen. Hace falta si van en varias filas |

## Entrada y salida

| Entra | Sale |
| --- | --- |
| Una imagen y sus nombres | El fondo y el tamaño de cada `iron-icon` |

## Ejemplos

### Los mismos en otro color

Si la imagen trae otra versión de los iconos más abajo o más a la derecha, `<property>` dice cuánto hay que moverse y le pone nombre. `iron-icon` la elige con `theme`.

```html demo
<iron-iconset name="signos" src="../../../../elements/demo-assets/iconset-shapes.svg"
  width="96" size="24" icons="circulo cuadro monte estrella amor">
  <property theme="rojo" offset-x="0" offset-y="48"></property>
</iron-iconset>

<iron-icon icon="signos:amor"></iron-icon>
<iron-icon icon="signos:amor" theme="rojo"></iron-icon>
```

```js check
const [azul, rojo] = stage.querySelectorAll('iron-icon');
await until(() => azul.style.backgroundPosition === '0px -24px', 'segunda fila');
equal(rojo.style.backgroundPosition, '0px -72px', '48 px más abajo');
```

### En botones y filas

```html demo
<iron-iconset name="marcas" src="../../../../elements/demo-assets/iconset-shapes.svg"
  width="96" size="24" icons="circulo cuadro monte estrella amor rombo"></iron-iconset>

<paper-icon-button icon="marcas:estrella" alt="Favorito"></paper-icon-button>
<paper-listbox aria-label="Marcas">
  <paper-icon-item>
    <iron-icon icon="marcas:rombo" slot="item-icon"></iron-icon> Rombo
  </paper-icon-item>
</paper-listbox>
```

```js check
const rombo = stage.querySelector('paper-icon-item iron-icon');
await until(() => rombo.style.backgroundPosition === '-24px -24px', 'el sexto');
```

## Casos límite

- **Por su puesto.** `icon="formas:0"` es el primero.
- **Un nombre que no está.** No se dibuja nada, y se quita el que hubiera.
- **Al quitarlo de la página**, su nombre deja de valer. Los iconos ya dibujados se quedan.

## Errores

Si la imagen no se puede cargar, queda el hueco. No se avisa: mire la dirección de `src`, que cuenta desde la página.

## Complejidad

Una petición para todos los iconos. Cada `iron-icon` solo cambia qué trozo enseña.

## Encaja con

- `iron-icon` y `paper-icon-button`: por su nombre. <!-- prueba: iron-icon y paper-icon-button lo usan -->
- Otros elementos, con `applyIcon`: por nombre, por puesto o ampliado. <!-- prueba: applyIcon: posición por nombre o número, en filas, y con tema -->

## Dependencias

- `iron-meta`: registrarse con su nombre, para que `iron-icon` lo encuentre.

## Diferencias con Polymer

Hace lo de `@polymer/iron-iconset` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Al cambiar a un icono que no existe, se quedaba el anterior | Se quita |
| Al quitar el conjunto de la página, seguía registrado | Deja de estarlo |

## Limitaciones

- El color es el de la imagen: el del texto no lo cambia.
- Los iconos tienen que ser cuadrados, iguales y sin separación entre ellos.
- En pantallas muy nítidas, un PNG a su tamaño justo se ve borroso.
