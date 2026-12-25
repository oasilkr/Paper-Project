La cara de una persona en un círculo: su foto o, si no la hay, sus iniciales. También sirve para una empresa o una cuenta.

## Demostración

```html playground name icon size square color --paper-avatar-color
<paper-avatar name="Ana Mora" size="56"></paper-avatar>
```

## Cuándo usarlo

Para reconocer de un vistazo de quién es algo: en una fila, en una tarjeta o en la barra de arriba.

| Si hace falta | Es mejor |
| --- | --- |
| Un icono sin más | `iron-icon` |
| Un icono que se pulsa | `paper-icon-button` |
| Una foto que se mira | `iron-image` |

## Uso básico

Con `name` salen las iniciales y un color, siempre el mismo para el mismo nombre.

```html demo
<paper-avatar name="Ana Mora"></paper-avatar>
<paper-avatar name="Luis Pérez"></paper-avatar>
<paper-avatar name="Marta"></paper-avatar>

<script type="module">
  import '@peipers/paper-avatar';
</script>
```

```js check
const todos = [...stage.querySelectorAll('paper-avatar')];
equal(todos.map((one) => one.initials).join(), 'AM,LP,M', 'las iniciales');
equal(todos[0].getAttribute('aria-label'), 'Ana Mora', 'lo que se anuncia');
```

## Ejemplos

### Con foto

Si la foto no carga, se ven las iniciales. La segunda no trae ninguna.

```html demo
<paper-avatar name="Café del Puerto"
  src="../../../../elements/demo-assets/coffee.svg"></paper-avatar>
<paper-avatar name="Diego Soto" src="data:,"></paper-avatar>
```

```js check
const [cafe, diego] = stage.querySelectorAll('paper-avatar');
await until(() => diego.shadowRoot.querySelector('.initials'), 'vuelve a las iniciales');
equal(Boolean(cafe.shadowRoot.querySelector('img')), true, 'la que carga');
```

### Sin nombre

```html demo
<paper-avatar icon="account-circle"></paper-avatar>
<paper-avatar icon="store" color="#00695c" square aria-label="Tienda"></paper-avatar>
```

```js check
const [nadie, tienda] = stage.querySelectorAll('paper-avatar');
equal(nadie.hasAttribute('role'), false, 'un adorno');
equal(tienda.getAttribute('role'), 'img', 'con nombre, una imagen');
```

### En una lista

El nombre ya se lee en la fila: con `aria-hidden="true"` no se oye dos veces.

```html demo
<paper-listbox aria-label="Equipo" style="width: 280px">
  <paper-icon-item>
    <paper-avatar slot="item-icon" name="Ana Mora" aria-hidden="true"></paper-avatar>
    Ana Mora
  </paper-icon-item>
  <paper-icon-item>
    <paper-avatar slot="item-icon" name="Diego Soto" aria-hidden="true"></paper-avatar>
    Diego Soto
  </paper-icon-item>
</paper-listbox>
```

```js check
equal(stage.querySelector('paper-avatar').offsetWidth, 40, 'a su tamaño');
```

### Con una insignia

```html demo
<paper-avatar name="Ana Mora" size="48">
  <paper-badge label="3"></paper-badge>
</paper-avatar>
```

```js check
const avatar = stage.querySelector('paper-avatar');
equal(Boolean(avatar.shadowRoot.querySelector('.initials')), true, 'las iniciales siguen');
```

## Anatomía

```html anatomy x3
<paper-avatar name="Ana Mora"></paper-avatar>
```

1. **Círculo** (`::part(avatar)`, izquierda): de 40 px, con el color del nombre.
2. **Iniciales** (`::part(initials)`, derecha): la primera letra del nombre y la de la última palabra.

## Estructura interna

```html structure
<span class="disc" part="avatar">
  <!-- con foto, un <img part="image">; sin foto ni nombre, un <iron-icon> -->
  <span class="initials" part="initials"></span>
  <slot></slot>
</span>
```

## Estilos internos

El texto y el icono crecen con `size`:

<!-- css :host { width, height, font-size } -->

<!-- css .disc -->

## Personalización

```html demo
<style>
  .claro { --paper-avatar-background: #e8eaf6; --paper-avatar-color: #283593; }
  .marco::part(avatar) { box-shadow: 0 0 0 2px #fff, 0 0 0 4px #3f51b5; }
</style>

<paper-avatar class="claro" name="Ana Mora"></paper-avatar>
<paper-avatar class="marco" name="Luis Pérez"></paper-avatar>
```

```js check
const disco = stage.querySelector('.claro').shadowRoot.querySelector('.disc');
equal(getComputedStyle(disco).backgroundColor, 'rgb(232, 234, 246)', 'el fondo');
equal(getComputedStyle(disco).color, 'rgb(40, 53, 147)', 'las iniciales');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Con foto | `src`, si carga | La foto | `src` | Una imagen con el nombre |
| Con iniciales | `name`, sin foto o si falla | Las iniciales y su color | `initials` | Una imagen con el nombre |
| Con icono | `icon`, sin foto ni nombre | El icono, en gris | `icon` | Nada |
| Con dibujo propio | Ponerle algo dentro | Solo eso | El contenido | Lo que diga ese contenido |

## Accesibilidad

- **Con nombre.** Es una imagen (`role="img"`) que se llama como `name`. Un `aria-label` de la página manda sobre él.
- **Sin nombre.** Es un adorno y no se anuncia.
- **Repetido.** Si el nombre ya está escrito al lado, póngale `aria-hidden="true"`.
- **Contraste.** Las iniciales se leen bien, a 4,5 a 1 o más, en todos los colores que elige él. Con `color`, elija uno oscuro.
- **Teclado.** No recibe el foco.

## Encaja con

- `paper-icon-item`: en el hueco del icono. <!-- prueba: en una fila de lista, en el hueco del icono -->
- `paper-badge` y `paper-card`: la insignia va en su esquina, también en una fila; en una tarjeta mide lo suyo. <!-- prueba: paper-avatar en una fila con insignia, y en una tarjeta -->
- `paper-table`: en una celda conserva su color. <!-- prueba: un avatar en slot="icon" conserva su color; un icono toma el de la celda -->

## Dependencias

- `iron-behaviors`: distingue el contenido de un rótulo o una insignia puestos dentro.
- `iron-icon`: el icono.
- `paper-styles`: la letra.

## Limitaciones

- Hay ocho colores: dos nombres distintos pueden tener el mismo.
- Las iniciales son dos como mucho, la de la primera palabra y la de la última.
- El fondo de `color` no se corrige: con uno claro, las iniciales blancas no se leen.
