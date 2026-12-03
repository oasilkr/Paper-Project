# Polymorph — Documento 08: propuesta de control de cambios para `draft-0.9`

Fecha: 2026-10-13 · Base: `card-brands.draft-0.8.json` (congelado), Documento 05 v0.8 (congelado), Documento 06 (aprobado), Documento 07 (evaluación), 91 casos `draft-0.8` (congelados).

**Estado: PROPUESTA. Pendiente de revisión y aprobación explícita.** Ningún cambio de este documento está aprobado ni ejecutado. `draft-0.9` **no existe** y no se crea con este documento. Los datos `draft-0.8` siguen sin aprobación para producción. La interfaz sigue sin autorización.

**Alcance de la autorización de esta fase:** redacción de este documento únicamente. No modifica datos, servicio, Documentos 05, 06 y 07, casos, fixtures ni `draft-0.8`.

**Convención de esta revisión:** *comprobado* = verificado en archivos o en una ejecución indicada; *propuesta* = cambio no aplicado; *pendiente* = decisión del responsable.

**Etiquetas de estado (2026-10-15):** [SELECCIONADA] decisión comunicada por el usuario y registrada en este documento; [NO SELECCIONADA] alternativa descartada, conservada como historial; [CONDICIONADA a C2]: no se aplica hasta esa resolución; [EN ESPERA]: propuesta no aplicada ni descartada, pendiente de una decisión formal futura; [PENDIENTE] decisión no tomada; [MEDICIÓN ANTERIOR] resultado medido en una fase previa; [PROPUESTA TÉCNICA] no aprobada; [ACCIÓN FUTURA] requiere autorización independiente.

---

## 0. Resumen

1. **Ningún cambio propuesto permite `identified`.** Con las fuentes públicas localizadas, ninguna entrada cumple el umbral de §1. `identified` sigue deshabilitado y su texto (D7) sigue sin aprobar.
2. **Cambios propuestos:** [SELECCIONADA TEMPORALMENTE: PD-04-A] conservar los 3 solapes RuPay (`discover-6011-rupay-60`, `unionpay-81-rupay`, `unionpay-81-block-rupay`) sin retirar; [PENDIENTE GPN] retirar 2 solapes GPN sin respaldo; conservar 3 solapes respaldados; [PENDIENTE E11] añadir 2 (Elo y BC Global) condicionados a confirmación; [NO SELECCIONADA: PD-02-B] añadir una entrada provisional de UnionPay para `622126–622925` y retirar la de Discover; [SELECCIONADA: PD-02-A] se conserva la entrada de Discover. [PENDIENTE GPN] retirar GPN de los avisos visibles, decisión separada de PD-02 y PD-04.
3. **Casos afectados ([MEDICIÓN ANTERIOR], alternativa B de PD-02, Anexo C):** 25 casos del archivo de 91 cambian con la propuesta sin Elo/BC. **7 cambian de estado:** O01, O02, O05 y PR06 (C2 exacto) y P01, P02 y CE02 (prefijos 62 y 622, por la retirada de la candidata parcial de Discover). Los otros 18 cambian solo razones o solapes, por las retiradas de GPN y RuPay, que dependen de decisiones pendientes. Bajo la alternativa A seleccionada, los 7 casos de estado no cambian; los 18 solo cambiarían por una retirada futura de RuPay (alternativa B de PD-04) o por la decisión sobre GPN. Los recuentos anteriores de búsqueda textual quedan superados.
4. **Documentos dependientes:** cambios de texto en Documento 06 (etiqueta GPN [PENDIENTE GPN], texto de longitud [PROPUESTA TÉCNICA], avisos de Elo/BC Global [PENDIENTE E11], texto de C2 [NO SELECCIONADA: PD-02-B] y texto de C6 [EN ESPERA: C6 neutro, condicionado a una decisión formal futura sobre PD-04]) y en Documento 05 (fuentes, conflictos y el texto de D1). Cada uno requiere control de cambios propio.
5. **Decisiones comunicadas por el responsable (2026-10-14), no aprobadas:** [CONDICIONADA a C2] certeza `secondary` para la atribución de UnionPay; [EN ESPERA: C6 neutro, condicionado a una decisión formal futura sobre PD-04] redacción neutra de C6 (el texto vigente no se reemplaza; ver §8.6 y §11.6); [PROPUESTA TÉCNICA] descripción neutra de D1.
6. **Comprobado en esta revisión:** el validador rechaza certeza distinta de `secondary` en los solapes, por lo que la propuesta de Elo y BC Global se corrige (§6.3). Con la atribución de UnionPay en `secondary`, la candidata UnionPay de 622126–622925 baja a esa certeza (§3.5). Retirar la entrada de Discover es necesario para la alternativa B de PD-02; si se conserva, el resultado sigue siendo `ambiguous` (variante 3 de §3.5).
7. **Quedan pendientes** la confirmación vigente de E11 y la medición exacta de recuentos con los comandos de §9.3.

---

## 1. Decisiones de producto registradas

| # | Decisión | Cómo se aplica en esta propuesta |
|---|---|---|
| 1 | Umbral de `verified-primary` | Criterio operativo en §2 |
| 2 | Longitudes | Se conservan las configuradas, incluido UnionPay 13–19. Propuesta de texto para Doc 06 en §5 |
| 3 | C1 | Se mantiene pendiente. Documentación de dos dimensiones en §4 |
| 4 | C2 | [NO SELECCIONADA: PD-02-B] Atribución provisional a UnionPay en §3 (historial). [SELECCIONADA: PD-02-A] se conserva el comportamiento actual de la candidata parcial de Discover. C2 sigue sin resolver |
| 5 | Solapes y GPN | [SELECCIONADA TEMPORALMENTE: PD-04-A] conservar los 3 solapes RuPay sin retirar. [PENDIENTE GPN] 2 retiradas GPN y GPN fuera de los avisos visibles, decisión separada de PD-02. Conservación de 3 solapes respaldados. [PENDIENTE E11] adición de 2. Ver §6 |
| 6 | PD-01 | [CONDICIONADA a C2] certeza `secondary` (§11.1) |
| 7 | PD-02 | [SELECCIONADA] alternativa A: conservar el comportamiento actual de los prefijos parciales (§11.5) |
| 8 | PD-04 | [SELECCIONADA TEMPORALMENTE] alternativa A: conservar la advertencia RuPay (§11.6) |

---

## 2. Umbral de `verified-primary` (propuesta)

**Criterio propuesto.** Una entrada solo puede tener `verified-primary` si cumple **todas** estas condiciones:

- **V1 — Fuente oficial de la propia red o entidad emisora** que respalde el **rango exacto** (no un prefijo genérico ni un ejemplo). Un documento del banco central, de un procesador o de un tercero no basta.
- **V2 — Alcance global o no limitado regionalmente.** Una fuente regional solo respalda el alcance que documenta (por ejemplo, Amex Reino Unido respalda `GB`, no `global`).
- **V3 — Vigencia comprobable.** La entrada indica la edición o fecha del documento, la fecha de consulta y una URL verificada.
- **V4 — Revisión operativa de vigencia.** Ver criterio en §2.1.

**Estado actual con evidencia pública:** 0 de 16 entradas cumplen V1 y V3 a la vez. Mastercard tiene documentos oficiales de la red con los bloques (E01, E02), pero solo como copias archivadas (ver §9, incierto 6). Por tanto, la propuesta no cambia ninguna certeza a `verified-primary`.

**Consecuencia para `identified`.** Aunque se cumpliera V1–V4 en el futuro, `identified` sigue deshabilitado hasta que se apruebe el texto D7 (Doc 06 M6). Esta propuesta no lo habilita.

### 2.1 Criterio operativo de revisión de vigencia (propuesta)

- Cada fuente de `fuentes` pasaría a tener, además de los campos actuales: `edicion` o `fechaPublicacion`, `fechaConsulta`, `urlVerificada` (sí/no) y `proximaRevision`.
- **Plazo de revisión propuesto: 12 meses** desde `fechaConsulta`. Es un valor de partida, pendiente de decisión del responsable.
- **Desencadenantes de revisión inmediata:** la URL deja de responder, la fuente se retira o se sustituye, o aparece una edición nueva del mismo documento.
- **Efecto si una fuente caduca:** las entradas que dependen de ella bajan a `secondary` hasta que se revise. No se eliminan.

---

## 3. Atribución provisional a UnionPay del intervalo `622126–622925` (C2)

> **[NO SELECCIONADA: PD-02-B].** Esta sección describe la alternativa B de PD-02, que el usuario no ha seleccionado. Se conserva como historial. La decisión seleccionada es la alternativa A (§11.5): la entrada de Discover permanece y C2 no se resuelve. §3.1 y §3.2 son justificación de hechos y se mantienen como referencia para una decisión futura sobre C2.

### 3.1 Justificación

- **E17** (Banco Popular de China, sucursal de Changsha, publicada 2015-12-31) y **E18** (sucursal de Xining, 2013-12-30) indican que el rango de BIN de las tarjetas estándar emitidas por miembros de UnionPay es `622126–622925`, prefijo 62, y que UnionPay solicitó 800 BIN de prefijo 6 en 2002. El intervalo tiene exactamente 800 BIN.
- Los datos actuales atribuyen el mismo intervalo a Discover según S1, con C2 y un solape GPN. S1 no cita ninguna fuente primaria para esa fila.
- E13 solo declara que Discover procesa transacciones UnionPay en ciertos territorios. No atribuye el intervalo a Discover.

### 3.2 Limitaciones (de Doc 07 §5.2)

- E17 y E18 son páginas divulgativas regionales de un banco central, no documentos de la red emisora. **Por tanto no cumplen V1** y no pueden marcar `verified-primary`.
- Tienen más de diez años.
- La fila de S1 «co-branded» puede significar tarjetas UnionPay con marca Discover; no se ha verificado.

