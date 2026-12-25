# Especificación de la documentación oficial de Paper

Es la especificación original (secciones 4 a 19) con los cambios aprobados el 24 de diciembre de 2026 ya dentro. Las secciones 1 a 3 del texto original no se recibieron. Lo que cambia respecto al original va marcado con **Cambio**.

## Cambios aprobados

| N.º | Cambio | Dónde |
| --- | --- | --- |
| C1 | La API sale del código, no se escribe a mano. Todo lo que aparezca en una tabla tiene descripción, y de cada evento se dice si burbujea. | 5.7 |
| C2 | Los ejemplos se prueban solos, dentro de las pruebas de la biblioteca. | 15 |
| C3 | Sección «Cuándo usarlo», con cuándo no y en qué se diferencia de los parecidos. | 5.3 |
| C4 | Sección «Encaja con»: en qué otras piezas se ha probado, con la prueba que lo demuestra. | 12 |
| C5 | Diferencias con Polymer y cambios por versión. | 5.8 |
| C6 | Guía visual: esquinas de 2 px, fila marcada en gris, 8 px de separación. | 16.1 |
| C7 | Uso con Angular, navegadores compatibles y limitaciones conocidas. | 4, 5.8 |
| C8 | La documentación va en `documentation/`: `docs/` guarda documentos ya aprobados, y algunos no pueden salir de Paper-Project. | 4 |
| C9 | Se añaden las familias `app-*` y `font-*`. `gold-*` queda fuera: no tiene elementos. | 4, 17 |
| C10 | Una página por paquete, no por etiqueta: hay 145 etiquetas en 111 paquetes. | 5 |
| C11 | Atributos y propiedades van juntos en una tabla: casi siempre son lo mismo con dos nombres. | 5.7 |
| C12 | Habrá tema oscuro (decidido el 24 de diciembre de 2026). Hasta que estén sus colores, solo el claro: los comunes no están definidos en un solo sitio. | 6, 16 |
| C13 | Los pilotos son tres: `paper-button`, `paper-autocomplete` (compuesto) e `iron-sort` (no visual). | 17, 19 |
| C14 | Páginas estáticas que genera un script propio, hechas con piezas de Paper. Sin framework ni dependencias nuevas. | 4, 16 |

## 4. Estructura

**Cambio (C8, C9, C14).** No había un sitio de documentación. Se crea con esta estructura, que se irá llenando por fases:

```text
documentation/
├── index                       portada
├── changes                     cambios por versión
├── getting-started/            introduction, installation, usage, theming
├── components/
│   ├── paper/  iron/  neon/  app/  font/
│   └── index                   inventario, generado
├── foundations/                typography, colors, elevation, motion, design-tokens, visual-guide
├── guides/                     architecture, shadow-dom, accessibility, styling, frameworks, browsers, contributing
└── project/                    especificación, auditoría, arquitectura y plantilla (solo en Paper-Project)
```

- No se introduce ningún framework.
- `project/` no se copia a Paper. Lo demás, sí.
- La documentación es privada, como los dos repositorios. Hacerla pública necesita antes una licencia.

## 5. Plantilla obligatoria por componente

**Cambio (C10).** Cada paquete tiene su página, con las secciones que le correspondan. Si trae varias etiquetas (`paper-input` y `paper-textarea`), todas van en la misma.

### 5.1. Encabezado

Nombre, paquete, descripción breve, estado de implementación, categoría, procedencia (de Polymer o propio de Paper) y dependencias.

### 5.2. Demostración interactiva

El componente funcionando, con controles que lo cambian al momento: interruptores para los booleanos, listas para las opciones, campos de texto y de número, y selectores de color. Debajo, el código que corresponde a lo que se ve. Si no se puede, se dice por qué y se usan ejemplos fijos.

### 5.3. Cuándo usarlo

**Cambio (C3).** Para qué es, para qué no, y qué componente usar en su lugar.

### 5.4. Instalación e importación

El comando y las rutas reales. No se inventan nombres de paquetes. Si uno no está publicado, cómo usarlo desde el repositorio.

### 5.5. Uso básico

El ejemplo más pequeño que funciona, completo: con su importación.

### 5.6. Ejemplos

Los que tengan sentido para el componente: variantes, composición con otros, formularios, contenido que cambia, deshabilitado, personalización, uso con JavaScript y casos especiales. Nada que el componente no haga.

### 5.7. API pública

**Cambio (C1, C11).** Sale del código. Si a algo le falta la descripción, se escribe en el comentario del componente, nunca en la página: así la ven también los editores.

| Tabla | Columnas |
| --- | --- |
| Atributos y propiedades | nombre, tipo, valor de serie, descripción; y si se refleja o es de solo lectura |
| Métodos | nombre, parámetros, lo que devuelve, descripción |
| Eventos | nombre, tipo, `detail`, si burbujea, si sale del shadow root, si se puede cancelar, descripción |
| Slots | nombre, descripción |
| CSS parts | nombre, elemento, descripción |
| Variables CSS | nombre, valor de serie, descripción |

