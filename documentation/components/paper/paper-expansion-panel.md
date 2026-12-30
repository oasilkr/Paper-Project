Un panel con una cabecera que lo abre y lo cierra. Dentro de un `paper-accordion`, abrir uno cierra los demás.

## Demostración

```html playground heading description opened disabled hide-toggle toggle-position=before noink no-animation elevation=0|1|2|3|4|5 --paper-card-background-color --paper-item-min-height
<paper-expansion-panel heading="Envío" description="A domicilio, el martes">
  Calle Mayor, 12. De nueve a dos.
</paper-expansion-panel>
```

## Cuándo usarlo

Para enseñar un resumen y dejar el detalle a un clic: los pasos de una reserva, las preguntas frecuentes, los ajustes.

| Si hace falta | Es mejor |
| --- | --- |
| Pasos que van uno detrás de otro | `paper-stepper` |
| Pasar entre vistas del mismo nivel | `paper-tabs` |
| Plegar algo sin cabecera | `iron-collapse` |
| Muchos niveles | `paper-tree` |

## Uso básico

`heading` es el título y `description`, el resumen. Lo demás es el contenido.

```html demo
<paper-expansion-panel heading="Horario" description="Abierto ahora">
  De lunes a viernes, de nueve a seis.
</paper-expansion-panel>

<script type="module">
  import '@peipers/paper-expansion-panel';
</script>
```

```js check
const panel = stage.querySelector('paper-expansion-panel');
await settle(panel);
const boton = panel.shadowRoot.querySelector('button');
boton.click();
await until(() => boton.getAttribute('aria-expanded') === 'true', 'abre');
boton.click();
equal(panel.opened, false, 'y cierra');
```

## Ejemplos

### Uno abierto cada vez

`paper-accordion` los une. Con `multi` se pueden abrir varios.

```html demo
<paper-accordion>
  <paper-expansion-panel heading="Envío" opened>Tarda dos días.</paper-expansion-panel>
  <paper-expansion-panel heading="Devolución">Hay un mes.</paper-expansion-panel>
  <paper-expansion-panel heading="Averías">Mandamos otro.</paper-expansion-panel>
</paper-accordion>

<script type="module">
  import '@peipers/paper-expansion-panel/paper-accordion.js';
</script>
```

```js check
const paneles = [...stage.querySelectorAll('paper-expansion-panel')];
await settle(paneles[1]);
paneles[1].shadowRoot.querySelector('button').click();
equal(paneles.map((panel) => panel.opened).join(), 'false,true,false', 'solo el segundo');
```

### Por pasos

Lo que lleve `panel-next`, `panel-previous` o `panel-close` cambia de panel o lo cierra, sin escribir nada más. Los botones del pie van en `slot="actions"`.

```html demo
<paper-accordion>
  <paper-expansion-panel heading="Datos" opened>
    <paper-input label="Nombre"></paper-input>
    <paper-button slot="actions" panel-next>Siguiente</paper-button>
  </paper-expansion-panel>
  <paper-expansion-panel heading="Entrega">
    <paper-input label="Dirección"></paper-input>
    <paper-button slot="actions" panel-previous>Anterior</paper-button>
    <paper-button slot="actions" panel-close>Terminar</paper-button>
  </paper-expansion-panel>
</paper-accordion>
```

```js check
const [datos, entrega] = stage.querySelectorAll('paper-expansion-panel');
stage.querySelector('[panel-next]').click();
equal(`${datos.opened} ${entrega.opened}`, 'false true', 'pasa al segundo');
stage.querySelector('[panel-close]').click();
equal(entrega.opened, false, 'y termina');
```

### Con icono y con un control

`item-icon` va al inicio de la cabecera e `item-action`, al final. Pulsar el control no abre el panel.

```html demo
<paper-expansion-panel heading="Copias" description="Cada noche">
  <iron-icon slot="item-icon" icon="backup"></iron-icon>
  <paper-toggle-button slot="item-action" checked aria-label="Copias">
  </paper-toggle-button>
  La última terminó a las tres.
</paper-expansion-panel>
```