### 3.3 Diff propuesto en `card-brands.draft-0.9.json` (no aplicado) [NO SELECCIONADA: PD-02-B]

```diff
 "redes": [
   {
     "id": "discover",
     "rangos": [
-      {"id": "discover-622126-622925", "from": "622126", "to": "622925", "certeza": "secondary", "alcance": "global", "fuentes": ["S1"], "conflictos": ["C2"], "solapesFueraDeAlcance": [{"id": "discover-622-gpn", "red": "gpn", "from": "60", "to": "63", "fuente": "S1", "certeza": "secondary"}]}
     ]
   },
   {
     "id": "unionpay",
     "rangos": [
       {"id": "unionpay-62", …},
       {"id": "unionpay-81", …},
       {"id": "unionpay-810000-817199", …},
+      {"id": "unionpay-622126-622925", "from": "622126", "to": "622925", "certeza": "secondary", "alcance": "tarjetas estándar UnionPay con BIN 622126–622925, según fuentes del banco central de China (no de la red)", "fuentes": ["PBOC-CUP-1", "PBOC-CUP-2"], "conflictos": ["C2"], "solapesFueraDeAlcance": []}
     ]
   }
 ]
```

Notas sobre este diff:

- **Certeza `secondary`, no `official-scope-limited`.** Con V1, una página del banco central no es fuente de la red ni del emisor. La certeza que corresponde a esta clase de fuente es `secondary`. Esto **baja** la certeza de la candidata UnionPay en 622126: hoy es `official-scope-limited` (por `unionpay-62`) y con la nueva entrada pasa a `secondary`. La razón del resultado pasa a `not-verified-primary:secondary`. *[CONDICIONADA a C2] La recomendación de certeza `secondary` no se aplica mientras la candidata parcial de Discover genere `ambiguous`.* El efecto medido está en §3.5.
- **C2 no se retira.** Queda como conflicto pendiente sobre la entrada nueva, para que el resultado provisional documente la incertidumbre.
- **No se mantiene la entrada de Discover.** Si existieran dos entradas de marca distinta para el mismo intervalo, el resultado sería `ambiguous` otra vez.
- **Fuentes nuevas** en `fuentes` (ver §8.2).

### 3.4 Casos afectados ([MEDICIÓN ANTERIOR], alternativa B de PD-02)

| Caso | Entrada | Resultado actual | Resultado propuesto | Tipo de cambio |
|---|---|---|---|---|
| O01 | `622126` | `ambiguous` (Discover, UnionPay); candidata Discover con C2 | `provisional` UnionPay, con C2 pendiente | Cambio de estado y de conflictos |
| O02 | `622925` | `ambiguous` | `provisional` UnionPay, con C2 pendiente | Cambio de estado |
| O05 | `6221260000000000` (16 dígitos, Luhn correcto) | `ambiguous` | `provisional` UnionPay | Cambio de estado. Luhn no cambia |
| PR06 | `622126` (presentación) | `marca-ambigua`; aviso GPN | `marca-provisional` UnionPay, aviso C2; sin aviso GPN | Cambio de presentación |
| P01 | `62` | `indeterminate` (Discover parcial y UnionPay) | `provisional` UnionPay | Cambio de estado: Discover deja de ser candidata parcial. Ver §9.2, punto 13 |
| P02 | `622` | `indeterminate` (Discover parcial y UnionPay) | `provisional` UnionPay | Igual que P01 |
| CE02 | `622` | `indeterminate` (Discover parcial y UnionPay) | `provisional` UnionPay | Igual que P01 |

En estos siete casos **ninguna candidata sube de certeza**: la candidata UnionPay conserva `official-scope-limited` en P01, P02 y CE02, y pasa a `secondary` en O01, O02, O05 y PR06 (Anexo C.3). **Bajo la alternativa A seleccionada, estos siete casos no cambian** (§11.5).

Las expectativas nuevas se redactarán **a mano** a partir de las plantillas de Doc 06 cuando se apruebe el cambio. No se generarán con el servicio ni con el modelo de escritorio.

### 3.5 Verificación en simulación (comprobado en memoria)

*Nota (2026-10-15): las variantes se renombraron a 1–5 para no confundirlas con las alternativas A y B de PD-02. Equivalencias: variante 1 = PD-02-B; variante 3 = PD-02-A.*

Ejecutado con `dist/` compilado y datos copiados en la carpeta de trabajo. **No es una prueba de la suite, no escribe en el proyecto y solo usa cuatro entradas.**

| Variante | Resultado en `622126`, `622925` y `6221260000000000` | Certeza de UnionPay | Lectura |
|---|---|---|---|
| Actual (sin cambios) | `ambiguous`: Discover (con C2) y UnionPay | `official-scope-limited` | Base |
| 1: retirar Discover y añadir UnionPay `secondary` (§3.3). Equivale a PD-02-B | `provisional` UnionPay; razones `not-verified-primary:secondary`, `pending-conflict:C2` | `secondary` | Efecto medido de la alternativa B |
| 2: retirar Discover y añadir UnionPay `official-scope-limited` | `provisional` UnionPay; razones `not-verified-primary:official-scope-limited`, `pending-conflict:C2` | `official-scope-limited` | Alternativa; no elegida |
| 3: añadir UnionPay y conservar Discover. Equivale a PD-02-A | `ambiguous` (Discover y UnionPay) | `secondary` | Confirma que, con Discover presente, C2 sigue `ambiguous` |
| 4: variante 1 con solape Elo `official-scope-limited` | **Validación rechazada**: `redes[3].rangos[2].solapesFueraDeAlcance[2].certeza` no permitido | — | Corrige §6.3 |
| 5: variante 1 con solape Elo `secondary` y campo `tipo` | Validación aceptada; resultados como en la variante 1 | `secondary` | Confirma que `tipo` no rompe la validación |

Para `622124` (prefijo 62, fuera del intervalo) el resultado no cambia en la variante 1: sigue `official-scope-limited` por `unionpay-62`. Solo desaparece el solape GPN cuando se retira GPN.

**Efecto comprobado:** en la variante 1, la candidata UnionPay de `622126`–`622925` baja de `official-scope-limited` a `secondary`.

---

## 4. C1 (prefijo 55): mantener pendiente y documentar dos dimensiones

### 4.1 Decisión

C1 **se mantiene pendiente** en `mc-55`, con `conflictos: ["C1"]`, y no se reasigna a Diners Club.

### 4.2 Distinción conceptual (propuesta de documentación)

- **`marcaVisible`:** la marca impresa o mostrada en la tarjeta (lo que el usuario ve).
- **`redProcesamiento`:** la red que procesa la transacción (lo que liquida el adquirente).

Una tarjeta puede tener una marca visible y una red de procesamiento distintas. Mastercard y Diners Club EE. UU. y Canadá ilustran este caso según E14 y E15 (2007–2008): las tarjetas Diners emitidas en esos países llevan marca Mastercard y se procesan como Mastercard.

### 4.3 Cómo documentarlas sin asignarlas automáticamente

- Cada resultado de prueba o caso de documentación indicaría las dos dimensiones **solo si la evidencia es concluyente**. Si no lo es, el valor es `no-concluyente`.
- `mc-55` mantiene `no-concluyente` en ambas dimensiones mientras C1 esté pendiente.
- En **v0.9 no se añade ningún campo al JSON** de datos. Las dos dimensiones se documentan en Doc 05 §5 como concepto. Su incorporación técnica exigiría un cambio de contrato del servicio (§7.1), que queda fuera de esta propuesta y se revisaría en un control de cambios separado.

---

## 5. Longitudes (R1 y C5)

### 5.1 Decisión

Se **conservan provisionalmente** las longitudes configuradas, incluido UnionPay 13–19. **La ausencia de evidencia primaria no se interpreta como prueba de que una longitud sea incorrecta.**

Longitudes afectadas por la falta de respaldo público (Doc 07 §4.2): Visa (13, 16, 19), Discover (17–19), Diners Club (15, 17–19). UnionPay 13–19 tiene respaldo de alcance limitado (E19, E21).

### 5.2 Propuesta de cambio en Documento 06 (no aplicada)

Texto actual de E7 y E9 en Doc 06 §2.1: «La longitud es compatible con {marcas}.» y «La longitud es compatible con {marcas}.»

Propuesta de redacción, para revisión con control de cambios:

> «La longitud es compatible con los datos configurados para {marcas}. No confirma la marca.»

Motivo de la redacción. «Compatible con los datos configurados» indica que la comparación usa la tabla de longitudes del archivo de datos, no una verificación externa. «No confirma la marca» separa esa comprobación de la identificación de marca, que solo aparece en la línea de Marca (M1–M5). La versión de la revisión anterior, con «Esta comprobación», se sustituye porque «comprobación» puede leerse como verificación externa.

**Control pendiente.** La guarda de redacción de `tests/presentation/renderer.test.ts` impide textos con «válida», «identificada», «confirmada» o «existe», salvo las negaciones aprobadas. Debe repetirse con la nueva redacción antes de aprobarla. **No se ha ejecutado.**

**Efecto en casos:** solo cambia el texto. Los resultados del servicio no cambian. Los casos que contienen E7 o E9 deben actualizar su expectativa literal. El cambio no se aplica a esta propuesta.

---

## 6. Solapes, GPN y avisos

### 6.1 Distinción conceptual

| Concepto | Significado | Cómo se muestra |
|---|---|---|
| **Co-marcado** | Una tarjeta lleva dos marcas por diseño (por ejemplo, Visa/Dankort) | Solape de tipo `coMarca` |
| **Aceptación** | Una red acepta tarjetas de otra red a través de una alianza (por ejemplo, Discover acepta RuPay Global, Troy Global, Elo o BC Global) | Solape de tipo `aceptacion` |
| **Procesamiento** | Una red procesa transacciones de tarjetas de otra red (por ejemplo, Discover procesa UnionPay en ciertos territorios, E13) | No es un solape de rango; no aparece en `overlaps` |
| **Colisión de rangos** | Dos redes asignan el mismo rango de BIN | **No hay ninguna colisión confirmada en los datos.** Ningún solape se presenta como colisión |

