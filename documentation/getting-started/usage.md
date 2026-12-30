# Uso

Un componente de Paper se maneja como un elemento de HTML: con atributos, propiedades, eventos y lo que se pone dentro.

## Atributos y propiedades

Lo que se sabe al escribir la página va en atributos. Lo que cambia, en propiedades:

```html demo
<paper-input id="nombre" label="Nombre" required></paper-input>
<paper-button id="rellenar" raised>Rellenar</paper-button>

<script type="module">
  import '@peipers/paper-input';
  import '@peipers/paper-button';

  const nombre = document.getElementById('nombre');
  document.getElementById('rellenar').addEventListener('click', () => {
    nombre.value = 'Ana Mora';
  });
</script>
```

```js check
stage.querySelector('paper-button').click();
equal(stage.querySelector('paper-input').value, 'Ana Mora', 'la propiedad');
```

| En el HTML | En JavaScript |
| --- | --- |
| `error-message="Falta"` | `campo.errorMessage = 'Falta'` |
| `disabled` | `campo.disabled = true` |
| Sin `disabled` | `campo.disabled = false` |

- **Los que son sí o no** cuentan por estar, no por su valor: `disabled="false"` también deshabilita. Para apagarlo se quita el atributo.
- **Las listas y los objetos** se dan como propiedad: `tabla.items = pedidos`. Donde se admiten como atributo, van en JSON.
- **Quitar un atributo que lleva un valor**, como `page-size-label`, deja su propiedad vacía. Si quiere el de serie, póngalo otra vez.

## Eventos

```html demo
<paper-toggle-button id="avisos">Avisos</paper-toggle-button>
<paper-chip id="estado">Apagados</paper-chip>

<script type="module">
  import '@peipers/paper-toggle-button';
  import '@peipers/paper-chip';

  const avisos = document.getElementById('avisos');
  avisos.addEventListener('change', () => {
    const texto = avisos.checked ? 'Encendidos' : 'Apagados';
    document.getElementById('estado').textContent = texto;
  });
</script>
```

```js check
const avisos = stage.querySelector('paper-toggle-button');
const dice = () => stage.querySelector('paper-chip').textContent;
avisos.click();
await until(() => dice() === 'Encendidos', 'avisa');
avisos.click();
await until(() => dice() === 'Apagados', 'las dos veces');
```

| Evento | Cuándo |
| --- | --- |
| `change` | La persona ha cambiado el valor. Si lo cambia su código, no sale |
| `input` | En cada letra, en los campos en los que se escribe |
| `value-changed`, `checked-changed`, `selected-changed`, `opened-changed` | Esa propiedad ha cambiado, haya sido quien haya sido. El valor nuevo va en `event.detail.value` |
| `iron-activate` | Se va a elegir una opción de una lista. Con `preventDefault()` no se elige |

Qué eventos tiene cada componente, y si burbujean, está en su página.

## Lo que se pone dentro

Un componente reparte su contenido en huecos. El que no dice nada va al principal; `slot` elige otro:

```html demo
<paper-listbox aria-label="Contactos">
  <paper-item>
    <iron-icon icon="account-circle" slot="item-icon"></iron-icon>
    Ana Mora
    <paper-button slot="item-action">Llamar</paper-button>
  </paper-item>
</paper-listbox>
```

```js check
const fila = stage.querySelector('paper-item');
await settle(fila);
const x = (one) => one.getBoundingClientRect().left;
equal(x(stage.querySelector('iron-icon')) < x(stage.querySelector('paper-button')), true, 'el icono delante y el botón detrás');
```

## Unir unas piezas con otras

Muchas piezas trabajan sobre otra. En vez de escribir un script, se dice su `id`:

```html demo
<paper-input id="buscar" label="Buscar un país"></paper-input>
<iron-filter for="paises" query-from="buscar"></iron-filter>
<iron-sort for="paises" by="text"></iron-sort>

<paper-listbox id="paises" aria-label="Países">
  <paper-item>Panamá</paper-item>
  <paper-item>México</paper-item>
  <paper-item>Costa Rica</paper-item>
</paper-listbox>
```

```js check
const lista = stage.querySelector('paper-listbox');
const filas = () => [...lista.querySelectorAll('paper-item')].filter((one) => !one.hidden).map((one) => one.textContent.trim()).join();
await until(() => filas() === 'Costa Rica,México,Panamá', 'en orden');
stage.querySelector('paper-input').value = 'mexico';
await until(() => filas() === 'México', 'filtrada, sin el acento');
stage.querySelector('paper-input').value = '';
```

- `for` dice sobre qué trabaja: una lista, un botón, un campo.
- `from` dice de dónde toma los datos.
- Los demás dicen de qué control sale un ajuste: `query-from`, `by-from`.

El otro elemento tiene que estar en la misma página o en el mismo shadow root. Puede llegar después: en cuanto aparece, se unen.

## Formularios

Los campos de Paper son campos de verdad: van en un `<form>`, se envían con su `name` y se validan con él.

```html demo
<form id="alta">
  <paper-input name="correo" label="Correo" type="email" required
    error-message="Escriba un correo"></paper-input>
  <paper-checkbox name="avisos">Recibir avisos</paper-checkbox>
  <p><paper-button type="submit" raised>Dar de alta</paper-button></p>
</form>
<paper-chip id="recibido">Sin enviar</paper-chip>

<script type="module">
  const alta = document.getElementById('alta');
  alta.addEventListener('submit', (event) => {
    event.preventDefault();
    const correo = new FormData(alta).get('correo');
    document.getElementById('recibido').textContent = correo;
  });
</script>
```

```js check
const campo = stage.querySelector('paper-input');
const boton = stage.querySelector('paper-button');
const dice = () => stage.querySelector('paper-chip').textContent;
boton.click();
await until(() => campo.invalid, 'sin correo no se envía');
equal(dice(), 'Sin enviar', 'nada todavía');
campo.value = 'ana@ejemplo.com';
await settle(campo);
boton.click();
await until(() => dice() === 'ana@ejemplo.com', 'enviado');
```

El mensaje de error sale al enviar o al dejar el campo, y se va en cuanto el valor vale. Para enviar sin cambiar de página, use `iron-form`.

## El idioma

Las fechas, los números y los textos propios de los componentes siguen al `lang` de la página:

```html
<html lang="es">
```

Donde haga falta otro, el atributo `locale` del componente manda. Sin ninguno de los dos se usa el del navegador.

## Esperar al componente

Mientras su módulo no llega, una etiqueta es un elemento cualquiera, sin métodos. Y un cambio de una propiedad se dibuja un momento después, no en el acto:

```js
await customElements.whenDefined('paper-dialog');
const aviso = document.querySelector('paper-dialog');
aviso.open();

aviso.querySelector('h2').textContent = 'Guardado';
await aviso.updateComplete; // ya está dibujado
```

En un módulo que importa el componente no hace falta la primera línea: al terminar el `import` ya está registrado.

Si al cargar la página se ve el contenido sin estilo, escóndalo hasta entonces:

```css
paper-menu:not(:defined),
paper-dialog:not(:defined) {
  visibility: hidden;
}
```

## Con TypeScript

Cada paquete trae sus tipos, y exporta la clase del elemento. `querySelector` no la conoce por el nombre de la etiqueta: se la dice usted.

```ts
import { PaperInput } from '@peipers/paper-input';

const nombre = document.querySelector<PaperInput>('paper-input');
```