```js check
const panel = stage.querySelector('paper-expansion-panel');
const interruptor = stage.querySelector('paper-toggle-button');
await settle(panel);
interruptor.click();
equal(`${interruptor.checked} ${panel.opened}`, 'false false', 'cambia y no abre');
```

### Crear el contenido al abrirlo

Lo que va en un `<template lazy>` no existe hasta la primera vez que se abre.

```html demo
<paper-expansion-panel heading="Mapa">
  <template lazy>
    <img src="../../../../elements/demo-assets/harbor.svg" alt="El puerto" width="200">
  </template>
</paper-expansion-panel>
```

```js check
const panel = stage.querySelector('paper-expansion-panel');
equal(panel.querySelector('img'), null, 'todavía no');
panel.open();
equal(Boolean(panel.querySelector('img')), true, 'ahora sí');
```

### Saber cuándo ha terminado

`opened-changed` avisa en cuanto cambia. `paper-expansion-panel-opened` espera a que acabe el movimiento.

```html demo
<paper-expansion-panel id="condiciones" heading="Condiciones">
  Se aplican siempre.
</paper-expansion-panel>
<p id="avisado" role="status">Sin abrir</p>

<script type="module">
  const panel = document.getElementById('condiciones');
  panel.addEventListener('paper-expansion-panel-opened', () => {
    document.getElementById('avisado').textContent = 'Abierto del todo';
  });
</script>
```

```js check
const panel = stage.querySelector('paper-expansion-panel');
await settle(panel);
panel.open();
await until(() => stage.querySelector('#avisado').textContent === 'Abierto del todo', 'avisa');
```

## Anatomía

```html anatomy
<paper-expansion-panel heading="Copias" description="Cada noche" opened style="width: 250px">
  <iron-icon slot="item-icon" icon="backup"></iron-icon>
  La última, a las tres.
  <paper-button slot="actions">Hacer otra</paper-button>
</paper-expansion-panel>
```

1. **Icono** (`[slot=item-icon]`, izquierda): opcional, a 16 px del borde.
2. **Título y resumen** (`::part(header)`, arriba): como los de una fila. La cabecera entera abre y cierra.
3. **Flecha** (`::part(toggle)`, derecha): dice si está abierto. Se quita con `hide-toggle`.
4. **Contenido** (`::part(content)`, izquierda): con 16 px a los lados.
5. **Acciones** (`::part(actions)`, abajo): los botones, tras una línea.

## Estructura interna

```html structure paper-expansion-panel
<div class="header" part="header">
  <div class="zone start" hidden=""><slot name="item-icon"></slot></div>
  <button id="header" type="button" class="after"
    aria-expanded="false" aria-controls="content">
    <paper-item-body two-line="">
      <div><slot name="heading"></slot></div>
      <div secondary=""><slot name="description"></slot></div>
    </paper-item-body>
    <iron-icon part="toggle" icon="icons:expand-more" aria-hidden="true"></iron-icon>
  </button>
  <div class="zone end" part="content-action" hidden="">
    <slot name="item-action"></slot>
  </div>
  <paper-ripple></paper-ripple>
</div>
<iron-collapse id="content" part="content" role="region"
  aria-labelledby="header" inert="">
  <div class="body"><slot></slot></div>
  <div class="actions" part="actions" hidden=""><slot name="actions"></slot></div>
</iron-collapse>
<slot name="helpers"></slot>
```

En `helpers` acaban los `paper-tooltip` y `paper-badge` que se le pongan, para que se vean también cerrado.

## Estilos internos

<!-- css paper-expansion-panel :host -->

La cabecera:

<!-- css paper-expansion-panel .header -->

El contenido y las acciones:

<!-- css paper-expansion-panel .body -->

<!-- css paper-expansion-panel .actions -->

`paper-accordion` no pinta nada propio: junta los paneles y les quita la separación.

## Personalización

