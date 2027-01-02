#!/usr/bin/env python3
"""Genera el repositorio público de elementos `Paper` desde esta carpeta.

Uso: python3 scripts/export_paper.py <carpeta destino>

Solo copia `elements/` y el aviso de licencia, agrupando cada familia en una
colección `<familia>-elements/`. Se
detiene si en el resultado aparece alguna referencia a material confidencial.
"""
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ELEMENTS = ROOT / "elements"
# Prefijo de los paquetes (organización de GitHub) y repositorio del código.
NPM_SCOPE = "peipers"
GITHUB_REPO = "peipers/Paper"
# Única fuente de la versión de `Paper` y de todos sus paquetes.
VERSION = (ELEMENTS / "VERSION").read_text("utf-8").strip()
if not re.fullmatch(r"\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?", VERSION):
    sys.exit(f"elements/VERSION no es una versión válida: {VERSION!r}")
FAMILIES = ("paper", "iron", "neon", "xenon", "app", "gold", "font")
# Colecciones: descripción y color del borde de su tarjeta.
COLLECTIONS = {
    "paper": ("Elementos de interfaz Material Design", "#80cbc4"),
    "iron": ("Elementos básicos", "#aed581"),
    "neon": ("Animaciones y efectos", "#f48fb1"),
    "xenon": ("Transiciones entre vistas y piezas", "#b39ddb"),
    "app": ("Piezas para aplicaciones", "#90caf9"),
    "gold": ("Formularios de comercio electrónico", "#ffd54f"),
    "font": ("Tipos de letra", "#bcaaa4"),
}
DESCRIPTIONS = {
    "paper-badge": "Insignia circular sobre otro elemento",
    "paper-button": "Botón plano o elevado, con efecto de onda",
    "paper-card": "Tarjeta con sombra, título e imagen",
    "paper-bottom-sheet": "Hoja que sube desde abajo con opciones o un formulario corto",
    "paper-date-picker": "Calendario y selectores de fecha y de intervalo",
    "paper-dialog": "Cuadro de diálogo con animaciones",
    "paper-dialog-behavior": "Base y estilos de los diálogos, compartidos",
    "paper-dialog-scrollable": "Zona con desplazamiento dentro de un diálogo",
    "paper-divider": "Línea que separa, horizontal o vertical, con sangría",
    "paper-expansion-panel": "Panel que se abre y se cierra, y acordeón",
    "paper-checkbox": "Casilla de verificación con onda",
    "paper-icon-button": "Botón redondo con icono, y su versión ligera",
    "paper-item": "Filas de lista, con icono, casilla y varias líneas",
    "paper-listbox": "Lista con selección, teclado y elección obligatoria",
    "paper-input": "Campo y área de texto con etiqueta flotante y validación",
    "paper-progress": "Barra de progreso, determinada o indeterminada",
    "paper-radio-button": "Botón de opción con onda",
    "paper-radio-group": "Grupo de botones de opción: uno elegido como mucho",
    "paper-ripple": "Onda que nace en el punto de contacto",
    "paper-slider": "Deslizadores de un valor o de un tramo, con marcas, globo y campo editable",
    "paper-spinner": "Indicadores de espera de varias formas, de cuatro colores o de uno",
    "paper-swatch-picker": "Selector de color con cuadrícula, lista, rueda y paletas propias",
    "paper-stepper": "Pasos numerados, horizontales o verticales, con validación por paso",
    "paper-styles": "Sombras de elevación y tipografías compartidas",
    "paper-tabs": "Pestañas con barra de selección, desplazables y enlazables con páginas",
    "paper-autocomplete": "Campo de texto que sugiere opciones al escribir, con filtro, grupos y elección obligatoria",
    "paper-timepicker": "Campo de hora con lista o columnas de horas y minutos, límites e intervalo",
    "paper-country-picker": "Selector de país, con bandera y prefijo telefónico, que se busca escribiendo en el campo",
    "paper-chip": "Pastilla para estados, etiquetas y filtros: color por su texto, icono y botón para quitarla",
    "paper-paginator": "Controles de paginación: filas por página, qué filas se ven y botones, ligados a iron-paginate",
    "paper-page-indicator": "Puntos que dicen en qué página se está y llevan a otra, también con la rueda",
    "paper-table": "Tabla de datos o escrita a mano: formatos, orden, selección, filas que se abren, totales y columnas fijas",
    "paper-card-stack": "Tarjetas apiladas: se ve la de arriba y el borde de la siguiente; pasan con la rueda o los puntos",
    "paper-toolbar": "Barra de herramientas con título y acciones, en una, dos o tres alturas",
    "paper-navigation-item": "Destino de navegación con icono, rótulo, insignia y marca de activo, para barras, rieles y cajones",
    "paper-navigation-bar": "Barra de destinos de abajo (3 a 5), con insignias, volver arriba y ocultarse al desplazar",
    "paper-navigation-rail": "Columna de destinos replegada o expandida, con menú, botón de acción y modo modal",
    "paper-navigation-drawer": "Lista de destinos con titular, secciones y separadores, para un app-drawer",
    "paper-side-sheet": "Hoja lateral estándar o modal, con titular, volver, cerrar, acciones y paso a modal en ventanas estrechas",
    "paper-carousel": "Carrusel de varios a la vez, héroe, héroe centrado, sin contener o a pantalla completa",
    "paper-app-bar": "Barra de acciones acoplada o flotante, normal o vibrante, con botón de acción y menú de desbordamiento",
    "paper-search": "Barra de búsqueda con sugerencias, capa y pantalla completa en ventanas estrechas, sobre paper-autocomplete",
    "paper-avatar": "Foto, iniciales con color por nombre o icono, redondo o cuadrado, para filas y tarjetas",
    "paper-segmented-button": "Grupo de opciones pegadas, de una o varias, con marca y teclado",
    "paper-segment": "Cada opción de un paper-segmented-button, con icono y marca de elegida",
    "paper-snackbar": "Aviso breve abajo con acción y cierre; si hay varios, salen de uno en uno",
    "paper-menu": "Menú emergente desde un botón o con el botón derecho, con submenús y teclado",
    "paper-tree": "Árbol de nodos que se despliegan, con selección y teclado",
    "paper-tree-node": "Nodo de un paper-tree: rótulo, icono, hijos y carga al desplegar",
    "paper-color-picker": "Selector de color con área de saturación y brillo o rueda con canales, transparencia y campo hexadecimal",
    "paper-tooltip": "Rótulo que acompaña a un elemento al pasar el puntero o darle el foco",
    "iron-image": "Imagen con carga controlada y fundido",
    "iron-range-behavior": "Valor entre un mínimo y un máximo, compartido",
    "app-localize-behavior": "Textos en varios idiomas, compartido",
    "iron-collapse": "Bloque que se pliega y despliega",
    "iron-scroll-target-behavior": "Reacción al desplazamiento de otro elemento, compartida",
    "iron-validatable-behavior": "Validación y validadores por nombre, compartida",
    "iron-validator-behavior": "Elemento que sirve de validador, compartido",
    "iron-resizable-behavior": "Aviso de cambio de tamaño entre elementos, compartido",
    "iron-swipeable-container": "Hijos que se descartan arrastrándolos a un lado",
    "iron-icon": "Icono de un conjunto registrado o de un archivo",
    "iron-icons": "960 iconos Material en 11 conjuntos",
    "iron-iconset-svg": "Conjunto de iconos definido en SVG",
    "iron-meta": "Registro de datos compartido por la página",
    "iron-autogrow-textarea": "Área de texto que crece con su contenido",
    "iron-selector": "Selección sobre cualquier lista de hijos",
    "iron-behaviors": "Lo compartido: botón, campo de formulario, encaje entre piezas, enlaces por id, plantillas, idioma, listas, peticiones guardadas y paso con la rueda",
    "iron-menu-behavior": "Manejo de listas con teclado, compartido",
    "iron-input": "Input con valor enlazado, filtro de caracteres y validación",
    "iron-a11y-announcer": "Región compartida de anuncios para lectores de pantalla",
    "paper-toast": "Aviso breve en la parte inferior",
    "paper-toggle-button": "Interruptor de encendido y apagado, que también se arrastra",
    "iron-fit-behavior": "Ajuste y colocación de un elemento dentro de otro, compartido",
    "iron-overlay-behavior": "Superposiciones: apertura, cierre, fondo y foco, compartido",
    "neon-animation": "Animaciones sobre Web Animations y páginas animadas",
    "xenon-animation": "Transiciones: revelar, estallar, armar, transformar, abanico, enviar, cascada, ensanchar, fundir y asentar",
    "iron-dropdown": "Contenido que se despliega junto a otro elemento",
    "paper-menu-button": "Botón que despliega un menú",
    "paper-dropdown-menu": "Menú desplegable parecido a un select: normal, ligero y de selección múltiple",
    "paper-behaviors": "Onda, foco, botón y marcado, compartidos",
    "paper-fab": "Botón flotante redondo, normal o pequeño",
    "iron-pages": "Una sola página visible de varias, elegida por nombre o posición",
    "iron-list": "Lista virtual: miles de filas creando solo las que se ven",
    "iron-form": "Formulario que reúne, valida y envía los valores de sus piezas",
    "iron-label": "Etiqueta que nombra y activa al elemento que acompaña",
    "iron-a11y-keys": "Atajos de teclado declarados con atributos",
    "iron-a11y-keys-behavior": "Atajos de teclado, compartido",
    "iron-media-query": "Sigue una consulta de medios y avisa cuando cambia",
    "iron-scroll-threshold": "Avisa al acercarse al principio o al final de un desplazamiento",
    "iron-iconset": "Conjunto de iconos sacado de una sola imagen",
    "iron-flex-layout": "Clases y estilos de flexbox para colocar elementos",
    "iron-ajax": "Peticiones HTTP declaradas con atributos",
    "iron-filter": "Filtra datos o filas con búsqueda de texto y condiciones combinables",
    "iron-filter-query": "Motor de filtros de iron-filter, sin dependencias: sirve en cualquier proyecto",
    "iron-sort": "Ordena datos o filas por varios criterios, con prioridades y orden natural",
    "iron-paginate": "Pagina datos locales o remotos: páginas, cursores y cargar más, con botones sin script",
    "iron-paginator": "Motor de paginación sin dependencias: páginas, cursores, carga progresiva y fuentes remotas",
    "iron-group": "Agrupa datos por claves, rangos o fechas y calcula estadísticas de cada grupo",
    "iron-group-by": "Motor de iron-group: agrupa colecciones por claves, rangos y fechas, en cualquier proyecto",
    "iron-aggregate": "Cálculos estadísticos sobre colecciones, sin dependencias: sirve en cualquier proyecto",
    "iron-cache": "Caché compartida para iron-ajax, iron-paginate y tu código: caducidad, renovación en segundo plano y almacenamiento persistente",
    "iron-cache-core": "Motor de caché sin dependencias: LRU, LFU, FIFO y SIEVE, caducidad, stale-while-revalidate y cargas compartidas",
    "iron-cache-adapters": "Almacenamientos para iron-cache-core: Web Storage, IndexedDB y Map, con códec JSON seguro",
    "iron-sort-compare": "Motor de orden de iron-sort, sin dependencias: sirve en cualquier proyecto",
    "iron-localstorage": "Un valor guardado en el almacenamiento del navegador",
    "iron-location": "La dirección de la página y sus parámetros, en las dos direcciones",
    "app-layout": "Cajón, cabecera que se encoge, barras, cajas con fondo y rejilla",
    "app-route": "Rutas: reparte la dirección de la página entre las piezas",
    "app-storage": "Datos guardados en el navegador y copia para trabajar sin conexión",
    "app-media": "Cámara y micrófono: dispositivos, vídeo, ondas, grabación y fotos",
    "font-roboto": "La letra Roboto desde Google Fonts",
    "font-roboto-local": "La letra Roboto incluida, sin conexión",
}
# Archivos que se copian tal cual, sin tratarlos como texto.
BINARY = {".ttf", ".otf", ".woff", ".woff2", ".png", ".jpg", ".jpeg", ".gif", ".webp"}
FORBIDDEN = re.compile(r"confidencial|confidential|proprietary|IIN Range|Global Payment Network", re.I)
# Los archivos que una demo pide con una ruta relativa: datos, imágenes…
ASSET = re.compile(r"""["'](\.\.?/[^"'\s]+\.[a-z0-9]+)["']""")

