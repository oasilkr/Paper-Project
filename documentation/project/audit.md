# Auditoría del repositorio

Lo que hay, lo que falta y lo que conviene arreglar, visto al preparar la documentación. Es del 24 de diciembre de 2026, sobre la versión 1.3.0. Desde ese día, los fallos de los componentes que aparecen al documentar se corrigen; aquí queda qué se encontró y qué se hizo.

## Qué hay

| Familia | Paquetes | Etiquetas | De Polymer | Pruebas propias |
| --- | --- | --- | --- | --- |
| `paper` | 57 | 77 | 28 | 1083 |
| `iron` | 46 | 30 | 34 | 400 |
| `neon` | 1 | 20 | 1 | 25 |
| `app` | 5 | 18 | 5 | 48 |
| `font` | 2 | 0 | 2 | 6 |
| Total | 111 | 145 | 70 | 1562 |

- `gold` no tiene ningún elemento.
- 71 paquetes son visuales, 15 no se ven, 1 es de animaciones y 24 son código que comparten los demás.
- Aparte hay pruebas de conjunto: de compatibilidad, formularios, accesibilidad, contraste, movimiento y dibujo.
- Ningún paquete depende de otro en círculo. El más usado es `iron-behaviors`: lo necesitan 56.
- La única dependencia de fuera es `lit`.

La lista entera, con lo que hace cada uno, está en [Componentes](../components/index.md).

### Sin pruebas propias

`iron-behaviors`, `iron-menu-behavior`, `iron-range-behavior`, `paper-navigation-item`, `paper-segment`, `paper-styles` y `paper-tree-node`. Son piezas de otros paquetes y se prueban con ellos.

## Qué documentación había

- La portada y el `README.md` de Paper, que genera el exportador.
- Una demostración en 96 paquetes. No la tienen 14 que solo son código o piezas de otros, ni `paper-navigation-item`.
- Los comentarios de cada clase, de los que sale el catálogo que leen los editores.

No había sitio, ni una página por componente, ni una lista de cambios.

## Cuánto está descrito

La API sale de los comentarios del código. Esto es lo que ya tiene descripción:

| Qué | Hay | Con descripción |
| --- | --- | --- |
| Atributos | 1352 | 77 % |
| Métodos | 669 | 81 % |
| Eventos | 508 | 94 % |
| Slots | 133 | 82 % |
| Partes | 234 | 59 % |
| Variables CSS | 405 | 80 % |

Una página no se publica hasta que su API está descrita entera. Es el trabajo más largo de las fases que quedan: de los 87 paquetes con etiquetas, 50 están completos. Los que más piden son `paper-date-picker`, `paper-input`, `paper-dropdown-menu`, `neon-animation` y `app-media`.

## Hallazgos en los componentes

### Corregidos

Cada uno tiene su prueba, que fallaba antes del arreglo. Lo que cambia para quien los usa está en [Cambios](../changes.md).

