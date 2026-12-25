Lee un texto con el lector de pantalla, sin que se vea en la página. Para lo que cambia sin que el foco se mueva: «Guardado», «3 resultados».

## Demostración

No se ve nada: hace falta un lector de pantalla en marcha. En un Mac, Comando y F5 enciende VoiceOver.

```html playground mode=polite|assertive timeout
<iron-a11y-announcer id="voz"></iron-a11y-announcer>
<paper-input id="frase" label="Qué se lee" value="Se ha guardado"></paper-input>
<paper-button id="leer" raised>Leer</paper-button>

<script type="module">
  document.getElementById('leer').addEventListener('click', () => {
    document.getElementById('voz').announce(document.getElementById('frase').value);
  });
</script>
```

## Cuándo usarlo

Cuando algo cambia y quien no ve la pantalla no se enteraría.

| Si es | Es mejor |
| --- | --- |
| Un aviso que también se ve | `paper-toast` o `paper-snackbar`: ya se anuncian |
| El error de un campo | Su `error-message` |
| Algo que se está cargando | `paper-progress` o `paper-spinner` |
| Un cambio de página | Llevar el foco al título nuevo |

## Uso básico

```html demo
<paper-button id="copiar" raised>Copiar el enlace</paper-button>

<script type="module">
  import '@peipers/paper-button';
  import '@peipers/iron-a11y-announcer';
  import { IronA11yAnnouncer } from '@peipers/iron-a11y-announcer';

  IronA11yAnnouncer.requestAvailability();

  document.getElementById('copiar').addEventListener('click', (event) => {
    event.target.dispatchEvent(
      new CustomEvent('iron-announce', {
        bubbles: true,
        composed: true,
        detail: { text: 'Enlace copiado' },
      }),
    );
  });
</script>
```

```js check
const { IronA11yAnnouncer } = await import('@peipers/iron-a11y-announcer');
await until(() => IronA11yAnnouncer.instance?.isConnected, 'está en la página');
stage.querySelector('paper-button').click();
const region = IronA11yAnnouncer.instance.shadowRoot.querySelector('[aria-live]');
await until(() => region.textContent === 'Enlace copiado', 'lo lee');
```

`requestAvailability()` pone la región en la página si aún no está. Llámelo al empezar y no justo antes de avisar: los lectores solo leen los cambios de una región que ya conocen.

## Configuración

| Atributo | Qué hace |
| --- | --- |
| `mode="polite"` | Espera a que acabe lo que se esté leyendo. Es lo de serie |
| `mode="assertive"` | Lo interrumpe. Solo para lo urgente |
| `timeout="150"` | Los milisegundos entre vaciar la región y escribir el texto |

Con `requestAvailability()` no hay HTML donde escribir los atributos: se cambian en `IronA11yAnnouncer.instance`.

## Entrada y salida

| Qué recibe | De dónde |
| --- | --- |
| El evento `iron-announce`, con el texto en `detail.text` | De cualquier elemento, si burbujea y es `composed` |
| `announce(texto)` | De su código |

No devuelve ni emite nada.

## Ejemplos

### Decir cuántos resultados hay

```html demo
<paper-input id="buscar-ciudad" label="Ciudad"></paper-input>
<iron-filter id="halladas" for="ciudades" query-from="buscar-ciudad"></iron-filter>
<paper-listbox id="ciudades" aria-label="Ciudades">
  <paper-item>Lima</paper-item>
  <paper-item>Quito</paper-item>
  <paper-item>Bogotá</paper-item>
</paper-listbox>

<script type="module">
  import { IronA11yAnnouncer } from '@peipers/iron-a11y-announcer';

  IronA11yAnnouncer.requestAvailability();
  const halladas = document.getElementById('halladas');
  halladas.addEventListener('filtered-changed', () => {
    const cuantas = halladas.filtered.length;
    const texto = cuantas === 1 ? '1 ciudad' : `${cuantas} ciudades`;
    IronA11yAnnouncer.instance.announce(texto);
  });
</script>
```

```js check
const { IronA11yAnnouncer } = await import('@peipers/iron-a11y-announcer');
const region = () => IronA11yAnnouncer.instance.shadowRoot.querySelector('[aria-live]').textContent;
await until(() => stage.querySelector('iron-filter').filtered?.length === 3, 'todas');
stage.querySelector('paper-input').value = 'li';
await until(() => region() === '1 ciudad', 'dice cuántas');
stage.querySelector('paper-input').value = '';
await until(() => region() === '3 ciudades', 'y al borrar');
```

## Casos límite

- **El mismo texto dos veces.** Se lee las dos: la región se vacía antes.
- **Dos avisos seguidos.** Si no pasan los milisegundos de `timeout`, solo se lee el último.
- **Dos regiones en la página.** Al evento responde solo la primera.
- **Sin texto.** No hace nada.

## Errores

Si no hay ninguna región en la página, el evento se pierde sin avisar. `requestAvailability()` lo evita.

## Complejidad

Una sola región para toda la página, y un cambio de texto por aviso.

## Accesibilidad

- **Región.** Es un `aria-live`. No recibe el foco ni sale entre los elementos de la página.
- **Cuánto decir.** Frases cortas y solo de lo que importa: cada aviso interrumpe a quien escucha.

## Encaja con

- Todo lo que emita `iron-announce`. <!-- prueba: el evento iron-announce llega a la región compartida -->
- Los componentes que lo piden por su cuenta: comparten la misma. <!-- prueba: requestAvailability crea una sola región en el documento -->

## Diferencias con Polymer

Hace lo de `@polymer/iron-a11y-announcer` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Con dos regiones en la página, cada aviso se leía dos veces | Responde solo la primera |
| `Polymer.IronA11yAnnouncer` | Se importa del módulo |

## Limitaciones

- Lo leído no se puede repetir: quien no lo oyó no tiene dónde buscarlo. Lo importante tiene que estar también a la vista.
- Cada lector decide cuándo leerlo, y con cuántas palabras.
