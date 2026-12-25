Guarda un valor en el navegador y lo devuelve al volver a la página: el texto de un campo, una preferencia, la pestaña abierta.

## Demostración

Escriba algo y recargue la página: sigue ahí.

```html playground auto-save-disabled use-raw
<iron-localstorage name="documentacion-nota" for="recordada"></iron-localstorage>
<paper-input id="recordada" label="Una nota"></paper-input>
```

## Cuándo usarlo

| Si es | Es mejor |
| --- | --- |
| Una preferencia o un borrador, en este navegador | `iron-localstorage` |
| Algo que tiene que verse en otro equipo | Su servidor, con `iron-ajax` |
| Muchos datos, o que se consultan sin conexión | `app-indexeddb-mirror` |
| La respuesta de una petición, para no repetirla | `iron-cache` |
| Una contraseña, o algo que no deba leer otra persona | Nada: no lo guarde aquí |

## Uso básico

`name` es la clave con la que se guarda. `for`, el control del que se ocupa.

```html demo
<iron-localstorage name="documentacion-avisos" for="recibir"></iron-localstorage>
<paper-toggle-button id="recibir">Recibir avisos</paper-toggle-button>

<script type="module">
  import '@peipers/iron-localstorage';
  import '@peipers/paper-toggle-button';
</script>
```

```js check
const recibir = stage.querySelector('paper-toggle-button');
const guardado = () => localStorage.getItem('documentacion-avisos');
recibir.click();
await until(() => guardado() === 'true', 'se guarda');
recibir.click();
await until(() => guardado() === 'false', 'y se vuelve a guardar');
localStorage.removeItem('documentacion-avisos');
```

## Configuración

| Atributo | Qué hace |
| --- | --- |
| `name` | La clave |
| `for` | El `id` del control que se guarda |
| `property` | Qué propiedad del control, si no es la suya de siempre |
| `use-raw` | Guarda el texto tal cual, para una clave que lean otros |
| `auto-save-disabled` | No guarda hasta que se llame a `save()` |

## Entrada y salida

Del control toma `checked` en casillas e interruptores, `selected` en listas y pestañas, y `value` en lo demás.

Sin `for`, lo guardado está en la propiedad `value`: un texto, un número, una lista o un objeto. Al cambiarla se guarda; con `null` se borra la clave.

## Ejemplos

### Recordar lo elegido

En unas pestañas o una lista se guarda cuál está elegida.

```html demo
<iron-localstorage name="documentacion-vista" for="vistas"></iron-localstorage>
<paper-tabs id="vistas" selected="0">
  <paper-tab>Lista</paper-tab>
  <paper-tab>Mapa</paper-tab>
</paper-tabs>

<script type="module">
  import '@peipers/paper-tabs';
</script>
```

```js check
stage.querySelectorAll('paper-tab')[1].click();
await until(() => localStorage.getItem('documentacion-vista') === '1', 'la segunda');
stage.querySelectorAll('paper-tab')[0].click();
await until(() => localStorage.getItem('documentacion-vista') === '0', 'la primera');
localStorage.removeItem('documentacion-vista');
```

### Un objeto

Se cambia entero: si solo se toca por dentro, no se nota.

```html demo
<iron-localstorage id="ajustes" name="documentacion-ajustes"></iron-localstorage>
<paper-button id="grande" raised>Letra más grande</paper-button>
<paper-chip id="letra">16 px</paper-chip>

<script type="module">
  import '@peipers/paper-button';
  import '@peipers/paper-chip';

  const ajustes = document.getElementById('ajustes');
  const px = () => ajustes.value?.letra ?? 16;
  ajustes.addEventListener('value-changed', () => {
    document.getElementById('letra').textContent = `${px()} px`;
  });
  document.getElementById('grande').addEventListener('click', () => {
    ajustes.value = { ...ajustes.value, letra: px() + 2 };
  });
</script>
```

```js check
const guardado = () => localStorage.getItem('documentacion-ajustes');
stage.querySelector('paper-button').click();
await until(() => guardado() === '{"letra":18}', 'guardado como JSON');
equal(stage.querySelector('paper-chip').textContent, '18 px', 'y a la vista');
stage.querySelector('iron-localstorage').value = null;
await until(() => guardado() === null, 'con null se borra');
```

### Guardar solo al pulsar

```html demo
<iron-localstorage id="firma-guardada" name="documentacion-firma" for="firma"
  auto-save-disabled></iron-localstorage>
<paper-input id="firma" label="Firma"></paper-input>
<paper-button id="guardar-firma" raised>Guardar</paper-button>

<script type="module">
  import '@peipers/paper-input';

  document.getElementById('guardar-firma').addEventListener('click', () => {
    document.getElementById('firma-guardada').save();
  });
</script>
```

```js check
const guardada = () => localStorage.getItem('documentacion-firma');
stage.querySelector('paper-input').value = 'Lucía';
await wait(50);
equal(guardada(), null, 'todavía no');
stage.querySelector('paper-button').click();
equal(guardada(), '"Lucía"', 'ahora sí');
localStorage.removeItem('documentacion-firma');
stage.querySelector('paper-input').value = '';
```

## Casos límite

- **No hay nada guardado.** El control se queda como estaba y llega `iron-localstorage-load-empty`.
- **Otra pestaña cambia la clave.** Se vuelve a leer, y el evento lo dice en `detail.externalChange`.
- **Varios cambios seguidos.** Se guardan una vez.
- **El control llega después, o se cambia por otro.** Recibe lo guardado.
- **Se cambia `localStorage` desde un script de la página.** No se entera: llame a `reload()`.

## Errores

Si lo guardado no se puede leer, o el navegador no deja guardar, el porqué queda en `errorMessage` y llega `error-message-changed`. La página sigue funcionando con lo que tenga.

## Complejidad

Guarda y lee de una vez y sin esperar: no es para valores de muchos kilobytes. El navegador da unos cinco megabytes para todo el sitio.

## Encaja con

- `paper-input`: guarda lo que se escribe. <!-- prueba: for: guarda lo que se escribe y lo devuelve -->
- `paper-checkbox` y `paper-tabs`: guarda si está marcada y cuál es la abierta. <!-- prueba: for: casillas por checked y pestañas por selected -->
- Un control que aún no está: espera por él. <!-- prueba: for: el control puede llegar después, o cambiarse por otro -->

## Dependencias

- `iron-behaviors`: enlazarse con el control.

## Diferencias con Polymer

Hace lo de `@polymer/iron-localstorage` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| El valor se enlazaba con `{{…}}` | Con `for`, sin script |
| Se notaban los cambios dentro de un objeto | Hay que asignar otro, o llamar a `save()` |

## Limitaciones

- Lo guardado es de este navegador y de este sitio. Quien lo use puede borrarlo.
- Cualquier script de la página puede leerlo.
