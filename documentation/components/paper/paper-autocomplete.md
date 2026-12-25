Un campo de texto que sugiere opciones mientras se escribe. Las opciones se ponen dentro o las trae un servidor, y se puede exigir que lo escrito sea una de ellas.

## Demostración

```html playground label placeholder outlined no-label-float always-float-label require-selection auto-active-first invalid readonly disabled --paper-input-container-focus-color --paper-input-container-color --paper-autocomplete-background --paper-autocomplete-active-background --paper-autocomplete-max-height
<paper-autocomplete label="Provincia">
  <paper-item>Alajuela</paper-item>
  <paper-item>Cartago</paper-item>
  <paper-item>Guanacaste</paper-item>
  <paper-item>Heredia</paper-item>
  <paper-item>Limón</paper-item>
  <paper-item>Puntarenas</paper-item>
  <paper-item>San José</paper-item>
</paper-autocomplete>
```

## Cuándo usarlo

Cuando hay demasiadas opciones para recorrerlas, o quien escribe ya sabe lo que busca: un cliente, una ciudad, un producto. También para ayudar a escribir un texto libre sin obligar a nada.

| Si hace falta | Es mejor |
| --- | --- |
| Elegir entre pocas opciones, sin escribir | `paper-dropdown-menu` |
| Elegir varias a la vez | `paper-dropdown-menu-multi` |
| Un país o su prefijo telefónico | `paper-country-picker` |
| Buscar en la página o en la aplicación | `paper-search` |
| Filtrar una lista o una tabla que ya está a la vista | `iron-filter` con un `paper-input` |
| Un texto sin sugerencias | `paper-input` |

## Uso básico

```html demo
<paper-autocomplete label="Fruta">
  <paper-item>Limón</paper-item>
  <paper-item>Mango</paper-item>
  <paper-item>Melón</paper-item>
  <paper-item>Papaya</paper-item>
</paper-autocomplete>

<script type="module">
  import '@peipers/paper-autocomplete';
</script>
```

```js check
const campo = stage.querySelector('paper-autocomplete');
type(campo, 'melon');
await until(() => campo.opened, 'se abre');
equal(campo.visibleOptions.map((one) => one.textContent).join(), 'Melón', 'sin tener en cuenta la tilde');
key(input(campo), 'keydown', 'ArrowDown');
key(input(campo), 'keydown', 'Enter');
equal(campo.value, 'Melón', 'Intro la elige');
type(campo, 'Guayaba');
equal(campo.value, 'Guayaba', 'y también vale lo que no está en la lista');
campo.value = '';
campo.close();
```

## Ejemplos

### Solo una opción de la lista

Con `require-selection`, lo que no sea una opción se borra al salir del campo. Con `auto-active-first`, la primera que se ve queda marcada e Intro la elige. El valor es el `value` de la opción; lo que se lee en el campo, su primer renglón. Se busca en los dos renglones.

```html demo
<paper-autocomplete id="libro" label="Libro" require-selection auto-active-first>
  <paper-item value="L-01">
    <paper-item-body two-line>
      <div>Rayuela</div>
      <div secondary>Julio Cortázar</div>
    </paper-item-body>
  </paper-item>
  <paper-item value="L-02">
    <paper-item-body two-line>
      <div>Pedro Páramo</div>
      <div secondary>Juan Rulfo</div>
    </paper-item-body>
  </paper-item>
  <paper-item value="L-03">
    <paper-item-body two-line>
      <div>Ficciones</div>
      <div secondary>Jorge Luis Borges</div>
    </paper-item-body>
  </paper-item>
  <div slot="empty">Ningún libro coincide</div>
</paper-autocomplete>
<p>Elegido: <output id="elegido">ninguno</output></p>

<script type="module">
  const campo = document.getElementById('libro');
  campo.addEventListener('change', () => {
    document.getElementById('elegido').textContent = campo.value || 'ninguno';
  });
</script>
```

```js check
const campo = stage.querySelector('paper-autocomplete');
const elegido = stage.querySelector('output');
type(campo, 'rulfo');
await until(() => campo.opened, 'se abre');
equal(campo.activeItem.getAttribute('value'), 'L-02', 'marca la primera que se ve');
key(input(campo), 'keydown', 'Enter');
equal(`${campo.text} ${elegido.textContent}`, 'Pedro Páramo L-02', 'se lee el título y vale su código');
type(campo, 'Otro libro');
equal(campo.value, '', 'lo que no es una opción no vale');
input(campo).blur();
await until(() => campo.text === '', 'al salir se borra');
equal(elegido.textContent, 'ninguno', 'y se avisa con change');
```

