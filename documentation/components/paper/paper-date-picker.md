Un campo de fecha con su calendario. Se escribe, en el orden del idioma, o se elige. Trae también el selector de un intervalo y el calendario suelto.

## Demostración

```html playground label placeholder error-message format=medium|long|full min=2026-05-04 max=2026-05-28|2026-06-20 disabled-weekdays=0|0,6 marked=2026-05-15,2026-05-21 first-day-of-week=0|1|6 locale=en-US|fr|ja start-view=year|multi-year icon=event|date-range toggle-position=before horizontal-align=center|right animation=fade|scale|slide-down modal confirm keep-open show-adjacent no-today no-clear no-typing no-calendar no-label-float always-float-label noink no-animations invalid readonly disabled --paper-date-picker-icon-color --paper-date-picker-background --paper-calendar-background --paper-calendar-selected-color --paper-calendar-selected-text-color --paper-input-container-focus-color --paper-input-container-color --paper-input-container-input-color
<paper-date-picker label="Fecha" value="2026-05-14"></paper-date-picker>
```

El intervalo, fijo en la página. Sin `inline` es otro campo, con este panel detrás.

```html playground compact no-handle no-presets no-typing min=2026-05-04 max=2026-05-28|2026-06-20 disabled-weekdays=0|0,6 marked=2026-05-05,2026-05-21 locale=en-US|fr|ja no-today no-clear confirm readonly disabled --paper-date-picker-background --paper-date-picker-range-width --paper-calendar-background --paper-calendar-selected-color --paper-calendar-selected-text-color
<paper-date-picker-range inline value="2026-05-11/2026-05-20"></paper-date-picker-range>
```

Y el calendario solo.

```html playground view=month|year|multi-year range compact min=2026-05-04 max=2026-05-28|2026-06-20 disabled-weekdays=0|0,6 marked=2026-05-15,2026-05-21 first-day-of-week=0|1|6 locale=en-US|fr|ja show-adjacent centered solid-range collapsible no-today no-clear readonly disabled --paper-calendar-width --paper-calendar-background --paper-calendar-selected-color --paper-calendar-selected-text-color
<paper-calendar elevation="1" value="2026-05-14" view="month"></paper-calendar>
```

## Cuándo usarlo

Para un día del calendario: una cita, un vencimiento, una fecha de nacimiento.

| Etiqueta | Para |
| --- | --- |
| `paper-date-picker` | Un día, en un formulario |
| `paper-date-picker-range` | Del día tal al día cual: una estancia, un periodo de un informe |
| `paper-calendar` | Que el mes esté siempre a la vista, sin campo |

| Si hace falta | Es mejor |
| --- | --- |
| Una hora | `paper-timepicker` |
| Solo el mes y el año, como en una tarjeta | `paper-input` |
| Elegir entre «hoy», «esta semana» y «este mes» | `paper-segmented-button` |

Una fecha lejana, como la de nacimiento, se escribe antes de lo que se busca: no ponga `no-typing`.

## Uso básico

El valor es siempre `AAAA-MM-DD`, se escriba como se escriba.

```html demo
<paper-date-picker label="Vence el"></paper-date-picker>

<script type="module">
  import '@peipers/paper-date-picker';
</script>
```

```js check
const campo = stage.querySelector('paper-date-picker');
const texto = campo.shadowRoot.querySelector('paper-input');
const escribe = async (escrito) => {
  texto.value = escrito;
  texto.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  await settle(campo);
};
for (const escrito of ['15/6/1990', '15061990', '15 de junio de 1990', '1990-06-15']) {
  await escribe(escrito);
  equal(campo.value, '1990-06-15', escrito);
}
await escribe('31/2/2026');
equal(`«${campo.value}» ${campo.problem}`, '«» badInput', 'un día que no existe');
await escribe('');
equal(campo.problem, null, 'vacío vale');
```

Las otras dos etiquetas se importan aparte:

| Etiqueta | Se importa con |
| --- | --- |
| `paper-date-picker-range` | `@peipers/paper-date-picker/paper-date-picker-range.js` |
| `paper-calendar` | `@peipers/paper-date-picker/paper-calendar.js`; las otras dos ya la traen |

## Ejemplos

### Qué días valen

