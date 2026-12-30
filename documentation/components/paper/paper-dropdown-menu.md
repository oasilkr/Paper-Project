Un campo que despliega una lista y muestra lo elegido. Hace lo que el `<select>` del navegador. `paper-dropdown-menu-multi` deja elegir varias opciones, y `paper-dropdown-menu-light` dibuja su propio campo, más ligero.

## Demostración

```html playground label placeholder error-message animation=fade|scale|slide-down|slide-up|none horizontal-align=left|center vertical-align=middle|bottom vertical-offset outlined no-label-float always-float-label dynamic-align invalid required disabled noink no-animations --paper-input-container-focus-color --paper-input-container-color --paper-input-container-input-color --paper-input-container-invalid-color --paper-listbox-background-color --paper-listbox-color
<paper-dropdown-menu label="Postre">
  <paper-listbox slot="dropdown-content">
    <paper-item>Cruasán</paper-item>
    <paper-item>Donut</paper-item>
    <paper-item>Magdalena</paper-item>
    <paper-item>Tarta</paper-item>
  </paper-listbox>
</paper-dropdown-menu>
```

```js check
const postre = stage.querySelector('paper-dropdown-menu');
const cambios = count(postre, 'change');
postre.scrollIntoView({ block: 'center' });
postre.open();
await until(() => postre.contentElement.contains(document.activeElement), 'abre y toma el foco');
stage.querySelectorAll('paper-item')[1].click();
await until(() => !postre.opened, 'elegir lo cierra');
equal(postre.value, 'Donut', 'lo elegido');
equal(cambios(), 1, 'y avisa');
```

## Cuándo usarlo

En un formulario, para elegir una opción entre cinco o más.

| Si hace falta | Es mejor |
| --- | --- |
| Elegir entre dos, tres o cuatro | `paper-radio-group` o `paper-segmented-button` |
| Buscar escribiendo en una lista larga | `paper-autocomplete` |
| Un botón que despliega, sin campo | `paper-menu-button` |
| Acciones | `paper-menu` |

De los tres, el normal lleva dentro un `paper-input` y admite `outlined`. El `-light` no lo lleva: conviene si hay decenas en la misma página.

## Uso básico

La lista va en `slot="dropdown-content"`.

```html demo
<paper-dropdown-menu label="Idioma">
  <paper-listbox slot="dropdown-content" selected="0">
    <paper-item>Español</paper-item>
    <paper-item>Francés</paper-item>
    <paper-item>Italiano</paper-item>
  </paper-listbox>
</paper-dropdown-menu>

<script type="module">
  import '@peipers/paper-dropdown-menu';
  import '@peipers/paper-listbox';
  import '@peipers/paper-item';
</script>
```

```js check
const idioma = stage.querySelector('paper-dropdown-menu');
await until(() => idioma.value === 'Español', 'sale elegido el primero');
stage.querySelector('paper-listbox').selected = 2;
await until(() => idioma.value === 'Italiano', 'y se cambia desde la lista');
```

## Ejemplos

### Saber qué se ha elegido

`value` es el texto que se ve. Si cada opción tiene su clave, póngala en `value` de la fila y dígaselo a la lista con `attr-for-selected`: la clave queda en `selected`.

```html demo
<paper-dropdown-menu id="pais" label="País">
  <paper-listbox slot="dropdown-content" attr-for-selected="value">
    <paper-item value="ar">Argentina</paper-item>
    <paper-item value="cl">Chile</paper-item>
    <paper-item value="pe">Perú</paper-item>
  </paper-listbox>
</paper-dropdown-menu>
<p id="clave">Nada elegido</p>

<script type="module">
  const pais = document.getElementById('pais');
  const clave = document.getElementById('clave');
  pais.addEventListener('change', () => {
    const { selected } = pais.querySelector('paper-listbox');
    clave.textContent = `${pais.value}: ${selected}`;
  });
</script>
```

```js check
const pais = stage.querySelector('paper-dropdown-menu');
pais.scrollIntoView({ block: 'center' });
pais.open();
await until(() => pais.contentElement.contains(document.activeElement), 'abre');
stage.querySelectorAll('paper-item')[1].click();
await until(() => stage.querySelector('#clave').textContent === 'Chile: cl', 'texto y clave');
```

