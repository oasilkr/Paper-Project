import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parse } from '../markdown.mjs';
import { arrange } from '../template.mjs';

const VISUAL = `Un botón.

## Demostración

\`\`\`html playground raised
<x-uno raised>Uno</x-uno>
\`\`\`

## Cuándo usarlo

Para algo.

## Uso básico

\`\`\`html demo
<x-uno>Uno</x-uno>

<script type="module">
  import '@peipers/x-uno';
</script>
\`\`\`

## Ejemplos

### Otro

\`\`\`html demo
<x-uno raised>Dos</x-uno>
\`\`\`

## Anatomía

\`\`\`html anatomy
<x-uno>Uno</x-uno>
\`\`\`

1. **Superficie** (\`:host\`): el fondo.

## Estructura interna

\`\`\`html structure
<slot></slot>
\`\`\`

## Estilos internos

<!-- css :host -->

## Personalización

Con variables.

## Estados

| Estado | Qué lo activa |
| --- | --- |
| Normal | nada |

## Accesibilidad

Es un botón.

## Encaja con

- En una fila. <!-- prueba: uno en una fila -->

## Dependencias

- \`x-dos\`: la onda.

## Diferencias con Polymer

Ninguna a la vista.

## Limitaciones

No es un enlace.
`;

const PACKAGE = { name: 'x-uno', kind: 'visual', origin: 'Polymer', needs: new Map([['x-dos', { modules: ['x-dos'], types: false }]]) };
const proof = (name) => (name === 'uno en una fila' ? 'compat.test.ts' : undefined);
const arranged = (text, about = {}) => arrange(parse(text, 'x-uno.md'), { ...PACKAGE, ...about }, { proof });
/** Los problemas, uno por línea. */
const problems = (text, about) => {
  try {
    arranged(text, about);
  } catch (error) {
    return error.message.split('\n');
  }
  return [];
};
/** La línea en la que empieza una sección, contada en el texto. */
const at = (title) => VISUAL.split('\n').indexOf(`## ${title}`) + 1;
const without = (title) => VISUAL.replace(new RegExp(`## ${title}\\n[\\s\\S]*?(?=\\n## |$)`), '');

test('las secciones salen en el orden oficial, con las que pone el generador', () => {
  assert.deepEqual(
    arranged(VISUAL).map(({ title }) => title),
    ['', 'Demostración', 'Cuándo usarlo', 'Instalación', 'Uso básico', 'Ejemplos', 'API', 'Anatomía', 'Estructura interna', 'Estilos internos', 'Personalización', 'Estados', 'Accesibilidad', 'Encaja con', 'Dependencias', 'Diferencias con Polymer', 'Limitaciones', 'Cambios', 'Pruebas'],
  );
});

test('una sección obligatoria que falta se dice por su nombre', () => {
  assert.deepEqual(problems(without('Accesibilidad')), ['x-uno.md: falta la sección «Accesibilidad»']);
  assert.deepEqual(problems(without('Anatomía')), ['x-uno.md: falta la sección «Anatomía»']);
});

test('a uno sin dibujo no se le pide anatomía, y sí casos límite', () => {
  const said = problems(VISUAL.replace(/## (Anatomía|Estructura interna|Estilos internos|Personalización|Estados)\n[\s\S]*?(?=\n## )/g, ''), { kind: 'data' });
  assert.deepEqual(said, ['Configuración', 'Entrada y salida', 'Casos límite', 'Errores', 'Complejidad'].map((title) => `x-uno.md: falta la sección «${title}»`));
});

test('a uno compartido no se le piden las secciones de los datos: si le hacen falta, las lleva', () => {
  const about = { name: 'x-base', kind: 'shared', origin: 'Paper', needs: new Map() };
  const titles = ['Configuración', 'Entrada y salida', 'Casos límite', 'Errores', 'Complejidad'];
  const said = (() => { try { arrange(parse('Uno.\n', 'x.md'), about); } catch ({ message }) { return message; } })();
  for (const title of titles) assert.doesNotMatch(said, new RegExp(`«${title}»`));
  assert.match(said, /«Ejemplos»/);
});

test('uno propio de Paper no lleva diferencias con Polymer', () => {
  assert.deepEqual(problems(VISUAL, { origin: 'Paper' }), [`x-uno.md:${at('Diferencias con Polymer')}: sobra la sección «Diferencias con Polymer»`]);
  assert.ok(arranged(without('Diferencias con Polymer'), { origin: 'Paper' }).some(({ title }) => title === 'Procedencia'));
});

test('una sección que no es de la plantilla, o repetida, no pasa', () => {
  assert.match(problems(`${VISUAL}\n## Trucos\n\nUno.`)[0], /sobra la sección «Trucos»/);
  assert.match(problems(`${VISUAL}\n## Limitaciones\n\nOtra vez.`)[0], /«Limitaciones» está dos veces/);
});

test('las que pone el generador no se escriben a mano', () => {
  assert.match(problems(`${VISUAL}\n## API\n\nTablas.`)[0], /«API» la pone el generador/);
});

test('todos los problemas de una vez', () => {
  assert.equal(problems(without('Accesibilidad').replace(/## Cuándo usarlo\n\nPara algo\.\n/, '')).length, 2);
});

test('cada dependencia, con su porqué; ni una más ni una menos', () => {
  assert.deepEqual(problems(VISUAL.replace('- `x-dos`: la onda.', '- `x-tres`: nada.')), [`x-uno.md:${at('Dependencias')}: falta por qué usa \`x-dos\``, `x-uno.md:${at('Dependencias')}: \`x-tres\` no es una dependencia`]);
});

test('lo que se afirma en «Encaja con» lleva una prueba que existe', () => {
  assert.match(problems(VISUAL.replace(' <!-- prueba: uno en una fila -->', ''))[0], /«En una fila\.» no dice qué prueba lo respalda/);
  assert.match(problems(VISUAL.replace('prueba: uno en una fila', 'prueba: inventada'))[0], /no hay ninguna prueba que se llame «inventada»/);
});

test('el uso básico enseña qué hay que importar', () => {
  assert.match(problems(VISUAL.replace("import '@peipers/x-uno';", ''))[0], /«Uso básico».*import '@peipers\/x-uno'/);
});

test('cada ejemplo corre: su apartado lleva código', () => {
  assert.match(problems(VISUAL.replace('### Otro\n\n```html demo\n<x-uno raised>Dos</x-uno>\n```', '### Otro\n\nTexto.'))[0], /«Otro» no tiene ningún ejemplo/);
});

test('la anatomía lleva su leyenda, y cada parte, a qué apunta', () => {
  assert.match(problems(VISUAL.replace('1. **Superficie** (`:host`): el fondo.', ''))[0], /leyenda/);
  assert.match(problems(VISUAL.replace('(`:host`)', ''))[0], /«Superficie» no dice a qué apunta/);
  // La preparación del dibujo no es otra anatomía.
  assert.deepEqual(problems(VISUAL.replace('1. **Superficie**', '```js anatomy\nlisto();\n```\n\n1. **Superficie**')), []);
});
