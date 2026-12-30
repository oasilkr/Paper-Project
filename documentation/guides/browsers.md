# Navegadores

Paper está hecha para navegadores al día. No trae versiones para los antiguos ni rellenos de lo que les falta.

## Las versiones

| Navegador | Desde | Probado |
| --- | --- | --- |
| Chrome y Edge | 125 | Las pruebas se pasan en un navegador de esta familia, al día |
| Firefox | 128 | No |
| Safari, en Mac y en iPhone | 18 | No. Se conocen fallos, más abajo |

Las versiones salen de lo que usa el código y de cuándo lo tuvo cada navegador, no de haberlas probado una por una. Con otras más antiguas, muchos componentes funcionan; los de la tabla siguiente son los que mandan.

| Qué se usa | Para | Chrome | Firefox | Safari |
| --- | --- | --- | --- | --- |
| `ElementInternals` | Los campos dentro de un `<form>` | 77 | 98 | 16.4 |
| `:has()` | Colocar unas piezas según las que tengan al lado | 105 | 121 | 15.4 |
| `@container` | Que `paper-stepper` se pliegue cuando no cabe | 105 | 110 | 16 |
| `color-mix()` | Los tonos que salen de un color | 111 | 113 | 16.2 |
| `:state()` y colores relativos | Los colores de `paper-chip` | 125 | 128 | 18 |

## Lo que se sabe que falla

- **Safari:** hay fallos vistos hace tiempo y no resueltos. Si su gente lo usa, pruebe ahí sus pantallas antes de decidirse.
- **Firefox:** al enviar un formulario con un error, saca su propio globo con el mensaje, además del que pone el campo.
- **Alto contraste:** está probado fingiéndolo en Chrome, no en un Windows de verdad.

## Lo que cambia según el navegador

`app-media` usa cámaras, micrófonos y grabación. Ahí cada navegador pone sus límites, y casi todo pide una página con `https`. Está en la página de `app-media`.

Las fechas, los números y los nombres de los países los escribe el navegador en el idioma de la página: puede cambiar una coma o una abreviatura de uno a otro.

## Internet Explorer y los Edge antiguos

Polymer los admitía con sus rellenos. Paper no funciona en ellos.

## Si encuentra un fallo

Compruebe primero que se repite en otra página con solo ese componente. Con eso, el navegador y su versión, se puede arreglar.
