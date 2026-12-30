Avisa cuando se pulsa una combinación de teclas. Se escribe en el HTML, junto a lo que atiende.

## Demostración

Ponga el foco en el campo y pulse una de las combinaciones.

```html playground keys
<paper-input id="nota" label="Nota"></paper-input>
<iron-a11y-keys id="atajos" for="nota" keys="enter ctrl+s esc"></iron-a11y-keys>
<paper-chip id="pulsada">Ninguna</paper-chip>

<script type="module">
  document.getElementById('atajos').addEventListener('keys-pressed', (event) => {
    event.detail.keyboardEvent.preventDefault();
    document.getElementById('pulsada').textContent = event.detail.combo;
  });
</script>
```

## Cuándo usarlo

Para dar un atajo a algo que ya se puede hacer con el ratón o con el tabulador.

| Si | Es mejor |
| --- | --- |
| Es la tecla Intro de un formulario | Un botón con `type="submit"` |
| Son las flechas de una lista o de unas pestañas | Ya las llevan `paper-listbox`, `paper-menu` y `paper-tabs` |
| Está haciendo un componente | `iron-a11y-keys-behavior` |

## Uso básico

`for` es el `id` de dónde se escucha. Sin él, escucha en el elemento que lo contiene.

```html demo
<paper-input id="buscar" label="Buscar" value="cajas"></paper-input>
<iron-a11y-keys id="borrar" for="buscar" keys="esc"></iron-a11y-keys>

<script type="module">
  import '@peipers/iron-a11y-keys';
  import '@peipers/paper-input';

  document.getElementById('borrar').addEventListener('keys-pressed', () => {
    document.getElementById('buscar').value = '';
  });
</script>
```

```js check
const buscar = stage.querySelector('paper-input');
key(buscar, 'keydown', 'Escape');
await until(() => buscar.value === '', 'Escape lo vacía');
buscar.value = 'cajas';
```

## Configuración

`keys` lleva las combinaciones separadas por espacios. Cada una es una tecla, con sus modificadores delante y, si hace falta, el evento detrás.

| Se escribe | Se atiende |
| --- | --- |
| `enter` | Intro |
| `ctrl+s` | Control y S |
| `shift+tab` | Mayúsculas y Tabulador |
| `meta+k` | Comando y K en un Mac; Windows y K en los demás |
| `space:keyup` | Espacio, al soltarla |

Las teclas son `a` a `z`, `0` a `9`, `*`, `f1` a `f12`, `up`, `down`, `left`, `right`, `home`, `end`, `pageup`, `pagedown`, `enter`, `esc`, `space`, `tab`, `del` y `backspace`. Los modificadores, `shift`, `ctrl`, `alt` y `meta`.

## Entrada y salida

Escucha en `target`; si no lo hay, en el elemento de `for`; y si tampoco, en su padre.

| En `keys-pressed` | Qué es |
| --- | --- |
| `detail.combo` | La combinación, como se escribió |
| `detail.key` | Solo la tecla |
| `detail.keyboardEvent` | El evento del teclado, para anularlo o ver dónde fue |

## Ejemplos

### En toda la página

Un `id` no alcanza a `document`: se le da con la propiedad `target`.

```html demo
<p>Pulse F1 en cualquier parte.</p>
<iron-a11y-keys id="ayuda" keys="f1"></iron-a11y-keys>
<paper-toast id="ayuda-aviso" text="Aquí iría la ayuda"></paper-toast>

<script type="module">
  import '@peipers/paper-toast';

  const ayuda = document.getElementById('ayuda');
  ayuda.target = document;
  ayuda.addEventListener('keys-pressed', (event) => {
    event.detail.keyboardEvent.preventDefault();
    document.getElementById('ayuda-aviso').open();
  });
</script>
```

```js check
const aviso = stage.querySelector('paper-toast');
key(document.body, 'keydown', 'F1');
await until(() => aviso.opened, 'desde cualquier sitio');
aviso.close();
```

### Guardar con Control o con Comando

Dos combinaciones para lo mismo. `preventDefault()` evita que además el navegador guarde la página.

```html demo
<paper-textarea id="carta" label="Carta"></paper-textarea>
<iron-a11y-keys id="guardar" for="carta" keys="ctrl+s meta+s"></iron-a11y-keys>
<paper-chip id="guardada">Sin guardar</paper-chip>

<script type="module">
  import '@peipers/paper-input/paper-textarea.js';
  import '@peipers/paper-chip';

  document.getElementById('guardar').addEventListener('keys-pressed', (event) => {
    event.detail.keyboardEvent.preventDefault();
    document.getElementById('guardada').textContent = 'Guardada';
  });
</script>
```

```js check
const carta = stage.querySelector('paper-textarea');
const pulsa = (init) => key(carta, 'keydown', 's', init);
equal(pulsa({}).defaultPrevented, false, 'una s es una s');
equal(pulsa({ metaKey: true }).defaultPrevented, true, 'con Comando, guarda');
equal(stage.querySelector('paper-chip').textContent, 'Guardada', 'y lo dice');
```

## Casos límite

- **El destino llega después.** Empieza a escucharlo en cuanto está. Si se cambia por otro con el mismo `id`, escucha al nuevo.
- **Un `for` que no está.** No escucha a nadie.
- **Con y sin modificador.** `s` se atiende también con Mayúsculas o Control; `ctrl+s`, solo con Control y ninguno más.
- **Alguien ya anuló la tecla.** No avisa.
- **La tecla se repite al dejarla pulsada.** Avisa cada vez.

## Errores

Una tecla mal escrita no da ningún error: no avisa nunca.

## Complejidad

Una escucha por cada tipo de evento, y se mira cada combinación en cada tecla.

## Accesibilidad

- **Que no sea lo único.** Un atajo no se ve: lo que haga tiene que poder hacerse también con un botón.
- **Letras sueltas.** Con dictado por voz o con un lector de pantalla una letra sola se pulsa sin querer. Úselas solo dentro de un campo o una lista, no en toda la página.
- **Las del sistema.** No tape las del navegador ni las del lector: Control y F, Comando y W, las flechas.

## Encaja con

- `paper-input`: escucha lo que se teclea dentro. <!-- prueba: for="id": escucha a ese elemento, también dentro de un paper-input -->
- `paper-listbox`: puede ir dentro, sin contar como una fila. <!-- prueba: dentro de una lista: no es una fila y la lista sigue con sus flechas -->

## Dependencias

- `iron-a11y-keys-behavior`: entender las combinaciones.
- `iron-behaviors`: encontrar el elemento de `for`, aunque llegue después.

## Diferencias con Polymer

Hace lo de `@polymer/iron-a11y-keys` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| El destino se daba con `target`, desde un script | También con `for`, en el HTML |
| No reconocía Suprimir | Sí: `del` o `delete` |

## Limitaciones

- No atiende secuencias, como G y luego I.
- No dice qué atajos hay en la página: enséñelos usted.
