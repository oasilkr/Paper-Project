Una casilla con su etiqueta: sí o no. También puede quedarse a medias, para decir que solo hay algunos elegidos.

## Demostración

```html playground checked indeterminate disabled invalid noink texto --paper-checkbox-checked-color --paper-checkbox-unchecked-color --paper-checkbox-checkmark-color --paper-checkbox-label-color --paper-checkbox-error-color --paper-checkbox-size --paper-checkbox-label-spacing
<paper-checkbox checked>Recibir avisos</paper-checkbox>
```

## Cuándo usarlo

Para aceptar algo, o para elegir varias cosas de una lista corta. El cambio se nota al enviar el formulario, no al pulsar.

| Si hace falta | Es mejor |
| --- | --- |
| Encender o apagar algo que cambia al momento | `paper-toggle-button` |
| Elegir solo uno | `paper-radio-group` |
| Elegir varios de una lista larga | `paper-dropdown-menu-multi`, de `paper-dropdown-menu` |
| Elegir filas de una tabla | `paper-table` con `multi` |

## Uso básico

La etiqueta es el contenido, y también se puede pulsar.

```html demo
<paper-checkbox name="avisos">Recibir avisos</paper-checkbox>

<script type="module">
  import '@peipers/paper-checkbox';
</script>
```

```js check
const casilla = stage.querySelector('paper-checkbox');
casilla.click();
equal(casilla.checked, true, 'marcada');
await settle(casilla);
equal(casilla.getAttribute('aria-checked'), 'true', 'lo que se anuncia');
casilla.click();
```

## Ejemplos

### Estados

```html demo
<div style="display: grid; justify-items: start; gap: 12px">
  <paper-checkbox>Sin marcar</paper-checkbox>
  <paper-checkbox checked>Marcada</paper-checkbox>
  <paper-checkbox indeterminate>A medias</paper-checkbox>
  <paper-checkbox disabled>Deshabilitada</paper-checkbox>
  <paper-checkbox checked disabled>Marcada y deshabilitada</paper-checkbox>
</div>
```

```js check
const casillas = [...stage.querySelectorAll('paper-checkbox')];
equal(casillas.map((one) => one.getAttribute('aria-checked')).join(), 'false,true,mixed,false,true', 'cada una');
```

### Todas, algunas o ninguna

```html demo
<style>
  .temas { display: grid; justify-items: start; gap: 12px; }
  .temas .tema { margin-left: 26px; }
</style>

<div class="temas">
  <paper-checkbox id="todos">Todos los temas</paper-checkbox>
  <paper-checkbox class="tema" checked>Ventas</paper-checkbox>
  <paper-checkbox class="tema">Compras</paper-checkbox>
</div>

<script type="module">
  const todos = document.getElementById('todos');
  const temas = [...document.querySelectorAll('.tema')];
  const contar = () => {
    const marcados = temas.filter((tema) => tema.checked).length;
    todos.checked = marcados === temas.length;
    todos.indeterminate = marcados > 0 && marcados < temas.length;
  };
  todos.addEventListener('change', () => {
    for (const tema of temas) tema.checked = todos.checked;
  });
  for (const tema of temas) tema.addEventListener('change', contar);
  contar();
</script>
```

```js check
const [todos, ventas, compras] = stage.querySelectorAll('paper-checkbox');
equal(todos.indeterminate, true, 'solo hay uno');
compras.click();
equal(`${todos.checked} ${todos.indeterminate}`, 'true false', 'están los dos');
todos.click();
equal(`${ventas.checked} ${compras.checked}`, 'false false', 'ninguno');
```

### Obligatoria en un formulario

Sin marcar no deja enviar, y se pone en rojo.

```html demo
<form id="alta">
  <p><paper-checkbox name="condiciones" value="si" required>
    Acepto las condiciones
  </paper-checkbox></p>
  <paper-button type="submit" raised>Enviar</paper-button>
</form>

<script type="module">
  document.getElementById('alta').addEventListener('submit', (event) => {
    event.preventDefault();
  });
</script>
```

```js check
const casilla = stage.querySelector('paper-checkbox');
const form = stage.querySelector('form');
equal(form.checkValidity(), false, 'sin marcar no vale');
casilla.click();
equal(`${form.checkValidity()} ${new FormData(form).get('condiciones')}`, 'true si', 'marcada, sí');
```

## Anatomía

```html anatomy x4
<paper-checkbox checked>Avisos</paper-checkbox>
```

1. **Casilla** (`#checkbox`, izquierda): de 18 px, con un borde de 2.
2. **Marca** (`#checkmark`, arriba): se dibuja al marcarla. Si está a medias, es una raya.
3. **Etiqueta** (`#checkboxLabel`, derecha): el contenido, a 8 px.

