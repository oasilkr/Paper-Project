# Auditoría del repositorio

Lo que hay, lo que falta y lo que conviene arreglar, visto al preparar la documentación. Es del 24 de diciembre de 2026, sobre la versión 1.3.0. Desde ese día, los fallos de los componentes que aparecen al documentar se corrigen; aquí queda qué se encontró y qué se hizo.

## Qué hay

| Familia | Paquetes | Etiquetas | De Polymer | Pruebas propias |
| --- | --- | --- | --- | --- |
| `paper` | 57 | 77 | 28 | 1160 |
| `iron` | 46 | 30 | 34 | 422 |
| `neon` | 1 | 20 | 1 | 25 |
| `app` | 5 | 18 | 5 | 54 |
| `font` | 2 | 0 | 2 | 6 |
| Total | 111 | 145 | 70 | 1667 |

- `gold` no tiene ningún elemento.
- 71 paquetes son visuales, 15 no se ven, 1 es de animaciones y 24 son código que comparten los demás.
- Aparte hay pruebas de conjunto: de compatibilidad, formularios, accesibilidad, contraste, movimiento y dibujo.
- Ningún paquete depende de otro en círculo. El más usado es `iron-behaviors`: lo necesitan 62.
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

La API sale de los comentarios del código. Esto es lo que ya tiene descripción, contado como lo cuenta el generador: de un evento, decir solo qué lleva o si burbujea no basta.

| Qué | Hay | Con descripción |
| --- | --- | --- |
| Atributos | 1401 | 100 % |
| Métodos | 669 | 100 % |
| Eventos | 510 | 100 % |
| Slots | 134 | 100 % |
| Partes | 237 | 100 % |
| Variables CSS | 393 | 100 % |

Una página no se publica hasta que su API está descrita entera. Los 87 paquetes con etiquetas están completos, y los 111 tienen su página.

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
| `paper-segmented-button`, `paper-app-bar` flotante | Esquinas de 20 y 32 px; ahora de 6 y de 2 |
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
| `paper-slider-range` | Al restablecer el formulario, o al volver a la página, las bolas no iban a su sitio |
| `paper-slider`, `paper-slider-range` | Con `step="0"` las teclas no hacían nada |
| `paper-color-picker` | Un `paper-swatch-picker` puesto dentro no le pasaba el color sin un guion de la página |
| `paper-color-picker` | Pulsar su `<label>` no llevaba a él |
| `paper-color-picker` | `change` salía también sin haber cambiado el color, y el campo podía enseñar un código que no era el suyo |
| `paper-color-picker`, `paper-swatch-picker` | No leían los colores `oklch()`, `lab()`, `color()` ni `color-mix()`, y una variable salía negra |
| `paper-swatch-picker` | Cerca del borde de abajo salía recortado: se veían 65 de sus 550 px |
| `paper-swatch-picker` | Escape al cambiar el nombre de una paleta cerraba el panel y el diálogo de debajo |
| `paper-swatch-picker` | Sin color elegido no se llegaba a las muestras con el teclado; `color-list` con comas no daba ningún color; con pocas columnas el panel se ensanchaba |
| `paper-dropdown-menu`, `paper-dropdown-menu-light` | No avisaban con `change`, y al pasar de una opción a otra daban antes un aviso con el valor vacío |
| `paper-dropdown-menu` y su familia | Si cambiaba el texto de la opción elegida, el campo seguía con el de antes |
| `paper-dropdown-menu-light` | `placeholder` no se pintaba. En Polymer, tampoco |
| `paper-table` | Al irse la fila que tenía el foco, este se perdía; dentro de un shadow root, también al ordenar |
| `paper-table` | Sin `locale`, las cifras y las fechas salían en el idioma del navegador, no en el de la página |
| `paper-date-picker`, `paper-timepicker`, `paper-dropdown-menu-multi` | Si no cabía debajo, el panel se abría al lado del campo aunque cupiera encima |
| `paper-calendar` | Al pasar de mes hasta el límite, la flecha se deshabilitaba con el foco dentro y el foco se perdía |
| `paper-date-picker` | Alt+Abajo tras escribir una fecha abría el calendario en la de antes |
| `paper-timepicker` | `min` y `max` no acotaban `options` ni las columnas, y la flecha abajo tras escribir una hora llevaba a la de antes |
| `paper-input`, `paper-textarea` | El contador no se enteraba si cambiaba `maxlength` |
| `paper-input` y los demás campos | Con un `paper-icon-button` o un `paper-swatch-picker` en `prefix` o en `suffix` medían 16 px más, y con un `paper-menu-button`, 32. En uno estrecho con dos piezas, la segunda bajaba a otro renglón |
| `iron-input` | Lo que `allowed-pattern` rechaza se anunciaba siempre en inglés |
| `app-header-layout`, `app-drawer-layout` | Un diálogo modal en el contenido quedaba debajo de su propio fondo, y la barra tapaba lo que se abriera cerca de ella |
| `iron-overlay-behavior` | Un Escape pulsado justo al cerrar una lista no llegaba al diálogo de debajo |
| Todos los que se enlazan por `id` | Buscaban una sola vez el de `for`, `from` o `scroll-target`: si llegaba después, o se cambiaba por otro, no se enlazaban nunca |
| `iron-collapse` | Un botón de `trigger` que llegaba después no decía si estaba abierto |
| `iron-iconset`, `iron-iconset-svg` | Cambiar el conjunto no redibujaba los iconos que ya lo usaban |
| `iron-input`, `iron-form` | Al restablecer el formulario, `bind-value` se quedaba con lo escrito |
| `paper-input-container` | Con un `iron-input` dentro se veía el marco del campo del navegador, y tapaba la etiqueta |
| `iron-filter` | Una casilla en `where-from` quitaba todas las filas escritas en el HTML |
| `paper-toast`, `paper-snackbar` | Cerrado antes de que empezara su transición, no acababa de cerrarse nunca |
| `app-drawer` | Al cerrarse, el foco no volvía al botón que lo abrió. En Polymer, tampoco |
| `app-indexeddb-mirror` | Con `from`, no tomaba nada de `iron-sort` y de los demás guardaba la lista sin tratar |
| `app-media-audio` | Un `<audio>` conectado quedaba mudo, y una segunda pieza que lo escuchara fallaba. En Polymer también |
| `app-media-recorder` | `start()` mientras grababa dejaba vacía la grabación nueva |

