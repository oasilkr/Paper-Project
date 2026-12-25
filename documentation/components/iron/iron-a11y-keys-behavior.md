Las teclas de un componente propio, dichas en una lista: qué combinación y qué método la atiende.

## Cuándo usarlo

Para hacer un componente que se maneje con el teclado.

| Si | Es mejor |
| --- | --- |
| Solo quiere un atajo en una página | `iron-a11y-keys` |
| Es una lista que se recorre con las flechas | `iron-menu-behavior` |
| Es algo que se pulsa, con Intro y Espacio | `paper-button-behavior` |

## Uso básico

`keyBindings` dice las teclas. El método recibe un evento con la combinación en `detail.combo`.

```html demo
<mi-contador tabindex="0" role="spinbutton" aria-label="Cajas"></mi-contador>

<script type="module">
  import { LitElement, html } from 'lit';
  import { IronA11yKeysMixin } from '@peipers/iron-a11y-keys-behavior';

  class MiContador extends IronA11yKeysMixin(LitElement) {
    static keyBindings = { up: 'sube', down: 'baja', home: 'vacia' };
    static properties = { cajas: { type: Number } };

    constructor() {
      super();
      this.cajas = 1;
    }

    sube() { this.cajas++; }
    baja() { this.cajas--; }
    vacia() { this.cajas = 0; }

    updated() {
      this.setAttribute('aria-valuenow', this.cajas);
    }

    render() {
      return html`Cajas: ${this.cajas}`;
    }
  }
  customElements.define('mi-contador', MiContador);
</script>
```

```js check
const contador = stage.querySelector('mi-contador');
key(contador, 'keydown', 'ArrowUp');
key(contador, 'keydown', 'ArrowUp');
key(contador, 'keydown', 'ArrowDown');
equal(contador.cajas, 2, 'sube, sube y baja');
key(contador, 'keydown', 'Home');
equal(contador.cajas, 0, 'a cero');
```

## Configuración

Cada clave de `keyBindings` lleva una o varias combinaciones, separadas por espacios, como en `iron-a11y-keys`: `enter`, `shift+tab`, `space:keyup`. El valor es el nombre de un método o una función.

Una clase que extiende a otra suma las suyas a las de ella.

## Ejemplos

### Anular la tecla

`preventDefault()` en el evento que recibe anula también la del teclado: así la página no se desplaza con las flechas.

```html demo
<mi-mando tabindex="0" role="application" aria-label="Mando"></mi-mando>

<script type="module">
  import { LitElement, html } from 'lit';
  import { IronA11yKeysMixin } from '@peipers/iron-a11y-keys-behavior';

  class MiMando extends IronA11yKeysMixin(LitElement) {
    static keyBindings = { 'up down left right': 'mueve' };
    static properties = { hacia: { state: true } };

    mueve(event) {
      event.preventDefault();
      this.hacia = event.detail.key;
    }

    render() {
      return html`Hacia: ${this.hacia ?? 'ningún lado'}`;
    }
  }
  customElements.define('mi-mando', MiMando);
</script>
```

```js check
const mando = stage.querySelector('mi-mando');
const pulsada = key(mando, 'keydown', 'ArrowLeft');
equal(mando.hacia, 'left', 'la atiende');
equal(pulsada.defaultPrevented, true, 'y la anula');
```

### Atajos de quien lo usa

`addOwnKeyBinding()` añade una combinación a un elemento concreto. `keyEventTarget` cambia dónde se escucha.

```html demo
<paper-input id="campo-cuenta" label="Escriba aquí"></paper-input>
<mi-cuenta id="cuenta"></mi-cuenta>

<script type="module">
  import { LitElement, html } from 'lit';
  import { IronA11yKeysMixin } from '@peipers/iron-a11y-keys-behavior';
  import '@peipers/paper-input';

  class MiCuenta extends IronA11yKeysMixin(LitElement) {
    static properties = { veces: { state: true } };

    render() {
      return html`Intro, ${this.veces ?? 0} veces`;
    }
  }
  customElements.define('mi-cuenta', MiCuenta);

  const cuenta = document.getElementById('cuenta');
  cuenta.keyEventTarget = document.getElementById('campo-cuenta');
  cuenta.addOwnKeyBinding('enter', () => {
    cuenta.veces = (cuenta.veces ?? 0) + 1;
  });
</script>
```

```js check
const cuenta = stage.querySelector('mi-cuenta');
key(cuenta, 'keydown', 'Enter');
equal(cuenta.veces, undefined, 'en él, no');
key(stage.querySelector('paper-input'), 'keydown', 'Enter');
equal(cuenta.veces, 1, 'en el campo, sí');
```

### Sin componente

`keyboardEventMatchesKeys()` dice si una tecla es una de esas combinaciones, en cualquier escucha.

```html demo
<paper-input id="linea" label="Línea"></paper-input>
<paper-chip id="dicho">Pulse Mayúsculas e Intro</paper-chip>

<script type="module">
  import { keyboardEventMatchesKeys } from '@peipers/iron-a11y-keys-behavior';
  import '@peipers/paper-chip';

  document.getElementById('linea').addEventListener('keydown', (event) => {
    if (!keyboardEventMatchesKeys(event, 'shift+enter')) return;
    document.getElementById('dicho').textContent = 'Es esa';
  });
</script>
```

```js check
const linea = stage.querySelector('paper-input');
const dicho = () => stage.querySelector('paper-chip').textContent;
key(linea, 'keydown', 'Enter');
equal(dicho(), 'Pulse Mayúsculas e Intro', 'sola, no');
key(linea, 'keydown', 'Enter', { shiftKey: true });
equal(dicho(), 'Es esa', 'con Mayúsculas');
```

## Casos límite

- **Una con modificadores y otra sin ellos.** Se prueba antes la que los lleva: `shift+tab` gana a `tab`.
- **Sin modificadores en la combinación.** Se atiende se pulsen o no.
- **Alt y una letra en un Mac.** Escribe otro carácter, pero la combinación se reconoce.
- **Un evento ya anulado.** No se atiende.

## Accesibilidad

- **Foco.** El elemento necesita `tabindex="0"` para recibir teclas.
- **Papel.** Diga qué es, con `role`: las teclas que se esperan dependen de ello.

## Encaja con

- `iron-a11y-keys`: el mismo comportamiento, en el HTML. <!-- prueba: target tiene preferencia; cambiar keys cambia lo que atiende -->

## Diferencias con Polymer

Hace lo de `@polymer/iron-a11y-keys-behavior` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| `Polymer.IronA11yKeysBehavior`, en `behaviors` | `IronA11yKeysMixin(LitElement)` |
| `keyBindings` era un `get` | Un campo `static` |
| No reconocía Suprimir | Sí: `del` o `delete` |

## Limitaciones

- No atiende secuencias de teclas.
- `keyBindings` es de la clase. Para un solo elemento está `addOwnKeyBinding()`.
