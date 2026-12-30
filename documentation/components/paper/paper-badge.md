Un círculo pequeño, con un número o un icono, en la esquina de otro elemento. Se coloca solo, y no se pinta si no hay nada que contar.

## Demostración

```html playground label icon dot show-zero --paper-badge-background --paper-badge-text-color --paper-badge-width --paper-badge-height
<paper-button raised>Recibidos<paper-badge label="3"></paper-badge></paper-button>
```

## Cuándo usarlo

Para avisar de que hay algo nuevo sin interrumpir: mensajes sin leer, artículos en una cesta. Un número corto, y solo donde se pueda ir a verlo.

| Si hace falta | Es mejor |
| --- | --- |
| Decir algo que acaba de pasar | `paper-toast` o `paper-snackbar` |
| Una etiqueta con texto | `paper-chip` |
| Explicar qué es un botón | `paper-tooltip` |

## Uso básico

Sin `for`, va en la esquina de su padre.

```html demo
<div style="display: inline-block; padding: 8px 12px">
  Recibidos
  <paper-badge label="3"></paper-badge>
</div>

<script type="module">
  import '@peipers/paper-badge';
</script>
```

```js check
const insignia = stage.querySelector('paper-badge');
equal(insignia.target, insignia.parentElement, 'la de su padre');
equal(insignia.getAttribute('aria-label'), '3', 'su nombre');
```

## Ejemplos

### En un botón de icono

Puesta dentro, o al lado con el `id` del botón en `for`.

```html demo
<div style="padding: 16px">
  <paper-icon-button icon="mail" alt="Correo, 3 sin leer">
    <paper-badge label="3"></paper-badge>
  </paper-icon-button>
  <paper-icon-button id="cesta" icon="shopping-cart" alt="Cesta"></paper-icon-button>
  <paper-badge for="cesta" label="12"></paper-badge>
</div>
```

```js check
const cesta = stage.querySelector('#cesta');
const insignia = stage.querySelector('[for=cesta]');
const centro = () => insignia.getBoundingClientRect().left + insignia.offsetWidth / 2;
await until(() => Math.abs(centro() - cesta.getBoundingClientRect().right) < 1, 'en la esquina');
```

### Un número que cambia

Con 0 deja de pintarse, y vuelve sola al subir. Con `show-zero`, el 0 se pinta.

```html demo
<div style="padding: 16px">
  <paper-button id="avisar" raised>
    Avisar
    <paper-badge label="0"></paper-badge>
  </paper-button>
  <paper-button id="leer">Marcar como leído</paper-button>
</div>

<script type="module">
  const cuenta = document.querySelector('#avisar paper-badge');
  document.getElementById('avisar').addEventListener('click', () => {
    cuenta.label = String(Number(cuenta.label) + 1);
  });
  document.getElementById('leer').addEventListener('click', () => {
    cuenta.label = '0';
  });
</script>
```

```js check
const insignia = stage.querySelector('paper-badge');
equal(insignia.blank, true, 'con 0 no se pinta');
stage.querySelector('#avisar').click();
await settle(insignia);
equal(`${insignia.label} ${insignia.blank}`, '1 false', 'con 1, sí');
stage.querySelector('#leer').click();
await settle(insignia);
equal(insignia.blank, true, 'otra vez sin nada');
```

### Un icono, o solo un punto

Con `icon` el texto no se ve, pero sigue siendo su nombre.

```html demo
<style>
  .punto { --paper-badge-width: 10px; --paper-badge-height: 10px; }
</style>

<div style="padding: 16px">
  <paper-button raised>
    Ana
    <paper-badge icon="favorite" label="Favorita"></paper-badge>
  </paper-button>
  <paper-button raised>
    Luis
    <paper-badge class="punto" dot label="Nuevo"></paper-badge>
  </paper-button>
</div>
```

```js check
const [icono, punto] = stage.querySelectorAll('paper-badge');
equal(icono.shadowRoot.querySelector('iron-icon').icon, 'favorite', 'el icono');
equal(punto.blank, false, 'el punto se pinta');
```

## Anatomía

```html anatomy x3
<paper-button raised>Avisos<paper-badge label="3"></paper-badge></paper-button>
```

1. **Círculo** (`.badge`, izquierda): de 20 px y del color de acento. Su centro cae en la esquina del elemento.
2. **Texto** (`#badge-text`, abajo): de 11 px. Con `icon`, en su lugar va el icono.

## Estructura interna