### Por grupos

Un `paper-divider` separa los grupos. Cualquier otro hijo, como un `div` con un texto, es el título del grupo que lo sigue. Al escribir solo se ven los grupos en los que queda alguna opción.

```html demo
<paper-autocomplete label="Producto">
  <div>Bolsos</div>
  <paper-item value="B-01">Bolso de cuero</paper-item>
  <paper-item value="B-02">Bolso de tela</paper-item>
  <paper-divider></paper-divider>
  <div>Carteras</div>
  <paper-item value="C-01">Cartera de cuero</paper-item>
  <paper-item value="C-02" disabled>Cartera de mano, agotada</paper-item>
  <div slot="empty">Ningún producto coincide</div>
</paper-autocomplete>
```

```js check
const campo = stage.querySelector('paper-autocomplete');
const titulos = () => [...stage.querySelectorAll('div:not([slot])')].filter((one) => !one.hidden).map((one) => one.textContent).join();
type(campo, 'cuero');
await until(() => campo.opened, 'se abre');
equal(titulos(), 'Bolsos,Carteras', 'los dos grupos');
type(campo, 'cartera');
equal(titulos(), 'Carteras', 'solo el suyo');
equal(stage.querySelector('paper-divider').hidden, true, 'sin el divisor');
equal(campo.visibleOptions.length, 1, 'la deshabilitada se ve, pero no se elige');
type(campo, 'zapato');
await settle(campo);
equal(campo.shadowRoot.querySelector('.empty').hidden, false, 'ninguno: el aviso');
type(campo, '');
campo.close();
```

### Con los datos de un servidor

Un `iron-ajax` dentro trae los datos, y cada uno se vuelve una opción. `items-path` dice dónde está la lista en la respuesta; `item-label`, `item-value` e `item-secondary`, qué dato va en cada sitio.

```html demo
<paper-autocomplete
  label="Ciudad"
  items-path="data"
  item-label="nombre"
  item-value="id"
  item-secondary="pais"
>
  <iron-ajax auto url="ciudades.json"></iron-ajax>
  <div slot="loading">Cargando ciudades…</div>
  <div slot="empty">Ninguna ciudad coincide</div>
</paper-autocomplete>
```

```js check
const campo = stage.querySelector('paper-autocomplete');
await until(() => campo.options.length === 12, 'llegan las ciudades');
type(campo, 'peru');
await until(() => campo.opened, 'se abre');
equal(campo.visibleOptions.map((one) => one.getAttribute('label')).join(), 'Arequipa,Cusco,Lima', 'busca también en el país');
type(campo, 'lima');
equal(campo.value, 'LIM', 'el texto exacto de una opción la elige');
campo.value = '';
campo.close();
```

Así se cargan una vez y se filtran en el navegador. Si son demasiadas, `query-param` las pide mientras se escribe: lo escrito viaja en ese parámetro (`/api/ciudades?q=lim`), y se muestra lo que responda el servidor sin volver a filtrarlo.

```html
<paper-autocomplete
  label="Ciudad"
  query-param="q"
  min-length="2"
  item-label="nombre"
  item-value="id"
>
  <iron-ajax url="/api/ciudades"></iron-ajax>
  <div slot="loading">Buscando…</div>
</paper-autocomplete>
```

### En un formulario

Con `name` envía su `value`. `required` lo hace obligatorio, y el formulario no se envía hasta que haya algo. El mensaje de error abre su sitio debajo del campo y lo devuelve al corregirlo.

```html demo
<form id="pedido">
  <paper-autocomplete
    name="pais"
    label="País"
    required
    require-selection
    error-message="Elija un país de la lista"
  >
    <paper-item value="CR">Costa Rica</paper-item>
    <paper-item value="MX">México</paper-item>
    <paper-item value="PA">Panamá</paper-item>
  </paper-autocomplete>
  <p>
    <paper-button type="submit" raised>Enviar</paper-button>
    <paper-button type="reset">Vaciar</paper-button>
  </p>
</form>
<paper-toast id="enviado"></paper-toast>

<script type="module">
  const form = document.getElementById('pedido');
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const datos = new FormData(form);
    document.getElementById('enviado').show(`Enviado: ${datos.get('pais')}`);
  });
</script>
```

