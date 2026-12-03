#!/usr/bin/env python3
"""Genera `elements/iron-icons/*-icons.ts` con los datos de `@polymer/iron-icons`.

Uso: python3 scripts/generate_icons.py

Lee el paquete instalado en `polymerElements/` y copia el marcado de cada
icono sin modificarlo. Solo admite formas SVG: se detiene ante cualquier otra
etiqueta o atributo.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "polymerElements/node_modules/@polymer/iron-icons"
TARGET = ROOT / "elements/iron-icons"
TAGS = {"g", "path", "circle"}
ATTRIBUTES = {"id", "d", "cx", "cy", "r", "opacity", "fill-opacity"}
BLOCK = re.compile(
    r'<iron-iconset-svg name="([a-z]+)" size="(\d+)">\s*<svg><defs>\n(.*?)\n</defs></svg>\s*</iron-iconset-svg>`', re.S)


def main():
    version = json.loads((SOURCE / "package.json").read_text("utf-8"))["version"]
    total = 0
    for file in sorted(SOURCE.glob("*-icons.js")):
        text = file.read_text("utf-8")
        blocks = BLOCK.findall(text)
        if len(blocks) != 1:
            sys.exit(f"{file.name}: se esperaba un conjunto y hay {len(blocks)}")
        name, size, body = blocks[0]
        tags = set(re.findall(r"<([a-zA-Z][\w-]*)", body))
        attributes = set(re.findall(r"\s([a-zA-Z_:][\w:.-]*)=", body))
        if tags - TAGS or attributes - ATTRIBUTES or any(c in body for c in ("`", "${", "\\")):
            sys.exit(f"{file.name}: contenido inesperado {tags - TAGS} {attributes - ATTRIBUTES}")
        year = re.search(r"Copyright \(c\) (\d{4})", text).group(1)
        count = len(re.findall(r'<g id="', body))
        total += count
        (TARGET / f"{file.stem}.ts").write_text(f"""/**
 * Conjunto de iconos `{name}`: {count} iconos.
 *
 * Datos copiados sin cambios de `@polymer/iron-icons` {version}.
 * Copyright (c) {year} The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 * Generado con `scripts/generate_icons.py`: no editar a mano.
 */
import {{ defineIconset }} from './define-iconset.js';

defineIconset(
  '{name}',
  `
{body}
`,
  {size},
);
""", "utf-8")
        print(f"{file.stem}.ts: {name}, {count} iconos")
    print(f"total: {total}")


if __name__ == "__main__":
    main()
