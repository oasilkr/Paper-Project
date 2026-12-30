Envía un `<form>` sin recargar la página: lo valida, reúne lo que lleva y avisa de la respuesta.

## Demostración

```html playground with-credentials allow-redirect headers
<iron-form id="alta">
  <form>
    <paper-input name="nombre" label="Nombre" required></paper-input>
    <paper-checkbox name="avisos" checked>Recibir avisos</paper-checkbox>
    <p><paper-button type="submit" raised>Enviar</paper-button></p>
  </form>
</iron-form>
<paper-chip id="enviado">Sin enviar</paper-chip>

<script type="module">
  const alta = document.getElementById('alta');
  const dice = (texto) => {
    document.getElementById('enviado').textContent = texto;
  };
  alta.addEventListener('iron-form-invalid', () => dice('Falta el nombre'));
  alta.addEventListener('iron-form-presubmit', (event) => {
    event.preventDefault();
    dice(JSON.stringify(alta.serializeForm()));
  });
</script>
```

Aquí no se envía nada: enseña lo que enviaría.

## Cuándo usarlo

| Si | Es mejor |
| --- | --- |
| Al enviar puede cambiar la página | `<form>`: los campos de Paper se envían con él |
| La página se queda y hay que mirar la respuesta | `iron-form` |
| Un campo se guarda solo, sin botón | `iron-ajax` |
| Son varios pasos | `paper-stepper`, con un `iron-form` alrededor |

## Uso básico

```html demo
<iron-form id="pedido">
  <form action="pedido.json">
    <paper-input name="cajas" label="Cajas" type="number" value="3" required>
    </paper-input>
    <paper-button type="submit" raised>Pedir</paper-button>
  </form>
</iron-form>
<paper-chip id="numero">Sin pedir</paper-chip>

<script type="module">
  import '@peipers/iron-form';
  import '@peipers/paper-input';
  import '@peipers/paper-button';
  import '@peipers/paper-chip';

  const pedido = document.getElementById('pedido');
  pedido.addEventListener('iron-form-response', (event) => {
    const { numero } = event.detail.response;
    document.getElementById('numero').textContent = `Pedido ${numero}`;
  });
</script>
```

```js check
const pedido = stage.querySelector('iron-form');
stage.querySelector('paper-button').click();
const dice = () => stage.querySelector('paper-chip').textContent;
await until(() => dice() === 'Pedido 1042', 'la respuesta');
equal(pedido.request.params.cajas, '3', 'lo que se envió');
```

El `action`, el `method` y el `enctype` son los del `<form>`, como siempre.

## Configuración

| Dónde | Qué dice |
| --- | --- |
| `action`, `method` y `enctype`, en el `<form>` | A dónde se envía, cómo y con qué formato |
| `novalidate`, en el `<form>` | Que se envíe sin validar |
| `headers`, en `iron-form` | Las cabeceras, en JSON |
| `with-credentials`, en `iron-form` | Que mande las cookies también a otro dominio |
| `allow-redirect`, en `iron-form` | Que la página cambie, como con un `<form>` solo |

## Entrada y salida

Reúne los campos que tengan `name`:

| Qué lleva | Cuáles |
| --- | --- |
| Los del navegador | `<input>`, `<select>` y `<textarea>` |
| Los de Paper | `paper-input`, `paper-checkbox`, `paper-dropdown-menu`, `paper-slider` y los demás que tienen un valor |
| Los de dentro de otro componente | Aunque estén en su shadow DOM, y un `<form>` solo no los viera |
| Los que no | Los deshabilitados, los botones y las casillas sin marcar |

`serializeForm()` da un objeto con un texto por nombre. Si un nombre se repite, da una lista. Los archivos no salen ahí, pero se envían si el `<form>` lleva `method="post"` y `enctype="multipart/form-data"`.

Los eventos llegan en este orden:

1. `iron-form-invalid`, si algo no vale. No sigue.
2. `iron-form-presubmit`. Se puede cancelar.
3. `iron-form-submit`, con los datos.
4. `iron-form-response`, con la respuesta, o `iron-form-error`.

## Ejemplos

### Cambiar lo que se envía

En `iron-form-presubmit` se puede añadir algo a la petición.

```html demo
<iron-form id="opinion">
  <form action="pedido.json">
    <paper-input name="texto" label="Opinión" value="Todo bien"></paper-input>
    <paper-button type="submit">Enviar</paper-button>
  </form>
</iron-form>
<paper-chip id="lleva">Sin enviar</paper-chip>

<script type="module">
  const opinion = document.getElementById('opinion');
  opinion.addEventListener('iron-form-presubmit', () => {
    opinion.request.params.origen = 'web';
  });
  opinion.addEventListener('iron-form-response', () => {
    const { params } = opinion.request;
    const dice = Object.values(params).join(', ');
    document.getElementById('lleva').textContent = dice;
  });
</script>
```