```js check
const campo = stage.querySelector('paper-autocomplete');
const [enviar, vaciar] = stage.querySelectorAll('paper-button');
const aviso = stage.querySelector('paper-toast');
enviar.click();
await until(() => campo.invalid, 'vacío no se envía');
equal(aviso.opened, false, 'y no hay aviso');
campo.value = 'MX';
equal(campo.text, 'México', 'se lee el nombre');
enviar.click();
await until(() => aviso.opened, 'el aviso');
equal(aviso.text, 'Enviado: MX', 'se envía el valor');
aviso.close();
vaciar.click();
await until(() => campo.value === '', 'vacío otra vez');
```

### En un diálogo

La lista queda por delante del diálogo. Escape cierra primero la lista, después borra lo escrito y, con el campo vacío, cierra el diálogo. Con `no-escape` va directo al diálogo.

```html demo
<paper-button id="asignar" raised>Asignar la tarea</paper-button>

<paper-dialog for="asignar">
  <h2>Asignar la tarea</h2>
  <paper-autocomplete label="Persona">
    <paper-item>Andrea Castro</paper-item>
    <paper-item>Bernardo Vega</paper-item>
    <paper-item>Daniela Rojas</paper-item>
  </paper-autocomplete>
  <div class="buttons">
    <paper-button dialog-dismiss>Cancelar</paper-button>
    <paper-button dialog-confirm>Asignar</paper-button>
  </div>
</paper-dialog>
```

```js check
const dialogo = stage.querySelector('paper-dialog');
const campo = stage.querySelector('paper-autocomplete');
const estado = () => `${campo.opened} «${campo.text}» ${dialogo.opened}`;
const escape = async (queda, que) => {
  key(input(campo), 'keydown', 'Escape');
  await until(() => estado() === queda, que);
  await settle(campo);
};
stage.querySelector('#asignar').click();
await until(() => dialogo.contains(document.activeElement), 'abierto');
type(campo, 'vega');
await until(() => campo.opened, 'con la lista');
await escape('false «vega» true', 'primero, la lista');
await escape('false «» true', 'después, lo escrito');
await escape('false «» false', 'y después, el diálogo');
```

## Anatomía

Abierto, con la primera opción marcada.

```html anatomy
<paper-autocomplete label="Producto" auto-active-first no-animations>
  <iron-icon icon="search" slot="prefix"></iron-icon>
  <span>Bolsos</span>
  <paper-item>Bolso de cuero</paper-item>
  <paper-item>Bolso de tela</paper-item>
  <paper-divider></paper-divider>
  <span>Carteras</span>
  <paper-item>Cartera de cuero</paper-item>
</paper-autocomplete>
```

```js anatomy
document.querySelector('paper-autocomplete').open();
```

1. **Etiqueta** (`::part(label)`, arriba): en el sitio del texto mientras no haya nada escrito. Con el foco o con algo escrito, encima.
2. **Lo de antes del campo** (`[slot="prefix"]`, izquierda): lo que se quiera, normalmente un icono. Detrás va el de `suffix`.
3. **Campo** (`::part(field)`, derecha): un `paper-input` entero, con su línea, su etiqueta y su mensaje de error.
4. **Título de grupo** (`span`, izquierda): cualquier hijo que no sea una opción ni un divisor.
5. **Opción marcada** (`[data-active]`, derecha): en gris. Es la que elige Intro.
6. **Opción** (`paper-item:not([data-active])`, izquierda): un `paper-item` o un `paper-icon-item`, con uno o dos renglones.
7. **Divisor** (`paper-divider`, derecha): entre dos grupos.
8. **Lista** (`.popup`, abajo): mide como poco lo que el campo, y de alto 256 px como mucho. Va debajo o, si no cabe, encima.

## Estructura interna

```html structure
<paper-input class="field" part="field" exportparts="input, label, error, outline">
  <slot name="prefix" slot="prefix"></slot>
  <slot name="suffix" slot="suffix"></slot>
</paper-input>
<iron-dropdown class="surface">
  <div class="popup" slot="dropdown-content">
    <paper-listbox class="list" aria-label="…">
      <slot></slot>
    </paper-listbox>
    <div class="loading">
      <slot name="loading"></slot>
    </div>
    <div class="empty" role="status">
      <slot name="empty"></slot>
    </div>
  </div>
</iron-dropdown>
<slot name="helpers"></slot>
```

