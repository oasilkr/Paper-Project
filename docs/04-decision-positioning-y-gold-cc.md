# Polymorph — Documento 04: decisión de posicionamiento y familia Gold

Estado: **revisado, pendiente de aprobación**. Fecha: 2026-10-12. Sustituye a la versión anterior de este documento.
Complementa a [03-verificacion-y-escaneo.md](03-verificacion-y-escaneo.md). La validación de tarjetas se detalla en [05-validacion-tarjetas.md](05-validacion-tarjetas.md).

No se ha escrito código todavía.

---

## 1. Principio general

Polymorph no tiene como objetivo la compatibilidad con Polymer 3 ni con navegadores antiguos. Se reutilizan conceptos, valores visuales y funcionalidades útiles. No se arrastran APIs, código ni capas de compatibilidad que ya no aporten valor.

## 2. Contrato de navegadores (propuesta)

Versiones mínimas, derivadas de las funcionalidades que usa el núcleo de posicionamiento:

| Navegador | Mínimo | Motivo |
|---|---|---|
| Chrome / Edge | 125 | CSS anchor positioning |
| Firefox | 147 | CSS anchor positioning (último en llegar) |
| Safari | 26 | CSS anchor positioning |

La Popover API (Chrome 114, Firefox 125, Safari 17) queda cubierta por estos mínimos.

Fuentes: [web.dev, Popover API en Baseline](https://web.dev/blog/popover-api?hl=en) y [web.dev, novedades de la plataforma de enero de 2026](https://web.dev/blog/web-platform-01-2026). Para el soporte exacto de cada propiedad, se verificará en [MDN, `anchor-name`](https://developer.mozilla.org/en-US/docs/Web/CSS/anchor-name) antes de implementar.

## 3. Posicionamiento

### 3.1 Qué se elimina

- **`iron-positioning-behavior`**: no se crea como elemento ni como behavior público. Nunca existió como archivo; la funcionalidad vivía en `iron-fit-behavior`.
- **Cálculo en JavaScript (respaldo)**: no se porta. Sin respaldo para navegadores fuera del contrato.
- **`iron-fit-behavior` como API pública**: no se conserva como fachada. Su funcionalidad se evalúa y se reimplementa con API moderna.

### 3.2 Qué se implementa

Una **capacidad interna de posicionamiento** del núcleo de Polymorph, sin Custom Element propio. Se apoya en dos APIs:

- **Popover API** para gestionar la capa superior (`popover`, `showPopover()`), sin depender de `z-index`.
- **CSS Anchor Positioning** para colocar el elemento respecto a su ancla (`anchor-name`, `position-anchor`, `position-area`).

Los consumidores (`iron-dropdown`, `iron-overlay-behavior`, `paper-dropdown-menu`) usan esta capacidad. Su API pública se diseña en Polymorph con nombres coherentes.

### 3.3 Evaluación de los conceptos históricos

| Concepto histórico | Función | Equivalente moderno propuesto | Estado |
|---|---|---|---|
| `horizontalAlign` / `verticalAlign` | Alinear el elemento respecto al ancla | `position-area` y alineación con `anchor-center` | Verificar en MDN que cubre todos los casos |
| `noOverlap` | Colocar alrededor del ancla sin solaparlo | `position-area` (lado del ancla, sin solape) | Probable cobertura; verificar |
| Ajuste al viewport (`fitInto`) | Mantener el elemento visible | `position-try-fallbacks` (volteo y alternativas) | Verificar que cubre el caso de bordes |
| `horizontalOffset` / `verticalOffset` | Desplazamiento fino | `margin` o `translate` sobre el elemento | Cubierto por CSS |

Si un caso concreto no está cubierto, se evalúa una solución moderna específica para ese caso. No se recupera el código antiguo.

### 3.4 Pendiente de aprobación

1. Aprobar el contrato de navegadores (sección 2).
2. Aprobar que no existirá `iron-positioning-behavior` ni fachada de `iron-fit-behavior`.
3. Antes de implementar, verificar en MDN la cobertura de la tabla 3.3 con el contrato definido.

## 4. Familia Gold

### 4.1 Estructura original

Eran elementos independientes, cada uno en su paquete:

| Elemento | Responsabilidad |
|---|---|
| `gold-cc-input` | Entrada del número de tarjeta: formato y detección de marca |
| `gold-cc-expiration-input` | Fecha de vencimiento |
| `gold-cc-cvc-input` | Código de seguridad |

Los tres compartían la misma base: `paper-input-container`, `PaperInputBehavior`, `IronFormElementBehavior` e `IronValidatableBehavior`.

### 4.2 Decisión propuesta

1. **No crear `gold-cc-number-input`.** El elemento que cumple esa función es `gold-cc-input`. Crear otro nombre duplicaría el elemento y rompería la regla 1 de nombrado.
2. **`gold-cc-input`** mantiene su responsabilidad: entrada, formato y estado de validación del número. Sigue separado de `gold-cc-expiration-input` y `gold-cc-cvc-input`.
3. **La lógica de validación de tarjetas** pasa a un servicio interno del núcleo en TypeScript. El diseño y las fuentes están en [05-validacion-tarjetas.md](05-validacion-tarjetas.md).
4. **Modernización:** `gold-cc-input` se reimplementa como Custom Element sobre la base común de Gold, usando las APIs de formularios actuales.

**Desviación respecto a la instrucción inicial:** se usa el nombre existente `gold-cc-input` en lugar de `gold-cc-number-input`. Si prefieres el nombre nuevo, habría que aprobarlo como excepción a la regla 1.

## 5. Riesgos

- **Cobertura de anchor positioning:** Firefox 147 y Safari 26 son recientes. Con el contrato de navegadores se acepta que algunos usuarios de versiones anteriores no tendrán el posicionamiento correcto. Esto debe comunicarse en la documentación del proyecto.
- **Casos no cubiertos por CSS:** si `position-try-fallbacks` no resuelve algún caso de viewport, se diseñará una solución específica con la misma API pública.

## 6. Próximos pasos

1. Aprobar o corregir las secciones 2, 3.4 y 4.2.
2. Verificar en MDN la cobertura de la tabla 3.3.
3. Revisar la propuesta de validación de tarjetas en el documento 05.
