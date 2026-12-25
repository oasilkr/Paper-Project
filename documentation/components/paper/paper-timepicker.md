Un campo de hora: se escribe o se elige de una lista. Entiende `14:30`, `1430`, `2:30 pm` o solo `9`.

## Demostración

```html playground label placeholder interval=15m|1h min=08:00|12:00 max=18:00|22:00 columns infinite minute-step=5|15 hour-cycle=12|24 keep-open no-label-float always-float-label noink invalid readonly disabled --paper-timepicker-icon-color --paper-timepicker-background --paper-timepicker-selected-background --paper-timepicker-selected-color --paper-timepicker-max-height --paper-input-container-focus-color --paper-input-container-color --paper-input-container-input-color
<paper-timepicker label="Hora" value="09:30"></paper-timepicker>
```

## Cuándo usarlo

Para una hora del día: una cita, un turno, un recordatorio.

| Si hace falta | Es mejor |
| --- | --- |
| Un día | `paper-date-picker`; al lado, si también hace falta la hora |
| Elegir entre tres o cuatro turnos con nombre | `paper-dropdown-menu` o `paper-segmented-button` |
| Una duración, como dos horas y media | `paper-input` |

La lista va bien cuando las horas son pocas o redondas. Si hace falta el minuto exacto, `columns`.

## Uso básico

El valor es siempre `HH:MM` de 24 horas, se escriba como se escriba.

```html demo
<paper-timepicker label="Empieza a las"></paper-timepicker>

<script type="module">
  import '@peipers/paper-timepicker';
</script>
```

```js check
const campo = stage.querySelector('paper-timepicker');
const texto = campo.shadowRoot.querySelector('paper-input');
const escribe = async (escrito) => {
  texto.value = escrito;
  texto.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  await settle(campo);
};
await escribe('2:30 pm');
equal(`${campo.value} ${texto.value}`, '14:30 14:30', 'se entiende y se reescribe');
await escribe('9');
equal(campo.value, '09:00', 'la hora sola');
await escribe('25:00');
equal(`«${campo.value}» ${campo.problem}`, '«» badInput', 'lo que no es una hora');
await escribe('');
equal(campo.problem, null, 'vacío vale');
```

## Ejemplos

### Un horario

`min` y `max` acotan la lista y lo que vale. `interval` dice cada cuánto hay una hora.

```html demo
<paper-timepicker
  label="Cita"
  min="08:00"
  max="12:00"
  interval="15m"
  auto-validate
></paper-timepicker>
```

```js check
const cita = stage.querySelector('paper-timepicker');
equal(`${cita.times[0]} ${cita.times[1]} ${cita.times.at(-1)}`, '08:00 08:15 12:00', 'la lista');
cita.value = '13:00';
equal(`${cita.problem} ${cita.checkValidity()}`, 'rangeOverflow false', 'fuera del horario');
equal(cita.validationMessage, 'No después de las 12:00', 'y dice por qué');
cita.value = '';
cita.invalid = false;
```

### Horas a mano

```html demo
<paper-timepicker
  label="Turno"
  options="07:00, 15:00, 23:00"
  value="15:00"
></paper-timepicker>
```

```js check
equal(stage.querySelector('paper-timepicker').times.join(), '07:00,15:00,23:00', 'las tres');
```

### En columnas

Elegir la hora pasa a los minutos, y elegir los minutos cierra. Lo que queda fuera de `min` y `max` sale deshabilitado. Con `infinite`, las columnas empiezan en lo elegido y no se acaban.

```html demo
<paper-timepicker label="Salida" columns min="06:30" max="21:00" value="17:45">
</paper-timepicker>
<paper-timepicker label="Llegada" columns infinite hour-cycle="12" minute-step="5"
  value="19:40"></paper-timepicker>
```