### Con borde

`outlined` pone el campo con borde y la etiqueta sobre él.

```html demo
<paper-dropdown-menu outlined label="Talla">
  <paper-listbox slot="dropdown-content" selected="1">
    <paper-item>Pequeña</paper-item>
    <paper-item>Mediana</paper-item>
    <paper-item>Grande</paper-item>
  </paper-listbox>
</paper-dropdown-menu>
```

```js check
const talla = stage.querySelector('paper-dropdown-menu');
await until(() => talla.value === 'Mediana', 'elegida');
equal(talla.shadowRoot.querySelector('paper-input').outlined, true, 'con borde');
```

### Elegir varias

`paper-dropdown-menu-multi` pone una casilla en cada fila y sigue abierto mientras se elige. Se cierra con Escape, con el tabulador o pulsando fuera.

```html demo
<paper-dropdown-menu-multi label="Días">
  <paper-listbox slot="dropdown-content" selected-values="[0, 2]">
    <paper-item>Lunes</paper-item>
    <paper-item>Martes</paper-item>
    <paper-item>Miércoles</paper-item>
    <paper-item>Jueves</paper-item>
  </paper-listbox>
</paper-dropdown-menu-multi>

<script type="module">
  import '@peipers/paper-dropdown-menu/paper-dropdown-menu-multi.js';
</script>
```

```js check
const dias = stage.querySelector('paper-dropdown-menu-multi');
await until(() => dias.value === 'Lunes, Miércoles', 'los dos, en su orden');
dias.scrollIntoView({ block: 'center' });
dias.open();
await until(() => dias.contentElement.contains(document.activeElement), 'abre');
stage.querySelectorAll('paper-item')[1].click();
await until(() => dias.value === 'Lunes, Martes, Miércoles', 'uno más');
equal(dias.opened, true, 'sigue abierto');
dias.close();
await until(() => !dias.contentElement.offsetWidth, 'cerrado');
```

### El ligero

`paper-dropdown-menu-light` se usa igual. Mide 200 px de ancho y tiene sus propias variables de color.

```html demo
<paper-dropdown-menu-light label="Orden" placeholder="Sin ordenar">
  <paper-listbox slot="dropdown-content">
    <paper-item>Por nombre</paper-item>
    <paper-item>Por fecha</paper-item>
  </paper-listbox>
</paper-dropdown-menu-light>

<script type="module">
  import '@peipers/paper-dropdown-menu/paper-dropdown-menu-light.js';
</script>
```

```js check
const orden = stage.querySelector('paper-dropdown-menu-light');
await settle(orden);
const campo = orden.shadowRoot.querySelector('#input');
equal(campo.textContent, 'Sin ordenar', 'sin elegir');
stage.querySelector('paper-listbox').selected = 1;
await until(() => campo.textContent === 'Por fecha', 'elegido');
```

### Cerca del borde de la ventana

De serie se abre siempre hacia abajo, y lo que no cabe se desplaza dentro de la lista. Con `dynamic-align`, si no cabe se abre hacia arriba.

```html demo
<paper-dropdown-menu label="Mes" dynamic-align>
  <paper-listbox slot="dropdown-content">
    <paper-item>Enero</paper-item>
    <paper-item>Febrero</paper-item>
    <paper-item>Marzo</paper-item>
    <paper-item>Abril</paper-item>
  </paper-listbox>
</paper-dropdown-menu>
```

```js check
const mes = stage.querySelector('paper-dropdown-menu');
mes.scrollIntoView({ block: 'end' });
mes.open();
await until(() => mes.contentElement.contains(document.activeElement), 'abre');
await wait(500);
const lista = mes.contentElement.getBoundingClientRect();
equal(lista.top >= 0 && lista.bottom <= innerHeight + 1, true, 'se ve entera');
mes.close();
await until(() => !mes.contentElement.offsetWidth, 'cerrado');
```

### En un formulario

Con `name` envía el texto elegido; el `-multi`, uno por cada opción marcada. Con `required` hay que elegir.