`min` y `max` acotan; `disabled-weekdays` y `disabled-dates` quitan días sueltos. Escribir uno que no vale lo conserva y dice por qué.

```html demo
<paper-date-picker
  label="Cita, de lunes a viernes"
  min="2026-05-04"
  max="2026-06-30"
  disabled-weekdays="0 6"
  disabled-dates="2026-05-15"
  value="2026-05-14"
  auto-validate
></paper-date-picker>
```

```js check
const cita = stage.querySelector('paper-date-picker');
cita.open();
const dia = (fecha) => cita.calendar?.shadowRoot.querySelector(`[data-date="${fecha}"]`);
await until(() => dia('2026-05-14')?.offsetHeight > 0, 'abierta');
const quitados = ['2026-05-01', '2026-05-15', '2026-05-16', '2026-05-18'];
equal(
  quitados.map((fecha) => dia(fecha).ariaDisabled === 'true').join(),
  'true,true,true,false',
  'antes del límite, el 15 y el sábado, no; el lunes, sí',
);
cita.close();
cita.value = '2026-07-01';
equal(`${cita.problem} ${cita.checkValidity()}`, 'rangeOverflow false', 'fuera');
cita.value = '2026-05-14';
cita.invalid = false;
```

### Un filtro propio y días con estilo

`dateFilter` decide día a día. `marked` les pone un punto, y `dayParts` les da una parte propia que se pinta con `::part()`.

```html demo
<style>
  .turnos::part(festivo) {
    color: light-dark(#c2185b, #f48fb1);
    font-weight: 700;
  }
</style>

<paper-calendar class="turnos" elevation="1" value="2026-05-14"
  marked="2026-05-07 2026-05-21"></paper-calendar>

<script type="module">
  const festivos = ['2026-05-01', '2026-05-15'];
  const turnos = document.querySelector('.turnos');
  turnos.dayParts = (fecha) => (festivos.includes(fecha) ? 'festivo' : '');
  turnos.dateFilter = (dia) => dia.getUTCDate() % 7 !== 3;
</script>
```

```js check
const turnos = stage.querySelector('.turnos');
const dia = (fecha) => turnos.shadowRoot.querySelector(`[data-date="${fecha}"]`);
await until(() => dia('2026-05-15').part.contains('festivo'), 'el festivo');
equal(getComputedStyle(dia('2026-05-15')).color, 'rgb(194, 24, 91)', 'de su color');
equal(dia('2026-05-10').ariaDisabled, 'true', 'el 10, fuera');
equal(dia('2026-05-07').ariaLabel, 'jueves, 7 de mayo de 2026, señalado', 'el punto, leído');
```

### La fecha en letra, y en otro idioma

```html demo
<paper-date-picker label="Se firma el" format="long" value="2026-05-14">
</paper-date-picker>
<paper-date-picker label="Due date" locale="en-US" value="2026-05-14">
</paper-date-picker>
```

```js check
const textos = [...stage.querySelectorAll('paper-date-picker')].map(
  (campo) => campo.shadowRoot.querySelector('paper-input').value,
);
equal(textos.join(' | '), '14 de mayo de 2026 | 5/14/2026', 'cada una, a su manera');
```

### En un diálogo, con «Aceptar»

`modal` abre el calendario en el centro; conviene en pantallas pequeñas. Con `confirm`, lo elegido no vale hasta aceptarlo.

```html demo
<paper-date-picker label="Fecha de entrega" modal confirm value="2026-05-14">
</paper-date-picker>
```

```js check
const entrega = stage.querySelector('paper-date-picker');
entrega.open();
const dia = () => entrega.calendar?.shadowRoot.querySelector('[data-date="2026-05-20"]');
await until(() => dia()?.offsetHeight > 0, 'abierto');
dia().click();
await settle(entrega);
equal(entrega.value, '2026-05-14', 'aún no');
entrega.shadowRoot.querySelector('.accept').click();
await until(() => entrega.value === '2026-05-20', 'aceptado');
equal(entrega.opened, false, 'y se cierra');
```

### Un intervalo

Se elige con dos pulsaciones o arrastrando, y arrastrar un extremo lo mueve. `value` queda vacío mientras falte una de las dos fechas; `start` y `end` las dan por separado.