```js check
const [salida, llegada] = stage.querySelectorAll('paper-timepicker');
salida.open();
const columnas = (campo) => [...campo.shadowRoot.querySelectorAll('.column')];
await until(() => columnas(salida)[1]?.offsetHeight > 0, 'dos columnas');
const hora = (texto) => columnas(salida)[0].items.find((one) => one.textContent === texto);
equal(hora('05').disabled, true, 'antes de las 6, nada');
hora('21').click();
await until(() => salida.value === '21:00', 'a las 21, solo en punto');
salida.value = '17:45';
salida.close();
llegada.open();
await until(() => columnas(llegada).length === 3, 'y a. m. y p. m.');
llegada.close();
```

### Junto a una fecha, en un formulario

Con `name` envía su valor; `required` no deja enviar sin hora.

```html demo
<form id="reserva">
  <paper-date-picker label="Día" name="dia" value="2026-05-14"></paper-date-picker>
  <paper-timepicker label="Hora" name="hora" required></paper-timepicker>
  <p><paper-button type="submit" raised>Reservar</paper-button></p>
</form>
<paper-toast id="reservado"></paper-toast>

<script type="module">
  const form = document.getElementById('reserva');
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const datos = new FormData(form);
    const texto = `${datos.get('dia')} a las ${datos.get('hora')}`;
    document.getElementById('reservado').show(texto);
  });
</script>
```

```js check
const reserva = stage.querySelector('paper-timepicker');
const aviso = stage.querySelector('paper-toast');
stage.querySelector('paper-button').click();
await until(() => reserva.invalid, 'sin hora no se envía');
reserva.value = '18:30';
stage.querySelector('paper-button').click();
await until(() => aviso.opened, 'con ella, sí');
equal(aviso.text, '2026-05-14 a las 18:30', 'los dos valores');
aviso.close();
```

## Anatomía

Abierto, con `columns`.

```html anatomy
<paper-card style="display: block; width: 240px; height: 300px; padding: 0 16px">
  <paper-timepicker label="Hora" columns no-animations value="09:30"
    style="--paper-timepicker-max-height: 180px"></paper-timepicker>
</paper-card>
```

```js anatomy
frameElement?.style.setProperty('height', '400px');
const hora = document.querySelector('paper-timepicker');
await hora.updateComplete;
hora.open();
const lista = hora.shadowRoot.querySelector('.popup');
while (!lista.offsetHeight) await new Promise(requestAnimationFrame);
```

1. **Campo** (`::part(field)`, izquierda): un `paper-input` entero, con su etiqueta, su línea y su mensaje de error.
2. **Botón** (`.toggle`, derecha): el reloj. Abre y cierra.
3. **Lista** (`.popup`, abajo): debajo del campo o, si no cabe, encima. Mide 256 px de alto como mucho.
4. **Lo elegido** (`.iron-selected`, izquierda): en columnas, relleno; en la lista de horas, en negrita.
5. **Columna** (`.column:last-child`, derecha): los minutos, y se desplaza sola.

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
  <div class="popup" slot="dropdown-content">
    <!-- sin columns -->
    <paper-listbox class="list" aria-label="…"></paper-listbox>
  </div>
</iron-dropdown>
<slot class="helpers"></slot>
```

Las horas de la lista se dibujan la primera vez que se abre. En columnas, dentro de `.popup` hay un `.columns` con un `paper-listbox` por columna.

## Estilos internos

El campo es un `paper-input`. Lo propio es la lista:

<!-- css .popup -->

Y, en columnas, lo elegido:

<!-- css .column paper-item.iron-selected -->

## Personalización

```html demo
<style>
  .tarde {
    --paper-input-container-focus-color: #00796b;
    --paper-timepicker-icon-color: #00796b;
    --paper-timepicker-selected-background: #00796b;
    --paper-timepicker-max-height: 180px;
  }
</style>

