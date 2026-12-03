# Polymorph — Auditoría 01: tokens y sombras de Paper

Estado: **documento de trabajo**. Fuentes verificadas en el código de los repositorios `PolymerElements` clonados el 2026-10-12 (último commit relevante: `paper-styles` 2019-05-30, `paper-input` 2021-06-28, `paper-card`/`paper-button` 2021).

Todos los repositorios están **archivados** o sin mantenimiento activo. Es decir, lo que se documenta aquí es el estado histórico del código, no una API viva.

---

## 1. Hallazgos principales

1. **`--paper-elevation-Ndp` no existe** en los repositorios revisados. La lista del documento de requisitos incluye estos nombres, pero no se encuentran en el código. Las elevaciones históricas se llaman `--shadow-elevation-Ndp` (en `paper-styles`) y `--paper-material-elevation-N` (en `paper-material-styles`).
2. **Las elevaciones no son valores CSS sino mixins de Polymer.** Se definen como `--shadow-elevation-2dp: { box-shadow: ... };` y se aplican con `@apply`. Ni `@apply` ni la sintaxis de mixins son CSS nativo, así que el ejemplo de la sección 6 del documento de requisitos (`var(--paper-elevation-2dp, <sombra>)`) **no reproduce el comportamiento original**. Hay que extraer los valores `box-shadow` y definirlos como custom properties nuevas.
3. **Variables de texto y fondo.** `--paper-text-color` y `--paper-background-color` no se encuentran en ningún repositorio revisado. Sí existen `--paper-dialog-background-color`, `--paper-dialog-color` y `--paper-dialog-button-color` (en `paper-dialog-behavior`), `--paper-card-background-color`, `--paper-button-ink-color` y las `--paper-input-container-*`. Las genéricas de tema son `--primary-text-color`, `--primary-background-color`, `--secondary-text-color`, `--divider-color`, `--error-color` y `--primary-color`.
4. **El mapeo de elevación de `paper-material` no es 1:1 con dp.** `elevation="1"` aplica `2dp`, `2` aplica `4dp`, `3` aplica `6dp`, `4` aplica `8dp` y `5` aplica `16dp`. Esto es importante para no "corregir" el orden y romper el aspecto clásico.

---

## 2. Cadena de definición (de token a uso)

```
shadow.js           --shadow-elevation-{2,3,4,6,8,12,16,24}dp   (mixins box-shadow)
   │
paper-material-styles.js
                    --paper-material-elevation-1 → @apply 2dp
                    --paper-material-elevation-2 → @apply 4dp
                    --paper-material-elevation-3 → @apply 6dp
                    --paper-material-elevation-4 → @apply 8dp
                    --paper-material-elevation-5 → @apply 16dp
   │
paper-material-shared-styles.js  (aplica la elevación por atributo elevation="N")
   │
paper-card.js       @apply --paper-material-elevation-1..5 según atributo elevation
paper-button.js     @apply --paper-material-elevation-1..5 (raised/hover)
paper-dialog-behavior/paper-dialog-shared-styles.js
                    --paper-dialog: @apply --shadow-elevation-16dp (fijo, sin variable de elevación)
```

Nota: `paper-material` aplica `elevation` con valor por defecto `1` (2dp).

---

## 3. Catálogo de sombras (valores originales)

Fuente: `paper-styles/shadow.js`. Todos los valores usan `rgba(0,0,0,α)`.

