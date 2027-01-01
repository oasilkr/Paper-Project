# Colaborar

Cómo se cambia un componente de Paper, o se añade uno. Vale para quien tiene el repositorio de desarrollo: el que se instala se genera a partir de él, y lo que se toque ahí se pierde.

## Preparar el sitio

Hacen falta Node y Python 3. Con el repositorio descargado:

```bash
npm install
```

```bash
npm run demo:elements
```

Lo segundo compila y deja las páginas en el puerto 8765 de su equipo. Cada componente tiene la suya para probarlo, `elements/<paquete>/demo/`, y otra con sus pruebas, `elements/<paquete>/test/`: al abrirla, se pasan.

## Las reglas

1. **Todo encaja con todo.** Un componente nuevo tiene que funcionar dentro de una tarjeta, de una fila, de un diálogo y al lado de los demás, solo con el marcado.
2. **No se hace dos veces.** Si otro ya hace casi lo mismo, se hereda de él o se usa por dentro. Nunca se dibuja una copia, ni se mete un campo dentro de otro.
3. **El aspecto es el de Polymer.** Si allí no existía, el de sus vecinos: está en la [guía visual](../foundations/visual-guide.md).
4. **De otras bibliotecas, solo el funcionamiento.** Y se dice de dónde sale, en `NOTICE.md`.
5. **Sin dependencias nuevas.** Solo `lit`.
6. **Las demostraciones usan nuestros componentes.** Una lista es un `paper-listbox`, no un `<ul>`.

## Los nombres

- La etiqueta lleva el nombre de su familia: `paper-`, `iron-`, `neon-`, `xenon-`, `app-`.
- Una variable de CSS empieza por la etiqueta: `--paper-chip-background`. Si Polymer ya tenía una para eso, se usa la suya. Las de uso interno, `--_nombre`.
- Un sí o no es un atributo que por defecto falta: `no-animation`, y no `animation="false"`.
- Un evento que cuenta un cambio de una propiedad se llama como ella: `opened-changed`.

## Un cambio, paso a paso

1. **Escriba la prueba** y véala fallar. Va en `elements/<paquete>/test/`.
2. **Haga el cambio.**
3. **Pruébelo a mano** en su página: con el ratón, con el teclado y en un ancho de teléfono.
4. **Mírelo al lado** del original de Polymer o de un componente parecido.
5. **Póngalo en la documentación.** Lo que dice el comentario de la clase es lo que sale en las tablas; los ejemplos se escriben en la página del componente.
6. **Pase las comprobaciones.**

## Uno nuevo

Además de lo anterior, entra en las pruebas que comparten todos:

| Prueba | Qué comprueba |
| --- | --- |
| `compat` | Que encaja con los demás, y que se une por `id` aunque llegue tarde |
| `accessibility` | Nombre, papel, foco y axe-core |
| `forms` | Que se envía, se restablece y se comprueba, si es un campo |
| `motion` | Que con menos movimiento nada se mueve |
| `contrast` | Que con alto contraste se distinguen sus estados |

Y tiene su página en `documentation/components/`. Sin ella, o si le falta un apartado, la documentación no se genera.

## Las comprobaciones

```bash
npm run test:elements:docs
```

```bash
npm run test:elements:node
```

```bash
npm run docs
```

```bash
npm run test:docs
```

| Orden | Qué comprueba |
| --- | --- |
| `test:elements:docs` | Que todo lo público está descrito en el código |
| `test:elements:node` | Que se puede importar fuera de un navegador |
| `docs` | Que las páginas están completas y sin enlaces rotos. Las escribe |
| `test:docs` | Lo que genera la documentación |

Las pruebas de los componentes y las de los ejemplos de esta documentación se pasan en el navegador, abriendo sus páginas.