```html demo
<paper-date-picker-range id="estancia" label="Entrada y salida" min="2026-05-04">
</paper-date-picker-range>
<p id="noches">Elija las dos fechas.</p>

<script type="module">
  import '@peipers/paper-date-picker/paper-date-picker-range.js';

  const estancia = document.getElementById('estancia');
  estancia.addEventListener('change', () => {
    const noches = (new Date(estancia.end) - new Date(estancia.start)) / 86_400_000;
    document.getElementById('noches').textContent = `${noches} noches`;
  });
</script>
```

```js check
const estancia = stage.querySelector('paper-date-picker-range');
estancia.startAt = '2026-05-10';
estancia.open();
const dia = (fecha) => estancia.calendar?.shadowRoot.querySelector(`[data-date="${fecha}"]`);
await until(() => dia('2026-05-11')?.offsetHeight > 0, 'abierto');
dia('2026-05-11').click();
await settle(estancia);
equal(`«${estancia.value}» ${estancia.start}`, '«» 2026-05-11', 'con una sola, sin valor');
dia('2026-05-16').click();
await until(() => estancia.value === '2026-05-11/2026-05-16', 'las dos');
equal(stage.querySelector('#noches').textContent, '5 noches', 'la cuenta');
await until(() => !estancia.opened, 'y se cierra');
```

### Intervalos preparados

El menú de los tres puntos trae los últimos 7 y 30 días, este mes y el pasado. `presets` pone otros.

```html demo
<paper-date-picker-range
  inline
  presets='[
    { "label": "Primer trimestre", "start": "2026-01-01", "end": "2026-03-31" },
    { "label": "Segundo trimestre", "start": "2026-04-01", "end": "2026-06-30" }
  ]'
></paper-date-picker-range>
```

```js check
const periodo = stage.querySelector('paper-date-picker-range');
await until(() => periodo.shadowRoot.querySelectorAll('.more paper-item').length === 2, 'dos');
periodo.shadowRoot.querySelectorAll('.more paper-item')[1].click();
await until(() => periodo.value === '2026-04-01/2026-06-30', 'el segundo');
periodo.clear();
```

### En un formulario

Con `name` envía su valor; `required` no deja enviar sin fecha.

```html demo
<form id="alta">
  <paper-input label="Nombre" name="nombre" value="Lucía"></paper-input>
  <paper-date-picker label="Fecha de alta" name="fecha" required></paper-date-picker>
  <p><paper-button type="submit" raised>Dar de alta</paper-button></p>
</form>
<paper-toast id="dado"></paper-toast>

<script type="module">
  const alta = document.getElementById('alta');
  alta.addEventListener('submit', (event) => {
    event.preventDefault();
    const datos = new FormData(alta);
    const texto = `${datos.get('nombre')}, desde el ${datos.get('fecha')}`;
    document.getElementById('dado').show(texto);
  });
</script>
```

```js check
const fecha = stage.querySelector('paper-date-picker');
const aviso = stage.querySelector('paper-toast');
stage.querySelector('paper-button').click();
await until(() => fecha.invalid, 'sin fecha no se envía');
fecha.value = '2026-05-14';
stage.querySelector('paper-button').click();
await until(() => aviso.opened, 'con ella, sí');
equal(aviso.text, 'Lucía, desde el 2026-05-14', 'los dos valores');
aviso.close();
```

## Anatomía

El panel del intervalo, que lo lleva todo.

```html anatomy
<paper-date-picker-range inline format="numeric" value="2026-05-11/2026-05-20"
  style="--paper-date-picker-range-width: 250px"></paper-date-picker-range>
```

1. **Fechas** (`::part(summary)`, izquierda): el inicio y el final, en dos campos. Solo en el intervalo.
2. **Intervalos preparados** (`.more`, derecha): el menú de los tres puntos.
3. **Mes y año** (`::part(period)`, arriba): lleva a los años y, de ellos, a los meses. En el intervalo va centrado.
4. **Días** (`::part(grid)`, izquierda): una celda por día. Lo elegido, relleno; en un intervalo, una franja continua.
5. **Botones** (`::part(footer)`, derecha): «Borrar» y «Hoy».
6. **Tirador** (`::part(handle)`, abajo): deja solo la semana.

## Estructura interna

