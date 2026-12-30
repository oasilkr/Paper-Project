# Accesibilidad

Los componentes traen el papel, el teclado y el foco. A usted le toca lo que solo sabe su página: cómo se llama cada cosa.

## Lo que tiene que poner usted

**Un nombre a todo.** Lo que lleva texto ya lo tiene. Lo demás lo necesita:

```html demo
<paper-icon-button icon="delete" aria-label="Borrar el pedido 1042">
</paper-icon-button>
<paper-slider value="30" aria-label="Volumen"></paper-slider>
<paper-listbox aria-label="Bandejas">
  <paper-item>Recibidos</paper-item>
</paper-listbox>
```

```js check
const nombres = [...stage.querySelectorAll('[aria-label]')].map((one) => one.localName).join();
equal(nombres, 'paper-icon-button,paper-slider,paper-listbox', 'los tres con nombre');
```

| Pieza | De dónde sale su nombre |
| --- | --- |
| Un campo | `label`, un `<label>`, un `iron-label` o `aria-label` |
| Un botón, una casilla, una pestaña | Su texto. Si solo hay un icono, `aria-label` |
| Una lista, un árbol, una tabla, un grupo de opciones | `aria-label` o `aria-labelledby` |
| Un diálogo | Su primer encabezado, o `aria-label` |
| Una acción de una fila | Diga de cuál es: «Borrar Recibidos», no «Borrar» |

**El idioma.** Con `lang` en `<html>` un lector de pantalla pronuncia bien, y los componentes escriben las fechas y sus propios textos en él.

**Un texto en los errores.** `error-message` se lee junto al campo. Que diga qué hay que hacer.

**El contraste** de sus colores. Los de serie están en [Colores](../foundations/colors.md).

## El teclado

Todo se puede hacer sin ratón. Las teclas son las mismas en toda la biblioteca:

| Tecla | Qué hace |
| --- | --- |
| Tabulador | Pasa de un control a otro. Una lista, unas pestañas o un árbol son una sola parada |
| Flechas | Se mueven por dentro de esa parada |
| Inicio y Fin | Van al primero y al último |
| Intro y Espacio | Pulsan o eligen |
| Una letra | En una lista, va a lo que empieza así |
| Escape | Cierra lo último que se abrió |

De derecha a izquierda, las flechas de los lados se cambian. Lo particular de cada componente está en su página, en «Accesibilidad».

Para los atajos de su aplicación está `iron-a11y-keys`.

## El foco

- Se ve siempre: con una onda, un velo o un contorno.
- Al abrir un menú o una lista, va dentro; al cerrar, vuelve a donde estaba. En `paper-dialog` la vuelta se pide con `restore-focus-on-close`.
- Si se va lo que lo tenía, como una fila que se borra, pasa a lo que ocupa su lugar.

No quite el contorno del foco en su CSS. Si no le gusta, cámbielo por otro que se vea igual de bien.

## Avisar de lo que cambia

Lo que cambia lejos del foco no se oye. `paper-toast` y `paper-snackbar` se anuncian solos. Para lo demás está `iron-a11y-announcer`:

```js
import { IronA11yAnnouncer } from '@peipers/iron-a11y-announcer';

IronA11yAnnouncer.requestAvailability();
IronA11yAnnouncer.instance.announce('Tres resultados');
```

## Los ajustes de la persona

| Pide | Los componentes |
| --- | --- |
| Menos movimiento | No desplazan ni agrandan nada poco a poco |
| Alto contraste, o colores forzados | Dibujan bordes y contornos donde había sombras y fondos |
| Más zoom | Crecen con la página |

## Qué se ha comprobado y qué no

Se comprueba solo, en cada cambio:

- que cada control tiene nombre y papel, y que el foco no se escapa ni se pierde;
- que axe-core no encuentra problemas nuevos en los componentes ni en estas páginas;
- que con menos movimiento nada se mueve, y que con alto contraste los estados se distinguen.

No se ha pasado una auditoría de accesibilidad ni una sesión completa con cada lector de pantalla. Por eso no decimos que cumpla una norma: pruebe su aplicación como la va a usar su gente.

Se conocen dos cosas que no llegan a lo recomendado: el blanco sobre rosa de `paper-badge`, y el Intro de `paper-checkbox`, que la cambia en vez de enviar el formulario. Las dos son como en Polymer.