La propuesta **no** trata ningún solape como colisión confirmada. La regla 6 de Doc 06 y el texto de A5 y A6 deben mantenerse. El campo de tipo es documentación en v0.9 (ver §9, incierto 4).

### 6.2 Inventario de los 8 solapes actuales

| # | Id del solape | Entrada | Red | Prefijo | Respaldo público | Propuesta | Tipo |
|---|---|---|---|---|---|---|---|
| 1 | `visa-dankort-4571` | `visa-4` | Dankort | 4571 | E16 (Nets, 2013): Visa/Dankort se reconoce por el BIN 4571 | **Conservar** | `coMarca` |
| 2 | `discover-6011-rupay-60` | `discover-6011` | RuPay | 60 | Ninguno. S1 sin cita | [SELECCIONADA TEMPORALMENTE: PD-04-A] Conservar; no se retira | — |
| 3 | `discover-65-rupay` | `discover-65` | RuPay | 65 | E11 (Discover, 2019): tarjetas RuPay Global con número que empieza por 65 | **Conservar** | `aceptacion` |
| 4 | `discover-65-troy` | `discover-65` | Troy | 65 | E11 (Troy empieza por 65); E24 (BKM, correo no institucional) | **Conservar** | `aceptacion` |
| 5 | `discover-622-gpn` | `discover-622126-622925` | GPN | 60–63 | Ninguno. S1 sin cita | [PENDIENTE GPN] Retirar. Con la alternativa A seleccionada la entrada de Discover se conserva, y este solape seguirá presente hasta decidir GPN | — |
| 6 | `unionpay-62-gpn` | `unionpay-62` | GPN | 60–63 | Ninguno. S1 sin cita | [PENDIENTE GPN] Retirar | — |
| 7 | `unionpay-81-rupay` | `unionpay-81` | RuPay | 81 | Ninguno. E11 indica que el número RuPay de 16 dígitos empieza por 65; el pasaje consultado no menciona el prefijo 81 y no permite confirmar ni descartar su asignación a RuPay | [SELECCIONADA TEMPORALMENTE: PD-04-A] Conservar; no se retira | — |
| 8 | `unionpay-81-block-rupay` | `unionpay-810000-817199` | RuPay | 81 | Ninguno. Mismo caso que el 7 | [SELECCIONADA TEMPORALMENTE: PD-04-A] Conservar; no se retira | — |

Solapes **propuestos para retirar**: 5 y 6 (dependen de la decisión sobre GPN, separada de PD-02). El 5 además depende de PD-02-B, porque su entrada solo desaparece con esa alternativa. Los solapes 2, 7 y 8 (RuPay) **se conservan temporalmente** por la selección PD-04-A. **Ninguna de estas retiradas está aprobada.**

Solapes **conservados**: 1, 3 y 4.

### 6.3 Solapes propuestos para añadir (condicionados)

Ambos figuran en E11 (Discover, 2019, copia archivada de 2023):

- **Elo:** «The 16-digit Elo Card number starts with 65.»
- **BC Global:** «BC Global Card account numbers start with 65.»

```diff
 {"id": "discover-65", …,
   "solapesFueraDeAlcance": [
     {"id": "discover-65-rupay", …},
-    {"id": "discover-65-troy", …}
+    {"id": "discover-65-troy", …},
+    {"id": "discover-65-elo", "red": "elo", "from": "65", "to": "65", "fuente": "DGN-IDF", "certeza": "secondary", "tipo": "aceptacion"},
+    {"id": "discover-65-bc-global", "red": "bc-global", "from": "65", "to": "65", "fuente": "DGN-IDF", "certeza": "secondary", "tipo": "aceptacion"}
   ]}
```

**Corrección (2026-10-14).** La certeza de estos solapes debe ser `secondary`. El validador (`validateBrandsData`, `src/card-validation/data.ts`) solo admite `secondary` en solapes; lo comprobó la variante 4 de §3.5. Aunque la fuente sea oficial de la red, el solape se declara `secondary` para cumplir el contrato actual. Los bloques de la diff de arriba quedan corregidos así. El campo `tipo` no lo valida el validador; la variante 5 muestra que lo acepta. El servicio no lo usa, así que es documentación.

**[PENDIENTE E11] Condición de aplicación:** confirmar la correspondencia con una copia vigente de E11. La copia disponible está archivada (2023) y el PDF original tiene fecha de modificación de 2022. Sin esa confirmación, estos dos solapes no se añaden.

Los textos de Doc 06 para `elo` y `bc-global` no existen todavía. Hasta que se aprueben, el servicio mostraría el identificador de red en bruto. **Esa es una dependencia de Doc 06.**

### 6.4 Etiqueta GPN

**[PENDIENTE GPN]** Decisión separada de PD-02 y PD-04. Ningún solape GPN se retira como consecuencia de PD-02 ni de la selección PD-04-A.

- En la fuente secundaria E23, la sigla GPN enlaza con *Gerbang Pembayaran Nasional*, un esquema de Indonesia. Ninguna fuente pública localizada atribuye prefijos 60–63 a ese esquema con una lista verificable.
- **Propuesta pendiente:** retirar GPN de **todos** los avisos visibles. Las entradas `gpn` se retiran de los datos (ver §6.2) y la entrada `REDES_VISIBLES.gpn` de Doc 06 queda sin uso.
- **Doc 06 no se modifica ahora.** La actualización de `REDES_VISIBLES` y de los casos que mencionan «otra red (GPN)» pasa por control de cambios (§7).

### 6.5 Criterios para mantener, retirar o ampliar cada aviso

| Aviso | Criterio para mantener | Criterio para retirar | Criterio para ampliar |
|---|---|---|---|
| Solape Dankort 4571 | Fuente oficial de la red sobre el BIN | Fuente oficial que deje de documentarlo | No se propone ampliar |
| Solape RuPay 65 | Documento oficial de la red con el prefijo | Sin documento oficial vigente | Ampliar solo con prefijos documentados por la red |
| Solape Troy 65 | Documento oficial o confirmación de la red | Sin documento oficial vigente | Troy 36, 2205 y 9792 (E24) **no se proponen**: E24 no es institucional |
| Solapes GPN | Ninguno localizado | [PENDIENTE GPN] Solo por decisión formal sobre GPN | No se propone |
| Solape RuPay 60 | Ninguno localizado. [SELECCIONADA TEMPORALMENTE: PD-04-A] Se conserva | Solo por decisión formal sobre PD-04 | No se propone |
| Solape RuPay 81 | Ninguno localizado. [SELECCIONADA TEMPORALMENTE: PD-04-A] Se conserva | Solo por decisión formal sobre PD-04 | No se propone |
| Elo y BC Global (65) | E11 vigente | E11 no confirmada o sin copia vigente | Ver §6.3 |
| Conflicto C1 | Evidencia de que el prefijo 55 tiene dos asignaciones | Confirmación de una única asignación | No se propone ampliar |
| Conflicto C2 | Mantener mientras no haya evidencia de la red | Evidencia primaria de la red que atribuya el rango | No se propone ampliar |
| Conflicto C6 | Ver §9, incierto 3 | Ver §9, incierto 3 | No se propone ampliar |

---

## 7. Dependencias de aprobación de Documento 06

Los cambios siguientes requieren control de cambios de Doc 06 **antes** de aplicar `draft-0.9`:

1. **Texto de longitud** (§5.2): E7 y E9.
2. **`REDES_VISIBLES`:** retirar `gpn` [PENDIENTE GPN]; añadir `elo` y `bc-global` [PENDIENTE E11] si §6.3 se aprueba.
3. **Avisos de solape** A5 y A6 (§6.1): confirmar que el texto se mantiene y que la clasificación co-marcado, aceptación y procesamiento no cambia el texto visible.
4. **Texto de C2** en la presentación [NO SELECCIONADA: PD-02-B; bajo la alternativa A el texto vigente no cambia]: «Aviso: este intervalo figura para Discover y para UnionPay en fuentes públicas. Está pendiente de verificar.» solo debe reemplazarse si se elige B por un texto que diga que la atribución es provisional a UnionPay.
5. **Texto de C6** [EN ESPERA: C6 neutro, condicionado a una decisión formal futura sobre PD-04] (§8.6): redacción neutra. Mientras PD-04-A esté vigente, se mantiene el texto vigente. Afecta a P14.
6. **Expectativas de presentación afectadas** (fixture `card-presentation-expectations.draft-0.8.json`): PR04 [PENDIENTE E11]; PR06 y O01 ([NO SELECCIONADA: PD-02-B] C2; [PENDIENTE GPN]); P01 ([NO SELECCIONADA: PD-02-B] retirada de la candidata parcial de Discover; [PENDIENTE GPN]); P03 ([PENDIENTE GPN]); P14 ([EN ESPERA: C6 neutro, condicionado a una decisión formal futura sobre PD-04]). P10 y F18 no cambian.

Ninguno de estos cambios de texto se ha aplicado.

---

## 8. Diff propuesto por archivo

### 8.1 `docs/datos/card-brands.draft-0.9.json` (no creado)

*Estado: [PROPUESTA TÉCNICA]. Las filas de Discover y UnionPay de 622126 son [NO SELECCIONADA: PD-02-B]. Las filas de solapes dependen de PD-04, de GPN o de E11, según se indica.*

Cambios por entrada:

