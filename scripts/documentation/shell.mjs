// El marco de todas las páginas: cabecera con buscador, menú por familias, índice de
// la página y las de al lado. Está hecho con las piezas de la biblioteca, y todas
// las rutas son relativas: vale en cualquier carpeta en la que se sirva.
import { posix } from 'node:path';
import { escape } from './highlight.mjs';
import { importsOf, OUT } from './page.mjs';

const plain = (text) => text.replace(/`|\*\*/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');

/** El tema que se eligió con el botón, antes de que se pinte nada. */
const THEME = "<script>try { document.documentElement.style.colorScheme = localStorage.getItem('paper-theme') ?? ''; } catch {}</script>";

/** `<head>`: el mapa de importación con lo que se usa de verdad, y los módulos que se cargan. */
function head({ path, title, description, html, extra = '' }, library) {
  const to = (one) => posix.relative(posix.dirname(path), one);
  const own = importsOf(html, library);
  const lit = {
    lit: 'lit/index.js',
    'lit/': 'lit/',
    'lit-html': 'lit-html/lit-html.js',
    'lit-html/': 'lit-html/',
    'lit-element/': 'lit-element/',
    '@lit/reactive-element': '@lit/reactive-element/reactive-element.js',
    '@lit/reactive-element/': '@lit/reactive-element/',
  };
  const url = (one) => {
    const relative = to(one);
    return `${relative.startsWith('.') ? '' : './'}${relative}${one.endsWith('/') ? '/' : ''}`;
  };
  const imports = Object.fromEntries([...Object.entries(lit).map(([name, file]) => [name, url(`node_modules/${file}`)]), ...own.map((one) => [one, url(library.module(one))])]);
  return `<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escape(title)}</title>
${THEME}
${description ? `<meta name="description" content="${escape(plain(description))}" />\n` : ''}<link rel="icon" href="${to(`${OUT}/site/icon.png`)}" />
<script type="importmap">${JSON.stringify({ imports })}</script>
<script type="module" src="${to(library.module('@peipers/font-roboto-local/roboto.js'))}"></script>
<script type="module">
${own.map((one) => `import '${one}';`).join('\n')}
</script>
${extra}
</head>`;
}

/** Una página con su marco. `nav`: grupos `{ title, items: [{ title, path }] }`; el que no tiene título va suelto. */
export function shell({ title, description, path, body, index }, { library, nav }) {
  const to = (one) => posix.relative(posix.dirname(path), one);
  // Fuera de una lista, una fila con `href` es un enlace, no una opción.
  const item = (one) => `<paper-item role="link" href="${to(one.path) || posix.basename(path)}"${one.path === path ? ' aria-current="page"' : ''}>${escape(one.title)}</paper-item>`;
  const loose = nav.filter((group) => !group.title).flatMap(({ items }) => items);
  const groups = nav.filter((group) => group.title);
  const all = nav.flatMap(({ items }) => items);
  const at = all.findIndex((one) => one.path === path);
  const inside = nav.find(({ items }) => items.includes(all[at]));
  const where = [inside?.title, all[at]?.title ?? title].filter(Boolean).join('/');
  const beside = (one, said, icon, slot) => (one ? `<paper-item role="link" href="${to(one.path)}" class="${slot === 'item-icon' ? 'previous' : 'next'}"><iron-icon icon="${icon}" slot="${slot}" aria-hidden="true"></iron-icon><paper-item-body two-line><div secondary>${said}</div><div>${escape(one.title)}</div></paper-item-body></paper-item>` : '<span></span>');
  const entries = index.flatMap((one) => [`<paper-item role="link" href="#${one.id}">${escape(one.title)}</paper-item>`, ...one.children.map((child) => `<paper-item role="link" href="#${child.id}" class="child">${escape(child.title)}</paper-item>`)]);
  const toc = entries.length ? '\n<paper-icon-button slot="actions" class="toc" id="indice" icon="toc" aria-label="En esta página"></paper-icon-button>' : '';

  const content = `<body>
