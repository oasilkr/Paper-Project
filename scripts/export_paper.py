#!/usr/bin/env python3
"""Genera el repositorio público de elementos `Paper` desde esta carpeta.

Uso: python3 scripts/export_paper.py <carpeta destino>

Solo copia `elements/` y el aviso de licencia, agrupando por familia. Se
detiene si en el resultado aparece alguna referencia a material confidencial.
"""
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ELEMENTS = ROOT / "elements"
FAMILIES = ("iron", "paper", "neon", "gold")
FORBIDDEN = re.compile(r"confidencial|confidential|proprietary|IIN Range|Global Payment Network", re.I)

SERVER = """// Servidor local sin dependencias para las demostraciones y las pruebas.
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const port = Number(process.env.PORT ?? 8765);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml' };

createServer((request, response) => {
  let path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  if (path.endsWith('/')) path += 'index.html';
  const file = normalize(join(root, path));
  const inside = file.startsWith(root.endsWith(sep) ? root : root + sep);
  if (!inside || !statSync(file, { throwIfNoEntry: false })?.isFile()) {
    response.writeHead(404).end('No encontrado');
    return;
  }
  response.writeHead(200, { 'content-type': `${types[extname(file)] ?? 'application/octet-stream'}; charset=utf-8` });
  createReadStream(file).pipe(response);
}).listen(port, '127.0.0.1', () => console.log(`Paper en http://localhost:${port}/`));
"""

TSCONFIG = {
    "compilerOptions": {
        "target": "ES2022", "module": "ES2022", "moduleResolution": "bundler",
        "lib": ["ES2022", "DOM", "DOM.Iterable"], "types": [], "strict": True,
        "noImplicitReturns": True, "noImplicitOverride": True, "noUnusedLocals": True,
        "noUnusedParameters": True, "noFallthroughCasesInSwitch": True,
        "exactOptionalPropertyTypes": True, "declaration": True, "rootDir": "src",
        "outDir": "dist", "skipLibCheck": True,
    },
    "include": ["src/**/*.ts"],
}


def elements():
    """Pares (familia, carpeta), incluidos los estilos compartidos."""
    for folder in sorted(ELEMENTS.iterdir()):
        family = folder.name.split("-")[0]
        if folder.is_dir() and family in FAMILIES:
            yield family, folder.name


def modules(name):
    """Archivos TypeScript públicos de una carpeta de `elements/`."""
    return sorted(file.stem for file in (ELEMENTS / name).glob("*.ts"))


def rewrite(text, family, relative):
    """Adapta rutas al árbol `src/<familia>/<elemento>/`."""
    for other_family, name in elements():
        if other_family != family:
            text = text.replace(f"'../{name}/", f"'../../{other_family}/{name}/")
        text = text.replace(f"/dist/elements/{name}/", f"/dist/{other_family}/{name}/")
        text = text.replace(f"/elements/{name}/", f"/src/{other_family}/{name}/")
    text = text.replace("/elements/demo-assets/", "/demo-assets/")
    if relative.parts and relative.parts[0] == "test":
        text = text.replace("'../../test-support/", "'../../../test-support/")
    return text


def package_json(names):
    entry = lambda path: {"types": f"./dist/{path}.d.ts", "default": f"./dist/{path}.js"}
    exports = {".": entry("index")}
    for family in sorted({family for family, _ in names}):
        exports[f"./{family}"] = entry(f"{family}/index")
    for family, name in names:
        for module in modules(name):
            exports[f"./{module}.js"] = entry(f"{family}/{name}/{module}")
    return {
        "name": "@oasilkr/paper", "version": "0.1.0", "private": True,
        "description": "Paper: Web Components sobre Lit, agrupados por familia.",
        "type": "module", "main": "./dist/index.js", "types": "./dist/index.d.ts",
        "exports": exports,
        "files": ["dist", "NOTICE.md", "!dist/**/test", "!dist/test-support"],
        "scripts": {
            "build": "tsc -p tsconfig.json",
            "prepare": "npm run build",
            "start": "npm run build && node scripts/serve.mjs",
        },
        "dependencies": {"lit": "^3.3.3"},
        "devDependencies": {"typescript": "5.9.3"},
        "engines": {"node": ">=18"},
    }