### Pendientes

| Dónde | Qué pasa | Por qué sigue así |
| --- | --- | --- |
| `paper-button` | Un color de fondo puesto desde fuera se queda también al deshabilitarlo | Manda el estilo de la página; explicado en su página |
| 33 variables del tema | Existen solo como valor de reserva; están descritas en «Las variables del tema» | Se definen con el tema oscuro |
| Toda la biblioteca | Quitar un atributo deja su propiedad vacía, no con su valor de serie: un `paper-paginator` al que se le quita `page-size-label` se queda sin rótulo | En Polymer pasa igual; hay que decidir si se cambia en todos a la vez |
| `paper-autocomplete` | El atributo `focused`, que los campos se ponen solos, no sale en su API | Se arregla al escribir la página de cada campo |

## Lo que falta en el proyecto

- Una licencia. Mientras no la haya, la documentación y los paquetes siguen siendo privados.
- Probar en Firefox y en Safari. Las versiones que se admiten ya están dichas en la guía de navegadores, pero las pruebas solo corren en uno de la familia de Chrome.
- Probar la guía de React y la de Vue: salen de su documentación. La de Angular está probada.
- La portada y el `README.md` de Paper dan cuentas distintas de los mismos elementos: cada uno los cuenta a su manera.

## Decisiones

Tomadas el 24 de diciembre de 2026:

- Habrá tema oscuro.
- Se corrigen todos los hallazgos, según van apareciendo.
- Las esquinas de `paper-segmented-button` son de 6 px, y las de la barra flotante de `paper-app-bar`, de 2. `paper-carousel` se queda con las suyas, de 12.
- El mensaje de error de los campos abre su sitio solo cuando sale.
- Un `paper-radio-button` no válido se pone rojo.
- Se quedan como están las esquinas de 4 px de `paper-snackbar`, `paper-bottom-sheet`, `paper-menu` y las filas de `paper-tree`, y el título de `paper-bottom-sheet`, 8 px más adentro que las filas de su lista.

Pendiente: los colores del tema oscuro.
