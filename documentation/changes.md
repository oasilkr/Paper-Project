# Cambios

Lo que ha cambiado en cada versión, de la más nueva a la más antigua. Lo de cada componente sale también en su página.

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
