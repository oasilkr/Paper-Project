# Auditoría del repositorio

Lo que hay, lo que falta y lo que conviene arreglar, visto al preparar la documentación. Es del 24 de diciembre de 2026, sobre la versión 1.3.0. Ningún componente se ha corregido: aquí se apunta.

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
| Atributos | 1352 | 61 % |
| Métodos | 669 | 52 % |
| Eventos | 508 | 80 % |
| Slots | 133 | 59 % |
| Partes | 234 | 27 % |
| Variables CSS | 416 | 38 % |

Una página no se publica hasta que su API está descrita entera. Es el trabajo más largo de las fases que quedan: de los 87 paquetes con etiquetas, 6 están completos. Los que más piden son `iron-image`, `paper-menu-button`, `neon-animation`, `paper-card` y `paper-menu`.

## Hallazgos en los componentes

### Uso y formularios

| Dónde | Qué pasa | Qué se propone |
| --- | --- | --- |
| `paper-autocomplete`, `paper-country-picker`, `paper-search`, `paper-timepicker` | Intro no envía el formulario; en `paper-input` y `paper-date-picker`, sí | Hacerlo igual en todos |
| `paper-autocomplete` | Con `scroll-behavior: smooth` en la página, llegar con el tabulador a un campo que no se ve abre la lista con alto 0 | Colocarla otra vez al acabar el desplazamiento |
| `paper-search` | Si la lista es más ancha que el campo y se estrecha estando abierta, queda desplazada | Colocarla otra vez al cambiar de ancho |
| `paper-button` | Al enviar un formulario, `event.submitter` es nulo y no viaja su `name` | Explicarlo o usar un botón interno |
| `paper-input` y los que lo usan | El mensaje de error sale de la caja del campo y puede pisar lo que haya debajo; es así en Polymer | Dejar sitio, como en los ejemplos |

### Accesibilidad

| Dónde | Qué pasa | Qué se propone |
| --- | --- | --- |
| `paper-button` | El foco del teclado solo se nota en la negrita y, si es `raised`, en la sombra; es así en Polymer | Decidir si se añade un contorno |
| `paper-button` | Uno plano con `toggles` se ve igual activo que en reposo | Un fondo para el estado activo |
| `app-drawer` | No lleva papel, y un `aria-label` puesto en él no dice nada | Poner el nombre en un `nav` de dentro, o darle papel |

### Aspecto

| Dónde | Qué pasa | Qué se propone |
| --- | --- | --- |
| `paper-button` | Un color de fondo puesto desde fuera se queda también al deshabilitarlo | Una variable para ese estado |
| `paper-carousel`, `paper-segmented-button`, `paper-app-bar` flotante | Esquinas de 12, 20 y 32 px; los demás llevan 2 | Decidir si se igualan |

### Colores del tema

Paper no define sus colores en un solo sitio: 33 variables comunes existen solo como valor de reserva, y 5 tienen más de uno. Por ejemplo, sin poner nada:

| Variable | Valores de reserva |
| --- | --- |
| `--divider-color` | `rgba(0, 0, 0, 0.12)`, `#e0e0e0`, `#dbdbdb` y `#e8e8e8` |
| `--secondary-text-color` | `#737373`, `#757575` y `#6b6b6b` |

Unificarlos es lo primero que hace falta para un tema oscuro.

### Comentarios del código

- Dicen que no burbujean, y sí lo hacen: `iron-group-error` de `iron-group`, `change` de `paper-dropdown-menu-multi` y `change` de `paper-page-indicator`.
- De 14 eventos no se ha podido leer el tipo. Son de `iron-image`, `iron-localstorage`, `paper-expansion-panel`, `paper-textarea`, `paper-progress` y `paper-slider`.
- El atributo `focused`, que los campos se ponen solos, no sale en la API de `paper-autocomplete`.

## Lo que falta en el proyecto

- Una licencia. Mientras no la haya, la documentación y los paquetes siguen siendo privados.
- Decir qué navegadores se admiten, y probarlo. Las pruebas corren en uno de la familia de Chrome.
- Una guía para usarlo con Angular, React o Vue.
- La portada y el `README.md` de Paper dan cuentas distintas de los mismos elementos: cada uno los cuenta a su manera.

## Decisiones pendientes

1. Si habrá tema oscuro, y con qué colores.
2. Si se igualan las esquinas de los tres componentes que no llevan 2 px.
3. Qué hallazgos se corrigen, y cuándo.
