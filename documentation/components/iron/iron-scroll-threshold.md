Avisa cuando el desplazamiento se acerca al principio o al final. Sirve para cargar más antes de que se acabe lo que hay.

## Demostración

```html playground lower-threshold upper-threshold
<iron-scroll-threshold id="caja" style="height: 200px" lower-threshold="100">
  <paper-listbox id="cosas" aria-label="Cosas"></paper-listbox>
</iron-scroll-threshold>
<paper-chip id="van">Van 20</paper-chip>

<script type="module">
  const caja = document.getElementById('caja');
  const cosas = document.getElementById('cosas');
  const mas = () => {
    for (let i = 0; i < 20; i++) {
      const cosa = document.createElement('paper-item');
      cosa.textContent = `Cosa ${cosas.children.length + 1}`;
      cosas.append(cosa);
    }
    document.getElementById('van').textContent = `Van ${cosas.children.length}`;
  };
  mas();
  caja.addEventListener('lower-threshold', () => {
    mas();
    caja.clearTriggers();
  });
</script>
```

Al bajar se añaden de veinte en veinte.

## Cuándo usarlo

| Si | Es mejor |
| --- | --- |
| La lista sigue sin fin: avisos, fotos, mensajes | `iron-scroll-threshold` |
| Hay que poder volver a un sitio concreto | `paper-paginator` |
| Son miles de filas ya cargadas | `iron-list` |
| Al final hay un pie que se tiene que poder alcanzar | Un botón «Ver más» |

## Uso básico

Avisa una vez. Cuando haya puesto lo nuevo, llame a `clearTriggers()` para que vuelva a vigilar.

```html demo
<iron-scroll-threshold id="mensajes" style="height: 144px">
  <paper-listbox id="lista" aria-label="Mensajes">
    <paper-item>Mensaje 1</paper-item>
    <paper-item>Mensaje 2</paper-item>
    <paper-item>Mensaje 3</paper-item>
    <paper-item>Mensaje 4</paper-item>
    <paper-item>Mensaje 5</paper-item>
    <paper-item>Mensaje 6</paper-item>
  </paper-listbox>
</iron-scroll-threshold>

<script type="module">
  import '@peipers/iron-scroll-threshold';
  import '@peipers/paper-listbox';
  import '@peipers/paper-item';

  const mensajes = document.getElementById('mensajes');
  const lista = document.getElementById('lista');
  mensajes.addEventListener('lower-threshold', () => {
    for (let i = 0; i < 6; i++) {
      const nuevo = document.createElement('paper-item');
      nuevo.textContent = `Mensaje ${lista.children.length + 1}`;
      lista.append(nuevo);
    }
    mensajes.clearTriggers();
  });
</script>
```

```js check
const mensajes = stage.querySelector('iron-scroll-threshold');
const lista = stage.querySelector('paper-listbox');
await settle(mensajes);
await wait(250);
equal(lista.children.length, 6, 'arriba, nada');
mensajes.scrollTop = mensajes.scrollHeight;
await until(() => lista.children.length === 12, 'al llegar abajo, seis más');
```

## Ejemplos

### Vigilar otra cosa

Con `scroll-target` no se desplaza él: vigila el elemento que se le diga, por su `id`, o toda la página con `document`.

```html demo
<div id="texto" tabindex="0" role="region" aria-label="Condiciones"
  style="height: 120px; overflow: auto">
  <p style="height: 400px">Lea las condiciones hasta el final.</p>
</div>
<iron-scroll-threshold id="leido" scroll-target="texto" lower-threshold="20">
</iron-scroll-threshold>
<paper-button id="acepto" raised disabled>Aceptar</paper-button>

<script type="module">
  import '@peipers/paper-button';

  document.getElementById('leido').addEventListener('lower-threshold', () => {
    document.getElementById('acepto').disabled = false;
  });
</script>
```

```js check
const texto = stage.querySelector('[role="region"]');
const boton = stage.querySelector('paper-button');
await wait(250);
equal(boton.disabled, true, 'sin leer');
texto.scrollTop = texto.scrollHeight;
await until(() => !boton.disabled, 'leído');
```

### A los lados

Con `horizontal` mira a izquierda y derecha.

```html demo
<iron-scroll-threshold id="tira" horizontal tabindex="0"
  role="region" aria-label="Meses">
  <div class="tira">
    <paper-chip>Enero</paper-chip>
    <paper-chip>Febrero</paper-chip>
    <paper-chip>Marzo</paper-chip>
    <paper-chip>Abril</paper-chip>
  </div>
</iron-scroll-threshold>
<paper-chip id="aviso-tira">Hay más</paper-chip>

<style>
  .tira { width: 1600px; display: flex; justify-content: space-between; }
</style>

<script type="module">
  import '@peipers/paper-chip';

  document.getElementById('tira').addEventListener('lower-threshold', () => {
    document.getElementById('aviso-tira').textContent = 'Es el último';
  });
</script>
```

```js check
const tira = stage.querySelector('iron-scroll-threshold');
const dice = () => [...stage.querySelectorAll('paper-chip')].at(-1).textContent;
await wait(250);
equal(dice(), 'Hay más', 'al principio');
tira.scrollLeft = tira.scrollWidth;
await until(() => dice() === 'Es el último', 'al final');
```

## Anatomía

```html anatomy
<iron-scroll-threshold style="width: 200px; height: 120px">
  <div style="height: 300px; padding: 8px; outline: 1px dashed #9e9e9e">
    Lo que se desplaza
  </div>
</iron-scroll-threshold>
```

1. **Caja** (`:host`, izquierda): se desplaza ella, si no hay `scroll-target`. Necesita un alto.
2. **Contenido** (`div`, derecha): lo que ponga usted.

## Estructura interna

```html structure
<slot></slot>
```

## Estilos internos

Sin `scroll-target` se desplaza él, y al acabarse no arrastra la página:

<!-- css :host([data-scroller]) -->

## Personalización

No tiene aspecto propio. Dele el alto que necesite.

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Vigilando | De entrada, y tras `clearTriggers()` | Nada | `upperTriggered` y `lowerTriggered` en `false` | Nada |
| Cerca del principio | Estar a menos de `upper-threshold` | Nada | `upperTriggered` y `upper-threshold` | Nada |
| Cerca del final | Estar a menos de `lower-threshold` | Nada | `lowerTriggered` y `lower-threshold` | Nada |

## Accesibilidad

- **Lo que llega.** No se anuncia. Si hay que decir cuántos hay, use `iron-a11y-announcer`.
- **El pie de la página.** Si la lista no se acaba, con el teclado no se llega a lo que haya debajo: ponga un botón en vez de cargar solo.
- **Teclado.** Si dentro no hay nada que reciba el foco, póngale `tabindex="0"` para poder desplazarlo.

## Encaja con

- `iron-list`, o cualquier otra cosa que se desplace, con `scroll-target`. <!-- prueba: scroll-target: vigila otro elemento y no se desplaza él -->

## Dependencias

- `iron-scroll-target-behavior`: qué es lo que se desplaza.

## Diferencias con Polymer

Hace lo de `@polymer/iron-scroll-threshold` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| `upperTriggered` y `lowerTriggered` eran solo propiedades | También se ven en los atributos `upper-triggered` y `lower-triggered`, para el CSS |

## Limitaciones

- Al empezar está en el principio, y avisa de él. Con `upper-threshold="0"`, no.
- Con poco contenido el final está cerca desde el principio, y avisa enseguida.
- Mira cada 200 ms, como mucho.