```html structure
<div class="trigger">
  <!-- sin noink -->
  <paper-ripple></paper-ripple>
  <paper-input class="field" part="field">
    <slot name="prefix" slot="prefix"></slot>
    <slot name="suffix" slot="suffix"></slot>
    <paper-icon-button class="toggle" slot="suffix"></paper-icon-button>
  </paper-input>
</div>
<iron-dropdown class="surface">
  <div class="popup" slot="dropdown-content"></div>
</iron-dropdown>
<slot class="helpers"></slot>
```

El calendario se crea la primera vez que se abre. Con `modal`, en lugar de `iron-dropdown` hay un `paper-dialog`.

El intervalo, con `inline`:

```html structure paper-date-picker-range
<div class="inline">
  <div class="card" part="card">
    <div class="summary" part="summary">
      <paper-input class="start"></paper-input>
      <span class="dash">—</span>
      <paper-input class="end"></paper-input>
      <!-- sin no-presets -->
      <paper-menu-button class="more">
        <paper-icon-button slot="dropdown-trigger"></paper-icon-button>
        <paper-listbox slot="dropdown-content">
          <paper-item>Últimos 7 días</paper-item>
          <paper-item>Últimos 30 días</paper-item>
          <paper-item>Este mes</paper-item>
          <paper-item>El mes pasado</paper-item>
        </paper-listbox>
      </paper-menu-button>
    </div>
    <paper-calendar class="calendar"></paper-calendar>
  </div>
</div>
<slot class="helpers"></slot>
```

El calendario es una rejilla de botones: `.grid` lleva `role="grid"`, cada semana es una fila y cada día, un `<button part="day">`.

## Estilos internos

El campo es un `paper-input`. Lo propio es el panel:

<!-- css .popup -->

Y, en el calendario, el ancho y el día elegido:

<!-- css paper-calendar :host -->

<!-- css paper-calendar .grid button.selected -->

## Personalización

Las variables del calendario se ponen en el campo: bajan hasta él.

```html demo
<style>
  .verde {
    --paper-input-container-focus-color: light-dark(#00796b, #80cbc4);
    --paper-date-picker-icon-color: light-dark(#00796b, #80cbc4);
    --paper-calendar-selected-color: light-dark(#00796b, #80cbc4);
  }
</style>

<paper-date-picker class="verde" label="Inicio" value="2026-05-14">
</paper-date-picker>
<paper-calendar class="verde" elevation="1" value="2026-05-14">
</paper-calendar>
```