<a class="skip" href="#contenido">Ir al contenido</a>
<app-drawer-layout responsive-width="960px">
<app-drawer slot="drawer">
<nav aria-label="Páginas">
<paper-app-bar class="brand" vibrant role="none"><a href="${to(`${OUT}/index.html`)}"><img src="${to(`${OUT}/site/logo.webp`)}" alt="" width="43" height="40" />Paper Library</a></paper-app-bar>
<div class="pages">
<p class="version">Versión <a href="${to(`${OUT}/changes.html`)}">${escape(library.version)}</a></p>
<div class="group">
${loose.map(item).join('\n')}
</div>
${groups.map((group, i) => `<div class="group" role="group" aria-labelledby="grupo-${i + 1}">\n<p id="grupo-${i + 1}">${escape(group.title)}</p>\n${group.items.map(item).join('\n')}\n</div>`).join('\n')}
</div>
</nav>
</app-drawer>
<app-header-layout>
<app-header slot="header" role="banner" fixed>
<xenon-burst class="top">
<paper-app-bar vibrant aria-label="Documentación">
<paper-icon-button slot="leading" class="menu" icon="menu" aria-label="Menú" drawer-toggle></paper-icon-button>
<div class="where">${escape(where)}</div>
<paper-icon-button slot="actions" class="look" icon="search" aria-label="Buscar en la documentación" burst-to="1"></paper-icon-button>
<paper-icon-button slot="actions" class="theme" icon="invert-colors" aria-label="Poner el tema oscuro"></paper-icon-button>${toc}
</paper-app-bar>
<paper-search class="find" placeholder="Buscar en la documentación" aria-label="Buscar en la documentación" no-filter fullscreen-below="0" burst-focus inert data-index="${to(`${OUT}/search.json`)}" data-root="${to(OUT) || '.'}">\n<paper-icon-button slot="prefix" icon="arrow-back" aria-label="Cerrar el buscador" burst-to="0"></paper-icon-button>\n<div slot="empty">Nada con ese nombre</div>\n</paper-search>
</xenon-burst>
</app-header>
<div class="page">
<main id="contenido" tabindex="-1">
${body}
<nav class="around" aria-label="Anterior y siguiente">
${at < 0 ? '' : `${beside(all[at - 1], 'Anterior', 'chevron-left', 'item-icon')}\n${beside(all[at + 1], 'Siguiente', 'chevron-right', 'item-action')}`}
</nav>
</main>
${entries.length ? `<nav class="index" aria-label="En esta página">\n<p>En esta página</p>\n${entries.join('\n')}\n</nav>` : ''}
</div>
</app-header-layout>
</app-drawer-layout>
${entries.length ? `<paper-menu for="indice" aria-label="En esta página">\n${index.map((one) => `<paper-item href="#${one.id}">${escape(one.title)}</paper-item>`).join('\n')}\n</paper-menu>\n` : ''}<paper-snackbar id="aviso"></paper-snackbar>
</body>`;
  const extra = `<link rel="stylesheet" href="${to(`${OUT}/site/site.css`)}" />\n<script type="module" src="${to(`${OUT}/site/site.js`)}"></script>`;
  return `<!doctype html>\n<html lang="es">\n${head({ path, title: title === 'Paper' ? title : `${title} · Paper`, description, html: content, extra }, library)}\n${content}\n</html>\n`;
}

/** El dibujo de una anatomía: el componente de verdad sobre papel de 8 px, y sus números. */
export function anatomyPage({ path, title, markup, setup, pins, scale }, { library }) {
  const to = (one) => posix.relative(posix.dirname(path), one);
  const content = `<body>
<div class="sheet"${scale ? ` style="--scale: ${scale}"` : ''}>
<div class="subject" inert>
${markup}
</div>
<p class="key">Cada cuadro mide 8 px</p>
</div>
<script type="application/json" id="pins">${JSON.stringify(pins).replaceAll('<', '\\u003c')}</script>
${setup ? `<script>\nwindow.prepare = async () => {\n${setup}\n};\n</script>\n` : ''}<script type="module" src="${to(`${OUT}/site/anatomy.js`)}"></script>
</body>`;
  const extra = `<link rel="stylesheet" href="${to(`${OUT}/site/anatomy.css`)}" />`;
  return `<!doctype html>\n<html lang="es">\n${head({ path, title, html: content, extra }, library)}\n${content}\n</html>\n`;
}
