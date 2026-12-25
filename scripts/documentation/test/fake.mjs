// Una biblioteca de mentira con dos paquetes, y la página de uno de ellos: lo que usan las pruebas.

export const API = {
  properties: [
    { name: 'raised', attribute: 'raised', type: 'boolean', default: 'false', reflects: true, readonly: false, description: 'Con sombra.' },
    { name: 'type', attribute: 'type', type: "'button' | 'submit'", default: "'button'", reflects: false, readonly: false, description: 'Qué hace en un `form`.' },
    { name: 'minLength', attribute: 'min-length', type: 'number', default: '1', reflects: false, readonly: false, description: 'Cuántas letras.' },
    { name: 'sort', attribute: 'sort', type: 'string', default: "''", reflects: false, readonly: false, description: 'El orden.' },
    { name: 'pressed', attribute: 'pressed', type: 'boolean', default: 'false', reflects: true, readonly: true, description: 'Si se pulsa.' },
    { name: 'items', attribute: undefined, type: 'unknown[]', default: undefined, reflects: false, readonly: false, description: 'Los datos.' },
  ],
  methods: [{ name: 'validate', parameters: [{ name: 'value', type: 'string', optional: true }], returns: 'boolean', description: 'Si vale.' }],
  events: [{ name: 'change', type: 'Event', bubbles: true, composed: true, cancelable: false, detail: undefined, description: 'Al cambiar.' }, { name: 'active-changed', type: 'CustomEvent', bubbles: false, composed: false, cancelable: false, detail: '{ value: boolean }', description: 'Al activarse.' }],
  slots: [{ name: '', description: 'El rótulo.' }],
  parts: [{ name: 'field', owner: 'x-dos', description: 'El campo.' }],
  variables: [{ name: '--x-uno-color', default: '#fff', description: 'El fondo.' }],
};
export const packages = new Map([
  ['x-uno', { name: 'x-uno', family: 'x', kind: 'visual', origin: 'Polymer', category: 'Acciones', description: 'Uno', tags: ['x-uno'], modules: ['x-uno'], needs: new Map([['x-dos', { modules: ['x-dos'], types: false }]]), demo: true, tests: { page: true, files: [], names: ['hace esto', 'hace lo otro'] } }],
  ['x-dos', { name: 'x-dos', family: 'x', kind: 'visual', origin: 'Paper', category: 'Acciones', description: 'Dos', tags: ['x-dos'], modules: ['x-dos'], needs: new Map(), demo: false, tests: { page: false, files: [], names: [] } }],
]);
export const library = {
  version: '1.3.0',
  packages,
  elements: new Map([['x-uno', {}], ['x-dos', {}]]),
  specifier: (tag) => {
    if (!packages.has(tag)) throw new Error(`No hay ninguna etiqueta \`${tag}\``);
    return `@peipers/${tag}`;
  },
  api: () => API,
  sheet: async () => ':host { display: block; color: red }',
  folder: (name) => `elements/${name}`,
};
export const site = { library, changes: new Map([['x-uno', [{ version: '1.2.0', date: '23 de diciembre de 2026', text: 'Sin borde.' }]]]), pages: new Map([['x-dos', 'dist/documentation/components/x/x-dos.html']]), proof: () => 'x.test.ts' };

export const PAGE = `Un botón con ganas.

Y algo más que decir.

## Demostración

\`\`\`html playground raised type min-length sort=a|-b texto --x-uno-color
<x-uno raised>Uno</x-uno>
\`\`\`

## Cuándo usarlo

Para algo. Si no, \`x-dos\`.

## Uso básico

\`\`\`html demo
<x-uno>Uno</x-uno>

<script type="module">
  import '@peipers/x-uno';
</script>
\`\`\`

## Ejemplos

### Con otro

\`\`\`html demo
<x-dos id="otro"><x-uno raised>Dos</x-uno></x-dos>
\`\`\`

\`\`\`js check
equal(stage.children.length, 1);
\`\`\`

## Anatomía

\`\`\`html anatomy
<x-uno raised>Uno</x-uno>
\`\`\`

1. **Superficie** (\`:host\`, abajo): el fondo.

## Estructura interna

\`\`\`html structure
<slot></slot>
\`\`\`

## Estilos internos

<!-- css :host { color } -->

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

/** Un paquete sin etiqueta, y lo que exporta. */
const { properties, methods, events } = API;
export const EXPORTS = {
  classes: [{ name: 'BaseUno', mixin: false, from: '@peipers/x-base/uno.js', base: 'LitElement', summary: 'Lo que se pulsa.', api: { properties: [properties[0]], methods: [...methods, { name: '_pintar', reserved: true, parameters: [], returns: 'void', description: 'Lo que hace al pulsar.' }], events, slots: [], parts: [], variables: [] } }],
  functions: [{ name: 'suelta', from: '@peipers/x-base/uno.js', parameters: [{ name: 'uno', type: 'Element', optional: false }], returns: 'void', description: 'Lo suelta.' }],
  styles: [{ name: 'letraUno', from: '@peipers/x-base/letra.js', variables: ['--x-letra'], description: 'La letra normal.' }],
  constants: [{ name: 'MEDIDA', from: '@peipers/x-base/letra.js', type: 'number', description: 'Lo que mide.' }],
};
export const base = { name: 'x-base', family: 'x', kind: 'shared', origin: 'Paper', category: 'Compartido', description: 'Base', tags: [], modules: ['letra', 'uno'], needs: new Map(), demo: false, tests: { page: false, files: [], names: [] } };
export const sharedSite = (exports = EXPORTS) => ({ ...site, library: { ...library, packages: new Map(packages).set('x-base', base), exports: () => exports } });
export const SHARED = `Lo que tienen en común los que se pulsan.

## Cuándo usarlo

Para hacer uno propio.

## Uso básico

\`\`\`html demo
<mi-uno>Uno</mi-uno>

<script type="module">
  import { html } from 'lit';
  import { BaseUno } from '@peipers/x-base/uno.js';

  customElements.define('mi-uno', class extends BaseUno {});
</script>
\`\`\`

## Ejemplos

### Otro

\`\`\`html demo
<x-dos></x-dos>
\`\`\`

## Limitaciones

Ninguna.
`;