```html demo
<style>
  .crema {
    color-scheme: light;
    --paper-card-background-color: #fff8e1;
    --paper-item-min-height: 64px;
  }

  .crema::part(content) {
    font-style: italic;
  }
</style>

<paper-expansion-panel class="crema" heading="Nota" opened>
  Traer pan.
</paper-expansion-panel>
```

```js check
const panel = stage.querySelector('paper-expansion-panel');
await settle(panel);
equal(getComputedStyle(panel).backgroundColor, 'rgb(255, 248, 225)', 'el fondo');
equal(panel.shadowRoot.querySelector('.header').offsetHeight, 64, 'la cabecera');
```

La sombra se cambia con `elevation`, de 0 a 5.

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Cerrado | De serie | Solo la cabecera | `opened` falso | El título, contraído |
| Abriéndose | Pulsar la cabecera u `open()` | Crece y la flecha se da la vuelta | `opened-changed` | Expandido |
| Abierto | Al terminar | Se ve el contenido | `paper-expansion-panel-opened` | El contenido es una región con el título |
| Cerrado del todo | Al terminar de cerrarse | Solo la cabecera | `paper-expansion-panel-closed` | Contraído |
| Con el foco | Tabulador | Un velo gris en la cabecera | — | El título |
| Deshabilitado | `disabled` | Gris y sin flecha | `disabled` | No disponible |

## Accesibilidad

- **Papel.** La cabecera es un botón que dice si está abierto. El contenido es una región con su nombre.
- **Nombre.** El título y el resumen.
- **Foco.** Lo de dentro de un panel cerrado no se alcanza con el tabulador. Si se cierra con el foco dentro, este vuelve a la cabecera.
- **Movimiento.** Si la persona pide menos movimiento, o con `no-animation`, se abre sin él.

| Tecla | Qué hace |
| --- | --- |
| Intro y Espacio | Abren y cierran |
| Flechas arriba y abajo, en un acordeón | Van a otra cabecera |
| Inicio y Fin, en un acordeón | Van a la primera y a la última |

## Encaja con

- `paper-dialog`: al abrir un panel, el diálogo se vuelve a ajustar. <!-- prueba: al abrir un panel, el diálogo que lo contiene se vuelve a ajustar -->
- `paper-dialog-scrollable`: sus sombras no se recortan. <!-- prueba: en la zona desplazable de un diálogo, las sombras de los paneles tienen sitio -->
- `paper-slider` y lo que se mide al salir: se coloca bien al abrirlo. <!-- prueba: lo que se mide, puesto en un panel cerrado, se mide al abrirlo -->
- `paper-menu-button`: dentro de uno, abrir un panel no cierra el menú. <!-- prueba: dentro de un menú desplegable, abrir un panel no cierra el menú -->
- `paper-dropdown-menu`: en la cabecera o en el contenido, no abre ni cierra el panel. <!-- prueba: un desplegable en la cabecera o en el contenido no abre ni cierra el panel -->
- `iron-swipeable-container`: pulsar lo abre y arrastrarlo lo descarta. <!-- prueba: un panel en un contenedor deslizable: pulsar lo abre y arrastrarlo lo descarta sin abrirlo -->
- `iron-form`: los campos de dentro envían su valor. <!-- prueba: los campos de un panel envían su valor, y su cabecera no envía el formulario -->
- `paper-listbox`: llega de borde a borde. <!-- prueba: una lista dentro llega a los bordes; la de un menú desplegable, no -->

## Dependencias

- `iron-collapse`: el movimiento al abrir y cerrar.
- `iron-behaviors`: saber si lo pulsado es del panel o de un control.
- `iron-icon`: la flecha.
- `iron-icons`: los dibujos de la flecha.
- `paper-item`: el título y el resumen, con `paper-item-body`.
- `paper-ripple`: la onda de la cabecera.
- `paper-styles`: la sombra y la letra.

## Limitaciones

- La cabecera no es un encabezado de la página. Si hace falta, ponga un `h3` en `slot="heading"`.
- Los campos de un panel cerrado se envían igual. Con `<template lazy>`, no hasta que se abre.
- Un acordeón solo reúne los paneles que tiene dentro, no los que están en el shadow root de otro elemento.