```html structure
<div class="badge" part="badge">
  <span id="badge-text" part="label"></span>
</div>
<slot></slot>
```

El `<slot>` es solo para un `paper-tooltip`: otra cosa que se ponga dentro no se ve.

## Estilos internos

Está fuera del flujo de la página, y `left` y `top` se los pone ella misma:

<!-- css :host -->

<!-- css .badge -->

## Personalización

```html demo
<style>
  .verde { --paper-badge-background: #1b5e20; }
  .ancha::part(badge) { width: auto; min-width: 20px; padding: 0 6px; border-radius: 10px;
    box-sizing: border-box; }
</style>

<div style="padding: 16px">
  <paper-button raised>
    Hechas
    <paper-badge class="verde" label="8"></paper-badge>
  </paper-button>
  <paper-button raised>
    Todas
    <paper-badge class="ancha" label="1240"></paper-badge>
  </paper-button>
</div>
```

```js check
const [verde, ancha] = stage.querySelectorAll('paper-badge');
const circulo = (one) => one.shadowRoot.querySelector('.badge');
equal(getComputedStyle(circulo(verde)).backgroundColor, 'rgb(27, 94, 32)', 'su color');
equal(circulo(ancha).offsetWidth > 20, true, 'se ensancha con el texto');
```

`--paper-badge-margin-left` y `--paper-badge-margin-bottom` la separan de la esquina.

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Con contenido | `label`, `icon` o `dot` | El círculo | `blank` es `false` | `label` |
| Sin nada | Sin texto, o 0 sin `show-zero`, y sin `icon` ni `dot` | No se pinta | `blank` es `true` | Nada |

## Accesibilidad

- **Papel.** `role="status"`: al cambiar, un lector de pantalla lo dice sin mover el foco.
- **Nombre.** Es `label`. «3» solo no dice de qué: póngale algo como `aria-label` al elemento que la lleva, como «Correo, 3 sin leer» en el ejemplo del botón de icono.
- **Teclado.** Como en Polymer, recibe el foco. Si el elemento que la lleva ya lo dice todo, quíteselo con `tabindex="-1"`.
- **Contraste.** Blanco sobre el rosa de serie, `#ff4081`, da 3,3 a 1, poco para un texto de 11 px. Con `--paper-badge-background` más oscuro se lee mejor. En el tema oscuro es negro sobre un rosa claro, 6,9 a 1.

## Encaja con

- `paper-toolbar`, `paper-input`, `paper-tabs`, `paper-listbox` y `app-toolbar`: se coloca en la esquina de su pieza, y no cuenta como una fila ni como una pestaña. <!-- prueba: una insignia se coloca en la esquina de su pieza, también donde antes no se veía -->
- `paper-dropdown-menu`: puesta en una opción, no entra en el texto del elegido. <!-- prueba: el texto del elegido no incluye rótulos, insignias ni acciones -->
- `paper-avatar`: en la esquina de la imagen, también en una fila. <!-- prueba: paper-avatar en una fila con insignia, y en una tarjeta -->
- `paper-navigation-bar`: es la que llevan sus destinos. <!-- prueba: insignias: con texto y punto, de paper-badge -->
- Un elemento que llega después, o se cambia por otro con el mismo `id`: lo encuentra. <!-- prueba: el destino puede llegar después, y cambiarse por otro: paper-badge, for -->

## Dependencias

- `iron-behaviors`: el sitio de un rótulo dentro de ella.
- `iron-icon`: el icono.
- `paper-styles`: la letra.

## Diferencias con Polymer

Se ve como `@polymer/paper-badge` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Se pintaba siempre, también vacía o con 0 | Sin nada que contar no se pinta; el 0, con `show-zero` |
| Solo texto o icono | También un punto, con `dot` |
| El mixin `--paper-badge` | La parte `badge` |
| Se recolocaba con `iron-resize` | Lo hace sola al cambiar de tamaño cualquier elemento |
| Al vaciar `label` quedaba escrito como nombre | Se quita el nombre |

## Limitaciones

- Si el elemento cambia de sitio sin cambiar de tamaño, hay que llamar a `updatePosition()`.
- En un elemento en línea (`display: inline`) no se entera de los cambios de tamaño: póngale `inline-block`.
- El círculo no crece con el texto. Para más de dos cifras, ensánchelo desde la parte `badge`.
- Se coloca respecto de la caja que la contiene: si esa caja recorta lo que sobresale, recorta también la insignia.