Se omiten las tablas vacías y los miembros privados.

### 5.8. Procedencia y límites

**Cambio (C5, C7).** Diferencias con el original de Polymer, si lo hay; cambios por versión; y limitaciones conocidas.

## 6. Anatomía

Solo en los componentes visuales. Se dibuja con el componente de verdad, no con una copia, y cada parte lleva un número y su explicación. Solo las partes que existen. Tiene que verse bien en el teléfono y en el escritorio, sin imágenes de fuera.

**Cambio (C12).** El tema oscuro queda pendiente.

## 7. Estructura interna

El HTML del shadow DOM, según `render()`: elementos, condicionales, slots y partes. Se simplifican solo las expresiones que estorben, se explican las condiciones y se avisa de que no es lo que escribe quien usa el componente. Se comprueba contra el componente en marcha.

## 8. Estilos internos

Cómo está construido: disposición, elevación, bordes, letra, transiciones y variables que hereda. Con los fragmentos de CSS que ayuden, sacados del código.

## 9. Personalización

Solo por los medios que admite: variables CSS, partes, atributos y estilos sobre el propio elemento. Sin selectores que intenten atravesar el shadow DOM.

## 10. Estados

Solo los que existen. De cada uno: qué lo activa, qué cambia a la vista, qué propiedad lo controla, qué evento produce y qué dice al lector de pantalla.

## 11. Accesibilidad

Papel, atributos ARIA, teclado, orden de tabulación, foco, etiquetas, movimiento reducido, contraste y formularios. No se afirma que cumple una norma si no se ha comprobado. Si aparece una deficiencia se corrige, con una prueba que falle antes, y se apunta en la auditoría. Si el arreglo depende de una decisión, se apunta y se pregunta.

## 12. Dependencias y composición

El árbol con los nombres reales y por qué se usa cada una.

**Cambio (C4).** Se añade «Encaja con»: los contenedores en los que se ha probado, cada uno con la prueba que lo demuestra. Es la regla de la biblioteca: todas las piezas calzan entre sí solo con el marcado.

## 13. Componentes no visuales

Filtrar, ordenar, agrupar, paginar, guardar… No llevan anatomía. En su lugar: objetivo, configuración, entrada y salida, ejemplos ejecutables, casos límite, errores, complejidad, limitaciones y pruebas.

## 14. Componentes de animación

En `neon-*` se añade: elemento de origen y de destino, duración, espera, aceleración, fotogramas, dirección, ciclo de vida, eventos, cancelación, interrupción y `prefers-reduced-motion`. Con demostraciones que funcionen.

## 15. Calidad de los ejemplos

Con nombres reales, coherentes con el código, fáciles de copiar, sin dependencias de más, con HTML semántico y pequeños: cada uno explica una cosa.

**Cambio (C2).** El código que se lee es el que corre en la página, y las pruebas de la biblioteca lo abren y comprueban que hace lo que dice.

## 16. Navegación y diseño

Barra lateral por familias, buscador, paso entre páginas, índice de cada página, código con colores y botón para copiarlo, y que se adapte a la pantalla. Con el aspecto de Paper y hecha con sus componentes. Sin bibliotecas visuales de fuera.

**Cambio (C12).** Un solo tema, el claro, hasta que se decidan los colores del oscuro.

### 16.1. Guía visual

**Cambio (C6).** Las medidas que comparten las piezas de Paper, para que las nuevas no se salgan:

- Esquinas de 2 px en tarjetas y listas, como `paper-card`.
- La fila marcada, en gris: `rgba(0, 0, 0, 0.12)`.
- 8 px de separación por encima y por debajo de una lista.

## 17. Orden de trabajo

**Cambio (C9, C13).** No se documenta todo a la vez:

1. Auditoría del repositorio.
2. Inventario de componentes.
3. Arquitectura de la documentación.
4. Plantilla oficial.
5. Pilotos: `paper-button`, `paper-autocomplete` e `iron-sort`.
6. Validación de la plantilla.
7. El resto de `paper-*`.
8. `iron-*`.
9. `neon-*`.
10. `app-*` y `font-*`.
11. Primeros pasos, fundamentos y guías.
12. Auditoría de consistencia, y validación de ejemplos y enlaces.

## 18. Cuándo está terminada una página

- Describe el componente real y no inventa nada.
- Sus ejemplos funcionan, y lo comprueba una prueba.
- Su API está completa: todo tiene descripción.
- Explica cuándo usarlo, su anatomía y su estructura interna, si le corresponden.
- Explica cómo se personaliza, sus estados y su accesibilidad.
- No tiene enlaces rotos.
- Sigue la plantilla: el generador no la publica si falta una sección obligatoria.

## 19. Entrega inicial

**Cambio (C13).** Exclusivamente:

1. La auditoría del repositorio.
2. El inventario de componentes.
3. La propuesta de arquitectura.
4. La plantilla oficial.
5. Las tres páginas piloto.