SERVER = """// Servidor local sin dependencias para las demostraciones y las pruebas.
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const port = Number(process.env.PORT ?? 8765);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
};

createServer((request, response) => {
  let path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  if (path.endsWith('/')) path += 'index.html';
  const file = normalize(join(root, path));
  const inside = file.startsWith(root.endsWith(sep) ? root : root + sep);
  if (!inside || !statSync(file, { throwIfNoEntry: false })?.isFile()) {
    response.writeHead(404).end('No encontrado');
    return;
  }
  response.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(response);
}).listen(port, '127.0.0.1', () => console.log(`Paper en http://localhost:${port}/`));
"""

ASSETS = """// Copia a `dist/` lo que no es TypeScript y los módulos cargan al ejecutarse
// (las carpetas `fonts/`). Se llama tras compilar.
import { cpSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const folders = (path) => readdirSync(path, { withFileTypes: true }).filter((entry) => entry.isDirectory());
for (const collection of folders(root).filter((entry) => entry.name.endsWith('-elements'))) {
  for (const element of folders(join(root, collection.name))) {
    for (const asset of ['fonts']) {
      const source = join(root, collection.name, element.name, asset);
      if (!existsSync(source)) continue;
      const target = join(root, 'dist', collection.name, element.name, asset);
      rmSync(target, { recursive: true, force: true });
      cpSync(source, target, { recursive: true });
    }
  }
}
"""