La onda, al pulsar, es un círculo de 48 px centrado en la casilla.

## Estructura interna

```html structure
<div id="checkboxContainer">
  <div id="checkbox" part="checkbox">
    <div id="checkmark" part="checkmark"></div>
    <div id="dash" part="dash"></div>
  </div>
  <!-- desde la primera vez que hace falta -->
  <paper-ripple class="circle" id="ink" aria-hidden="true"></paper-ripple>
</div>
<div id="checkboxLabel" part="label"><slot></slot></div>
```

## Estilos internos

La casilla, y lo que cambia al marcarla:

<!-- css #checkbox -->

<!-- css #checkbox.checked, #checkbox.indeterminate -->

La marca es una caja con dos bordes, girada:

<!-- css #checkmark -->

Cuando no vale:

<!-- css #checkbox.invalid:not(.checked) -->

## Personalización

```html demo
<style>
  .verde {
    --paper-checkbox-checked-color: #1b5e20;
    --paper-checkbox-checked-ink-color: #1b5e20;
  }
  .grande { --paper-checkbox-size: 28px; --paper-checkbox-label-spacing: 16px; }
</style>

<paper-checkbox class="verde" checked>Hecho</paper-checkbox>
<paper-checkbox class="grande" checked>Más grande</paper-checkbox>
```

```js check
const caja = (clase) => stage.querySelector(clase).shadowRoot.querySelector('#checkbox');
equal(getComputedStyle(caja('.verde')).backgroundColor, 'rgb(27, 94, 32)', 'su color');
equal(caja('.grande').offsetWidth, 28, 'su tamaño');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Sin marcar | Nada | Un borde | `checked` es `false` | `aria-checked="false"` |
| Marcada | Pulsarla | Fondo y marca | `checked`; `change`, `iron-change` y `checked-changed` | `aria-checked="true"` |
| A medias | `indeterminate` | Fondo y una raya | `indeterminate`; `indeterminate-changed` | `aria-checked="mixed"` |
| Con el foco del teclado | El tabulador | La onda se queda puesta | `focused`; `focused-changed` | Casilla, con su etiqueta |
| No válida | `required` sin marcar, al enviar | El borde en rojo | `invalid`; `invalid-changed` | `aria-invalid="true"` |
| Deshabilitada | `disabled`, suyo o de un `<fieldset>` | Más tenue y en gris | `disabled`; `disabled-changed` | `aria-disabled="true"` |

`change` llega solo cuando la cambia la persona; `iron-change`, también por código.

## Accesibilidad

`role="checkbox"`, y su nombre es la etiqueta. Sin etiqueta, póngale `aria-label`.

| Tecla | Qué hace |
| --- | --- |
| Tabulador | Llega a la casilla, si no está deshabilitada |
| Espacio | La cambia al soltarla |
| Intro | También la cambia, como en Polymer; una casilla del navegador enviaría el formulario |

- **Foco.** Lo marca la onda, también con `noink`. Con los colores forzados del sistema, un contorno.
- **Movimiento.** Si la persona pide menos movimiento, la marca aparece de golpe.
- **A medias.** Es solo un aspecto: lo que se envía depende de `checked`.

## Encaja con

- `paper-item`: al final de una fila cabe, queda centrada y no la selecciona. <!-- prueba: casilla al final de una fila: cabe, va centrado y no la selecciona -->
- `iron-form`: vuelve a lo que tenía al llamar a `saveResetValues()`. <!-- prueba: paper-checkbox: con saveResetValues() de iron-form vuelve a lo que tenía entonces, entero -->
- `paper-table`: es la casilla de sus filas, con `multi`. <!-- prueba: multi: casillas, la de todas y selectedItems -->
- `paper-toggle-button` y `paper-button`: en la misma línea de texto, a la misma altura. <!-- prueba: en una línea, casillas, opciones, interruptores, botones y esperas van centrados -->

## Dependencias

- `paper-behaviors`: marcarla, el teclado, la onda, el formulario y la validación.
- `paper-styles`: la letra y el contorno del foco con los colores forzados del sistema.

## Diferencias con Polymer

Se ve y se maneja como `@polymer/paper-checkbox` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Solo marcada o sin marcar | También a medias, con `indeterminate` |
| Para enviarla hacía falta `iron-form` | Va en cualquier `<form>` |
| Los mixins `--paper-checkbox-label` y `--paper-checkbox-label-checked` | La parte `label` |

## Limitaciones

- Una casilla sin `name` no se envía, y una sin marcar tampoco, como las del navegador.
- `required` pide que se marque esa casilla. Para pedir una cualquiera de un grupo hace falta un `validator`.
