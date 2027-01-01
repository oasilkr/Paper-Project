Un campo para elegir un país. Enseña su bandera, su código y su prefijo telefónico, y se busca escribiendo en él.

## Demostración

```html playground label placeholder outlined no-label-float always-float-label invalid readonly disabled noink --paper-country-picker-width --paper-input-container-focus-color --paper-input-container-color --paper-autocomplete-background --paper-autocomplete-active-background
<paper-country-picker label="País" value="CR"></paper-country-picker>
```

## Cuándo usarlo

Para un país: el de una dirección, el de nacimiento o el del prefijo de un teléfono. Trae 245, con el nombre en el idioma de la página.

| Si hace falta | Es mejor |
| --- | --- |
| Elegir entre dos o tres países | `paper-radio-group` |
| Provincias, ciudades u otra lista | `paper-autocomplete` |

## Uso básico

`value` es el código de dos letras. `country` da los datos del elegido.

```html demo
<paper-country-picker label="País" value="CR"></paper-country-picker>

<script type="module">
  import '@peipers/paper-country-picker';
</script>
```

```js check
const pais = stage.querySelector('paper-country-picker');
await settle(pais);
equal(`${pais.country.name} ${pais.country.dialCode}`, 'Costa Rica 506', 'sus datos');
type(pais, 'peru');
await until(() => pais.opened, 'se abre');
key(input(pais), 'keydown', 'Enter');
await until(() => pais.value === 'PE', 'lo elige');
```

## Ejemplos

### Junto a un teléfono

```html demo
<div style="display: flex; gap: 16px">
  <paper-country-picker id="prefijo" label="Prefijo" value="MX" style="width: 140px">
  </paper-country-picker>
  <paper-input id="telefono" label="Teléfono" type="tel" style="flex: 1; min-width: 0">
  </paper-input>
</div>
<p>Se marca: <output id="numero"></output></p>

<script type="module">
  const prefijo = document.getElementById('prefijo');
  const telefono = document.getElementById('telefono');
  const escribir = () => {
    const salida = document.getElementById('numero');
    salida.textContent = `+${prefijo.country.dialCode} ${telefono.value}`;
  };
  prefijo.addEventListener('change', escribir);
  telefono.addEventListener('input', escribir);
  escribir();
</script>
```

```js check
const salida = stage.querySelector('output');
type(stage.querySelector('paper-input'), '5512345678');
await until(() => salida.textContent === '+52 5512345678', 'el número entero');
```

### Solo algunos países

`countries` lleva sus códigos. El orden lo pone el selector: por continentes y por nombre.

```html demo
<paper-country-picker label="Enviar a" countries="CR, NI, PA, ES">
</paper-country-picker>
```

```js check
const pais = stage.querySelector('paper-country-picker');
pais.open();
await settle(pais);
equal(pais.options.map((one) => one.getAttribute('value')).join(), 'CR,NI,PA,ES', 'esos cuatro');
pais.close();
```

### De un servidor

Un `iron-ajax` dentro trae los países. `items-path` dice dónde está la lista; `item-value` e `item-label`, dónde el código y el nombre. El prefijo y el continente los pone el selector.

```html demo
<paper-country-picker label="País de origen" value="CI" items-path="paises"
  item-value="codigo" item-label="nombre">
  <iron-ajax auto url="paises.json"></iron-ajax>
</paper-country-picker>
```

```js check
const pais = stage.querySelector('paper-country-picker');
await until(() => pais.country?.name === 'Costa de Marfil', 'el nombre del servidor');
```

### En un formulario

```html demo
<form id="alta">
  <paper-country-picker name="pais" label="Nacionalidad" required
    error-message="Elija un país"></paper-country-picker>
  <p><paper-button type="submit" raised>Guardar</paper-button></p>
</form>

<script type="module">
  document.getElementById('alta').addEventListener('submit', (event) => {
    event.preventDefault();
  });
</script>
```

```js check
const pais = stage.querySelector('paper-country-picker');
stage.querySelector('paper-button').click();
await until(() => pais.invalid, 'falta el país');
pais.value = 'PA';
equal(new FormData(stage.querySelector('form')).get('pais'), 'PA', 'envía el código');
```

## Anatomía

```html anatomy
<paper-country-picker label="País" value="PA" countries="CR, PA, ES" no-animations
  style="width: 230px; --paper-country-picker-width: 230px"></paper-country-picker>
```

```js anatomy
document.querySelector('paper-country-picker').open();
```

1. **Campo** (`::part(field)`, izquierda): el país elegido. Al abrirlo queda en gris, para buscar encima.
2. **Flecha** (`.arrow`, derecha): abre y cierra la lista.
3. **Continente** (`.continent`, izquierda): se queda arriba mientras se recorren sus países.
4. **País** (`.name`, derecha): con su bandera, su código y su prefijo delante.
5. **Lista** (`.popup`, abajo): de 340 px de ancho, o el del campo si es mayor.

## Estructura interna

Las filas no se crean hasta que se abre por primera vez.