TSCONFIG = {
    "compilerOptions": {
        "target": "ES2022", "module": "ES2022", "moduleResolution": "bundler",
        "lib": ["ES2022", "DOM", "DOM.Iterable"], "types": [], "strict": True,
        "noImplicitReturns": True, "noImplicitOverride": True, "noUnusedLocals": True,
        "noUnusedParameters": True, "noFallthroughCasesInSwitch": True,
        "noUncheckedIndexedAccess": True,
        "exactOptionalPropertyTypes": True, "declaration": True, "rootDir": ".",
        "outDir": "dist", "skipLibCheck": True,
    },
    "include": ["index.ts", "*-elements/**/*.ts", "test-support/**/*.ts"],
}


def elements():
    """Pares (familia, carpeta), incluidos los estilos compartidos."""
    for folder in sorted(ELEMENTS.iterdir()):
        family = folder.name.split("-")[0]
        if folder.is_dir() and family in FAMILIES:
            yield family, folder.name


PACKAGES = r"""// Genera un paquete npm por elemento, como en Polymer, a partir de `dist/`.
//   node scripts/packages.mjs            crea packages/<nombre>/ y sus .tgz
//   node scripts/packages.mjs --publish  además los publica, dependencias primero;
//                                        si se corta, al repetirlo sigue donde quedó
import { execFileSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
const out = join(root, 'packages');
const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const scope = '@__SCOPE__';
const repository = '__REPO__';
// GitHub solo enlaza un paquete con un repositorio de su mismo propietario.
const linked = repository.toLowerCase().startsWith(`${scope.slice(1)}/`);
const publish = process.argv.includes('--publish');
// Solo GitHub Packages: evita publicarlos por error en el registro público.
const registry = 'https://npm.pkg.github.com';
const npm = (args, cwd, stdio = 'pipe') =>
  execFileSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', args, { cwd, stdio, shell: process.platform === 'win32' });

const folders = (path) => readdirSync(path, { withFileTypes: true }).filter((entry) => entry.isDirectory());
const elements = new Map();
for (const collection of folders(dist).filter((entry) => entry.name.endsWith('-elements'))) {
  for (const element of folders(join(dist, collection.name))) {
    elements.set(element.name, { collection: collection.name, path: join(dist, collection.name, element.name) });
  }
}
const owners = new Map([...elements].map(([name, element]) => [resolve(element.path), name]));

// Lo que dice `custom-elements.json` de cada paquete, con las rutas que tiene en él.
const described = join(dist, 'custom-elements.json');
const catalog = existsSync(described) ? JSON.parse(readFileSync(described, 'utf8')) : { modules: [] };
const located = (path) => [owners.get(dirname(resolve(root, path))), basename(path)];
const describe = (name) => {
  const modules = catalog.modules.filter(({ path }) => located(path)[0] === name);
  return JSON.parse(JSON.stringify({ ...catalog, modules }), (key, value) => {
    if (key === 'path') return basename(value);
    if (!value?.module) return value;
    const [owner, module] = located(value.module);
    return { ...value, ...(owner !== name && { package: `${scope}/${owner}` }), module };
  });
};

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'tarballs'), { recursive: true });

const requires = new Map();
for (const [name, element] of elements) {
  const target = join(out, name);
  mkdirSync(target);
  const files = readdirSync(element.path).filter((file) => /\.(js|d\.ts)$/.test(file));
  const internal = new Set();
  let usesLit = false;
  for (const file of files) {
    const text = readFileSync(join(element.path, file), 'utf8').replace(
      /((?:\bfrom|\bimport)\s*\(?\s*)(['"])(\.\.?\/[^'"]+)\2/g,
      (match, lead, quote, specifier) => {
        const imported = resolve(element.path, specifier);
        const owner = owners.get(dirname(imported));
        if (!owner) throw new Error(`${name}/${file}: no sé a qué paquete pertenece ${specifier}`);
        if (owner === name) return match;
        internal.add(owner);
        return `${lead}${quote}${scope}/${owner}/${basename(imported)}${quote}`;
      },
    );
    usesLit ||= /(?:\bfrom|\bimport)\s*['"]lit(\/[^'"]*)?['"]/.test(text);
    writeFileSync(join(target, file), text);
  }
  requires.set(name, [...internal].sort());
  // Lo que no es código y el módulo carga al ejecutarse (las letras).
  for (const folder of ['fonts']) {
    if (existsSync(join(element.path, folder))) cpSync(join(element.path, folder), join(target, folder), { recursive: true });
  }

  const scripts = files.filter((file) => file.endsWith('.js'));
  const main = scripts.includes(`${name}.js`) ? `${name}.js` : scripts[0];
  const dependencies = Object.fromEntries([
    ...[...internal].sort().map((dependency) => [`${scope}/${dependency}`, manifest.version]),
    ...(usesLit ? [['lit', manifest.dependencies.lit]] : []),
  ]);
  const types = main.replace(/\.js$/, '.d.ts');
  const about = describe(name);
  if (about.modules.length) writeFileSync(join(target, 'custom-elements.json'), `${JSON.stringify(about)}\n`);
  writeFileSync(join(target, 'package.json'), `${JSON.stringify({
    name: `${scope}/${name}`,
    version: manifest.version,
    description: usesLit ? `${name} sobre Lit (Paper).` : internal.size ? `${name}, sin dependencias externas (Paper).` : `${name}, sin dependencias (Paper).`,
    type: 'module',
    main: `./${main}`,
    types: `./${types}`,
    exports: {
      '.': { types: `./${types}`, default: `./${main}` },
      './*.js': { types: './*.d.ts', default: './*.js' },
      ...(about.modules.length && { './custom-elements.json': './custom-elements.json' }),
    },
    ...(about.modules.length && { customElements: 'custom-elements.json' }),
    dependencies,
    ...(linked && {
      repository: { type: 'git', url: `git+https://github.com/${repository}.git`, directory: `${element.collection}/${name}` },
    }),
    publishConfig: { registry },
  }, null, 2)}\n`);
  writeFileSync(join(target, 'README.md'), `# ${scope}/${name}\n\n\`\`\`js\nimport '${scope}/${name}';\n\`\`\`\n`);
  copyFileSync(join(root, 'NOTICE.md'), join(target, 'NOTICE.md'));
}

// Orden en el que cada paquete aparece después de aquellos que necesita.
const ordered = [];
const visit = (name) => {
  if (ordered.includes(name)) return;
  requires.get(name).forEach(visit);
  ordered.push(name);
};
[...requires.keys()].sort().forEach(visit);

for (const name of ordered) {
  npm(['pack', '--pack-destination', '../tarballs'], join(out, name));
  const needs = requires.get(name);
  console.log(`${scope}/${name}@${manifest.version}${needs.length ? ` (necesita ${needs.join(', ')})` : ''}`);
}

if (publish) {
  // Una versión publicada no se puede publicar otra vez.
  const published = (name) => {
    try {
      return npm(['view', `${scope}/${name}@${manifest.version}`, 'version', `--registry=${registry}`], root).toString().trim() !== '';
    } catch {
      return false;
    }
  };
  const missing = ordered.filter((name) => !published(name));
  for (const name of missing) npm(['publish'], join(out, name), 'inherit');
  console.log(`\n${missing.length} paquetes publicados; ${ordered.length - missing.length} ya lo estaban.`);
} else {
  console.log(`\n${ordered.length} paquetes en packages/. No se ha publicado nada.`);
}
"""