| Dónde | Qué pasaba |
| --- | --- |
| `paper-autocomplete`, `paper-country-picker`, `paper-search`, `paper-timepicker` | Intro no enviaba el formulario |
| `paper-input`, `paper-date-picker` | Intro enviaba aunque el `paper-button` de envío estuviera deshabilitado |
| `paper-autocomplete` y los que lo heredan | Con `scroll-behavior: smooth`, la lista de un campo que no se veía salía con alto 0; y al estrecharse abierta, quedaba desplazada |
| `paper-button` | Al enviar, `event.submitter` era nulo y no viajaba su `name` |
| `paper-button` | Uno plano con `toggles` se veía igual activo que en reposo, y el foco solo se notaba en la negrita |
| `app-drawer` | Un `aria-label` puesto en él no decía nada |
| `--divider-color`, `--secondary-text-color` | Cuatro y tres valores de reserva distintos. Queda uno de cada, salvo el `#6b6b6b` de `paper-search`: sobre su fondo gris, `#737373` no llega al contraste mínimo |
| `iron-group`, `paper-dropdown-menu-multi`, `paper-page-indicator` | Sus comentarios decían que unos eventos no burbujean, y sí lo hacen |
| `paper-badge` | Dentro de algo ampliado se iba de la esquina: medía en píxeles de pantalla y se colocaba en los suyos |
| `paper-progress` | Con `circular` no hacía caso de `--paper-progress-transition-delay` |
| `paper-avatar` | Con `name`, cambiaba el `aria-label` que hubiera puesto la página |
| `paper-chip` | Al quitar una con el teclado, el foco volvía al principio de la página |
| `paper-tooltip` | Dentro de un botón salía en mayúsculas, y dentro de una fila elegida, en negrita |
| `paper-dialog-scrollable` | Si el diálogo tenía su propio `max-height`, no se encogía la zona: se desplazaba el diálogo entero |
| `paper-segment` | El fondo de la opción elegida era índigo aunque la página cambiara el color principal; sin texto, el icono no quedaba centrado |
| `paper-paginator` | Con el teclado, al llegar a la última página se perdía el foco |
| `paper-card-stack` | Con un botón dentro de la tarjeta, al pasar a la siguiente se perdía el foco |
| `paper-toast`, `paper-snackbar`, `paper-side-sheet` | Al cerrarse con el foco dentro, se perdía |
| `paper-snackbar` | Pedía 344 px de ancho: en una ventana de 360 perdía el margen, y en una de 320 se salía |
| `paper-navigation-rail` | Con `modal`, el tabulador se salía si el pie llevaba un enlace normal |
| `paper-input` y los que lo usan | El mensaje de error salía de la caja del campo y pisaba lo que hubiera debajo, como en Polymer; uno largo no pasaba de renglón |
| `paper-radio-group` | Con `required` en sus botones, elegido uno seguían faltando los demás |
| `paper-radio-button` | No válido, se veía igual |
| `paper-segmented-button`, `paper-app-bar` flotante | Esquinas de 20 y 32 px; ahora de 2, como los demás |
| `paper-menu` | Abierto con `opened` o `open()`, salía en la esquina de la ventana y el foco no volvía |
| `paper-menu` | Ni él ni sus submenús tenían nombre |
| `paper-tree` | Los nodos con `slot="label"` y sin `value` se elegían todos a la vez |
| `paper-tree` | Un doble clic en la flecha la cambiaba tres veces |
| `paper-tree-node` | El fondo del elegido era índigo con cualquier color principal |
| `paper-app-bar` | El titular se partía en varios renglones antes de que una acción pasara al menú, y el botón de delante se estrechaba |
| `paper-app-bar` | Una acción que ya estaba en el menú no se deshabilitaba allí con la suya, y otro titular no rehacía el reparto |
| `paper-stepper` | Al pulsar «Siguiente» se perdía el foco |
| `paper-stepper` | Sus cinco variables de color no salían en la API |
| `paper-search` | Con un valor puesto de entrada, por código o elegido, no salía el botón de borrar |
| `paper-search` | A pantalla completa, al botón de volver no se llegaba con el teclado |
| `paper-carousel` | Un enlace pasaba a ser un grupo, y una imagen perdía su `alt` |

### Pendientes

| Dónde | Qué pasa | Por qué sigue así |
| --- | --- | --- |
| `paper-button` | Un color de fondo puesto desde fuera se queda también al deshabilitarlo | Manda el estilo de la página; explicado en su página |
| 33 variables del tema | Existen solo como valor de reserva | Se definen con el tema oscuro |
| 6 eventos | No se ha podido leer su tipo. Son de `iron-image`, `iron-localstorage` y `paper-textarea` | Se arregla al escribir la página de cada uno |
| `paper-autocomplete` | El atributo `focused`, que los campos se ponen solos, no sale en su API | Se arregla al escribir la página de cada campo |

## Lo que falta en el proyecto

- Una licencia. Mientras no la haya, la documentación y los paquetes siguen siendo privados.
- Decir qué navegadores se admiten, y probarlo. Las pruebas corren en uno de la familia de Chrome.
- Una guía para usarlo con Angular, React o Vue.
- La portada y el `README.md` de Paper dan cuentas distintas de los mismos elementos: cada uno los cuenta a su manera.

## Decisiones

Tomadas el 24 de diciembre de 2026:

- Habrá tema oscuro.
- Se corrigen todos los hallazgos, según van apareciendo.
- Las esquinas de `paper-segmented-button` y de la barra flotante de `paper-app-bar` son de 2 px. `paper-carousel` se queda con las suyas, de 12.
- El mensaje de error de los campos abre su sitio solo cuando sale.
- Un `paper-radio-button` no válido se pone rojo.
- Se quedan como están las esquinas de 4 px de `paper-snackbar`, `paper-bottom-sheet`, `paper-menu` y las filas de `paper-tree`, y el título de `paper-bottom-sheet`, 8 px más adentro que las filas de su lista.

Pendiente: los colores del tema oscuro.
