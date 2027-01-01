# Cambios

Lo que ha cambiado en cada versión, de la más nueva a la más antigua. Lo de cada componente sale también en su página.

## 1.6.0

1 de enero de 2027.

- `paper-country-picker`: las banderas vienen ahora con el componente, son cuadradas y se ven igual en todos los sistemas; antes las ponía el sistema, y en Windows no salían. Se cargan aparte, cuando hay un país puesto o se abre la lista.

## 1.5.0

31 de diciembre de 2026.

- `xenon-animation`: nuevo. Diez movimientos, cada uno con su etiqueta: `xenon-reveal`, `xenon-burst`, `xenon-assemble`, `xenon-morph`, `xenon-fan`, `xenon-send`, `xenon-cascade`, `xenon-settle`, `xenon-widen` y `xenon-merge`.

## 1.4.0

29 de diciembre de 2026.

- Tema oscuro en todos los componentes: con `color-scheme` en la página, o en una parte de ella, usan sus colores oscuros. Sin ponerlo, nada cambia. Está en [Los colores de su aplicación](getting-started/theming.md#el-tema-oscuro).
- `paper-autocomplete`, `paper-country-picker`, `paper-search`, `paper-timepicker`: Intro envía el formulario, como en `paper-input`. Si hay una opción marcada, la elige.
- `paper-input`, `paper-date-picker`: con Intro se pulsa el botón de envío también si es un `paper-button`, y si está deshabilitado no se envía.
- `paper-button`: con `type="submit"`, su `name` y su `value` van con el formulario y en `event.submitter`. Uno plano se distingue cuando está activo o tiene el foco del teclado: lleva un velo del color de su letra.
- `paper-autocomplete`, `paper-country-picker`, `paper-search`: la lista vuelve a su sitio si cambia de tamaño estando abierta, y sale entera al llegar con el tabulador a un campo que no se veía.
- `paper-badge`: se coloca bien dentro de algo ampliado o que se abre creciendo; antes se iba de la esquina.
- `paper-progress`: `--paper-progress-transition-delay` vale también para el anillo.
- `paper-avatar`: un `aria-label` puesto por la página se respeta; antes lo cambiaba por `name`.
- `paper-tooltip`: dentro de un botón o de una fila elegida ya no toma sus mayúsculas ni su negrita.
- `paper-dialog-scrollable`: si el diálogo tiene su propio `max-height`, se encoge la zona, y el título y los botones se quedan a la vista; antes se desplazaba el diálogo entero.
- `paper-segment`: el fondo de la opción elegida es un tinte de su color, también con otro color principal; antes era siempre índigo. Solo con icono, este queda centrado.
- `paper-paginator`: si el botón que tiene el foco se queda sin página, el foco pasa al contrario; antes se perdía.
- `paper-card-stack`: si el foco estaba en la tarjeta que se va, pasa al primer control de la que llega; antes se perdía.
- `paper-navigation-rail`: con `modal`, el tabulador no sale tampoco cuando dentro hay enlaces o botones normales.
- `paper-input`, `paper-textarea`, `paper-dropdown-menu` y todos los campos: el mensaje de error abre su sitio al salir y lo devuelve al irse; antes se pintaba encima de lo que hubiera debajo. Si es largo, pasa de renglón.
- `iron-dropdown`: abierto, sigue a aquello de lo que cuelga si cambia de alto.
- `paper-radio-button`: cuando no vale, el borde se pone rojo, como en `paper-checkbox`. Color propio: `--paper-radio-button-error-color`.
- `paper-radio-group`: con `required` en sus botones basta con elegir uno; antes el formulario no se enviaba nunca.
- `paper-segmented-button`, `paper-segment`: las esquinas del grupo son de 6 px, y las opciones de los extremos las siguen, también con el foco.
- `paper-app-bar`: la barra flotante lleva las esquinas de 2 px de los demás.
- `paper-toast`, `paper-snackbar`: si se cierran con el foco dentro, por ejemplo al pulsar su botón, el foco vuelve a donde estaba; antes se perdía.
- `paper-snackbar`: en un teléfono cabe entera, con su margen a los dos lados; antes se salía por la derecha.
- `paper-side-sheet`: si no es modal y se cierra con el foco dentro, este vuelve a quien la abrió; antes se perdía.
- `paper-menu`: con `opened`, o con `open()` a secas, sale junto al elemento de `for` y devuelve el foco al cerrarse; antes salía en la esquina de la ventana.
- `paper-menu`: se llama como el botón que lo abre, y un submenú, como su fila; antes no tenía nombre.
- `paper-tree`: un nodo con `slot="label"` y sin `value` se identifica por lo escrito en él; antes, elegir uno marcaba todos los que estaban así. Un doble clic en la flecha abre y cierra; antes lo cambiaba tres veces.
- `paper-tree-node`: el fondo del elegido es un tinte de su color, también con otro color principal; antes era siempre índigo.
- `paper-app-bar`: el titular ya no se parte ni los botones se estrechan mientras haya acciones que puedan pasar al menú. El reparto se rehace si cambia el titular, y una acción del menú se deshabilita o cambia de texto con la suya.
- `paper-stepper`: al pulsar un botón del paso, el foco pasa a la cabecera del que llega; antes se perdía.
- `paper-search`: el botón de borrar sale también con un valor puesto de entrada, por código o elegido en la lista. A pantalla completa, al de volver se llega con el teclado.
- `paper-carousel`: un enlace, un botón o una imagen puestos como elemento siguen siendo lo que son para un lector de pantalla; antes pasaban a ser un grupo y una imagen perdía su texto.
- `paper-slider-range`: al restablecer el formulario, o al volver a la página, las bolas van a su valor; antes se quedaban donde estaban.
- `paper-slider`, `paper-slider-range`: con `step="0"`, cada tecla mueve una centésima del intervalo; antes no hacían nada.
- `paper-color-picker`: un `paper-swatch-picker` puesto dentro es su paleta, sin escribir nada más: elegir en ella cambia el color, y ella marca el del selector.
- `paper-color-picker`: `change` sale solo si el color es otro, el campo hexadecimal enseña siempre el color de verdad, y pulsar su `<label>` lleva el foco a él.
- `paper-color-picker`, `paper-swatch-picker`: leen también `oklch()`, `lab()`, `color()` y `color-mix()`. Una variable, que no se puede saber qué color es, se ignora; antes salía negra.
- `paper-swatch-picker`: si abajo no cabe, se abre hacia arriba, y a media ventana se corre lo justo; antes salía recortado.
- `paper-swatch-picker`: Escape al cambiar el nombre de una paleta, o al ir a borrarla, deja eso y nada más; antes cerraba el panel entero, y el diálogo donde estuviera.
- `paper-swatch-picker`: `color-list` se puede separar también con comas. Sin color elegido se llega a las muestras con el teclado, y con pocas columnas el panel ya no se ensancha.
- `paper-dropdown-menu`, `paper-dropdown-menu-light`: `change` cuando el usuario elige otra opción, como el `<select>` y como `paper-dropdown-menu-multi`.
- `paper-dropdown-menu`, `paper-dropdown-menu-light`, `paper-dropdown-menu-multi`: si cambia el texto de una opción elegida, el del campo también. Al pasar de una opción a otra, `value-changed` y `selected-item-changed` avisan una vez; antes salía otra con el valor vacío.
- `paper-dropdown-menu-light`: `placeholder` se ve; antes no hacía nada.
- `paper-table`: si se va la fila que tiene el foco, este pasa al mismo sitio de la que ocupa su lugar; antes se perdía. Ordenar lo conserva también dentro de un shadow root.
- `paper-table`: sin `locale`, las cifras, las fechas y el orden van en el idioma de la página, como en los demás; antes iban en el del navegador.
- `paper-date-picker`, `paper-date-picker-range`, `paper-timepicker`, `paper-dropdown-menu-multi`: si no cabe debajo del campo, el panel se abre encima; antes se iba al lado.
- `paper-calendar`: al llegar con una flecha al último mes que dejan `min` y `max`, el foco pasa a la flecha contraria; antes se perdía.
- `paper-date-picker`: Alt+Abajo tras escribir una fecha abre el calendario en ella; antes, en la que había.
- `paper-input`, `paper-textarea`: el contador sigue a `maxlength` si cambia; antes se quedaba con el primero.
- `paper-input`, `paper-autocomplete`, `paper-country-picker`, `paper-date-picker`, `paper-timepicker`: con un `paper-icon-button`, un `paper-swatch-picker` o un `paper-menu-button` en `prefix` o en `suffix` miden lo mismo que sin él, 62 px; antes, 16 o 32 más. Si son dos, no pasan de renglón.
- `iron-input`, y todos los campos con `allowed-pattern`: lo que no se admite se anuncia en el idioma de la página; antes, siempre en inglés.
- `paper-timepicker`: con `columns`, lo que queda fuera de `min` y `max` sale deshabilitado, y al cambiar la hora los minutos se quedan en lo que vale. `options` también se acota. La flecha abajo tras escribir una hora abre la lista en ella; antes, en la que había.
- `iron-fit-behavior`, `iron-dropdown`, `paper-menu-button` y `paper-dropdown-menu`: con `dynamic-align`, lo que no cabe por ningún lado pero sí en la ventana se corre lo justo para verse entero.
- `app-header-layout`, `app-drawer-layout`: un diálogo, una hoja o un menú abiertos en el contenido salen por delante de la barra y del cajón. Antes la barra los tapaba, y un diálogo con fondo quedaba debajo de su propio fondo.
- `iron-overlay-behavior`, y todo lo que se abre encima: un Escape pulsado justo al cerrar algo llega a lo que hay debajo; antes se perdía.
- `paper-chip`: al quitar la que tiene el foco, este pasa a la de al lado; antes se perdía.
- `app-drawer`: con `aria-label` o `aria-labelledby` es una región con nombre; antes el nombre no se anunciaba.
- `paper-stepper`, `paper-swatch-picker`, `paper-dialog-scrollable`, `paper-expansion-panel`: sin tema, sus líneas son del mismo gris que las de los demás, `rgba(0, 0, 0, 0.12)`.
- `paper-swatch-picker`, `paper-color-picker`: sin tema, su texto secundario es `#737373`, como en los demás.
- `app-route`, `paper-autocomplete`, `paper-badge`, `paper-menu`, `paper-navigation-bar`, `paper-navigation-rail`, `paper-navigation-drawer`, `paper-page-indicator`, `paper-paginator`, `paper-side-sheet`, `paper-table`, `paper-tabs`, `paper-tooltip`: lo que se nombra por su `id`, con `for` o `from`, puede llegar después o cambiarse por otro; antes había que tenerlo desde el principio.
- `iron-a11y-keys`, `iron-cache`, `iron-filter`, `iron-group`, `iron-label`, `iron-list`, `iron-localstorage`, `iron-paginate`, `iron-scroll-target-behavior`, `iron-scroll-threshold`, `iron-sort`, `app-localstorage-document`, `app-indexeddb-mirror` y los de `app-media`: lo mismo.
- `iron-collapse`: el botón de `trigger` puede llegar después, y también entonces dice si está abierto.
- `iron-iconset`, `iron-iconset-svg`: al cambiar el conjunto, los iconos que ya lo usan se dibujan otra vez.
- `iron-input`: al restablecer el formulario, `bind-value` vuelve al valor inicial; antes se quedaba con lo escrito.
- `paper-input-container`: con un `iron-input` dentro, el campo se ve como el de `paper-input`; antes conservaba el marco del navegador y tapaba la etiqueta.
- `iron-form`: `reset()` deja como al principio también los `iron-input`.
- `paper-toast`, `paper-snackbar`: cerrado nada más abrirse, se va del todo; antes podía quedarse invisible, con sus botones al alcance del teclado.
- `app-drawer`: al cerrarse, el foco vuelve al botón que lo abrió; antes se perdía.
- `app-indexeddb-mirror`: con `from`, toma de `iron-sort`, `iron-filter` y `iron-paginate` la lista ya ordenada, filtrada o partida; antes no tomaba nada, o la de partida.
- `app-media-audio`: un `<audio>` o un `<video>` se sigue oyendo al conectarlo, y varias piezas pueden escuchar el mismo; antes quedaba mudo, y la segunda fallaba.
- `app-media-recorder`: llamar a `start()` mientras graba acaba esa grabación y empieza otra, cada una con lo suyo; antes la nueva se cortaba y quedaba vacía.
- `iron-filter`: con `where-from`, una casilla compara un sí o un no con el atributo de cada fila; antes las quitaba todas.

## 1.3.0

23 de diciembre de 2026.

- `paper-country-picker`: nuevo. Un selector de país con su bandera y su prefijo telefónico, en el que se busca escribiendo. Trae 245 países, con el nombre en el idioma de la página, y admite otra lista.
- `paper-search`: la barra y su lista llevan las esquinas de `paper-card`, en vez de redondeadas.
- `paper-autocomplete`, `paper-search`: la lista ya no sale al lado del campo cuando no cabe debajo, el tabulador con la lista abierta no pierde el foco, `opened-changed` avisa una sola vez, y se ven los rótulos y las insignias puestos dentro.
- `paper-timepicker`: Escape cierra también lo que se abrió con el ratón.

## 1.2.2

23 de diciembre de 2026.

- `paper-timepicker`: la onda cubre todo el campo, como en `paper-date-picker`; antes salía solo en el icono. También al abrir con el teclado. `noink` la quita.

## 1.2.1

23 de diciembre de 2026.

- `font-roboto-local`: la letra carga también con servidores de desarrollo como el de Vite.
- `paper-stepper`: si la página devuelve `selected` a un paso, ese paso ya no queda hecho. El error se quita también cuando el campo lo arregla la página. Con `linear`, un paso que deja de ser válido no deja pasar por encima. El fondo del foco solo sale al llegar con el teclado.

## 1.2.0

23 de diciembre de 2026.

- `paper-item`, `paper-icon-item`, `paper-navigation-item`: `href` y `target`. Son enlaces de verdad: se abren en otra pestaña y se copia su dirección.
- `paper-table`: columnas que solo salen si la pantalla cumple una consulta (`media`), nombre para las que no llevan rótulo (`aria-label`), y filas que no se pueden elegir (`no-select`). `--paper-cell-padding` vale también para la cabecera y el pie.
- `paper-date-picker`: lee fechas escritas solo con cifras (`15061990`, `150690`), en el orden del idioma.
- `paper-stepper`: en una pantalla estrecha, el paso actual enseña su nombre entero.
- `paper-navigation-rail`: se expande y se repliega poco a poco.
- `paper-navigation-drawer`, `paper-app-bar`: sin hueco cuando no hay titular o botón de acción.
- `paper-menu-button`: se ajusta si su contenido cambia de tamaño mientras está abierto.
- `paper-menu`: sus filas son siempre `menuitem`.
- `paper-avatar`: `referrerpolicy`, para las fotos de cuentas que lo piden.
- `paper-button`: sin el borde que ponía el navegador.

## 1.1.2

22 de diciembre de 2026.

- `paper-input`: al recibir el foco con `focus()` o pulsando la etiqueta, el cursor queda donde estaba, como en Polymer. Antes se seleccionaba todo el texto y la primera tecla lo borraba.
- `paper-toast`: vuelve el espacio entre el texto y lo que se le pone dentro.

## 1.1.1

22 de diciembre de 2026.

- Todos los campos: al enviar sin rellenarlos, el navegador ya no saca su propio globo, que no admite estilos. El motivo sigue en `validationMessage`, y se enseña con `error-message`. En Firefox el globo se queda: quitarlo dejaría el campo sin foco.
- Todos los campos: el rojo que pone el propio campo se quita en cuanto el valor vale. El que pone la página se queda hasta que ella lo quite.
- `paper-calendar`, `paper-date-picker`, `paper-timepicker`: al fallar un envío, el foco llega al campo.
- `paper-input`: la etiqueta ya no se queda con el color del foco cuando el campo pasa a rojo mientras se mueve.
- `iron-form`: avisa una sola vez con `iron-form-invalid` y enfoca el primer campo que falla.

## 1.1.0

22 de diciembre de 2026.

- `paper-tab`: el color del texto se cambia con `--paper-tab-content`, y el de las pestañas sin elegir, con `--paper-tab-content-unselected`.

## 1.0.0

22 de diciembre de 2026.

- Primera versión, con un paquete por elemento.
