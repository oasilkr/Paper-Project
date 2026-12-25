La base de una lista en la que se elige y se anda con el teclado. De ella salen `paper-listbox`, `paper-menu` y `paper-tabs`.

## Cuándo usarlo

Para hacer una lista que no es ninguna de esas.

| Si hace falta | Es mejor |
| --- | --- |
| Una lista de filas | `paper-listbox` |
| Un menú que se abre | `paper-menu` |
| Pestañas | `paper-tabs` |
| Elegir solo con el puntero | `iron-selector` |

## Uso básico

`IronMenuElement` va de arriba abajo. La clase dice qué papel tiene.

```html demo
<mi-lista id="turnos" aria-label="Turno" selected="0">
  <paper-item>Mañana</paper-item>
  <paper-item>Tarde</paper-item>
  <paper-item>Noche</paper-item>
</mi-lista>

<script type="module">
  import { css } from 'lit';
  import { IronMenuElement } from '@peipers/iron-menu-behavior';
  import '@peipers/paper-item';

  class MiLista extends IronMenuElement {
    static styles = css`
      :host { display: block; width: 200px; }
      ::slotted(.iron-selected) { font-weight: 500; background: #e0e0e0; }
    `;
    get _defaultRole() { return 'listbox'; }
  }
  customElements.define('mi-lista', MiLista);
</script>
```

```js check
const lista = stage.querySelector('mi-lista');
const [manana, tarde, noche] = lista.children;
manana.focus();
key(manana, 'keydown', 'ArrowDown');
equal(lista.focusedItem, tarde, 'la flecha baja');
key(tarde, 'keydown', 'n');
equal(lista.focusedItem, noche, 'y la letra busca');
noche.click();
equal(lista.selected, 2, 'elige');
lista.selected = 0;
```

## Configuración

Además de lo de `iron-selector`:

| Atributo | Qué hace |
| --- | --- |
| `disabled` | No se elige ni recibe el foco |
| `attr-for-item-title` | El atributo con el que se busca al escribir. Sin él, su texto |

Una clase puede redefinir `_defaultRole`, el papel que se pone si la página no da otro, y `_moveByKey(tecla, puesto)`, que devuelve `true` si atendió la tecla.

## Ejemplos

### De lado a lado

`IronMenubarElement` se recorre con las flechas laterales; en un idioma que va de derecha a izquierda, al revés.

```html demo
<mi-barra aria-label="Formato">
  <paper-button role="menuitem">Negrita</paper-button>
  <paper-button role="menuitem">Cursiva</paper-button>
  <paper-button role="menuitem">Subrayado</paper-button>
</mi-barra>

<script type="module">
  import {
    IronMenubarElement,
  } from '@peipers/iron-menu-behavior/iron-menubar-behavior.js';
  import '@peipers/paper-button';

  customElements.define('mi-barra', class extends IronMenubarElement {});
</script>
```

```js check
const barra = stage.querySelector('mi-barra');
const [negrita, cursiva, subrayado] = barra.children;
negrita.focus();
key(negrita, 'keydown', 'ArrowRight');
equal(barra.focusedItem, cursiva, 'a la derecha');
key(cursiva, 'keydown', 'End');
equal(barra.focusedItem, subrayado, 'a la última');
```

## Casos límite

- **Deshabilitados, ocultos o descartados.** Las flechas los saltan.
- **Un botón dentro de una fila.** En `slot="item-action"` se llega a él con las flechas laterales, y se vuelve con Escape.
- **Un menú o un diálogo dentro.** Sus teclas son suyas: no mueven la lista.
- **Entran o salen elementos.** Los cuenta solo.

## Accesibilidad

- **Tabulador.** Entra una vez: al que tuvo el foco, al elegido o al primero.
- **Flechas, Inicio y Fin.** Mueven el foco.
- **Escribir.** Va al que empieza así. Lo escrito se olvida al cabo de un segundo.
- **Escape.** Quita el foco.
- **Lo elegido.** Pone `aria-selected` si el papel lo admite, y `aria-multiselectable` con `multi`.

Póngale nombre con `aria-label`.

## Dependencias

- `iron-selector`: elegir.
- `iron-behaviors`: qué hijos son filas y cuáles sus acciones.

## Diferencias con Polymer

Hace lo de `@polymer/iron-menu-behavior` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| `Polymer.IronMenuBehavior` y `IronMenubarBehavior` se añadían a una lista | Las clases `IronMenuElement` e `IronMenubarElement` se extienden |
| No atendía Inicio ni Fin | Van al primero y al último |
| Un botón dentro de una fila quedaba fuera del teclado | Se llega con las flechas laterales |

## Limitaciones

- Los elementos son sus hijos directos.
- No tiene más aspecto que el que le dé la clase.