def modules(name):
    """Archivos TypeScript públicos de una carpeta de `elements/`."""
    return sorted(file.stem for file in (ELEMENTS / name).glob("*.ts"))


def rewrite(text, family, relative):
    """Adapta rutas al árbol `<familia>-elements/<elemento>/`."""
    for other_family, name in elements():
        if other_family != family:
            for quote in "'\"":  # los módulos, con comillas simples; los atributos de las demos, con dobles
                # Las pruebas y las demos están un nivel más abajo.
                text = text.replace(f"{quote}../../{name}/", f"{quote}../../../{other_family}-elements/{name}/")
                text = text.replace(f"{quote}../{name}/", f"{quote}../../{other_family}-elements/{name}/")
        text = text.replace(f"/dist/elements/{name}/", f"/dist/{other_family}-elements/{name}/")
        text = text.replace(f"/elements/{name}/", f"/{other_family}-elements/{name}/")
    text = text.replace("/elements/demo-assets/", "/demo-assets/")
    if relative.parts and relative.parts[0] == "test":
        text = text.replace("'../../test-support/", "'../../../test-support/")
    return text


def lost_assets(source, target):
    """Lo que una demo encuentra aquí y no encontraría en la copia."""
    def found(page, path):
        # `{page}` lo completa el elemento: cuenta su carpeta.
        return (page.parent / (path.split("{")[0].rpartition("/")[0] if "{" in path else path)).exists()

    here, there = (ASSET.findall(page.read_text("utf-8")) for page in (source, target))
    return [path for old, path in zip(here, there, strict=True) if found(source, old) and not found(target, path)]