```html structure
<div class="trigger">
  <!-- salvo con noink -->
  <paper-ripple></paper-ripple>
  <paper-input class="field" part="field" exportparts="input, label, error, outline">
    <slot name="prefix" slot="prefix"></slot>
    <!-- con un país elegido -->
    <iron-icon class="flag" slot="prefix"></iron-icon>
    <slot name="suffix" slot="suffix"></slot>
    <iron-icon class="arrow" slot="suffix"></iron-icon>
  </paper-input>
  <iron-dropdown class="surface">
    <div class="popup" slot="dropdown-content">
      <paper-listbox class="list" aria-label="…">
        <!-- uno por continente -->
        <div class="continent" aria-hidden="true"></div>
        <!-- una por país -->
        <paper-item value="…">
          <span class="name"></span>
          <span class="row-flag"><iron-icon class="flag"></iron-icon></span>
          <span class="iso"></span>
          <span class="dial"></span>
          <!-- en el elegido -->
          <iron-icon></iron-icon>
        </paper-item>
      </paper-listbox>
      <div class="loading"><slot name="loading"></slot></div>
      <div class="empty" role="status"><slot name="empty"></slot></div>
    </div>
  </iron-dropdown>
  <slot name="helpers"></slot>
</div>
<slot class="helpers"></slot>
```

## Estilos internos

<!-- css .continent -->

## Personalización

El campo se cambia con las variables de `paper-input`, y la lista, con las de `paper-autocomplete`.

```html demo
<style>
  .verde {
    --paper-input-container-focus-color: #00796b;
    --paper-country-picker-width: 280px;
    --paper-autocomplete-max-height: 200px;
  }
</style>

<paper-country-picker class="verde" label="Destino" outlined style="width: 200px">
</paper-country-picker>
```

```js check
const pais = stage.querySelector('paper-country-picker');
pais.scrollIntoView({ block: 'center' });
pais.open();
const lista = pais.shadowRoot.querySelector('.popup');
await until(() => lista.offsetWidth === 280 && lista.offsetHeight === 200, 'las medidas de la lista');
pais.close();
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Vacío | Sin país | La etiqueta, en el sitio del texto | `value`, vacío; `country`, `null` | El nombre del campo |
| Elegido | Intro o un clic en un país | Bandera, código y prefijo | `value`, `country`; `input`, `change` | El código y el prefijo |
| Buscando | Pulsarlo, escribir, Espacio o las flechas | La lista, y el país de antes en gris | `opened`; `opened-changed` | El país marcado |
| Sin coincidencias | Ninguno contiene lo escrito | Un aviso con lo buscado | — | El aviso |
| No válido | `required` sin país | En rojo, con su mensaje | `invalid`; `invalid-changed` | `aria-invalid="true"` y el mensaje |
| Deshabilitado | `disabled` | Atenuado, sin foco | `disabled` | `aria-disabled="true"` |

## Accesibilidad

- **Papel.** Es un cuadro combinado con lista, como `paper-autocomplete`. Póngale `label` o `aria-label`.
- **Nombres.** De cada fila se oye primero el nombre del país. La bandera no se lee.
- **Idioma.** Los nombres y los textos salen en el de `locale` o, si no, en el de la página.

| Tecla | Con la lista abierta | Con la lista cerrada |
| --- | --- | --- |
| Letras y números | Buscan por nombre, código o prefijo | Abren y buscan |
| Espacio | Se escribe | Abre |
| Flechas arriba y abajo | Van de un país a otro | Abren |
| Intro | Elige el marcado | Envía el formulario |
| Escape | Cierra sin elegir | Nada: es del diálogo que lo contenga |
| Tabulador | Cierra sin elegir y pasa a lo siguiente | Pasa a lo siguiente |

## Encaja con

- `paper-dialog`: la lista sale por encima, y Escape cierra primero la lista. <!-- prueba: lego: en un paper-dialog la lista se abre encima; Escape la cierra a ella y, la segunda vez, al diálogo -->
- `paper-stepper`: con `required`, cuenta como campo del paso. <!-- prueba: lego: dentro de un paper-stepper linear cuenta como campo del paso -->
- `paper-listbox`: dentro de una fila, usarlo no la elige. <!-- prueba: paper-country-picker en una fila: abrir, buscar, Intro y clic no tocan la lista -->
- `iron-ajax`: trae los países sin escribir código. <!-- prueba: un iron-ajax hijo trae los países, sin script; item-value e item-label dicen dónde está cada dato -->

## Dependencias

- `iron-behaviors`: el idioma, comparar sin tildes y los rótulos.
- `iron-filter-query`: leer una ruta dentro de un dato.
- `iron-icon`: dibujar la flecha y la marca del elegido.
- `iron-icons`: la forma de definir esa marca.
- `neon-animation`: el tipo de las animaciones; no descarga nada.
- `paper-autocomplete`: escribir, buscar, elegir y la lista.
- `paper-behaviors`: la onda de los campos.
- `paper-dropdown-menu`: el icono de la flecha.
- `paper-item`: las filas.
- `paper-menu-button`: la animación con que se abre.
- `paper-ripple`: el tipo de la onda; la carga `paper-behaviors`.

## Limitaciones

- Las banderas son dibujos simplificados, para verse a 20 px: los escudos no llevan todo su detalle. Un código que no conoce sale sin bandera.
- Se elige un solo país.
- No comprueba el teléfono: solo da el prefijo.
- Varios países comparten prefijo. Guarde el código del país, no el prefijo.