| Entrada | Cambio |
|---|---|
| `discover-6011` | [SELECCIONADA TEMPORALMENTE: PD-04-A] Conservar solape `discover-6011-rupay-60` |
| `discover-622126-622925` | [NO SELECCIONADA: PD-02-B] **Retirar entrada completa** (la atribución pasa a `unionpay-622126-622925`). Con la alternativa A seleccionada, la entrada se conserva |
| `discover-65` | Conservar `discover-65-rupay` y `discover-65-troy`. [PENDIENTE E11] Añadir `discover-65-elo` y `discover-65-bc-global` si §6.3 se confirma |
| `unionpay-62` | [PENDIENTE GPN] Retirar solape `unionpay-62-gpn` |
| `unionpay-81` | [SELECCIONADA TEMPORALMENTE: PD-04-A] Conservar solape `unionpay-81-rupay`. Conservar C6 (§9.2, punto 3) |
| `unionpay-810000-817199` | [SELECCIONADA TEMPORALMENTE: PD-04-A] Conservar solape `unionpay-81-block-rupay`. Conservar C6 |
| `unionpay-622126-622925` | [NO SELECCIONADA: PD-02-B] **Añadir entrada** (§3.3) |
| `visa-4` | Sin cambios |
| `mc-*`, `amex-*`, `diners-*` | Sin cambios |

Conteos [MEDICIÓN ANTERIOR, alternativa B y retiradas pendientes]: entradas de rango 16 → 16 (−1 de Discover, +1 de UnionPay). Solapes 8 → 3 (se retiran 5 y se conservan 3); si se cumple la condición de §6.3, se añaden 2 y el total es 5. Con PD-02-A y PD-04-A, el número de solapes RuPay no cambia; los solapes GPN siguen pendientes.

Campo `notas` de `discover-65`: se mantiene el texto actual, que dice que DIS-T no declara solapes en 6559. No se modifica.

### 8.2 Sección `fuentes` de `card-brands.draft-0.9.json` [PBOC: solo alternativa B; DGN-IDF: pendiente de E11; D1: PD-08 pendiente]

```diff
+ {"id": "PBOC-CUP-1", "nombre": "Banco Popular de China, sucursal de Changsha, «¿Qué es la tarjeta estándar UnionPay?»", "url": "http://changsha.pbc.gov.cn/changsha/130060/130066/2172097/index.html", "tipo": "oficial de banco central (página divulgativa regional)", "fechaPublicacion": "2015-12-31", "fechaConsulta": "2026-10-12", "urlVerificada": true},
+ {"id": "PBOC-CUP-2", "nombre": "Banco Popular de China, sucursal de Xining, mismo título", "url": "https://xining.pbc.gov.cn/xining/118296/2929364/118304/2728091/index.html", "tipo": "oficial de banco central (página divulgativa regional)", "fechaPublicacion": "2013-12-30", "fechaConsulta": "2026-10-12", "urlVerificada": true},
+ {"id": "DGN-IDF", "nombre": "Discover Global Network, «International Card Identification Features» (copia archivada 2023-10-21)", "url": "https://web.archive.org/web/20231021210245/https://www.discoverglobalnetwork.com/content/dam/discover/en_us/dgn/docs/international-card-identification-features.pdf", "tipo": "oficial de la red (copia de tercero)", "edicion": "IOP# 33845, © 2019, modificado 2022-06-17", "fechaConsulta": "2026-10-12", "urlVerificada": false},
- {"id": "D1", …}
+ {"id": "D1", "nombre": "Fuente confidencial no autorizada. No utilizada.", "tipo": "no utilizada"}
```

**Sobre D1:** la entrada actual de `fuentes` (en `draft-0.8`, congelado) incluye el título del documento confidencial y su descripción. El responsable comunicó la propuesta de sustitución por una descripción neutra (2026-10-14). **[PROPUESTA TÉCNICA] Pendiente de aprobación explícita (PD-08). Sigue requiriendo control de cambios de los datos y de Doc 05 §2.2 (congelado).** Ver §9.2, punto 5.

`DGN-IDF` se marca `urlVerificada: false` porque la URL original ya no sirve el PDF y la copia es archivada.

### 8.3 Sección `conflictos` de `card-brands.draft-0.9.json` [NO SELECCIONADA: PD-02-B]

```diff
 {"id": "C2",
-  "descripcion": "Rango 622126–622925 (Discover en S1) dentro de UnionPay (62).",
-  "representacion": "Rango discover-622126-622925 con C2.",
+  "descripcion": "Rango 622126–622925: atribución provisional a UnionPay según fuentes del banco central de China. Antes figuraba como Discover según S1.",
+  "representacion": "Entrada unionpay-622126-622925 con C2. La entrada de Discover se retira.",
   "efecto": "Números que empiezan por 622126–622925: 'provisional' UnionPay con C2 pendiente. Ya no 'ambiguous'.",
-  "estado": "PENDIENTE. No se resuelve por especificidad."
+  "estado": "PENDIENTE de evidencia de la red. No es verified-primary."}
```

[NO SELECCIONADA: PD-02-B] La descripción de C2 usa el término «provisional» y ya no «ambiguous». C2 no se marca como resuelto.

### 8.4 Documento 05 (no modificado) — cambios según la alternativa elegida

Cambios de contenido necesarios en futuras versiones, no ahora:

- [PENDIENTE E11 y PD-02-B] §2.1: incluir `DGN-IDF` y `PBOC-CUP-1/2`.
- [PENDIENTE PD-08] §2.2: neutralizar la descripción de D1 (ver §8.2).
- [NO SELECCIONADA: PD-02-B] §4: tabla de datos. Discover pierde 622126–622925; UnionPay gana el mismo intervalo. Solapes según §6.2 y sus decisiones pendientes.
- [NO SELECCIONADA: PD-02-B] §5: C2 pasa a atribución provisional a UnionPay. C6 según PD-04 (§11.6).
- [PENDIENTE E11] §6: la lista de prefijo 65 se amplía con Elo y BC Global si §6.3 se confirma.

### 8.5 Casos y fixtures (no modificados)

- **91 casos (`card-validation-cases.draft-0.8.json`)** [MEDICIÓN ANTERIOR, alternativa B y retiradas pendientes]: 25 casos con cambio, medidos en el Anexo C.1: 7 de estado (O01, O02, O05, PR06, P01, P02, CE02) y 18 de razones o solapes. Los solapes de Elo y BC Global afectan a P11, P12, P13, PD08 y PD09 (Anexo C.4). Bajo la alternativa A seleccionada, los 7 casos de estado no cambian; los 18 de razones o solapes solo cambiarían si se decide PD-04 o GPN.
- **Expectativas de presentación (`card-presentation-expectations.draft-0.8.json`)** [MEDICIÓN ANTERIOR]: con c1–c5: O01, P01, P03, P14 y PR06. Con c6: además PR04 (Anexo C.2).
- **Fixtures sintéticos:** sin cambio. No usan `draft-0.8`.

Los recuentos de este apartado son los medidos en el Anexo C. Sustituyen a la búsqueda textual de versiones anteriores.

### 8.6 C6: redacción neutra [EN ESPERA: C6 neutro, condicionado a una decisión formal futura sobre PD-04]

**Registro (2026-10-15): [EN ESPERA].** La redacción neutra de C6 no se descarta ni se elimina como propuesta. **No se aplica mientras PD-04-A mantenga la advertencia RuPay.** Su posible aplicación queda condicionada a una decisión formal futura que autorice retirar la advertencia y revise las dependencias: Doc 05 §3, §10.3 y §11; Doc 06 A4 y el texto de C6 en `texts.ts`; la expectativa P14; los solapes `unionpay-81-rupay` y `unionpay-81-block-rupay`; y la descripción de C6 en los datos.

La decisión actual no autoriza modificar datos, expectativas, código, pruebas, interfaz ni otros documentos. La redacción neutra solo describe la incertidumbre de atribución sin afirmar que RuPay tenga asignado el rango. **Conservar la advertencia de forma temporal no demuestra que su fundamento técnico sea correcto:** la atribución a RuPay sigue sin respaldo primario verificable.

- **[EN ESPERA: C6 neutro, condicionado a una decisión formal futura sobre PD-04] Datos, `conflictos`, C6, `descripcion`:** sustituir por «Incertidumbre de atribución del prefijo de dos dígitos 81 entre tarjetas UnionPay documentadas por UP-BRAND y JCB-MER y el bloque 810000–817199 que atribuye a UnionPay el procesador S5. Las fuentes disponibles no demuestran asignaciones de IIN/BIN completas compartidas. No se declara ninguna colisión.» Se quita la mención a RuPay, porque la única fuente que la sostenía (S1) no tiene cita.
- **[EN ESPERA: C6 neutro, condicionado a una decisión formal futura sobre PD-04] Doc 06, `AVISO_CONFLICTO.C6`:** sustituir «Aviso: el prefijo 81 figura también para RuPay en una fuente secundaria. La atribución de rangos está pendiente.» por «Aviso: la atribución de rangos del prefijo 81 está pendiente de verificar.» **No se modifica ahora.** Requiere control de cambios de Doc 06. Mientras PD-04-A esté vigente, el texto vigente de C6 y la advertencia RuPay se mantienen sin cambio.
- **Expectativas afectadas:** solo **P14** en `card-presentation-expectations.draft-0.8.json` contiene el texto exacto de C6 (comprobado con búsqueda exacta). Su expectativa literal cambiaría al aplicar el texto nuevo, y la de P14 debe reescribirse a mano.
- **Riesgo:** si el texto neutro se aprueba sin revisar P14, la expectativa quedará desactualizada.

---

## 9. Riesgos de regresión y lista de cambios inciertos

### 9.1 Riesgos de regresión