| Token | box-shadow original |
|---|---|
| `--shadow-elevation-2dp` | `0 2px 2px 0 rgba(0,0,0,.14), 0 1px 5px 0 rgba(0,0,0,.12), 0 3px 1px -2px rgba(0,0,0,.2)` |
| `--shadow-elevation-3dp` | `0 3px 4px 0 rgba(0,0,0,.14), 0 1px 8px 0 rgba(0,0,0,.12), 0 3px 3px -2px rgba(0,0,0,.4)` |
| `--shadow-elevation-4dp` | `0 4px 5px 0 rgba(0,0,0,.14), 0 1px 10px 0 rgba(0,0,0,.12), 0 2px 4px -1px rgba(0,0,0,.4)` |
| `--shadow-elevation-6dp` | `0 6px 10px 0 rgba(0,0,0,.14), 0 1px 18px 0 rgba(0,0,0,.12), 0 3px 5px -1px rgba(0,0,0,.4)` |
| `--shadow-elevation-8dp` | `0 8px 10px 1px rgba(0,0,0,.14), 0 3px 14px 2px rgba(0,0,0,.12), 0 5px 5px -3px rgba(0,0,0,.4)` |
| `--shadow-elevation-12dp` | `0 12px 16px 1px rgba(0,0,0,.14), 0 4px 22px 3px rgba(0,0,0,.12), 0 6px 7px -4px rgba(0,0,0,.4)` |
| `--shadow-elevation-16dp` | `0 16px 24px 2px rgba(0,0,0,.14), 0 6px 30px 5px rgba(0,0,0,.12), 0 8px 10px -5px rgba(0,0,0,.4)` |
| `--shadow-elevation-24dp` | `0 24px 38px 3px rgba(0,0,0,.14), 0 9px 46px 8px rgba(0,0,0,.12), 0 11px 15px -7px rgba(0,0,0,.4)` |
| `--shadow-transition` | `transition: box-shadow 0.28s cubic-bezier(0.4, 0, 0.2, 1)` |
| `--shadow-none` | `box-shadow: none` |

Los valores de `2dp` a `24dp` coinciden con la curva de elevación de Material Design de la época (la fuente citada en el código es un CodePen de shyndman). **No se han comparado con la especificación de Material Design 2 para validar su exactitud**; esto queda como tarea pendiente.

---

## 4. Tokens de color y texto

### 4.1 Paleta (`paper-styles/color.js`)

- 210 custom properties de la forma `--paper-<color>-<tono>`.
- Familias: amber, blue, brown, cyan, green, grey, indigo, lime, orange, pink, purple, red, teal, yellow.
- Tonos: `50, 100, 500, 900` y acentos `a100, a200, a400, a700` (en algunas familias no hay todos los tonos).
- Familia `--google-*` (`red`, `blue`, `green`, `yellow`, `grey`) con tonos `100, 300, 500, 700`.

### 4.2 Tokens genéricos de tema (`paper-styles/default-theme.js`)

| Token | Valor por defecto (tema claro) | Notas |
|---|---|---|
| `--primary-text-color` | `var(--light-theme-text-color)` → `--paper-grey-900` | |
| `--primary-background-color` | `#ffffff` | |
| `--secondary-text-color` | `#737373` | |
| `--disabled-text-color` | `#9b9b9b` | |
| `--divider-color` | `#dbdbdb` | |
| `--error-color` | `--paper-deep-orange-a700` | |
| `--primary-color` | `--paper-indigo-500` | |
| `--accent-color` | `--paper-pink-a200` | |

Tema oscuro: `--dark-theme-background-color` = `--paper-grey-900`; texto `#ffffff`; secundario `#bcbcbc`; deshabilitado `#646464`; divisor `#3c3c3c`.

**Obsoleto:** `--text-primary-color` y `--default-primary-color` (marcadas como deprecated en el propio código).

### 4.3 Tokens por componente (verificados)

| Token | Componente | Valor de referencia |
|---|---|---|
| `--paper-card-background-color` | paper-card | `--primary-background-color` |
| `--paper-card-header-color` | paper-card | `#000` |
| `--paper-button-ink-color` | paper-button | Según color del botón |
| `--paper-input-container-color` | paper-input | `--secondary-text-color` (no enfocado) |
| `--paper-input-container-focus-color` | paper-input | `--primary-color` |
| `--paper-input-container-invalid-color` | paper-input | `--error-color` |
| `--paper-input-container-input-color` | paper-input | `--primary-text-color` |
| `--paper-checkbox-checked-color` | paper-checkbox | (ver `paper-checkbox.js`) |
| `--paper-toggle-button-checked-bar-color` | paper-toggle-button | (ver `paper-toggle-button.js`) |

