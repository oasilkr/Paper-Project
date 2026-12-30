# Instalación

Cada elemento es un paquete. Se instala solo el que haga falta, o la biblioteca entera de una vez.

## El acceso

Los paquetes están en GitHub Packages y son privados. La primera vez hace falta un token de GitHub con el permiso `read:packages`. Va en el archivo `~/.npmrc` de su usuario:

```text
@peipers:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=SU_TOKEN
```

> El token es una contraseña. No lo ponga en el `.npmrc` del proyecto: acabaría en el repositorio.

## Un elemento

```bash
npm install @peipers/paper-button
```

```js
import '@peipers/paper-button';
```

Trae consigo lo que necesita: `lit` y los demás paquetes de Paper que use.

Un paquete puede traer varias etiquetas. Cada una es un módulo, y su página dice cuál:

```js
import '@peipers/paper-item';
import '@peipers/paper-item/paper-icon-item.js';
```

## La biblioteca entera

Se instala desde su repositorio, que también es privado, con una clave SSH registrada en GitHub:

```bash
npm install --allow-git=all git+ssh://git@github.com/peipers/Paper.git
```

`--allow-git=all` hace falta desde npm 12, que bloquea las dependencias de git. Al instalarse se compila.

| Se importa | Trae |
| --- | --- |
| `@peipers/paper/paper-button.js` | Un elemento |
| `@peipers/paper/iron` | Una familia: también `paper`, `app`, `neon` y `font` |
| `@peipers/paper` | Todos |

Importe cada elemento por su nombre siempre que pueda: así su aplicación solo lleva lo que usa.

> Elija una de las dos formas. Con las dos en la misma página cada etiqueta se registraría dos veces, y eso es un error.

## La letra

Los componentes usan Roboto, pero no la cargan. Importe una vez `font-roboto-local`, que lleva los archivos dentro:

```js
import '@peipers/font-roboto-local';
```

Sin ella se ven con la letra del sistema.

## Con un empaquetador

Vite, esbuild, webpack y los demás resuelven los nombres solos. No hay nada que configurar: son módulos corrientes, sin CSS aparte.

## Sin empaquetador

El navegador no sabe dónde está `lit`, ni `@peipers/paper-button`. Se lo dice un mapa de importación, delante del primer módulo de la página:

```html
<script type="importmap">
  {
    "imports": {
      "lit": "/node_modules/lit/index.js",
      "lit/": "/node_modules/lit/",
      "lit-html": "/node_modules/lit-html/lit-html.js",
      "lit-html/": "/node_modules/lit-html/",
      "lit-element/": "/node_modules/lit-element/",
      "@lit/reactive-element":
        "/node_modules/@lit/reactive-element/reactive-element.js",
      "@lit/reactive-element/": "/node_modules/@lit/reactive-element/",
      "@peipers/": "/node_modules/@peipers/"
    }
  }
</script>
<script type="module">
  import '@peipers/paper-button/paper-button.js';
</script>
```

Con ese mapa los nombres se escriben enteros, hasta el archivo. Para una aplicación de verdad es mejor un empaquetador: junta los módulos y se descargan antes.

## Ayuda en el editor

La biblioteca entera y cada paquete llevan un archivo `custom-elements.json` con sus atributos, eventos, huecos, partes y variables. Lo leen las extensiones de componentes web de los editores, y herramientas como Storybook.

## Comprobar que funciona

```html demo
<paper-button raised>Funciona</paper-button>

<script type="module">
  import '@peipers/paper-button';
</script>
```

```js check
equal(stage.querySelector('paper-button').matches(':defined'), true, 'registrado');
```

| Si pasa esto | Mire |
| --- | --- |
| Al instalar, error 401 o 403 | El token: que no haya caducado y que tenga `read:packages` |
| Al instalar, error 404 | La primera línea del `.npmrc`: sin ella npm busca en el registro público |
| El texto se ve, pero sin aspecto de botón | Falta el `import` de esa etiqueta |
| `Failed to resolve module specifier` | Sin empaquetador, falta ese nombre en el mapa |
| `has already been used with this registry` | La etiqueta se carga dos veces, de dos sitios |