Las opciones se escriben sin `slot`: son los hijos directos, y se ven dentro de la lista. Las que llegan de un servidor también son hijos, `paper-item` que pone el campo con el atributo `data-from`; cada respuesta cambia esas y deja las escritas a mano.

`helpers` es de uso interno: ahí pone el campo los rótulos y las insignias (`paper-tooltip`, `paper-badge`), para que se vean con la lista cerrada.

## Estilos internos

El campo es un `paper-input`, y se ve como él. Lo propio es la lista: una superficie con sombra que se desplaza por dentro. La sombra y el fondo son los de cualquier menú.

<!-- css .popup -->

La opción marcada va en gris, como en las listas. No es el foco, que sigue en el campo:

<!-- css ::slotted([data-active]) -->

`iron-dropdown` coloca la lista al abrirla y le pone el ancho y el alto que caben.

## Personalización

El campo se cambia con las variables de `paper-input` y con sus partes. La lista, con las tres suyas.

```html demo
<style>
  .mes {
    --paper-input-container-focus-color: #00796b;
    --paper-autocomplete-max-height: 160px;
    --paper-autocomplete-active-background: #b2dfdb;
  }
  .mes::part(label) {
    font-weight: 500;
  }
</style>

<paper-autocomplete class="mes" label="Mes" outlined>
  <iron-icon icon="event" slot="prefix"></iron-icon>
  <paper-item>Enero</paper-item>
  <paper-item>Febrero</paper-item>
  <paper-item>Marzo</paper-item>
  <paper-item>Abril</paper-item>
  <paper-item>Mayo</paper-item>
  <paper-item>Junio</paper-item>
</paper-autocomplete>
```

```js check
const campo = stage.querySelector('paper-autocomplete');
campo.focus();
await until(() => campo.opened, 'se abre');
key(input(campo), 'keydown', 'ArrowDown');
const lista = campo.shadowRoot.querySelector('.popup');
await until(() => lista.offsetHeight === 160, 'el alto');
equal(getComputedStyle(campo.activeItem).backgroundColor, 'rgb(178, 223, 219)', 'el color de la marcada');
const campoDeTexto = campo.shadowRoot.querySelector('paper-input');
equal(getComputedStyle(campoDeTexto.shadowRoot.querySelector('[part~="label"]')).fontWeight, '500', 'la etiqueta');
campo.close();
input(campo).blur();
```

Las opciones son de la página: se les da estilo como a cualquier `paper-item`.

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Vacío | Nada escrito | La etiqueta, en el sitio del texto | `text` y `value`, vacíos | El nombre del campo |
| Abierto | Entrar en el campo, escribir o las flechas | La línea en su color y la lista | `opened`; `opened-changed` | `aria-expanded="true"` |
| Con una opción marcada | Las flechas, o `auto-active-first` | Su fila, en gris | `activeItem` | La opción |
| Elegida | Intro o un clic | Su texto en el campo; al volver a abrir, su fila en negrita | `value`, `selectedItem`; `autocomplete-select`, `change` y `value-changed` | `aria-selected="true"` en su fila |
| Cargando | El `iron-ajax` está pidiendo | Lo de `slot="loading"` | — | — |
| Sin coincidencias | Nada contiene lo escrito | Lo de `slot="empty"`; sin él, se cierra | `visibleOptions`, vacía | Una región `role="status"` |
| No válido | `required` sin valor, o un validador | La línea y la etiqueta en rojo, y el mensaje | `invalid`; `invalid-changed` | `aria-invalid="true"` y el mensaje |
| Solo lectura | `readonly` | No se abre; se puede leer y copiar | `readonly` | «Solo lectura» |
| Deshabilitado | `disabled` | Atenuado, sin foco | `disabled` | `aria-disabled="true"` |

## Accesibilidad

Sigue el patrón de ARIA de un cuadro combinado con lista. Lo escrito está en un `<input role="combobox">` que dice si la lista está abierta y qué opción está marcada, y el foco no sale de él. La lista se llama como el campo. Si el campo no lleva `label`, hace falta `aria-label`.

