# Paper

Los elementos de Polymer, rehechos sobre Lit: botones, campos, listas, menús, diálogos, datos y animaciones. Se usan con HTML, y todos encajan entre sí solo con el marcado.

```html demo
<paper-card heading="Contactos">
  <iron-filter for="contactos" query-from="buscar-contacto"></iron-filter>
  <div class="card-content">
    <paper-input id="buscar-contacto" label="Buscar"></paper-input>
  </div>
  <paper-listbox id="contactos" aria-label="Contactos">
    <paper-item>Ana Mora <paper-button slot="item-action">Llamar</paper-button></paper-item>
    <paper-item>Bruno Rojas <paper-button slot="item-action">Llamar</paper-button></paper-item>
    <paper-item>Mónica Araya <paper-button slot="item-action">Llamar</paper-button></paper-item>
  </paper-listbox>
</paper-card>
```

```js check
const campo = stage.querySelector('paper-input');
const filas = [...stage.querySelectorAll('paper-item')];
campo.value = 'monica';
await until(() => filas.filter((one) => !one.hidden).length === 1, 'queda una fila');
equal(filas.find((one) => !one.hidden).firstChild.textContent.trim(), 'Mónica Araya', 'sin tener en cuenta el acento');
campo.value = '';
await until(() => filas.every((one) => !one.hidden), 'vuelven todas');
```

Escriba en el campo: la lista se filtra, y no hay ningún script. Lo hace `iron-filter`, que solo necesita saber qué lista (`for`) y qué campo (`query-from`).

## Empezar

Cada elemento es un paquete. Se instala el que haga falta y se importa una vez:

```bash
npm install @peipers/paper-button
```

```js
import '@peipers/paper-button';
```

Los paquetes son privados: la primera vez hace falta un token de GitHub. Está explicado en la página de cada componente, en «Instalación».

## Qué hay

- [Componentes](components/index.md): todos los paquetes, con lo que hace cada uno, sus pruebas y si ya tiene página.
- [Cambios](changes.md): lo que trae cada versión.

Esta documentación está empezando. Tienen página `paper-button`, `paper-autocomplete` e `iron-sort`; los demás están en la lista de componentes, con su descripción.
