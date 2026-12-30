# Arquitectura de la documentación

Páginas estáticas que genera un script propio a partir de tres cosas: el código, las pruebas y un texto por paquete. No hay framework ni dependencias nuevas, y el sitio está hecho con piezas de Paper.

## De dónde sale cada cosa

| En la página | Sale de |
| --- | --- |
| API | Los comentarios y los tipos del componente |
| Dependencias | Sus `import` |
| Estilos internos | Su CSS, por selector |
| Pruebas y «Encaja con» | Los nombres de las pruebas |
| Cambios | [Cambios](../changes.md) |
| Categoría, procedencia y descripción corta | `documentation/packages.json` |
| Todo lo demás | El texto de su página |

Lo que sale del código no se repite en el texto. Si una descripción falta o está mal, se corrige en el comentario del componente: así llega también a los editores.

## Carpetas

```text
documentation/
├── index.md, changes.md      portada y cambios
├── packages.json             categoría, procedencia y descripción de cada paquete
├── theme.json                qué es cada variable del tema
├── getting-started/          primeros pasos
├── foundations/              letra, colores, sombras y guía visual
├── guides/                   guías de uso
├── components/<familia>/     un .md por paquete, y los datos de sus ejemplos
├── project/                  especificación, auditoría, arquitectura y plantilla
└── site/                     estilos y módulos que corren en el navegador
scripts/documentation/        el generador y sus pruebas
elements/documentation/test/  la prueba que abre las páginas
dist/documentation/           el resultado
```

Una guía es un `.md` en su carpeta, con el mismo formato que los demás y sin plantilla. Su orden en el menú está en `build.mjs`.

## El generador

| Módulo | Qué hace |
| --- | --- |
| `library.mjs` | Lee los paquetes: API, dependencias, pruebas y CSS |
| `events.mjs` | Lee en el código qué emite cada evento y si burbujea |
| `markdown.mjs` | Lee el texto; no admite HTML suelto |
| `template.mjs` | Las secciones de cada clase de paquete, y lo que se les pide |
| `page.mjs` | Monta la página: ejemplos, controles, anatomía y API |
| `blocks.mjs`, `highlight.mjs`, `css.mjs` | Tablas, código con colores y fragmentos de CSS |
| `theme.mjs` | Las tablas de las variables del tema: `<!-- tema Sombras -->` |
| `inventory.mjs`, `changes.mjs` | La lista de componentes y los cambios de cada uno |
| `shell.mjs` | El marco: cabecera, barra lateral, índice y paso entre páginas |
| `links.mjs` | Busca enlaces rotos |
| `build.mjs` | Lo une todo y escribe el sitio |

Si algo no cumple la plantilla, dice todos los problemas con su archivo y su línea, y no escribe nada.

## Cómo se genera y se prueba

```bash
npm run docs
```

```bash
npm run test:docs
```

El primero compila y deja el sitio en `dist/documentation`. El segundo prueba el generador.

La página de pruebas `elements/documentation/test/` abre después cada página en el navegador y comprueba:

- que cada ejemplo hace lo que dice, con su `js check`;
- que la estructura interna escrita coincide con la que está en marcha;
- que la anatomía encuentra todas sus partes;
- que las tablas caben y ninguna celda se corta, en el teléfono y en el escritorio;
- que axe-core no encuentra problemas nuevos de accesibilidad.

## Qué llega a Paper

El exportador copia `documentation/` sin `project/`, y el generador sin sus pruebas. Allí se genera con la misma orden.

- `project/` se queda aquí: habla del trabajo, no de los componentes.
- Las pruebas de conjunto no se copian a Paper. Allí se enseña el nombre de la prueba, pero no se comprueba que exista: eso se hace aquí antes.
- El sitio no entra en el paquete de npm.

## Cómo se añade una página

1. Se completan las descripciones que falten en los comentarios del componente.
2. Se escribe `documentation/components/<familia>/<paquete>.md` siguiendo la [plantilla](template.md).
3. Se genera, y se corrige lo que pida.
4. Se pasa la página de pruebas y se mira en el teléfono y en el escritorio.

La barra lateral, el buscador, el inventario y el paso entre páginas se actualizan solos.

## Lo que falta por resolver

- **Tema oscuro.** Los colores del sitio están en un solo archivo, pero los de los componentes no.