```js check
const [campo, suelto] = stage.querySelectorAll('.verde');
const elegido = (calendario) => calendario?.shadowRoot.querySelector('.day.selected');
const verde = 'rgb(0, 121, 107)';
await until(() => elegido(suelto), 'dibujado');
await until(() => getComputedStyle(elegido(suelto)).backgroundColor === verde, 'suelto');
campo.open();
await until(() => elegido(campo.calendar)?.offsetHeight > 0, 'abierto');
await until(() => getComputedStyle(elegido(campo.calendar)).backgroundColor === verde, 'y en él');
campo.close();
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Vacío | Sin fecha | La etiqueta, en el sitio del texto | `value` vacío | El nombre del campo |
| Abierto | El botón o Alt+Abajo | El calendario, y el icono del color principal | `opened`; `opened-changed` | El botón, expandido |
| Con fecha | Elegirla, o escribirla y salir | La fecha, como en el idioma | `value`; `input`, `change` y `value-changed` | Su valor |
| Intervalo a medias | Elegir solo el inicio | Los días hasta el puntero, marcados | `start`, sin `value` | El día, seleccionado |
| No válido | No es una fecha, falta o queda fuera de los límites | En rojo, y el mensaje | `invalid`, `problem`; `invalid-changed` | `aria-invalid="true"` y el mensaje |
| Plegado | El tirador, o `compact` | Una sola semana | `compact`; `compact-changed` | «Mostrar el mes», contraído |
| Solo lectura | `readonly` | El campo no se abre; el calendario suelto se mira | `readonly` | «Solo lectura» |
| Deshabilitado | `disabled` | Atenuado, sin foco | `disabled` | No disponible |

## Accesibilidad

- **Papel.** El campo es un grupo con un texto y un botón, «Abrir el calendario». Lo que se abre es un `dialog`, y los días, una rejilla. Cada día se lee entero: «jueves, 14 de mayo de 2026».
- **Foco.** Al abrir pasa al día elegido o a hoy; al cerrar vuelve al campo. La rejilla es una sola parada del tabulador.
- **Días que no valen.** Se llega a ellos con las flechas y se anuncian como no disponibles, para saber por qué no se eligen.
- **Cambio de mes.** El mes nuevo se anuncia. Al llegar al límite, el foco pasa a la flecha contraria.
- **Contraste.** Con los colores forzados del sistema, el panel lleva un borde en lugar de sombra.

| Tecla | Qué hace |
| --- | --- |
| Alt+Abajo | En el campo, abre el calendario |
| Escape | Lo cierra sin elegir |
| Izquierda y derecha | Un día |
| Arriba y abajo | Una semana |
| Inicio y Fin | El primer y el último día del mes |
| Re Pág y Av Pág | Un mes; con Alt, un año |
| Intro o Espacio | Eligen el día |
| Intro, en el campo | Acepta lo escrito y envía el formulario |

## Encaja con

- `paper-dialog`: el calendario se ve entero, y elegir no cierra el diálogo. <!-- prueba: un calendario desplegado dentro de un diálogo se ve entero, y elegir no cierra el diálogo -->
- `paper-dialog`: también con `modal`, un diálogo sobre otro. <!-- prueba: un selector modal dentro de un diálogo se puede usar -->
- `paper-listbox`: dentro de una fila, usarlo no la elige. <!-- prueba: en una fila: abrir el calendario, moverse y elegir no tocan la lista -->
- `paper-menu-button`: elegir una fecha no cierra el menú que lo contiene. <!-- prueba: en el contenido de un menú, elegir una fecha no cierra el menú -->
- `paper-expansion-panel`: usarlo no pliega el panel. <!-- prueba: en un panel plegable, usar el selector no pliega el panel -->
- `paper-toolbar`: cabe en la altura de la barra. <!-- prueba: en una barra, el campo de fecha cabe en una altura -->
- `paper-stepper`: con `required`, cuenta como campo del paso. <!-- prueba: paper-stepper linear: valida los campos de Paper del paso, y elegir en un menú no cambia de paso -->
- `iron-swipeable-container`: arrastrar un intervalo no desliza la tarjeta. <!-- prueba: arrastrar un intervalo en un calendario no desliza lo que lo contiene -->
- `iron-filter`: filtra por fechas sin escribir código. <!-- prueba: where-from: fechas, lista, casilla y campo filtran sin script -->
- `<form>`: envía su valor, se valida y vuelve al del principio. <!-- prueba: en un formulario envía el valor, exige la fecha y se restablece -->

## Dependencias

- `iron-behaviors`: ser un campo de formulario, el foco, el idioma, los rótulos y enviar con Intro.
- `iron-dropdown`: colocar el calendario junto al campo, por delante de todo.
- `iron-fit-behavior`: solo sus tipos, los de la alineación.
- `iron-icon`: la flecha junto al mes y el año.
- `iron-icons`: los dibujos del calendario y de las flechas.
- `iron-overlay-behavior`: solo sus tipos, los de lo que se abre.
- `iron-validatable-behavior`: `validator` y `validate()`.
- `paper-behaviors`: la onda de los campos.
- `paper-button`: el mes y el año, «Borrar», «Hoy» y «Aceptar».
- `paper-dialog`: el calendario con `modal`.
- `paper-icon-button`: el botón del campo y las flechas.
- `paper-input`: el campo, y las dos fechas del intervalo.
- `paper-item`: los intervalos preparados.
- `paper-listbox`: su lista.
- `paper-menu-button`: su menú, y la animación con que se abre el calendario.
- `paper-ripple`: la onda de los días.
- `paper-styles`: la sombra, la letra y el borde con los colores forzados del sistema.

## Limitaciones

- No lleva hora ni husos horarios: es un día del calendario. Ponga al lado un `paper-timepicker`.
- Solo el calendario gregoriano, del año 1 al 9999.
- El calendario enseña un mes cada vez, también en un intervalo.
- `presets` en el atributo tiene que ser JSON válido.
- `input` y `change` salen juntos, al elegir o al salir del campo; no en cada letra.
- No tiene la variante `outlined` de `paper-input`.