---

## 5. Requisitos del documento original: estado de verificación

| Token citado en requisitos | ¿Existe en el código? | Acción |
|---|---|---|
| `--paper-text-color` | No encontrado | Verificar en otras versiones o descartar |
| `--paper-elevation-1dp` … `--paper-elevation-24dp` | No encontrado | Sustituir por `--shadow-elevation-*` (mixins) y `--paper-material-elevation-1..5` |
| `--paper-background-color` | No encontrado | Verificar o descartar |
| `--paper-card-background-color` | Sí | Conservar |
| `--paper-dialog-background-color` | Sí (`paper-dialog-behavior`) | Conservar |
| `--paper-button-ink-color` | Sí | Conservar |
| `--paper-input-container-color` | Sí | Conservar |
| `--paper-input-container-focus-color` | Sí | Conservar |
| `--paper-input-container-invalid-color` | Sí | Conservar |

---

## 6. Decisiones de nombrado (acordadas)

Reglas confirmadas por el responsable del proyecto:

1. **No crear variables que ya existan.** Si existe el token histórico, se copia tal cual. Ejemplo: se usa `--shadow-elevation-2dp` y no se crea `--paper-elevation-2dp`.
2. **Nuevas variables y componentes usan prefijo `--paper-*` cuando aplique.** No se usa `--polymorph-*`.

Consecuencias:

- No hay tokens nuevos de elevación. Las sombras se copian desde `shadow.js` como `--shadow-elevation-{2,3,4,6,8,12,16,24}dp`, con su valor `box-shadow` (no como mixin `{}`, por la sección 2).
- `paper-material` conserva el mapeo `--paper-material-elevation-1..5` → `2/4/6/8/16dp`.
- Los tokens de componente (`--paper-card-background-color`, `--paper-dialog-background-color`, etc.) se conservan con su nombre.
- Donde Polymer usaba mixins (`--paper-dialog`, `--paper-material`, `--shadow-transition`), se traducen a reglas CSS normales. Esto es una adaptación de implementación, no un cambio de nombre de token.

---

## 7. Licencia y trazabilidad

- Código de Polymer / Paper: cabecera `@license` que remite a BSD-style (`polymer.github.io/LICENSE.txt`). Los repos revisados no incluyen un archivo `LICENSE` propio y la API de GitHub devuelve `license: null`. **Hay que confirmar la licencia exacta antes de copiar código**, y conservar los avisos de copyright al reutilizarlo.
- Repositorios revisados (versiones de `package.json`): `paper-button` 3.0.1, `paper-card` 3.0.1, `paper-checkbox` 3.1.0, `paper-dialog` 3.0.1, `paper-dropdown-menu` 3.2.0, `paper-input` 3.2.1, `paper-material` 3.0.1, `paper-ripple` 3.0.2, `paper-styles` 3.0.1, `paper-tabs` 3.1.0, `paper-toggle-button` 3.0.1.

---

## 8. Pendiente antes de dar por cerrada la auditoría

- [x] Revisar `paper-dialog` (hecho: estilos en `paper-dialog-behavior`, elevación fija 16dp).
- [ ] Revisar `paper-dropdown-menu` a fondo: sus tokens `--paper-dropdown-menu-*` están verificados, pero la elevación del menú desplegable depende de `iron-dropdown`, que no se ha revisado.
- [ ] Buscar en la historia de versiones de `paper-styles` (2.x y 1.x) si existían `--paper-elevation-*`, `--paper-text-color` o `--paper-background-color`. Solo así se puede afirmar que no existieron.
- [ ] Contrastar los valores de sombra con la especificación de Material Design de la época.
- [ ] Confirmar la licencia exacta de cada repositorio.
- [ ] Comprobar los resultados en un navegador real para ver el aspecto visual de cada nivel.