1. [NO SELECCIONADA: PD-02-B] **Cambio de estado en 4 casos de C2:** de `ambiguous` a `provisional`. Su expectativa literal se redactará a mano (§3.4).
2. **Pérdida de avisos y de razones:** 18 casos cambian solo sus razones o solapes (Anexo C.1). Dependen de GPN (pendiente) y de una retirada futura de RuPay (alternativa B de PD-04, no seleccionada). Con PD-04-A no ocurren. No están aprobados y deben aprobarse caso a caso.
3. [CONDICIONADA a C2] [MEDICIÓN ANTERIOR] **Certeza de la candidata UnionPay:** baja de `official-scope-limited` a `secondary` en 622126, 622925 y 6221260000000000 (Anexo C.3). Ninguna candidata sube de certeza.
4. **Campo `tipo`:** comprobado: el validador lo acepta (§3.5, variante 5). El servicio no lo usa.
5. **Dependencia de Doc 06 pendiente:** si los textos no se aprueban antes, el servicio mostrará identificadores en bruto (`elo`, `bc-global`) o textos que ya no corresponden a los datos.
6. [NO SELECCIONADA: PD-02-B] **Eliminación de la entrada `discover-622126-622925`:** cualquier caso no listado que dependa de Discover en ese intervalo fallaría.

### 9.2 Cambios inciertos o que necesitan acceso autorizado

| # | Asunto | Qué falta para cerrarlo |
|---|---|---|
| 1 | Certeza de la atribución a UnionPay | [CONDICIONADA a C2] Recomendación de `secondary`. No se aplica mientras la candidata parcial de Discover genere `ambiguous`. Con `official-scope-limited` (variante 2, §3.5) se mantendría la certeza actual; no se elige porque la fuente es un banco central |
| 2 | Confirmación de E11 para Elo y BC Global | Una copia vigente de E11, no archivada |
| 3 | Texto de C6 | [EN ESPERA: C6 neutro, condicionado a una decisión formal futura sobre PD-04] Redacción neutra de C6 (§8.6). Mientras PD-04-A esté vigente, C6 mantiene su texto vigente. Requiere control de cambios de Doc 06 y reescribir P14 |
| 4 | Compatibilidad con `validateBrandsData` | **Comprobado:** rechaza certeza distinta de `secondary` en solapes (corregido en §6.3); no comprueba claves desconocidas como `tipo`; no valida `fuentes` ni sus referencias. Las referencias de `fuentes` deberán verificarse en la fase de datos |
| 5 | Descripción de D1 en `fuentes` y en Doc 05 §2.2 | Decisión del responsable y control de cambios de Doc 05 |
| 6 | Certeza `verified-primary` para Mastercard (bloques 222100–272099 y 510000–559999) | Documentos oficiales de Mastercard Rules con alcance global (E01, E02) existen, pero solo como copias archivadas. Hace falta una edición vigente, y mastercard.us responde 403 a clientes no navegadores. **Candidato futuro, no propuesto** |
| 7 | Recuentos de casos afectados | Pendiente de medición exacta con los comandos de §9.3. Los recuentos de §8.5 son búsqueda textual y pueden dejar fuera casos |
| 8 | Solape Troy 36, 2205 y 9792 | Fuente institucional de BKM o Troy. E24 no basta |
| 9 | C4 (subrango 300–305 de Diners) | No se propone cambio. Requiere tabla de rangos restringida o registro ISO (E26) |
| 10 | Longitudes de Visa, Discover (17–19) y Diners (15, 17–19) | Fuente primaria pública. No existe. Se conservan (§5) |
| 11 | Prefijos de GPN | Lista oficial del esquema (Bank Indonesia, ASPI). No localizada |
| 12 | Elo y BC Global: ¿más prefijos? | No localizados |
| 13 | PD-02: prefijos parciales `62` y `622` | [SELECCIONADA] Alternativa A: conservar el comportamiento actual. La alternativa B queda [NO SELECCIONADA] (§11.5). Sus consecuencias se describen en §3.4 y en el Anexo C, como historial |
| 14 | PD-04: advertencia RuPay | [SELECCIONADA TEMPORALMENTE] Alternativa A: conservar la advertencia. Una retirada futura requiere decisión formal (§11.6) |
| 15 | GPN: retirada de solapes y avisos | [PENDIENTE] Decisión separada de PD-02 y PD-04 (§6.4) |

---

### 9.3 Comandos recomendados para confirmar los recuentos (no ejecutados como medición)

Comandos existentes en el proyecto:

- `npm run test:functional`: ejecuta los 91 casos (`tests/functional/cases-91.test.ts`) contra los datos compilados. Sirve para confirmar qué expectativas cambian al aplicar la propuesta en una rama y con las expectativas revisadas.
- `npm run test:presentation`: expectativas de presentación (`tests/presentation/renderer.test.ts`), que incluye PR04, PR06, O01, P01, P03 y P14.
- `npm test`: suite completa.
- `node tools/desk-model/ts_dump.js <datos.json> <entradas.json>`: vuelca la respuesta completa del servicio para una lista de entradas. Permite comparar `draft-0.8` con la propuesta en una carpeta de trabajo, sin escribir en el proyecto. **Es el método recomendado para medir los recuentos antes de aprobar.**

Antes de ejecutar cualquiera de ellos hacen falta: (a) la aprobación de esta propuesta; (b) datos candidatos fuera del proyecto o en una rama; (c) un lote de entradas que incluya los 91 casos y los fixtures PM, CO y PL.

**Ejecutado en esta revisión (2026-10-14):** `ts_dump.js` sobre 10 datasets y 75 entradas, en la carpeta de trabajo, sin escribir en el proyecto. Comprobado: con los datos congelados reproduce la salida de `draft-0.8` byte a byte. Los resultados están en el Anexo C. No se ha ejecutado `npm test` ni `test:functional` con datos candidatos, porque esos scripts leen los datos del proyecto.

## 10. Estado

- **Documento:** propuesta de control de cambios, pendiente de revisión y aprobación explícita.
- **`draft-0.9`:** no creado. No aprobado.
- **Datos, servicio, casos, fixtures, Documentos 05, 06 y 07, `draft-0.8`:** sin modificar.
- **Interfaz:** no implementada ni autorizada.
- **Decisiones (2026-10-15):** PD-02 [SELECCIONADA] alternativa A. PD-01 [CONDICIONADA a C2]. PD-04 [SELECCIONADA TEMPORALMENTE] alternativa A (conservar la advertencia RuPay). GPN [PENDIENTE], separada de PD-02 y PD-04. Esta selección no autoriza implementación ni modifica datos.
- **Revisión de 2026-10-14:** §3.5 (simulación), §5.2 (redacción de E7 y E9), §6.3 (corrección de certeza de solapes), §8.6 (C6 neutro), §9.2 y §9.3.
- **C6 neutro (2026-10-15): [EN ESPERA].** No se descarta ni se aplica mientras PD-04-A mantenga la advertencia RuPay. Su aplicación requiere una decisión formal futura sobre PD-04 y la revisión de sus dependencias (§8.6). No autoriza cambios en datos, expectativas, código, pruebas, interfaz ni otros documentos.
- **Registro de PD-04 (2026-10-15): [SELECCIONADA TEMPORALMENTE], alternativa A.** Decisión: conservar temporalmente la advertencia RuPay. Motivo: evitar modificar una política aprobada sin una decisión formal. Limitación probatoria: la selección no demuestra que la atribución a RuPay sea correcta ni que la evidencia disponible sea suficiente. Estado de la evidencia: atribución pendiente de respaldo suficiente y de revisión posterior. Alcance: decisión de política y documentación; no equivale a autorización de implementación. Consecuencia: no se retira la advertencia por esta decisión; cualquier cambio futuro requerirá una decisión formal y evidencia apropiada. No es una aprobación global del Documento 08.
- **Historial de estados corregidos (2026-10-15).** Se sustituyeron estas frases de estado por las etiquetas vigentes; el texto anterior queda aquí como registro:
  - §0, item 5, y §9.2, punto 1: «Adoptada como recomendación por el responsable: `secondary`. Pendiente de aprobación final» → [CONDICIONADA a C2].
  - §9.2, punto 3: «Adoptado por el responsable: conservar C6 con redacción neutra» → [EN ESPERA: C6 neutro, condicionado a una decisión formal futura sobre PD-04].
  - §9.2, punto 13: «Decisión de producto» (sin selección) → [SELECCIONADA] alternativa A.
  - §8.6: «propuesta, adoptada por el responsable» → [EN ESPERA: C6 neutro, condicionado a una decisión formal futura sobre PD-04].
  - §11.5 y §11.6: «decisión pendiente, dos alternativas» → [SELECCIONADA] A en PD-02 y [PENDIENTE] en PD-04.
  - §3.5: variantes A a E → variantes 1 a 5 (equivalencias en la nota de la sección).
- **Aprobaciones necesarias antes de aplicar:** (a) esta propuesta; (b) control de cambios de Doc 06 (§7); (c) control de cambios de Doc 05 (§8.4); (d) confirmación de los inciertos 1, 2, 3, 4 y 5 (§9.2); (e) decisión formal de cualquier retirada futura de la advertencia RuPay (PD-04) y resolución de GPN; (f) copia vigente de E11 para Elo y BC Global; (g) revisión de las expectativas afectadas (Anexo C) y, al aplicar, ejecución de la suite completa.

## 11. Propuestas documentales (fase de 2026-10-15)

**Convención:** todo lo de esta sección es **propuesta** o **decisión pendiente**. Nada está aprobado salvo las selecciones de PD-02 (alternativa A) y de PD-04 (alternativa A, temporal) comunicadas por el usuario. No se modifican datos, Documentos 05, 06 ni 07, expectativas, código ni pruebas. PD-02 se registra como [SELECCIONADA] alternativa A (§11.5). PD-04 queda [SELECCIONADA TEMPORALMENTE] alternativa A, y GPN queda [PENDIENTE].

### 11.1 PD-01: certeza `secondary` para la atribución de UnionPay en `622126–622925` (propuesta) [CONDICIONADA a C2]

**Redacción propuesta para Doc 05 §3 (nota de justificación):**

