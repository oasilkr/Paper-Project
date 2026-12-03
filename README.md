# Paper
Paper Library - Paper Project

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
| `gold-` | todavía ninguno | |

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
| `docs/` | Auditorías y decisiones. El proyecto se llamaba Polymorph cuando se escribieron |

Los scripts `build` y `test*` de `package.json` pertenecen a una parte del
proyecto que todavía no está publicada.

## Licencia

Ver [NOTICE.md](NOTICE.md). El resto del proyecto no declara licencia todavía.