```js check
stage.querySelector('paper-button').click();
const dice = () => stage.querySelector('paper-chip').textContent;
await until(() => dice() === 'Todo bien, web', 'con lo añadido');
```

### Si algo no vale

Cada campo enseña su error, y el primero recibe el foco.

```html demo
<iron-form>
  <form>
    <paper-input name="correo" label="Correo" type="email" required
      error-message="Escriba un correo"></paper-input>
    <paper-checkbox name="normas" required>Acepto las normas</paper-checkbox>
    <p><paper-button type="submit" raised>Seguir</paper-button></p>
  </form>
</iron-form>
```

```js check
const correo = stage.querySelector('paper-input');
const formulario = stage.querySelector('iron-form');
const falla = count(formulario, 'iron-form-invalid');
stage.querySelector('paper-button').click();
await until(() => falla() === 1, 'avisa');
equal(correo.invalid, true, 'el correo');
equal(stage.querySelector('paper-checkbox').invalid, true, 'y la casilla');
await until(() => correo.matches(':focus-within'), 'el foco, en el primero');
```

### Volver a lo de antes

`type="reset"` devuelve cada campo a como empezó. `saveResetValues()` guarda lo de ahora como lo nuevo de partida: después de guardar, por ejemplo.

```html demo
<iron-form id="perfil">
  <form>
    <paper-input name="alias" label="Alias" value="Lucía"></paper-input>
    <paper-button type="reset">Deshacer</paper-button>
    <paper-button id="fijar">Guardar</paper-button>
  </form>
</iron-form>

<script type="module">
  const perfil = document.getElementById('perfil');
  document.getElementById('fijar').addEventListener('click', () => {
    perfil.saveResetValues();
  });
</script>
```

```js check
const alias = stage.querySelector('paper-input');
const [deshacer, guardar] = stage.querySelectorAll('paper-button');
alias.value = 'Lu';
deshacer.click();
await until(() => alias.value === 'Lucía', 'como empezó');
alias.value = 'Luci';
guardar.click();
alias.value = 'otro';
deshacer.click();
await until(() => alias.value === 'Luci', 'como se guardó');
```

## Casos límite

- **El `<form>` llega después.** Lo recoge al llegar.
- **Un nombre repetido.** Se envía una vez por valor.
- **Un campo deshabilitado.** Ni se envía ni se valida.
- **`novalidate`.** Se envía tal como esté.
- **Dos envíos seguidos.** No los evita: desactive el botón hasta la respuesta.

## Errores

`iron-form-error` llega si no hay respuesta o si el servidor contesta con un error. En `event.detail.error` está el porqué. El formulario se queda como estaba, para poder intentarlo otra vez.

## Complejidad

Recorre el formulario entero, con lo de dentro de cada componente, al validar, al reunir y al restablecer.

## Accesibilidad

- **Los errores.** Los campos se marcan y el foco va al primero, sin el globo del navegador.
- **La respuesta.** No se anuncia nada: dígalo usted, con `paper-toast` o moviendo el foco.
- **Enviar.** Intro en un campo envía, como en cualquier formulario con su botón.

## Encaja con

- `paper-button`: `type="submit"` lo envía. <!-- prueba: paper-button type="submit" envía por iron-form; el submit nativo no recarga -->
- `iron-input`: al restablecer vuelve con su `<input>`. <!-- prueba: reset: un iron-input vuelve con su input, también a lo guardado con saveResetValues -->
- `paper-listbox` y `paper-stepper`: una lista obligatoria se valida en los dos. <!-- prueba: paper-listbox required: el stepper linear y el iron-form la validan solo con el marcado -->
- Un componente con campos dentro: también los lleva. <!-- prueba: también los campos dentro de la raíz de sombra de otro componente -->

## Dependencias

- `iron-ajax`: hace la petición.

## Diferencias con Polymer

Hace lo de `@polymer/iron-form` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Al enviar con campos vacíos salía el globo del navegador | Cada campo enseña su error y el primero recibe el foco |
| Los archivos no se enviaban | Se envían, con `multipart/form-data` |
| Al restablecer volvía siempre a lo del principio | `saveResetValues()` cambia el punto de partida |

## Limitaciones

- Lleva un solo `<form>`.
- Con `allow-redirect` no se envían archivos.
- El servidor tiene que devolver datos, no una página.