> La atribución provisional del intervalo 622126–622925 a UnionPay se sustenta en dos páginas públicas de sucursales del Banco Popular de China (2013 y 2015), que describen ese rango como BIN de las tarjetas estándar UnionPay. Estas fuentes no proceden de la red ni del emisor, por lo que **no confirman directamente la atribución**. Se clasifican como `secondary`. Su alcance declarado es el de las tarjetas estándar emitidas por miembros de UnionPay, según esas páginas. La atribución no es verificación primaria ni declara exclusividad del rango, y la coincidencia con Discover registrada en S1 sigue sin resolverse.

**Estado (2026-10-15): [CONDICIONADA a C2].** No se aplica mientras la candidata parcial de Discover siga generando `ambiguous`. No se presenta como implementada.

**Por qué `secondary` y no `official-scope-limited`.** Según Doc 05 §3.6, `official-scope-limited` requiere una «fuente oficial de la red o de un procesador». Un banco central no es ninguna de las dos cosas. Por tanto la clasificación consistente con la definición vigente es `secondary`.

**Limitaciones que deben acompañar la nota:** antigüedad (2013 y 2015), carácter divulgativo, texto en chino y ausencia de un documento de la red que confirme el rango.

**Afecta a:** entrada nueva `unionpay-622126-622925` (`certeza`), Doc 05 §3, §4 y §5, y las expectativas O01, O02, O05 y PR06 (texto «respaldada por fuentes secundarias»).

### 11.2 PD-05: redacción de E7 y E9 [PROPUESTA TÉCNICA] (no sustituye al texto vigente)

El texto vigente de E7 y E9 es «La longitud es compatible con {marcas}.» (Doc 06 §2.1, `render.ts` líneas 84 y 89). La propuesta separa tres niveles:

| Nivel | Qué dice | Dónde aparece |
|---|---|---|
| Compatibilidad de longitud | Si la longitud del número coincide con las longitudes configuradas | Línea Entrada (E7 y E9) |
| Identificación de marca | Qué marca se asigna | Solo línea Marca (M1–M5) |
| Certeza de la atribución | Con qué fuente se respalda | Solo línea Marca (M4), con «respaldada por…» o «con evidencia de…» |

**Texto provisional propuesto:** «La longitud coincide con el formato previsto para {marcas}. No confirma la marca.»

**Observación para la revisión.** «Previsto» no indica quién lo prevé. Alternativa a valorar: «La longitud coincide con el formato configurado para {marcas}. No confirma la marca.» Cualquiera de las dos debe pasar la guarda de redacción de `tests/presentation/renderer.test.ts` (sin «válida», «identificada», «confirmada» ni «existe»).

**Dependencias comprobadas (solo lectura):**

- Expectativas de presentación con el texto vigente: **PR02, PR03, PR04 y PR05**.
- Fixtures sintéticos con el texto vigente: **PM01, PM02, PM15 y PM16** (E7) y **PM03, PM04, PM07 y PM08** (E9). El fixture `card-presentation-mixed-length.synthetic.json` usa sus propios datos, así que los cambios de `card-brands` no le afectan, pero sí el cambio de texto.
- Los fixtures plural y cause-order no contienen el texto.
- El número de casos que Doc 06 atribuye a E7 (24) es un dato documental que no se ha vuelto a medir en esta fase.

### 11.3 PD-07: revisión de fuentes cada 12 meses (propuesta, no vigente)

**Texto propuesto:** «Las fuentes de `card-brands` se revisan cada 12 meses desde su fecha de consulta registrada. Intervalo inicial propuesto; pendiente de aprobación. No es una política vigente.»

- **No se asigna ninguna fecha de próxima revisión** hasta que se apruebe. Las fechas de consulta existentes (2026-10-12) son las que constan en los datos; no se inventan fechas de verificación.
- **Afecta a:** campos de `fuentes` en una futura versión de datos, y Doc 05 §2.1 en un control de cambios.

### 11.4 PD-08: descripción neutra de D1 [PROPUESTA TÉCNICA]

**Texto propuesto para la entrada D1 de `fuentes` y para Doc 05 §2.2:** «Fuente confidencial no autorizada. No utilizada como evidencia; su contenido no se reproduce.»

- **Ubicaciones que necesitan control de cambios:**
  - `docs/datos/card-brands.draft-0.8.json`, entrada `"id": "D1"` (línea 167) y su campo de uso.
  - `docs/05-validacion-tarjetas.md` §2.2 (línea 68), que contiene el título y debe sustituirse por el texto neutro.
  - Las referencias del Doc 05 en las líneas 22, 119, 275 y 277 describen el no uso y pueden mantenerse.
- **Estado del título en los archivos congelados:** permanece en el archivo de datos y en el Doc 05 hasta que se aplique el cambio. No se ha modificado ahora.

### 11.5 PD-02: prefijos parciales `62` y `622` [SELECCIONADA: alternativa A]

**Estado (2026-10-15):** el usuario seleccionó la alternativa A: conservar el comportamiento actual de los prefijos parciales. Se respetan estas consecuencias: se conserva la candidata parcial de Discover `622126–622925`; O01, O02, O05 y PR06 siguen `ambiguous`; P01, P02 y CE02 no cambian; no se retira la entrada de Discover. **Esta selección no autoriza implementación ni modifica datos.**

Las dos alternativas se comparan sobre los mismos resultados medidos [MEDICIÓN ANTERIOR].

Las dos alternativas se comparan sobre los mismos resultados medidos.

**[SELECCIONADA] Alternativa A: conservar la política actual para los prefijos parciales.** Se mantiene la entrada de Discover `622126–622925` y no se añade la entrada provisional de UnionPay.

| Caso | Efecto |
|---|---|
| O01, O02, O05 y PR06 | Siguen `ambiguous` (Discover con C2 y UnionPay). C2 no se resuelve |
| P01, P02 y CE02 | Sin cambio: `indeterminate` por `other-brand-may-match:discover` |
| Doc 05 §10.3 y nota de CE02 | Coherentes con la política actual |

Consecuencia: la propuesta de C2 y PD-01 no se aplican. C2 sigue siendo una ambigüedad sin resolver [CONDICIONADA a C2: la resolución futura de C2 podrá reabrir esta decisión].

**[NO SELECCIONADA] Alternativa B: retirar la candidata parcial de Discover y permitir UnionPay como marca provisional cuando corresponda.** Se retira la entrada de Discover y se añade la de UnionPay. Se conserva íntegra como historial.

| Caso | Efecto medido |
|---|---|
| O01, O02, O05 y PR06 | `ambiguous` → `provisional` UnionPay, con `pending-conflict:C2`. Con PD-01 la certeza de la candidata baja a `secondary` |
| P01, P02 y CE02 | `indeterminate` → `provisional` UnionPay. La certeza de la candidata sigue en `official-scope-limited` |
| Expectativa P01 | Cambia de «Por ahora coincide con UnionPay, pero Discover sigue siendo posible» al texto de M4 |
| Doc 05 §10.3 y nota de CE02 | Deben cambiar. La nota de CE02 quedaría obsoleta y el caso habría que redefinirlo, no solo actualizarlo |

**Consideraciones para la decisión** (no son una recomendación de elección):

- **Clasificación:** con la entrada de Discover retirada, la regla del §7.4 da `provisional` para entradas incompletas de un solo rango. Es el mismo comportamiento que tienen hoy `4` (F18), `81` (P14) y `378282246` (POL00) en el fixture aprobado.
- **Certeza:** no sube en ningún caso. En P01, P02 y CE02 sigue en `official-scope-limited`.
- **Mensaje:** se pasa de decir que Discover sigue siendo posible a mostrar «Marca provisional: UnionPay». Es una decisión del responsable, no un efecto automático de la clasificación.

**Cambios de código o datos que no se aplican aquí:** clasificación, mensaje visible y datos.

### 11.6 PD-04: advertencia RuPay [SELECCIONADA TEMPORALMENTE: alternativa A]

**Registro (2026-10-15): [SELECCIONADA TEMPORALMENTE], alternativa A.** Decisión: conservar temporalmente la advertencia RuPay. Motivo: evitar modificar una política aprobada sin una decisión formal. Limitación probatoria: la selección no demuestra que la atribución a RuPay sea correcta ni que la evidencia disponible sea suficiente. Estado de la evidencia: atribución pendiente de respaldo suficiente y de revisión posterior. Alcance: decisión de política y documentación; no equivale a autorización de implementación. Consecuencia: no se retira la advertencia por esta decisión; la redacción vigente de C6 y los solapes asociados no se modifican. No es una aprobación definitiva de la atribución ni del Documento 08.

Doc 05 §3 (línea 87) y §11 (línea 441) declaran aprobado el comportamiento de `81` con advertencia RuPay. Doc 05 §10.3 (línea 321) incluye también la advertencia RuPay de `6011`. La propuesta de retirar estas advertencias es la alternativa B, no seleccionada.

**[SELECCIONADA TEMPORALMENTE] Alternativa A: conservar la advertencia actual hasta obtener evidencia suficiente.**

- Se mantienen los solapes `unionpay-81-rupay`, `unionpay-810000-817199` y `discover-6011-rupay-60`.
- No cambia C6 ni su texto vigente (Doc 06 A4 y `texts.ts`). Ese texto dice «figura también para RuPay en una fuente secundaria», que describe fielmente la fila de S1.
- P14, F02, F03, F04, CE03, CE04, P09, PD02, PD05 y PD06 no cambian.
- **Deuda documentada:** la fila de S1 que sostiene la advertencia no tiene cita. Debe quedar explícito en Doc 05 que la advertencia es política aprobada sin respaldo primario.

**[NO SELECCIONADA] Alternativa B: retirar la advertencia mediante un cambio explícito de política. Se conserva como historial.**

| Caso | Efecto medido |
|---|---|
| P14 (`81`) | Pierde el solape RuPay. Mantiene `pending-conflict:C6`. La expectativa de presentación cambia el aviso de C6 y el de RuPay |
| F02, CE03 (`810000`); F03 (`817199`); F04, CE04 (`817200`) | Pierden el solape RuPay en las razones |
| P09 (`60`), PD02, PD05, PD06 (RuPay 60) | Pierden el solape RuPay 60. Estado sin cambio |
| P15 (`8`) | Pierde el solape de bloque. Estado sin cambio |

