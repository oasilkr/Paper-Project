Los 960 iconos de Material Design, en once conjuntos. `iron-icon` y todo lo que tiene un atributo `icon` los usan por su nombre.

## Cuándo usarlo

Casi siempre que haga falta un icono. Si el que busca no está, haga su conjunto con `iron-iconset-svg`.

| Conjunto | Módulo | Iconos | De qué son |
| --- | --- | --- | --- |
| sin prefijo | `iron-icons` | 309 | Lo común: `home`, `search`, `menu` |
| `av` | `iron-icons/av-icons` | 80 | Sonido y vídeo |
| `communication` | `iron-icons/communication-icons` | 50 | Correo, llamadas y mensajes |
| `device` | `iron-icons/device-icons` | 79 | Batería, señal y sensores |
| `editor` | `iron-icons/editor-icons` | 68 | Escribir y dar formato |
| `hardware` | `iron-icons/hardware-icons` | 48 | Aparatos y teclado |
| `image` | `iron-icons/image-icons` | 155 | Fotos y retoque |
| `maps` | `iron-icons/maps-icons` | 68 | Sitios y transporte |
| `notification` | `iron-icons/notification-icons` | 54 | Avisos y estado |
| `places` | `iron-icons/places-icons` | 19 | Hoteles y servicios |
| `social` | `iron-icons/social-icons` | 30 | Personas y grupos |

## Uso básico

```html demo
<iron-icon icon="search"></iron-icon>
<paper-icon-button icon="social:notifications" alt="Avisos"></paper-icon-button>

<script type="module">
  import '@peipers/iron-icons';
  import '@peipers/iron-icons/social-icons.js';
  import '@peipers/paper-icon-button';
</script>
```

```js check
const icono = stage.querySelector('iron-icon');
await until(() => icono.shadowRoot.querySelector('svg'), 'se dibuja');
```

Cada módulo carga su conjunto entero. Importe solo los que use.

## Ejemplos

### Buscar uno

Escriba parte de su nombre, en inglés. Salen los primeros 24.

```html demo
<paper-input id="busca-icono" label="Nombre" value="mail"></paper-input>
<div id="hallados"></div>

<script type="module">
  import '@peipers/iron-icons';
  import '@peipers/iron-icons/av-icons.js';
  import '@peipers/iron-icons/communication-icons.js';
  import '@peipers/iron-icons/device-icons.js';
  import '@peipers/iron-icons/editor-icons.js';
  import '@peipers/iron-icons/hardware-icons.js';
  import '@peipers/iron-icons/image-icons.js';
  import '@peipers/iron-icons/maps-icons.js';
  import '@peipers/iron-icons/notification-icons.js';
  import '@peipers/iron-icons/places-icons.js';
  import '@peipers/iron-icons/social-icons.js';
  import '@peipers/paper-chip';
  import { IronMeta } from '@peipers/iron-meta';

  const conjuntos = new IronMeta({ type: 'iconset' }).list;
  const nombres = conjuntos.flatMap((conjunto) => conjunto.getIconNames());
  const campo = document.getElementById('busca-icono');

  const muestra = () => {
    const hallados = nombres.filter((nombre) => nombre.includes(campo.value));
    const fichas = hallados.slice(0, 24).map((nombre) => {
      const ficha = document.createElement('paper-chip');
      ficha.icon = nombre;
      ficha.textContent = nombre;
      return ficha;
    });
    document.getElementById('hallados').replaceChildren(...fichas);
  };
  campo.addEventListener('value-changed', muestra);
  muestra();
</script>
```

```js check
const fichas = () => [...stage.querySelectorAll('paper-chip')].map((una) => una.icon);
await until(() => fichas().includes('icons:mail'), 'los del correo');
stage.querySelector('paper-input').value = 'battery';
await until(() => fichas().includes('device:battery-full'), 'los de la batería');
stage.querySelector('paper-input').value = 'mail';
```

### Un conjunto suyo, desde un módulo

`defineIconset` hace lo mismo que `iron-iconset-svg`, sin escribir nada en la página.

```html demo
<iron-icon icon="tienda:bolsa"></iron-icon>
<paper-button raised><iron-icon icon="tienda:bolsa"></iron-icon> Comprar</paper-button>

<script type="module">
  import { defineIconset } from '@peipers/iron-icons/define-iconset.js';

  defineIconset(
    'tienda',
    '<g id="bolsa"><path d="M5 8h14l-1 13H6zM9 8a3 3 0 0 1 6 0h-2a1 1 0 0 0-2 0z"/></g>',
  );
</script>
```

```js check
for (const icono of stage.querySelectorAll('iron-icon')) {
  await until(() => icono.shadowRoot.querySelector('svg path'), 'el dibujo');
}
```

## Encaja con

- `iron-icon`: por su nombre. <!-- prueba: iron-icon usa el conjunto por defecto y los demás -->
- `paper-icon-button`, y todo lo que tiene `icon`. <!-- prueba: paper-icon-button muestra un icono de verdad -->
- Una página con sus propios `id`: los de los iconos no se cruzan con ellos. <!-- prueba: los id de los iconos no entran en la página -->

## Dependencias

- `iron-icon`: el elemento que los dibuja; se carga con ellos.
- `iron-iconset-svg`: cada conjunto es uno.

## Diferencias con Polymer

Son los mismos dibujos y nombres de `@polymer/iron-icons` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Los conjuntos se añadían a la página, y sus `id` (`menu`, `search`) chocaban con los suyos | Van aparte, en un shadow DOM |

## Limitaciones

- Son los iconos de Material Design de 2014. No están los que han salido después, ni sus versiones de línea.
- No se puede importar un solo icono: los 309 del conjunto de serie van en un archivo.
- `defineIconset` lee marcado: no le pase el que venga de otra persona.