```html demo
<form id="pedido">
  <paper-dropdown-menu name="envio" label="Envío" required
    error-message="Elija cómo se lo enviamos">
    <paper-listbox slot="dropdown-content">
      <paper-item>A domicilio</paper-item>
      <paper-item>A una tienda</paper-item>
    </paper-listbox>
  </paper-dropdown-menu>
  <paper-button raised type="submit">Pedir</paper-button>
</form>

<script type="module">
  const pedido = document.getElementById('pedido');
  pedido.addEventListener('submit', (event) => event.preventDefault());
</script>
```

```js check
const envio = stage.querySelector('paper-dropdown-menu');
await settle(envio);
stage.querySelector('paper-button').click();
await until(() => envio.invalid, 'falta elegir');
stage.querySelector('paper-listbox').selected = 1;
await until(() => envio.value === 'A una tienda', 'elegido');
equal(envio.validate(), true, 'ya vale');
equal(new FormData(stage.querySelector('form')).get('envio'), 'A una tienda', 'lo que envía');
```

## Anatomía

```html anatomy
<paper-card style="width: 240px; height: 300px; padding: 0 16px; box-sizing: border-box">
  <paper-dropdown-menu label="Postre" vertical-offset="62" no-animations>
    <paper-listbox slot="dropdown-content" selected="1" style="width: 180px">
      <paper-item>Cruasán</paper-item>
      <paper-item>Donut</paper-item>
      <paper-item>Magdalena</paper-item>
    </paper-listbox>
  </paper-dropdown-menu>
</paper-card>
```

```js anatomy
frameElement?.style.setProperty('height', '400px');
const menu = document.querySelector('paper-dropdown-menu');
const lista = document.querySelector('paper-listbox');
menu.open();
while (!lista.offsetHeight) await new Promise(requestAnimationFrame);
```

1. **Campo** (`paper-dropdown-menu`, arriba): la etiqueta, lo elegido y la flecha. Se pulsa entero.
2. **Lista** (`paper-listbox`, abajo): sale sobre el campo; en la imagen está más abajo, para que se vean los dos.
3. **Opción** (`paper-item`, derecha): la elegida va en negrita.

## Estructura interna

```html structure
<paper-menu-button id="menuButton">
  <div class="dropdown-trigger" slot="dropdown-trigger">
    <paper-input id="input" part="input-field">
      <iron-icon slot="suffix"></iron-icon>
      <paper-ripple slot="suffix"></paper-ripple>
    </paper-input>
  </div>
  <slot id="content" name="dropdown-content" slot="dropdown-content"></slot>
</paper-menu-button>
<slot class="helpers"></slot>
```

El `-light`, en vez del `paper-input`, dibuja su etiqueta, su texto y su línea.

## Estilos internos

<!-- css :host -->

La onda cubre la etiqueta y la línea, y no el mensaje de error:

<!-- css paper-ripple -->

El campo del ligero:

<!-- css paper-dropdown-menu-light #input -->

## Personalización

El campo toma las variables de `paper-input` y la lista, las de `paper-listbox`. Ancho, el que se le ponga.

```html demo
<style>
  .bosque {
    --paper-input-container-focus-color: #2e7d32;
    --paper-input-container-color: #33691e;
    --paper-listbox-background-color: #f1f8e9;
    width: 260px;
  }
</style>

<paper-dropdown-menu class="bosque" label="Sendero">
  <paper-listbox slot="dropdown-content" selected="0">
    <paper-item>El del río</paper-item>
    <paper-item>El de la cumbre</paper-item>
  </paper-listbox>
</paper-dropdown-menu>
```