def collections(names):
    """Familias presentes, en orden, con sus carpetas."""
    return [(family, [name for f, name in names if f == family])
            for family in FAMILIES if any(f == family for f, _ in names)]


def catalog(names):
    """Todas las familias, incluidas las que aún no tienen elementos."""
    present = dict(collections(names))
    return [(family, present.get(family, [])) for family in FAMILIES]


def public(folders):
    """Carpetas que son elementos, no estilos ni comportamientos compartidos.

    Una familia que solo tiene comportamientos los muestra, para no parecer vacía.
    """
    shown = [name for name in folders if not name.endswith(("-styles", "-behavior", "-behaviors"))]
    return shown or [name for name in folders if not name.endswith("-styles")]


def browsable(folders):
    """Lo que se puede abrir en el índice: elementos y comportamientos con demo o pruebas."""
    return [name for name in folders if any((ELEMENTS / name / kind / "index.html").is_file() for kind in ("demo", "test"))]


def links(family, name):
    """Enlaces a la demo y a las pruebas, solo los que existen."""
    pages = (("demo", "demostración"), ("test", "pruebas"))
    return " · ".join(f'<a href="/{family}-elements/{name}/{kind}/index.html">{label}</a>'
                      for kind, label in pages if (ELEMENTS / name / kind / "index.html").is_file())


def counted(number):
    return f"{number} elemento" + ("" if number == 1 else "s")


def personalize(text):
    return text.replace("__SCOPE__", NPM_SCOPE).replace("__REPO__", GITHUB_REPO)