| Tecla | Con la lista abierta | Con la lista cerrada |
| --- | --- | --- |
| Abajo | Marca la siguiente; tras la última, la primera | Abre y marca la primera |
| Arriba | Marca la anterior; tras la primera, la última | Abre y marca la última |
| Alt y Abajo | Nada | Abre sin marcar |
| Alt y Arriba | Cierra | Nada |
| Intro | Elige la marcada; si no hay, envía el formulario | Envía el formulario |
| Escape | Cierra | Borra lo escrito; si no hay nada, sigue su camino |
| Tabulador | Cierra y pasa a lo siguiente | Pasa a lo siguiente |

- **Foco.** Un clic en la lista tampoco lo mueve: se puede elegir y seguir escribiendo.
- **Opciones.** Las filas miden 48 px de alto como poco. Una deshabilitada se ve, pero las flechas la saltan y el clic no la elige.
- **Movimiento.** La lista se abre como un menú. Si la persona pide menos movimiento, sin crecer; con `no-animations`, de golpe.
- **Contraste.** Con los colores forzados del sistema, la lista lleva un borde en lugar de sombra.

## Encaja con

- `paper-listbox` y `paper-item`: dentro de una fila de otra lista, escribir y elegir no tocan esa lista. <!-- prueba: paper-autocomplete en una fila: escribir, flechas, Intro y clic no tocan la lista -->
- `paper-dialog`: elegir con un clic no lo cierra, y Escape cierra solo las sugerencias. <!-- prueba: paper-autocomplete en un diálogo: elegir con clic no lo cierra; Escape cierra solo las sugerencias -->
- `paper-dialog`, con `no-escape`: Escape cierra el diálogo. <!-- prueba: paper-autocomplete no-escape en un diálogo: Escape va directo al diálogo -->
- `paper-stepper` e `iron-form`: con `required`, no dejan seguir hasta que haya algo. <!-- prueba: paper-autocomplete required: el stepper linear y el iron-form lo validan solo con el marcado -->
- `<form>` y `paper-button`: Intro lo envía, salvo que el botón de envío esté deshabilitado. <!-- prueba: paper-autocomplete: Intro envía el formulario, y no si el botón de envío está deshabilitado -->
- `<form>`: envía su valor y vuelve al que tenía al principio. <!-- prueba: paper-autocomplete: envía su valor, también recién cambiado, y vuelve al inicial -->
- `<fieldset disabled>`: ni envía ni toma el foco. <!-- prueba: paper-autocomplete: deshabilitado, él o su fieldset, ni envía ni toma el foco; y vuelve -->
- El botón de volver del navegador: recupera lo que tenía. <!-- prueba: paper-autocomplete: recupera lo que tenía al volver atrás -->
- `iron-ajax`: los datos se vuelven opciones. <!-- prueba: iron-ajax hijo: carga una vez, cada dato es un paper-item y se filtra aquí -->
- Un origen de datos que llega después, o se cambia por otro con el mismo `id`: lo encuentra. <!-- prueba: el destino puede llegar después, y cambiarse por otro: paper-autocomplete, from -->

## Dependencias

- `iron-behaviors`: ser un campo de formulario, el foco, el idioma y comparar sin tildes.
- `iron-dropdown`: colocar la lista junto al campo, por delante de todo.
- `iron-filter-query`: leer una ruta como `data.items` dentro de un dato.
- `iron-validatable-behavior`: `validator` y `validate()`.
- `neon-animation`: el tipo de las animaciones; no descarga nada.
- `paper-input`: el campo.
- `paper-item`: las opciones que salen de los datos.
- `paper-listbox`: la lista.
- `paper-menu-button`: la animación con que se abre y se cierra, la de los menús.
- `paper-styles`: el borde de la lista con los colores forzados del sistema.

## Limitaciones

- Elige una sola opción. Para varias, `paper-dropdown-menu-multi`.
- Cada opción es un elemento de la página, se vea o no. Con miles es mejor `query-param`, y que el servidor devuelva unas pocas.
- `autocomplete-select` da la fila elegida, no el dato del que salió: ese se busca por su valor en la respuesta.
- Un `value` puesto antes de que llegue su opción se ve tal cual (`LIM`) hasta que llega; con `require-selection`, el campo se ve vacío. Con `query-param` puede no llegar nunca: conviene escribir dentro la opción elegida.
- La opción marcada se anuncia con `ariaActiveDescendantElement`. En un navegador que no lo tenga, se ve pero no se anuncia.
