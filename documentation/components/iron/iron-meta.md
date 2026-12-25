Un dato con nombre, a mano para toda la página. Se registra en un sitio y se lee desde cualquier otro, sin pasarlo de elemento en elemento.

## Demostración

Cambie la clave o el valor y pulse el botón: lo que dice el aviso sale del registro.

```html playground key=saludo|despedida value
<iron-meta id="dato" key="saludo" value="Buenos días"></iron-meta>
<paper-button id="consultar" raised>Leer el registro</paper-button>
<paper-toast id="leido"></paper-toast>

<script type="module">
  import { IronMeta } from '@peipers/iron-meta';

  document.getElementById('consultar').addEventListener('click', () => {
    const { key } = document.getElementById('dato');
    document.getElementById('leido').show(`${key}: ${new IronMeta({ key }).value}`);
  });
</script>
```

## Cuándo usarlo

Para lo que pone la página una vez y leen muchos: la dirección del servidor, la moneda, el idioma. `iron-iconset-svg` lo usa para que `iron-icon` encuentre sus iconos.

| Si es | Es mejor |
| --- | --- |
| Algo de su código | Un módulo con un `export` |
| Un dato que se guarda entre visitas | `iron-localstorage` |
| Un dato que cambia y hay que seguir | Un evento, o el enlace de su framework |

## Uso básico

```html demo
<iron-meta key="moneda" value="PEN"></iron-meta>
<paper-chip id="precio"></paper-chip>

<script type="module">
  import '@peipers/iron-meta';
  import '@peipers/paper-chip';
  import { IronMeta } from '@peipers/iron-meta';

  const moneda = new IronMeta({ key: 'moneda' }).value;
  document.getElementById('precio').textContent = `120 ${moneda}`;
</script>
```

```js check
await until(() => stage.querySelector('paper-chip').textContent === '120 PEN', 'lo lee');
```

## Configuración

| Se escribe | Qué hace |
| --- | --- |
| `key` y `value` | Registra el dato |
| `key` sin `value` | Lee el que haya |
| `key` y `self` | Registra el propio elemento |
| `type` | Lo aparta: `type="color" key="a"` y `type="texto" key="a"` son dos datos |

Desde JavaScript es lo mismo, con la clase `IronMeta`:

```js
new IronMeta({ type: 'usuario', key: 'actual', value: { nombre: 'Ana' } }); // registra
new IronMeta({ type: 'usuario', key: 'actual' }).value; // lee
new IronMeta({ type: 'usuario' }).list; // todos los de ese tipo
new IronMeta({ type: 'usuario', key: 'actual', value: null }); // lo borra
```

## Entrada y salida

| Entra por | Sale por |
| --- | --- |
| `value`, o `self` | `value`, `byKey(clave)` y `list` |

Desde el HTML, `value` es siempre un texto. Con JavaScript puede ser cualquier cosa, y se devuelve la misma, no una copia.

## Ejemplos

### Varios del mismo tipo

```html demo
<iron-meta type="sede" key="lim" value="Lima"></iron-meta>
<iron-meta type="sede" key="aqp" value="Arequipa"></iron-meta>
<paper-listbox id="sedes" aria-label="Sedes"></paper-listbox>

<script type="module">
  import '@peipers/paper-item';
  import { IronMeta } from '@peipers/iron-meta';

  for (const nombre of new IronMeta({ type: 'sede' }).list) {
    const fila = document.createElement('paper-item');
    fila.textContent = nombre;
    document.getElementById('sedes').append(fila);
  }
</script>
```

```js check
await until(() => stage.querySelectorAll('paper-item').length === 2, 'las dos');
equal(stage.querySelector('paper-listbox').textContent.trim(), 'LimaArequipa', 'en su orden');
```

### Encontrar un elemento desde cualquier parte

Con `self`, lo registrado es el elemento, y con él sus atributos.

```html demo
<iron-meta type="servicio" key="correo" self data-cola="pedidos"></iron-meta>
<paper-button id="cual" raised>¿A qué cola va?</paper-button>
<paper-toast id="cola"></paper-toast>

<script type="module">
  import { IronMeta } from '@peipers/iron-meta';

  document.getElementById('cual').addEventListener('click', () => {
    const correo = new IronMeta({ type: 'servicio', key: 'correo' }).value;
    document.getElementById('cola').show(correo.dataset.cola);
  });
</script>
```

```js check
const aviso = stage.querySelector('paper-toast');
stage.querySelector('paper-button').click();
await until(() => aviso.opened && aviso.text === 'pedidos', 'su cola');
aviso.close();
```

## Casos límite

- **La misma clave dos veces.** Queda la última que se registre.
- **Sin `key`.** No registra ni lee nada.
- **`null` o `undefined` como valor.** Borran el dato.
- **Al quitar el elemento de la página**, el dato se queda.

## Errores

No los hay: leer lo que no existe da `undefined`.

## Complejidad

Leer y registrar cuestan lo mismo con diez datos que con diez mil. `list` recorre los de su tipo.

## Encaja con

- Los elementos que se leen entre sí al empezar: queda registrado al ponerlo en la página. <!-- prueba: queda registrado nada más montarlo -->
- La clase `IronMeta`, desde cualquier módulo. <!-- prueba: registra desde el marcado y se lee desde la clase -->

## Diferencias con Polymer

Hace lo de `@polymer/iron-meta` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Al cambiar `key` en uno que solo lee, copiaba el valor de antes a la clave nueva | Lee el de la nueva |

## Limitaciones

- Quien lee no se entera de los cambios: hay que volver a leer.
- El registro es de la página. No llega a otra pestaña ni a un `<iframe>`.
- Si hay dos copias del módulo en la página, cada una tiene su registro.
