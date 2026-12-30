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

Los paquetes son privados: la primera vez hace falta un token de GitHub. Está en [Instalación](getting-started/installation.md). Después, [Uso](getting-started/usage.md) cuenta en una página cómo se manejan todos.

Si viene de Polymer, la página de cada componente dice qué ha cambiado, en «Diferencias con Polymer».

## Qué hay

- [Componentes](components/index.md): los 111 paquetes, cada uno con su demostración, sus ejemplos y todo lo que admite.
- [Guía visual](foundations/visual-guide.md): las medidas que comparten, para que lo suyo no desentone. A su lado están la letra, los colores y las sombras.
- [Los colores de su aplicación](getting-started/theming.md): cómo cambiarlos todos a la vez.
- [Con Angular, React o Vue](guides/frameworks.md): qué hay que saber de cada uno.
- [Accesibilidad](guides/accessibility.md): lo que traen hecho y lo que le toca a usted.
- [Navegadores](guides/browsers.md): en cuáles funcionan.
- [Cambios](changes.md): lo que trae cada versión.