```js check
const sendero = stage.querySelector('paper-dropdown-menu');
await until(() => sendero.value === 'El del río', 'elegido');
equal(sendero.offsetWidth, 260, 'el ancho');
const fondo = getComputedStyle(stage.querySelector('paper-listbox')).backgroundColor;
equal(fondo, 'rgb(241, 248, 233)', 'la lista');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Sin elegir | Nada | La etiqueta, en su sitio | `value` vacío | La etiqueta, contraída |
| Abierto | Pulsar, las flechas, Intro o `open()` | Sale la lista | `opened`, `opened-changed` | Expandido, y la lista con el nombre del campo |
| Elegido | Pulsar una opción | La etiqueta sube y se lee la opción | `value`, `selectedItem`, `change` | La etiqueta y lo elegido |
| No válido | Validar sin haber elegido | Rótulo y línea en rojo, y el mensaje debajo | `invalid`, `invalid-changed` | No válido, y el mensaje |
| Deshabilitado | `disabled`, también en un `<fieldset>` | Gris, y la línea de puntos | `disabled` | No disponible |

## Accesibilidad

- **Papel.** El campo es un `combobox` con `aria-haspopup` y `aria-expanded`. La lista, un `listbox`.
- **Nombre.** La etiqueta, el `<label>` de la página o `aria-label`. La lista toma el mismo, salvo que traiga el suyo.
- **Foco.** Al abrir va a la lista y al cerrar vuelve al campo.
- **Movimiento.** Si la persona pide menos movimiento, se abre y se cierra sin él.

| Tecla | Qué hace |
| --- | --- |
| Flecha arriba, flecha abajo, Intro y Espacio | Lo abren |
| Las de `paper-listbox` | Recorren la lista; al escribir, va a la opción que empieza así |
| Intro y Espacio, en una opción | La eligen |
| Escape | Lo cierra sin cambiar nada |

## Encaja con

- `paper-listbox`: la lista toma el nombre del campo. <!-- prueba: la lista se llama como el campo, salvo que traiga su nombre -->
- `paper-item`: en una fila, su lista y la de fuera no se estorban. <!-- prueba: un desplegable en una fila no pone a pelear a las dos listas -->
- `paper-expansion-panel`: en la cabecera de un panel no lo abre ni lo cierra. <!-- prueba: un desplegable en la cabecera o en el contenido no abre ni cierra el panel -->
- `paper-stepper`: elegir no cambia de paso. <!-- prueba: paper-stepper linear: valida los campos de Paper del paso, y elegir en un menú no cambia de paso -->
- `paper-menu`: pueden estar los dos abiertos. <!-- prueba: paper-menu con un paper-dropdown-menu abierto: no se estorban -->
- `paper-radio-group` y `paper-tabs`: dentro de lo que despliega, elegir en ellos no cambia su valor. <!-- prueba: elegir en una pieza anidada no cambia el valor del desplegable -->
- `app-header-layout` y `app-drawer-layout`: la lista sale por delante de la barra y del cajón. <!-- prueba: lo que se abre dentro de una página con barra y cajón sale por delante de los dos -->

## Dependencias

- `paper-menu-button`: despliega la lista.
- `paper-input`: el campo; el `-light` no lo usa.
- `paper-ripple`: la onda.
- `paper-behaviors`: cuándo sale la onda.
- `iron-icon`: pinta la flecha.
- `iron-icons`: da de alta el dibujo de la flecha.
- `iron-validatable-behavior`: `validator` y `validate()`.
- `iron-behaviors`: el formulario, `disabled` y saber de quién es una elección.
- `iron-fit-behavior`: los nombres de las alineaciones.
- `paper-styles`: la letra del `-light`.

## Diferencias con Polymer

Se ve y se maneja como `@polymer/paper-dropdown-menu` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Para saber qué se había elegido, `iron-select` o `value-changed` | También `change`, y solo si elige la persona |
| Al pasar de una opción a otra, avisaba antes con el valor vacío | Un aviso, con el valor nuevo |
| Si cambiaba el texto de la opción elegida, el campo seguía con el de antes | Cambia también |
| El `-light` tenía `placeholder` y no lo pintaba | Se ve |
| Se anunciaba como un botón, sin decir lo elegido | Como un desplegable, con su valor, si es obligatorio y el error |
| Los mixins `--paper-dropdown-menu`, `-input`, `-icon` y los demás | CSS normal y las partes de la API |
| No había forma de elegir varias | `paper-dropdown-menu-multi` |
| Solo subrayado | También `outlined` |

## Limitaciones

- `value` es el texto, no una clave. Asignarlo cambia lo que se lee y no lo que está elegido: para elegir, `selected` en la lista.
- Cerrado, escribir una letra no busca. Hay que abrirlo antes.
- Pone todas las opciones en la página. Con cientos, mejor `paper-autocomplete`.
- La página no se desplaza con él abierto, salvo con `allow-outside-scroll`.