<paper-timepicker class="tarde" label="Por la tarde" columns min="13:00" value="16:20">
</paper-timepicker>
```

```js check
const tarde = stage.querySelector('paper-timepicker');
tarde.open();
const elegida = () => tarde.shadowRoot.querySelector('.column .iron-selected');
await until(() => elegida()?.offsetHeight > 0, 'abierta');
equal(getComputedStyle(elegida()).backgroundColor, 'rgb(0, 121, 107)', 'el fondo');
equal(tarde.shadowRoot.querySelector('.column').offsetHeight, 180, 'el alto');
tarde.close();
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Vacío | Sin hora | La etiqueta, en el sitio del texto | `value` vacío | El nombre del campo |
| Abierto | El botón, un clic en el campo o las flechas | La lista, y el reloj del color principal | `opened`; `opened-changed` | El botón, expandido |
| Con hora | Elegirla, o escribirla y salir | La hora, escrita como en el idioma | `value`; `input`, `change` y `value-changed` | Su valor |
| No válido | No es una hora, falta o queda fuera de los límites | En rojo, y el mensaje | `invalid`, `problem`; `invalid-changed` | `aria-invalid="true"` y el mensaje |
| Solo lectura | `readonly` | No se abre | `readonly` | «Solo lectura» |
| Deshabilitado | `disabled` | Atenuado, sin foco | `disabled` | No disponible |

## Accesibilidad

- **Papel.** Es un grupo con un campo de texto y un botón, «Elegir hora». Póngale `label` o `aria-label`.
- **Foco.** Al abrirla con el teclado pasa a la lista; con el ratón se queda en el campo, y se puede seguir escribiendo.
- **Idioma.** Los textos y la forma de escribir la hora salen en el de `locale` o, si no, en el de la página.
- **Contraste.** Con los colores forzados del sistema, la lista lleva un borde en lugar de sombra.

| Tecla | En el campo | En la lista |
| --- | --- | --- |
| Abajo y arriba | Abren y llevan el foco a la lista | Van de una hora a otra |
| Izquierda y derecha | Mueven el cursor | En columnas, pasan de una a otra |
| Intro | Acepta lo escrito y envía el formulario | Elige |
| Escape | Cierra la lista; si no está abierta, es del diálogo que lo contenga | Cierra sin elegir y vuelve al campo |
| Tabulador | Pasa al botón | Cierra y sigue |

## Encaja con

- `paper-dialog`: la lista sale por encima, y Escape la cierra a ella primero. <!-- prueba: lego: en un paper-dialog la lista se abre encima y Escape no cierra el diálogo -->
- `paper-dialog`: elegir una hora no lo cierra. <!-- prueba: paper-timepicker en un diálogo: elegir una hora no cierra el diálogo -->
- `paper-stepper`: con `required`, cuenta como campo del paso. <!-- prueba: lego: dentro de un paper-stepper linear cuenta como campo del paso -->
- `paper-listbox`: dentro de una fila, usarlo no la elige. <!-- prueba: paper-timepicker en una fila: abrir, moverse y elegir no tocan la lista -->
- `<form>`: envía su valor, se valida y vuelve al del principio. <!-- prueba: en un formulario: envía value con name, valida y se reinicia -->

## Dependencias

- `iron-behaviors`: ser un campo de formulario, el foco, el idioma, los rótulos y enviar con Intro.
- `iron-dropdown`: colocar la lista junto al campo, por delante de todo.
- `iron-icons`: el dibujo del reloj.
- `iron-validatable-behavior`: `validator` y `validate()`.
- `paper-behaviors`: la onda de los campos.
- `paper-icon-button`: el botón.
- `paper-input`: el campo.
- `paper-item`: las horas.
- `paper-listbox`: la lista y las columnas.
- `paper-menu-button`: la animación con que se abre, la de los menús.
- `paper-ripple`: el tipo de la onda; la carga `paper-behaviors`.
- `paper-styles`: el borde de la lista con los colores forzados del sistema.

## Limitaciones

- No llega a los segundos, ni sabe de husos horarios.
- El horario no puede pasar de medianoche: `min` tiene que ser menor que `max`.
- `input` y `change` salen juntos, al elegir o al salir del campo; no en cada letra.
- No tiene la variante `outlined` de `paper-input`.