def package_json(names):
    entry = lambda path: {"types": f"./dist/{path}.d.ts", "default": f"./dist/{path}.js"}
    exports = {".": entry("index")}
    for family, _ in collections(names):
        exports[f"./{family}"] = entry(f"{family}-elements/index")
    for family, name in names:
        for module in modules(name):
            exports[f"./{module}.js"] = entry(f"{family}-elements/{name}/{module}")
    exports["./custom-elements.json"] = "./dist/custom-elements.json"
    return {
        "name": f"@{NPM_SCOPE}/paper", "version": VERSION, "private": True,
        "description": "Paper: Web Components sobre Lit, agrupados por colecciones.",
        "type": "module", "main": "./dist/index.js", "types": "./dist/index.d.ts",
        "exports": exports,
        # Lo que leen los editores para autocompletar.
        "customElements": "dist/custom-elements.json",
        "files": ["dist", "NOTICE.md", "!dist/**/test", "!dist/test-support", "!dist/documentation"],
        "scripts": {
            "build": "tsc -p tsconfig.json && node scripts/assets.mjs && node scripts/custom-elements.mjs",
            "prepare": "npm run build",
            "start": "npm run build && node scripts/serve.mjs",
            "docs": "npm run build && node scripts/documentation/build.mjs",
            "packages": "npm run build && node scripts/packages.mjs",
            "packages:publish": "npm run build && node scripts/packages.mjs --publish",
        },
        "dependencies": {"lit": "^3.3.3"},
        "devDependencies": {"typescript": "7.1.2"},
        "engines": {"node": ">=18"},
    }


def card_svg(family, number):
    """Tarjeta de una colección, para la portada de GitHub."""
    description, color = COLLECTIONS[family]
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="380" height="224" viewBox="0 0 380 224" font-family="-apple-system, Segoe UI, Roboto, sans-serif" text-anchor="middle">
  <title>{family}-elements: {counted(number)}</title>
  <rect x="2" y="2" width="376" height="220" rx="5" fill="#ffffff" stroke="{color}" stroke-width="2"/>
  <text x="190" y="46" font-size="22" font-weight="700" fill="#000000">{family}-elements</text>
  <text x="190" y="78" font-size="19" fill="#666666">{counted(number)}</text>
  <text x="190" y="118" font-size="15" fill="#666666">{description}</text>
  <line x1="26" y1="160" x2="354" y2="160" stroke="#e8e8e8"/>
  <text x="190" y="195" font-size="15" fill="#2b6ca3">Paper</text>