def readme(names):
    rows = []
    for family, name in names:
        if name.endswith("-styles"):
            continue
        rows.append(f"| `{family}-` | [`{name}`](src/{family}/{name}/{name}.ts) | `@oasilkr/paper/{name}.js` |")
    return """# Paper
Paper Library - Paper Project

Web Components sobre [Lit](https://lit.dev), agrupados por familia.

## Elementos

| Familia | Elemento | Importación |
|---|---|---|
""" + "\n".join(rows) + """

También se puede importar una familia entera (`@oasilkr/paper/iron`,
`@oasilkr/paper/paper`) o todo (`@oasilkr/paper`).

## Instalar en otro equipo

Necesita Node 18 o posterior, git y acceso a este repositorio, que es privado.

### Directamente en su proyecto

Con una clave SSH registrada en GitHub:

```bash
npm install --allow-git=all git+ssh://git@github.com/oasilkr/Paper.git
```

`--allow-git=all` es necesario en npm 12, que bloquea por defecto las
dependencias de git. La instalación compila los elementos.

### Clonando el repositorio

```bash
git clone https://github.com/oasilkr/Paper.git
```

```bash
cd Paper
```

```bash
npm install
```

`npm install` también compila los elementos.

## Usarlo en un proyecto propio

Con la instalación directa ya está disponible. Si clonó el repositorio, cree
el paquete con `npm pack` dentro de `Paper` e instale el archivo `.tgz`
resultante desde su proyecto.

```js
import '@oasilkr/paper/paper-button.js';
```

```html
<paper-button raised>Aceptar</paper-button>
```

Como cualquier paquete que importa `lit` por su nombre, necesita un
empaquetador (Vite, esbuild, etc.) o un mapa de importación.

## Demostraciones y pruebas

```bash
npm start
```

Abra `http://localhost:8765/`. Las pruebas se ejecutan en el navegador; las de
`paper-button` necesitan que la página tenga el foco.

## Estructura

| Carpeta | Contenido |
|---|---|
| `src/iron/` | Familia `iron-` |
| `src/paper/` | Familia `paper-` y sus estilos compartidos |
| `src/test-support/` | Utilidades de las pruebas |
| `demo-assets/` | Ilustraciones de las demostraciones |

## Licencia

Ver [NOTICE.md](NOTICE.md). El resto del proyecto no declara licencia todavía.
"""


def main(destination):
    out = Path(destination).resolve()
    if out == ROOT or ROOT in out.parents:
        sys.exit("El destino debe estar fuera de este proyecto.")
    for generated in ("src", "demo-assets", "scripts", "dist"):
        shutil.rmtree(out / generated, ignore_errors=True)
    names = list(elements())
    for family, name in names:
        source = ELEMENTS / name
        for file in sorted(source.rglob("*")):
            relative = file.relative_to(source)
            if not file.is_file() or any(part.startswith(".") for part in relative.parts):
                continue
            target = out / "src" / family / name / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(rewrite(file.read_text("utf-8"), family, relative), "utf-8")
    (out / "src/test-support").mkdir(parents=True, exist_ok=True)
    shutil.copy(ELEMENTS / "test-support/harness.ts", out / "src/test-support/harness.ts")
    shutil.copytree(ELEMENTS / "demo-assets", out / "demo-assets", ignore=shutil.ignore_patterns(".*"))

    families = sorted({family for family, _ in names})
    for family in families:
        lines = [f"export * from './{name}/{module}.js';"
                 for f, name in names if f == family for module in modules(name)]
        (out / "src" / family / "index.ts").write_text("\n".join(lines) + "\n", "utf-8")
    (out / "src/index.ts").write_text("".join(f"export * from './{f}/index.js';\n" for f in families), "utf-8")

    links = "\n".join(
        f'      <li>{name}: <a href="/src/{family}/{name}/demo/index.html">demostración</a> · '
        f'<a href="/src/{family}/{name}/test/index.html">pruebas</a></li>'
        for family, name in names if not name.endswith("-styles"))
    (out / "index.html").write_text(
        '<!doctype html>\n<html lang="es">\n  <head>\n    <meta charset="utf-8" />\n    <title>Paper</title>\n'
        '    <link rel="icon" href="data:," />\n  </head>\n  <body>\n    <h1>Paper</h1>\n    <ul>\n'
        f"{links}\n    </ul>\n  </body>\n</html>\n", "utf-8")
    (out / "scripts").mkdir(exist_ok=True)
    (out / "scripts/serve.mjs").write_text(SERVER, "utf-8")
    (out / "tsconfig.json").write_text(json.dumps(TSCONFIG, indent=2) + "\n", "utf-8")
    (out / "package.json").write_text(json.dumps(package_json(names), indent=2, ensure_ascii=False) + "\n", "utf-8")
    (out / "README.md").write_text(readme(names), "utf-8")
    shutil.copy(ROOT / "NOTICE.md", out / "NOTICE.md")
    (out / ".gitignore").write_text("node_modules/\ndist/\n.DS_Store\n.idea/\n", "utf-8")

    bad = [str(f.relative_to(out)) for f in out.rglob("*")
           if f.is_file() and not {".git", "node_modules"} & set(f.relative_to(out).parts)
           and FORBIDDEN.search(f.read_text("utf-8", errors="ignore"))]
    if bad:
        sys.exit(f"Referencias confidenciales en la salida: {bad}")
    print(f"Exportados: {', '.join(name for _, name in names)}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