**Documentos que cambian con la Alternativa B:**

- Doc 05 §3 (línea 87), §10.3 (línea 321) y §11 (línea 441), por cambio explícito de política.
- Doc 06 A4 (línea 127) y `texts.ts` línea 14, con el texto neutro de Doc 08 §8.6.
- La descripción de C6 en los datos.
- Las expectativas P14, F02, F03, F04, CE03, CE04, P09, PD02, PD05 y PD06, que deben reescribirse a mano.

### 11.7 C2: corrección del mensaje (propuesta) [NO SELECCIONADA: PD-02-B; bajo la alternativa A el texto vigente no cambia]

**Problema:** el aviso vigente de C2 (`texts.ts` línea 12 y Doc 06 A2, línea 125) dice «figura para Discover y para UnionPay en fuentes públicas». Ese mensaje es incorrecto si se adopta la Alternativa B, porque ya no hay una entrada de Discover para el intervalo.

**Texto propuesto para la Alternativa B:** «Aviso: este intervalo figura en fuentes públicas de banco central para tarjetas UnionPay. La atribución a la red está pendiente de verificar.»

**Con la Alternativa A** el texto vigente describe correctamente la situación y no debe cambiar.

**Cambios documentales necesarios con la Alternativa B:**

- Doc 06 A2 (línea 125) y los ejemplos de PR06 y O01 (líneas 231 y 311).
- Doc 05 §5 (tabla de C2 y nota posterior).
- La descripción de C2 en `conflictos` de los datos.
- Expectativas O01 y PR06 del fixture, a mano.

### 11.8 Elo y BC Global [PENDIENTE E11] (no se incorporan entradas)

**Estado de la evidencia.** E11 solo se conoce por copias archivadas de 2019 (modificación de 2022) y de 2023. No hay copia vigente en el espacio de trabajo. **La incorporación sigue pendiente hasta tener una copia vigente de E11.**

**Problema de presentación.** `REDES_VISIBLES` en `texts.ts` solo define `rupay`, `troy`, `dankort` y `gpn`. Sin cambios, las salidas mostrarían `elo` y `bc-global` en bruto. Esto se comprobó en la medición de PR04.

**Propuesta de etiquetas legibles (provisional).** «Elo» y «BC Global», que son los nombres de las marcas tal como aparecen en E11. No se añade ninguna atribución comercial.

**Texto de aviso (provisional).** Puede reutilizarse la plantilla A5 vigente, sin texto nuevo: «Aviso: este prefijo también aparece en fuentes para {red}. Es una advertencia de prefijo, no una colisión confirmada.» Así se evita un texto nuevo que atribuya nada.

**Cambios documentales necesarios en Doc 06:**

- §2.4, fila A5 (línea 128): plantilla sin cambio. Añadir las etiquetas «Elo» y «BC Global» a la lista de redes visibles (línea 131 de la lista `{red}`).
- §2.4, nota de «otra red (GPN)» (línea 131): retirar GPN si se aprueba la retirada de los avisos GPN. Es otra decisión, pendiente.
- §5.2, PR04 (línea 219 aprox.): actualizar solo si se incorporan los solapes.
- `src/card-presentation/texts.ts`, `REDES_VISIBLES`: añadir las dos etiquetas. No se modifica ahora.

### 11.9 Dependencias entre Documentos 05, 06 y 08

| Asunto | Doc 05 | Doc 06 | Doc 08 | Datos y código |
|---|---|---|---|---|
| PD-01 (certeza UnionPay) [CONDICIONADA a C2] | §3, §4, §5 | Sin cambio (M4 ya usa «respaldada por fuentes secundarias») | §11.1 | Entrada nueva y expectativas O01, O02, O05, PR06 (solo si se resuelve C2 con B) |
| PD-02 (prefijos parciales) [SELECCIONADA: A] | §10.3, §11 | Sin cambio con A. Con B: ejemplos PR06 y O01 | §11.5 | Con A: ninguna. Con B: entradas de Discover y UnionPay; P01, P02, CE02 |
| PD-04 (advertencia RuPay) [SELECCIONADA TEMPORALMENTE: A] | §3, §10.3, §11 | A4 y C6 (sin cambio con A) | §11.6 | Con A: ninguna. Con B: solapes de 81 y 60; P14, F02–F04, CE03, CE04, P09, PD02, PD05, PD06 |
| C2 (mensaje) [NO SELECCIONADA: B] | §5 | A2 y ejemplos | §11.7 | `texts.ts` y conflictos |
| PD-05 (E7 y E9) | — | §2.1, E7 y E9 | §11.2 | `render.ts`; PR02–PR05; PM01–PM04, PM07, PM08, PM15, PM16 |
| Elo y BC Global | §6 | §2.4, §5.2 | §11.8 | `REDES_VISIBLES` y entradas `discover-65`, pendientes |
| PD-08 (D1) | §2.2 | — | §11.4 | Entrada `D1`, línea 167 |
| PD-07 (revisión) | §2.1 | — | §11.3 | Campos de `fuentes` |

### 11.10 Cambios reservados para una futura rama (no ejecutados)

- **Datos:** `card-brands.draft-0.9.json` (no creado): [NO SELECCIONADA: B] entrada nueva de UnionPay y retirada de la de Discover; [PD-04-A: solapes RuPay conservados; PENDIENTE GPN] solapes; [PENDIENTE E11] Elo y BC Global; [PROPUESTA TÉCNICA] campos de vigencia y descripción neutra de D1 (PD-08).
- **Código:** `texts.ts` (`AVISO_CONFLICTO.C2` [NO SELECCIONADA: B], `AVISO_CONFLICTO.C6` [EN ESPERA: C6 neutro, condicionado a una decisión formal futura sobre PD-04] y `REDES_VISIBLES` [PENDIENTE GPN y E11]) y `render.ts` (líneas 84 y 89, si cambia E7 o E9 [PROPUESTA TÉCNICA]).
- **Pruebas y fixtures:** expectativas de presentación PR02–PR06, O01, P01, P03, P04, P14; fixtures PM01–PM08, PM15 y PM16; las expectativas de los casos afectados en `card-validation-cases`; `tests/support/load.ts`, cuya ruta `BRANDS_PATH` está fijada a `draft-0.8` y debe parametrizarse para probar un candidato.
- **Documentos:** Doc 05 (§§2.2, 3, 4, 5, 10.3 y 11) y Doc 06 (§§2.1, 2.4, 5.2) según las alternativas elegidas.

### 11.11 Riesgos y evidencia insuficiente

- **Certeza de UnionPay.** Decisión, no hecho: las fuentes son de banco central, antiguas y divulgativas.
- **E11.** Sin copia vigente. Elo y BC Global no pueden aprobarse.
- **Advertencia RuPay.** Aprobada como política en Doc 05, pero sin cita primaria. La selección PD-04-A la conserva temporalmente; no demuestra la atribución a RuPay. Retirarla requiere una decisión formal.
- **Prefijos parciales.** La alternativa B [NO SELECCIONADA] deja a P01, P02 y CE02 con un mensaje más afirmativo sin que la evidencia sea más fuerte.
- **Variantes de §3.5.** Las variantes 1 a 5 son experimentos de simulación. No son las alternativas A y B de PD-02.
- **E7 y E9.** Se comprobaron las dependencias en fixtures, pero el número de casos de Doc 06 (24) no se volvió a medir.
- **Recuentos.** Los de la medición anterior (25 casos, 7 de estado, 18 de razones o solapes, 21 de 26 expectativas) se mantienen como resultados previos. No se han vuelto a ejecutar en esta fase.

## Anexo C. Matriz de resultados (reproducible)

> **Nota de estado (2026-10-15):** las mediciones de este anexo corresponden a la **alternativa B de PD-02** y a las retiradas de GPN (pendientes) y de RuPay (no seleccionadas por PD-04-A). No representan el comportamiento seleccionado (alternativa A). Bajo la alternativa A, los casos de C2 (O01, O02, O05, PR06, P01, P02 y CE02) no cambian.

**Método.** Las salidas se obtienen con `tools/desk-model/ts_dump.js` (sin modificar) sobre datos candidatos construidos en una carpeta de trabajo fuera del proyecto. Se comparan 75 entradas únicas: las de los 91 casos y las de las 26 expectativas de presentación. Comprobación previa: la salida con los datos congelados `card-brands.draft-0.8.json` es idéntica byte a byte a la salida de los datos base copiados.

**Causa.** Cada cambio (c1–c6) se aplica por separado y se atribuye a las entradas que cambian. Si un cambio solo cambia una entrada junto con otro, se marca como par (c4+c5). Es la única interacción detectada. Los textos de Doc 06 no se modifican en la simulación; la presentación usa los textos vigentes.

**Cambios de datos del conjunto propuesto** [c1 = alternativa B de PD-02; c2 a c5 = retiradas RuPay (alternativa B de PD-04, no seleccionada) o GPN (pendiente); c6 = pendiente de E11]: c1 (retirar `discover-622126-622925` y añadir `unionpay-622126-622925` con `secondary`), c2 (retirar `discover-6011-rupay-60`), c3 (retirar `unionpay-62-gpn`), c4 (retirar `unionpay-81-rupay`), c5 (retirar `unionpay-81-block-rupay`) y c6 (añadir `discover-65-elo` y `discover-65-bc-global`, condicionado a E11).

### C.1 Casos del archivo de 91 con cambio (propuesta sin c6) [MEDICIÓN ANTERIOR]

Total: **25 casos**. Cambio de estado: 7 (O01, O02, O05, PR06, P01, P02, CE02). Cambio de razones o solapes sin cambio de estado: 18.

