# Paper-Project
Investigación y desarrollo completos de Paper. **Repositorio privado: contiene
referencias a material confidencial. No debe hacerse público ni copiarse al
repositorio `Paper`.**

Los elementos listos para instalar están en `Paper`, que se genera desde aquí:

```bash
python3 scripts/export_paper.py ../Paper
```

Web Components sobre [Lit](https://lit.dev), que recuperan los elementos de
Polymer. Cada elemento conserva el prefijo de su familia.

## Elementos

| Familia | Elemento | Usa |
|---|---|---|
| `iron-` | [`iron-image`](elements/iron-image/iron-image.ts) | — |
| `paper-` | [`paper-ripple`](elements/paper-ripple/paper-ripple.ts) | — |
| `paper-` | [`paper-button`](elements/paper-button/paper-button.ts) | `paper-ripple` |
| `paper-` | [`paper-card`](elements/paper-card/paper-card.ts) | `iron-image` |
| `neon-` | todavía ninguno | |
| `gold-` | todavía ninguno (solo el servicio de `src/`) | |

## Uso

```bash
npm install
```

Compilar los elementos y abrir un servidor local en el puerto 8765:

```bash
npm run demo:elements
```

Cada elemento tiene su demostración y sus pruebas de navegador:

- `http://localhost:8765/elements/<elemento>/demo/index.html`
- `http://localhost:8765/elements/<elemento>/test/index.html`

Las pruebas de `paper-button` necesitan que la página tenga el foco: haga clic
en ella y recárguela si falla alguna de foco.

## Estructura

| Carpeta | Contenido |
|---|---|
| `elements/` | Componentes, estilos compartidos y utilidades de prueba |
| `src/`, `tests/`, `tools/` | Servicio de validación de tarjetas (`gold-`). Pruebas: `npm test` |
| `docs/01`–`04` | Auditorías y decisiones |
| `docs/05`–`08` | Validación de tarjetas y evaluación de datos. Los datos son borradores **no aprobados para producción** |
| `docs/09` | Correcciones propuestas a los documentos 07 y 08, **sin aprobar ni aplicar** |
| `docs/10` | Hallazgos de ingeniería inversa de los elementos |
| `docs/datos/` | Datos y casos, con su historial |
| `scripts/` | Exportación del repositorio `Paper` |

El proyecto se llamaba Polymorph cuando se escribieron los documentos. Los
paquetes originales de Polymer usados como referencia no se versionan.

## Licencia

Ver [NOTICE.md](NOTICE.md). El resto del proyecto no declara licencia todavía.