</svg>
"""


def requirements(name):
    """Otras carpetas de `elements/` que importan los módulos públicos de una."""
    found = set()
    for file in (ELEMENTS / name).glob("*.ts"):
        found.update(re.findall(r"""(?:\bfrom|\bimport)\s*\(?\s*['"]\.\./([a-z0-9-]+)/""", file.read_text("utf-8")))
    found.discard(name)
    return sorted(found)


def requirements_table(names):
    """Filas `| paquete | necesita |`, sacadas de los import: siempre al día."""
    rows = []
    for _, name in names:
        needs = ", ".join(f"`{one}`" for one in requirements(name)) or "—"
        rows.append(f"| `@__SCOPE__/{name}` | {needs} |")
    return "\n".join(rows)


def readme(names):
    groups = catalog(names)
    cells = [f"""<td><a href="{family}-elements"><img src="assets/collections/{family}-elements.svg" width="380" alt="{family}-elements: {counted(len(public(folders)))}"></a></td>"""
             for family, folders in groups]
    rows = "\n".join("<tr>\n" + "\n".join(cells[i:i + 2]) + "\n</tr>" for i in range(0, len(cells), 2))
    return f"""# Paper
Paper Library - Paper Project

Web Components sobre [Lit](https://lit.dev).

## {len(groups)} colecciones

<table>
{rows}
</table>

## Instalar en otro equipo

Necesita Node 18 o posterior, git y acceso a este repositorio, que es privado.

### Directamente en su proyecto

Con una clave SSH registrada en GitHub:

```bash
npm install --allow-git=all git+ssh://git@github.com/__REPO__.git
```

`--allow-git=all` es necesario en npm 12, que bloquea por defecto las
dependencias de git. La instalación compila los elementos.

### Un elemento suelto

Cada elemento es también un paquete de GitHub Packages, `@__SCOPE__/<elemento>`.
Para descargarlos hace falta un token de GitHub con el permiso `read:packages`
en su `~/.npmrc`:

```ini
@__SCOPE__:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=SU_TOKEN
```

```bash
npm install @__SCOPE__/paper-button
```

```js
import '@__SCOPE__/paper-button';
```

### Clonando el repositorio

```bash
git clone https://github.com/__REPO__.git
```

```bash
cd Paper
```

```bash
npm install
```

## Usarlo en un proyecto propio

```js
import '@__SCOPE__/paper/paper-button.js';
```

```html
<paper-button raised>Aceptar</paper-button>
```

También se puede importar una colección entera (`@__SCOPE__/paper/iron`,
`@__SCOPE__/paper/paper`) o todo (`@__SCOPE__/paper`). Como cualquier paquete que
importa `lit` por su nombre, necesita un empaquetador (Vite, esbuild, etc.) o
un mapa de importación.

Si clonó el repositorio en lugar de instalarlo directamente, cree el paquete
con `npm pack` y instale el archivo `.tgz` desde su proyecto.

## Ayuda en el editor

Al compilar se escribe `dist/custom-elements.json`, con los atributos, propiedades,
métodos, eventos, ranuras, partes y variables de cada elemento, en el formato
[Custom Elements Manifest](https://github.com/webcomponents/custom-elements-manifest).
`package.json` lo anuncia en `customElements`, que es donde lo buscan las
extensiones de autocompletar componentes web y herramientas como Storybook. VS Code
necesita una de esas extensiones: por sí solo no lo lee.

## Un paquete por elemento

Como en Polymer, cada elemento puede ser un paquete propio:

| Paquete | Necesita |
|---|---|
{requirements_table(names)}

## Licencia

Ver [NOTICE.md](NOTICE.md). El resto del proyecto no declara licencia todavía.
"""


def collection_readme(family, folders):
    header = f"""# {family}-elements

{COLLECTIONS[family][0]}. {counted(len(public(folders)))}.
"""
    footer = """
[← Todas las colecciones](../README.md)
"""
    if not folders:
        return header + "\nSin elementos todavía.\n" + footer
    rows = []
    for name in folders:
        source = ", ".join(f"[`{m}.ts`]({name}/{m}.ts)" for m in modules(name))
        imports = ", ".join(f"`@__SCOPE__/paper/{m}.js`" for m in modules(name))
        rows.append(f"| `{name}` | {DESCRIPTIONS.get(name, '')} | {source} | {imports} |")
    table = "\n| Carpeta | Para qué | Código | Importación |\n|---|---|---|---|\n" + "\n".join(rows) + "\n"
    return header + table + footer


IMPORT_MAP = {"imports": {
    "lit": "/node_modules/lit/index.js", "lit/": "/node_modules/lit/",
    "lit-html": "/node_modules/lit-html/lit-html.js", "lit-html/": "/node_modules/lit-html/",
    "lit-element/": "/node_modules/lit-element/",
    "@lit/reactive-element": "/node_modules/@lit/reactive-element/reactive-element.js",
    "@lit/reactive-element/": "/node_modules/@lit/reactive-element/",
}}


def index_html(names):
    """Catálogo local, construido con `paper-card`."""
    groups = catalog(names)
    cards = []
    for family, folders in groups:
        description, color = COLLECTIONS[family]
        shown = browsable(folders)
        items = "\n".join(f"            <li><span>{name}</span> {links(family, name)}</li>" for name in shown)
        items = items or "            <li>Sin elementos todavía</li>"
        cards.append(f"""        <paper-card style="--accent: {color}">
          <div class="card-content">
            <h3>{family}-elements</h3>
            <p class="count">{counted(len(shown))}</p>
            <p>{description}</p>
          </div>
          <ul class="card-actions">
{items}
          </ul>
        </paper-card>""")
    total = sum(len(browsable(folders)) for _, folders in groups)
    return f"""<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Paper</title>
    <link rel="icon" href="data:," />
    <script type="importmap">{json.dumps(IMPORT_MAP)}</script>
    <script type="module" src="/dist/font-elements/font-roboto-local/roboto.js"></script>
    <script type="module" src="/dist/paper-elements/paper-card/paper-card.js"></script>
    <style>
      body {{ margin: 0; font: 15px/1.6 Roboto, Noto, sans-serif; color: #666; background: linear-gradient(#f1f2f3, #fff 320px) fixed; }}
      main {{ display: flex; flex-wrap: wrap-reverse; align-items: flex-end; justify-content: center; gap: 40px; padding: 40px 16px; }}
      section {{ flex: 1 1 320px; max-width: 770px; }}
      h1 {{ margin: 0; font-size: 36px; color: #222; }}
      h2 {{ margin: 4px 0 16px; font-weight: 400; font-size: 23px; color: #222; }}
      .grid {{ display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 15px; }}
      paper-card {{ border: 1px solid var(--accent, #ddd); border-radius: 5px; text-align: center; }}
      h3 {{ margin: 8px 0 0; font-size: 21px; color: #000; }}
      p {{ margin: 6px 0; }}
      .count {{ font-size: 18px; }}
      ul {{ list-style: none; margin: 0; }}
      ul.card-actions {{ padding: 12px 16px; }}
      li span {{ color: #222; margin-right: 6px; }}
      a {{ color: #2b6ca3; text-decoration: none; }}
      aside {{ flex: 0 1 270px; }}
      aside paper-card {{ width: 100%; }}
      .logo {{ display: grid; place-items: center; height: 200px; background: #eceef0; }}
      .logo img {{ height: 160px; }}
    </style>
  </head>
  <body>
    <main>
      <section>
        <h1>Paper</h1>
        <h2>{len(groups)} colecciones</h2>
        <div class="grid">
""" + "\n".join(cards) + f"""
        </div>
      </section>
      <aside>
        <paper-card>
          <div class="logo"><img src="assets/paper-logo.webp" alt="" /></div>
          <div class="card-content">
            <h3>Paper</h3>
            <p>{counted(total)} sobre Lit</p>
          </div>
        </paper-card>
      </aside>
    </main>
  </body>
</html>
"""


def main(destination):
    out = Path(destination).resolve()
    if out == ROOT or ROOT in out.parents:
        sys.exit("El destino debe estar fuera de este proyecto.")
    generated = ["src", "assets", "demo-assets", "documentation", "test-support", "scripts", "dist", "packages"]
    for folder in generated + [f"{family}-elements" for family in FAMILIES]:
        shutil.rmtree(out / folder, ignore_errors=True)
    names = list(elements())
    for family, name in names:
        source = ELEMENTS / name
        for file in sorted(source.rglob("*")):
            relative = file.relative_to(source)
            if not file.is_file() or any(part.startswith(".") for part in relative.parts):
                continue
            target = out / f"{family}-elements" / name / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            if file.suffix.lower() in BINARY:
                shutil.copy(file, target)
            else:
                target.write_text(rewrite(file.read_text("utf-8"), family, relative), "utf-8")
    (out / "test-support").mkdir(parents=True, exist_ok=True)
    shutil.copy(ELEMENTS / "test-support/harness.ts", out / "test-support/harness.ts")
    shutil.copytree(ELEMENTS / "demo-assets", out / "demo-assets", ignore=shutil.ignore_patterns(".*"))
    (out / "assets/collections").mkdir(parents=True)
    shutil.copy(ROOT / "documentation/site/logo.webp", out / "assets/paper-logo.webp")

    groups = collections(names)
    for family, folders in catalog(names):
        root = out / f"{family}-elements"
        root.mkdir(exist_ok=True)
        if folders:
            # Las banderas pesan y las pide el selector cuando las va a enseñar.
            lines = [f"export * from './{name}/{module}.js';" for name in folders for module in modules(name) if module != "paper-country-picker-flags"]
            (root / "index.ts").write_text("\n".join(lines) + "\n", "utf-8")
        (root / "README.md").write_text(personalize(collection_readme(family, folders)), "utf-8")
        (out / f"assets/collections/{family}-elements.svg").write_text(card_svg(family, len(public(folders))), "utf-8")
    (out / "index.ts").write_text(
        "".join(f"export * from './{family}-elements/index.js';\n" for family, _ in groups), "utf-8")
    (out / "index.html").write_text(index_html(names), "utf-8")
    (out / "scripts").mkdir(exist_ok=True)
    (out / "scripts/serve.mjs").write_text(SERVER, "utf-8")
    (out / "scripts/packages.mjs").write_text(personalize(PACKAGES), "utf-8")
    (out / "scripts/assets.mjs").write_text(ASSETS, "utf-8")
    shutil.copy(ROOT / "scripts/custom-elements.mjs", out / "scripts/custom-elements.mjs")
    # La documentación, sin `project/` (habla del trabajo, no de los elementos), y su generador sin las pruebas.
    shutil.copytree(ROOT / "documentation", out / "documentation", ignore=lambda folder, names: [
        name for name in names if name.startswith(".") or (name == "project" and Path(folder) == ROOT / "documentation")])
    # Las imágenes de los ejemplos están aquí en la raíz, no en `elements/`.
    for page in (out / "documentation").rglob("*.md"):
        text = page.read_text("utf-8")
        if "/elements/demo-assets/" in text:
            page.write_text(text.replace("/elements/demo-assets/", "/demo-assets/"), "utf-8")
    shutil.copytree(ROOT / "scripts/documentation", out / "scripts/documentation", ignore=shutil.ignore_patterns(".*", "test"))
    (out / "tsconfig.json").write_text(json.dumps(TSCONFIG, indent=2) + "\n", "utf-8")
    (out / "package.json").write_text(json.dumps(package_json(names), indent=2, ensure_ascii=False) + "\n", "utf-8")
    (out / "README.md").write_text(personalize(readme(names)), "utf-8")
    shutil.copy(ROOT / "NOTICE.md", out / "NOTICE.md")
    (out / ".gitignore").write_text("node_modules/\ndist/\npackages/\n.DS_Store\n.idea/\n", "utf-8")

    bad = [str(f.relative_to(out)) for f in out.rglob("*")
           if f.is_file() and f.suffix.lower() not in BINARY and not {".git", "node_modules"} & set(f.relative_to(out).parts)
           and FORBIDDEN.search(f.read_text("utf-8", errors="ignore"))]
    if bad:
        sys.exit(f"Referencias confidenciales en la salida: {bad}")
    lost = {name: paths for family, name in names if (page := ELEMENTS / name / "demo/index.html").is_file()
            and (paths := lost_assets(page, out / f"{family}-elements" / name / "demo/index.html"))}
    if lost:
        sys.exit(f"Demos que no encontrarían sus archivos: {lost}")
    print(f"Exportados: {', '.join(name for _, name in names)}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