| Caso | Entrada | Qué cambia | Causa | Antes: estado | Después: estado | Antes: candidatas | Después: candidatas |
|---|---|---|---|---|---|---|---|
| CE01 | `622124` | razones, solapes | c3 | provisional [not-verified-primary:official-scope-limited, overlap-out-of-scope:gpn:secondary] | provisional [not-verified-primary:official-scope-limited] | unionpay/match/official-scope-limited (solapes: gpn:match) | unionpay/match/official-scope-limited |
| CE02 | `622` | estado, candidatas/certeza/conflictos | c1, c3 | indeterminate [other-brand-may-match:discover] | provisional [not-verified-primary:official-scope-limited] | discover/partial (solapes: gpn:match); unionpay/match/official-scope-limited (solapes: gpn:match) | unionpay/match/official-scope-limited |
| CE03 | `810000` | razones, solapes | c4+c5 | provisional [not-verified-primary:secondary, pending-conflict:C6, overlap-out-of-scope:rupay:secondary] | provisional [not-verified-primary:secondary, pending-conflict:C6] | unionpay/match/secondary/C6 (solapes: rupay:match) | unionpay/match/secondary/C6 |
| CE04 | `817200` | razones, solapes | c4 | provisional [not-verified-primary:official-scope-limited, pending-conflict:C6, overlap-out-of-scope:rupay:secondary] | provisional [not-verified-primary:official-scope-limited, pending-conflict:C6] | unionpay/match/official-scope-limited/C6 (solapes: rupay:match) | unionpay/match/official-scope-limited/C6 |
| F02 | `810000` | razones, solapes | c4+c5 | provisional [not-verified-primary:secondary, pending-conflict:C6, overlap-out-of-scope:rupay:secondary] | provisional [not-verified-primary:secondary, pending-conflict:C6] | unionpay/match/secondary/C6 (solapes: rupay:match) | unionpay/match/secondary/C6 |
| F03 | `817199` | razones, solapes | c4+c5 | provisional [not-verified-primary:secondary, pending-conflict:C6, overlap-out-of-scope:rupay:secondary] | provisional [not-verified-primary:secondary, pending-conflict:C6] | unionpay/match/secondary/C6 (solapes: rupay:match) | unionpay/match/secondary/C6 |
| F04 | `817200` | razones, solapes | c4 | provisional [not-verified-primary:official-scope-limited, pending-conflict:C6, overlap-out-of-scope:rupay:secondary] | provisional [not-verified-primary:official-scope-limited, pending-conflict:C6] | unionpay/match/official-scope-limited/C6 (solapes: rupay:match) | unionpay/match/official-scope-limited/C6 |
| O01 | `622126` | estado, candidatas/certeza/conflictos | c1, c3 | ambiguous [overlapping-match] | provisional [not-verified-primary:secondary, pending-conflict:C2] | discover/match/secondary/C2 (solapes: gpn:match); unionpay/match/official-scope-limited (solapes: gpn:match) | unionpay/match/secondary/C2 |
| O02 | `622925` | estado, candidatas/certeza/conflictos | c1, c3 | ambiguous [overlapping-match] | provisional [not-verified-primary:secondary, pending-conflict:C2] | discover/match/secondary/C2 (solapes: gpn:match); unionpay/match/official-scope-limited (solapes: gpn:match) | unionpay/match/secondary/C2 |
| O03 | `622926` | razones, solapes | c3 | provisional [not-verified-primary:official-scope-limited, overlap-out-of-scope:gpn:secondary] | provisional [not-verified-primary:official-scope-limited] | unionpay/match/official-scope-limited (solapes: gpn:match) | unionpay/match/official-scope-limited |
| O04 | `622125` | razones, solapes | c3 | provisional [not-verified-primary:official-scope-limited, overlap-out-of-scope:gpn:secondary] | provisional [not-verified-primary:official-scope-limited] | unionpay/match/official-scope-limited (solapes: gpn:match) | unionpay/match/official-scope-limited |
| O05 | `6221260000000000` | estado, candidatas/certeza/conflictos | c1, c3 | ambiguous [overlapping-match] | provisional [not-verified-primary:secondary, pending-conflict:C2] | discover/match/secondary/C2 (solapes: gpn:match); unionpay/match/official-scope-limited (solapes: gpn:match) | unionpay/match/secondary/C2 |
| P01 | `62` | estado, candidatas/certeza/conflictos | c1, c3 | indeterminate [other-brand-may-match:discover] | provisional [not-verified-primary:official-scope-limited] | discover/partial (solapes: gpn:match); unionpay/match/official-scope-limited (solapes: gpn:match) | unionpay/match/official-scope-limited |
| P02 | `622` | estado, candidatas/certeza/conflictos | c1, c3 | indeterminate [other-brand-may-match:discover] | provisional [not-verified-primary:official-scope-limited] | discover/partial (solapes: gpn:match); unionpay/match/official-scope-limited (solapes: gpn:match) | unionpay/match/official-scope-limited |
| P03 | `622124` | razones, solapes | c3 | provisional [not-verified-primary:official-scope-limited, overlap-out-of-scope:gpn:secondary] | provisional [not-verified-primary:official-scope-limited] | unionpay/match/official-scope-limited (solapes: gpn:match) | unionpay/match/official-scope-limited |
| P09 | `60` | solapes | c2 | indeterminate [prefix-incomplete] | indeterminate [prefix-incomplete] | discover/partial (solapes: rupay:match) | discover/partial |
| P14 | `81` | razones, solapes | c4+c5 | provisional [not-verified-primary:official-scope-limited, pending-conflict:C6, overlap-out-of-scope:rupay:secondary] | provisional [not-verified-primary:official-scope-limited, pending-conflict:C6] | unionpay/match/official-scope-limited/C6 (solapes: rupay:match) | unionpay/match/official-scope-limited/C6 |
| P15 | `8` | solapes | c4+c5 | indeterminate [prefix-incomplete] | indeterminate [prefix-incomplete] | unionpay/partial (solapes: rupay:partial) | unionpay/partial |
| PD02 | `6011111111111117` | razones, solapes | c2 | provisional [not-verified-primary:secondary, overlap-out-of-scope:rupay:secondary] | provisional [not-verified-primary:secondary] | discover/match/secondary (solapes: rupay:match) | discover/match/secondary |
| PD03 | `6200000000000005` | razones, solapes | c3 | provisional [not-verified-primary:official-scope-limited, overlap-out-of-scope:gpn:secondary] | provisional [not-verified-primary:official-scope-limited] | unionpay/match/official-scope-limited (solapes: gpn:match) | unionpay/match/official-scope-limited |
| PD04 | `6262320002000067` | razones, solapes | c3 | provisional [not-verified-primary:official-scope-limited, overlap-out-of-scope:gpn:secondary] | provisional [not-verified-primary:official-scope-limited] | unionpay/match/official-scope-limited (solapes: gpn:match) | unionpay/match/official-scope-limited |
| PD05 | `6011000991543426` | razones, solapes | c2 | provisional [not-verified-primary:secondary, overlap-out-of-scope:rupay:secondary] | provisional [not-verified-primary:secondary] | discover/match/secondary (solapes: rupay:match) | discover/match/secondary |
| PD06 | `6011950006020887` | razones, solapes | c2 | provisional [not-verified-primary:secondary, overlap-out-of-scope:rupay:secondary] | provisional [not-verified-primary:secondary] | discover/match/secondary (solapes: rupay:match) | discover/match/secondary |
| POL05 | `6205500000000000004` | razones, solapes | c3 | provisional [not-verified-primary:official-scope-limited, overlap-out-of-scope:gpn:secondary] | provisional [not-verified-primary:official-scope-limited] | unionpay/match/official-scope-limited (solapes: gpn:match) | unionpay/match/official-scope-limited |
| PR06 | `622126` | estado, candidatas/certeza/conflictos | c1, c3 | ambiguous [overlapping-match] | provisional [not-verified-primary:secondary, pending-conflict:C2] | discover/match/secondary/C2 (solapes: gpn:match); unionpay/match/official-scope-limited (solapes: gpn:match) | unionpay/match/secondary/C2 |

### C.2 Expectativas de presentación con cambio

Base (datos vigentes): las 26 coinciden con el fixture. Con la propuesta sin c6, coinciden 21 de 26.

| Expectativa | Entrada | Cambia con c1–c5 | Cambia con c6 | Causa |
|---|---|---|---|---|
| PR04 | `6559510000246645` | no | sí | c6 |
| PR06 | `622126` | sí | no | c1, c3 |
| P01 | `62` | sí | no | c1, c3 |
| O01 | `622126` | sí | no | c1, c3 |
| P14 | `81` | sí | no | c4+c5 |
| P03 | `622124` | sí | no | c3 |

Lectura de C.2: los 5 cambios con c1–c5 son esperados, porque los textos de C2 y GPN dejarían de ser verdad en las variantes evaluadas, y el texto de C6 solo cambiaría con una retirada de PD-04; los textos vigentes siguen mostrándolos. Por eso el aviso de C2 de O01 y PR06 y el de C6 de P14 deben cambiar en Doc 06 antes de aplicar. Con c6, la expectativa PR04 además muestra las etiquetas en bruto `elo` y `bc-global`, porque Doc 06 no tiene texto para ellas.

### C.3 Certeza

- **Candidatas cuya certeza sube:** ninguna, en ninguna de las 75 entradas.
- **Candidatas cuya certeza baja:** la candidata UnionPay en tres entradas: `6221260000000000` unionpay: official-scope-limited → secondary; `622126` unionpay: official-scope-limited → secondary; `622925` unionpay: official-scope-limited → secondary. La certeza mínima del resultado no cambia en esas entradas, porque antes la candidata de Discover ya tenía `secondary`.

### C.4 Solapes añadidos con c6

Entradas donde cambian los solapes (no el estado): `65`, `6559`, `6500`, `6559510000246645`, `6559510000247148`. Los casos afectados son P11, P12, P13, PD08 y PD09, y la expectativa PR04.
