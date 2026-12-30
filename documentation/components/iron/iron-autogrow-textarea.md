Un `<textarea>` que crece con lo que se escribe, entre un mínimo y un máximo de líneas. Es lo que lleva por dentro `paper-textarea`.

## Demostración

```html playground rows max-rows placeholder maxlength required readonly disabled
<iron-autogrow-textarea label="Comentario" rows="2" max-rows="6"
  value="Escriba varias líneas y verá cómo crece."></iron-autogrow-textarea>
```

## Cuándo usarlo

| Si quiere | Es mejor |
| --- | --- |
| Un campo de varias líneas, con su etiqueta y su error | `paper-textarea` |
| Una sola línea | `paper-input` |
| Varias líneas, sin aspecto, para hacer un componente | `iron-autogrow-textarea` |
| Un alto fijo que la persona pueda cambiar | `<textarea>` |

## Uso básico

```html demo
<iron-autogrow-textarea label="Nota" rows="1" placeholder="Una nota">
</iron-autogrow-textarea>

<script type="module">
  import '@peipers/iron-autogrow-textarea';
</script>
```

```js check
const nota = stage.querySelector('iron-autogrow-textarea');
const alto = nota.offsetHeight;
type(nota.textarea, 'uno\ndos\ntres');
await until(() => nota.offsetHeight > alto * 2, 'crece');
type(nota.textarea, 'uno');
await until(() => nota.offsetHeight === alto, 'y encoge');
```

`rows` es lo que mide vacío. `label` no se ve: es su nombre para los lectores de pantalla.

## Ejemplos

### Hasta un máximo

Con `max-rows` deja de crecer, y a partir de ahí el texto se desplaza.

```html demo
<iron-autogrow-textarea label="Lista de la compra" rows="1" max-rows="3"
  value="Pan
Leche
Fruta
Café"></iron-autogrow-textarea>
```

```js check
const lista = stage.querySelector('iron-autogrow-textarea');
const { textarea } = lista;
const linea = parseFloat(getComputedStyle(textarea).lineHeight) || 0;
equal(textarea.scrollHeight > textarea.clientHeight, true, 'la cuarta no cabe');
equal(!linea || Math.abs(textarea.clientHeight - linea * 3) < 3, true, 'tres líneas');
```

### Validarlo

```html demo
<iron-autogrow-textarea id="motivo" label="Motivo" rows="2" required
  placeholder="Por qué lo devuelve"></iron-autogrow-textarea>
<paper-button id="mirar" raised>Comprobar</paper-button>
<paper-chip id="falta">Sin comprobar</paper-chip>

<script type="module">
  const motivo = document.getElementById('motivo');
  document.getElementById('mirar').addEventListener('click', () => {
    const bien = motivo.validate();
    const dice = bien ? 'Vale' : 'Falta el motivo';
    document.getElementById('falta').textContent = dice;
  });
</script>
```

```js check
const motivo = stage.querySelector('iron-autogrow-textarea');
const dice = () => stage.querySelector('paper-chip').textContent;
stage.querySelector('paper-button').click();
equal(dice(), 'Falta el motivo', 'vacío');
equal(motivo.invalid, true, 'y lo marca');
type(motivo.textarea, 'Llegó roto');
await settle(motivo);
stage.querySelector('paper-button').click();
equal(dice(), 'Vale', 'escrito');
```

### En un formulario

`iron-form` lo encuentra por su `name`.

```html demo
<iron-form id="queja">
  <form>
    <iron-autogrow-textarea name="texto" label="Queja" rows="2"
      value="No llegó"></iron-autogrow-textarea>
  </form>
</iron-form>

<script type="module">
  import '@peipers/iron-form';
</script>
```

```js check
const queja = stage.querySelector('iron-form');
await settle(queja);
equal(queja.serializeForm().texto, 'No llegó', 'lo lleva');
```

## Anatomía

```html anatomy
<iron-autogrow-textarea label="Nota" rows="2" style="width: 200px"
  value="Dos líneas de alto como poco"></iron-autogrow-textarea>
```

1. **Marco** (`:host`, izquierda): un borde de 1 px, como el de un `<textarea>`. Mide 400 px, o lo que quepa.
2. **Campo** (`::part(textarea)`, derecha): el `<textarea>`, con la letra de la página.

Debajo, sin verse, está `::part(mirror)`: una copia del texto que es la que da el alto.

## Estructura interna

```html structure
<div class="sizer">
  <div class="mirror" part="mirror"></div>
  <textarea part="textarea"></textarea>
</div>
```

## Estilos internos

<!-- css :host -->

La copia y el campo parten las líneas igual, y por eso miden lo mismo:

<!-- css .mirror, textarea -->

<!-- css .mirror -->

<!-- css textarea -->

## Personalización

El ancho, el borde, el fondo y la letra son los del elemento.

```html demo
<style>
  .papel {
    width: 260px;
    border: 0;
    padding: 12px;
    background: #fff8e1;
    color: #212121;
    font: 16px/24px Roboto, sans-serif;
  }
  .papel[focused] { box-shadow: 0 0 0 2px #ffa000; }
</style>

<iron-autogrow-textarea class="papel" label="Recordatorio" rows="3"
  value="Regar las plantas el jueves"></iron-autogrow-textarea>
```

```js check
const papel = stage.querySelector('iron-autogrow-textarea');
equal(papel.textarea.offsetHeight, 72, 'tres líneas de 24');
equal(getComputedStyle(papel.textarea).fontSize, '16px', 'la letra');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Vacío | No hay texto | Se lee `placeholder` | `value` es `''` | Su nombre |
| Escribiendo | La persona | Crece o encoge | `value-changed` y `bind-value-changed` | Lo que se escribe |
| Con el foco | Pulsarlo o el tabulador | Solo el cursor | `focused` | Su nombre y el texto |
| No válido | `validate()` o la página | Nada: lo decide usted | `invalid` | «No válido» |
| Solo lectura | `readonly` | Nada | — | «Solo lectura» |
| Deshabilitado | `disabled` | Nada: no recibe el foco ni el puntero | `disabled-changed` | «No disponible» |

## Accesibilidad

- **Nombre.** Es `label`. `description` añade una explicación.
- **Foco.** Aparte del cursor, no se nota que lo tiene. Si lo usa suelto, señálelo con el atributo `focused`, como en el ejemplo de arriba. `paper-textarea` ya lo hace, con su línea.
- **El error.** Lo pone en el `<textarea>`, con `aria-invalid`. El porqué lo escribe usted al lado.
- **Teclado.** El de un `<textarea>`: Intro cambia de línea y el tabulador sale.

## Encaja con

- `paper-card`: cabe en una estrecha. <!-- prueba: iron-autogrow-textarea cabe en una tarjeta estrecha -->
- Un script de la página: `change` llega fuera, con el evento de origen. <!-- prueba: change se vuelve a emitir fuera -->

## Dependencias

- `iron-validatable-behavior`: `invalid`, `validator` y `validate()`.

## Diferencias con Polymer

Hace lo de `@polymer/iron-autogrow-textarea` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Medía 400 px aunque no cupiera | Se queda en lo que haya |
| `--iron-autogrow-textarea` (`@apply`) | El CSS del elemento y sus partes |
| `--iron-autogrow-textarea-placeholder` (`@apply`) | `::part(textarea)::placeholder` |

## Limitaciones

- Un `<form>` corriente no lo envía, porque el `<textarea>` está dentro. Use `iron-form` o `paper-textarea`.
- No se puede estirar con el ratón.
