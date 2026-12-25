import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parse } from '../markdown.mjs';
import { componentPage, importsOf, textPage } from '../page.mjs';
import { API, library, packages, PAGE, site } from './fake.mjs';

const make = (source = PAGE, name = 'x-uno', given = site) => componentPage(parse(source, 'x-uno.md'), name, given);
const section = (body, id) => new RegExp(`<section aria-labelledby="${id}">[\\s\\S]*?</section>`).exec(body)?.[0] ?? assert.fail(`no hay ninguna sección ${id}`);
const fails = async (promise) => promise.then(() => assert.fail('no ha fallado'), (error) => error.message);

test('la cabecera: nombre, qué es y sus datos', async () => {
  const { body, title, description } = await make();
  assert.equal(title, 'x-uno');
  assert.equal(description, 'Un botón con ganas.');
  assert.match(body, /<h1>x-uno<\/h1>\n<p class="lead">Un botón con ganas\.<\/p>/);
  for (const [name, value] of [['Paquete', '<code>@peipers/x-uno</code>'], ['Estado', 'Publicado, versión 1.3.0'], ['Categoría', 'Acciones'], ['Procedencia', 'Polymer'], ['Necesita', '1 paquete']]) assert.ok(body.includes(`<div><dt>${name}</dt><dd>${value}</dd></div>`), name);
  assert.match(body, /<p>Y algo más que decir\.<\/p>/);
});

test('el índice de la página, con los apartados de los ejemplos y de la API', async () => {
  const { index } = await make();
  assert.deepEqual(index.map(({ title }) => title).slice(0, 3), ['Demostración', 'Cuándo usarlo', 'Instalación']);
  assert.deepEqual(index.find(({ title }) => title === 'Ejemplos').children, [{ id: 'con-otro', title: 'Con otro' }]);
  assert.deepEqual(index.find(({ title }) => title === 'API').children.map(({ title }) => title), ['Atributos y propiedades', 'Métodos', 'Eventos', 'Slots', 'Partes', 'Variables CSS']);
});

test('instalación e importación, con el nombre de verdad', async () => {
  const install = section((await make()).body, 'instalacion');
  assert.match(install, /install<\/span>? ?@peipers\/x-uno|npm<\/span> install @peipers\/x-uno/);
  assert.match(install, /'@peipers\/paper\/x-uno\.js'/);
});

test('las tablas de la API', async () => {
  const api = section((await make()).body, 'api');
  assert.match(api, /<paper-cell><code>raised<\/code><span class="flags">se refleja<\/span><\/paper-cell><paper-cell><code>boolean<\/code><\/paper-cell><paper-cell><code>false<\/code><\/paper-cell><paper-cell>Con sombra\.<\/paper-cell>/);
  assert.match(api, /<code>pressed<\/code><span class="flags">se refleja, solo lectura<\/span>/);
  assert.match(api, /<code>items<\/code><span class="flags">solo propiedad<\/span><\/paper-cell><paper-cell><code>unknown\[\]<\/code><\/paper-cell><paper-cell>—<\/paper-cell>/);
  assert.match(api, /<code class="long">validate\(value\?: string\)<\/code><\/paper-cell><paper-cell><code>boolean<\/code>/);
  assert.match(api, /<code>change<\/code><\/paper-cell><paper-cell><code>Event<\/code><\/paper-cell><paper-cell>sí, y sale del shadow root<\/paper-cell><paper-cell>Al cambiar\.<\/paper-cell>/);
  assert.match(api, /<code>CustomEvent<\/code><span class="flags"><code class="long">detail: \{ value: boolean \}<\/code><\/span><\/paper-cell><paper-cell>no</);
  assert.match(api, /<paper-cell>sin nombre<\/paper-cell><paper-cell>El rótulo\./);
  assert.match(api, /<code>field<\/code><\/paper-cell><paper-cell><code>x-dos<\/code>|<code>field<\/code><\/paper-cell><paper-cell><a [^>]*><code>x-dos<\/code><\/a>/);
});

test('lo que hay que saber para leer la tabla de atributos va con ella, y con uno de los suyos', async () => {
  const api = section((await make()).body, 'api');
  assert.match(api, /<paper-table aria-label="Atributos y propiedades de x-uno">(?:(?!<paper-table)[\s\S])*<\/paper-table><\/paper-card>\n<p>En JavaScript, <code>min-length<\/code> es <code>minLength<\/code>\. Los que se reflejan cambian también en el HTML\.<\/p>\n<h3 id="metodos">/);
  const plain = { ...site, library: { ...library, api: () => ({ ...API, properties: API.properties.filter(({ name }) => name === 'type') }) } };
  assert.doesNotMatch(section((await make(PAGE.replace('raised type min-length sort=a|-b texto', 'type'), 'x-uno', plain)).body, 'api'), /En JavaScript|se reflejan/);
});

test('el árbol de dependencias va plegado, y solo si dice algo más que la lista', async () => {
  assert.doesNotMatch(section((await make()).body, 'dependencias'), /paper-tree/);
  const deep = new Map(packages).set('x-dos', { ...packages.get('x-dos'), needs: new Map([['x-tres', {}]]) }).set('x-tres', { ...packages.get('x-dos'), name: 'x-tres', tags: ['x-tres'] });
  const needs = section((await make(PAGE, 'x-uno', { ...site, library: { ...library, packages: deep } })).body, 'dependencias');
  assert.match(needs, /<paper-expansion-panel heading="Todo lo que trae" description="2 paquetes">\n<paper-tree [^>]*>\n<paper-tree-node label="x-dos" expanded>\n<paper-tree-node label="x-tres"><\/paper-tree-node>/);
});

test('una línea de código tan larga que pasa por debajo del botón de copiar no pasa', async () => {
  const long = `<x-uno raised>${'a'.repeat(80)}</x-uno>`;
  assert.match(await fails(make(PAGE.replace('<x-dos id="otro"><x-uno raised>Dos</x-uno></x-dos>', long))), /^x-uno\.md:\d+: una línea de código pasa de 90 letras: «<x-uno raised>aaa.*»$/);
  // Las comprobaciones no se ven.
  await make(PAGE.replace('equal(stage.children.length, 1);', `equal(stage.children.length, 1); // ${'a'.repeat(90)}`));
});

test('en la demostración, lo que ocupa todo el ancho tiene sitio; lo que va en línea mide lo suyo', async () => {
  assert.match(section((await make()).body, 'demostracion'), /<paper-card class="example playground wide"/);
  const inline = { ...site, library: { ...library, sheet: async () => ':host { display: inline-flex; color: red }' } };
  assert.match(section((await make(PAGE, 'x-uno', inline)).body, 'demostracion'), /<paper-card class="example playground" /);
  const fit = { ...site, library: { ...library, sheet: async () => ':host { display: flex; width: fit-content; color: red }' } };
  assert.match(section((await make(PAGE, 'x-uno', fit)).body, 'demostracion'), /<paper-card class="example playground" /);
});

test('una tabla vacía no sale', async () => {
  const bare = { ...site, library: { ...library, api: () => ({ ...API, methods: [], parts: [] }) } };
  const { index } = await make(PAGE, 'x-uno', bare);
  assert.deepEqual(index.find(({ title }) => title === 'API').children.map(({ title }) => title), ['Atributos y propiedades', 'Eventos', 'Slots', 'Variables CSS']);
});

test('lo que no tiene descripción para la página, y se dice todo de una vez', async () => {
  const silent = { ...API, slots: [{ name: '', description: undefined }], properties: [{ ...API.properties[0], description: undefined }, ...API.properties.slice(1)], events: [{ ...API.events[0], bubbles: undefined }] };
  const said = await fails(make(PAGE, 'x-uno', { ...site, library: { ...library, api: () => silent } }));
  assert.deepEqual(said.split('\n'), ['x-uno: el atributo `raised` no tiene descripción: se escribe en su comentario', 'x-uno: no sé si el evento `change` burbujea: no encuentro dónde se lanza', 'x-uno: el slot sin nombre no tiene descripción: se escribe en su comentario']);
});

test('un ejemplo corre tal cual se lee, y dice qué más importar', async () => {
  const { body } = await make();
  const examples = section(body, 'ejemplos');
  assert.match(examples, /<div class="stage">\n<x-dos id="otro"><x-uno raised>Dos<\/x-uno><\/x-dos>\n<\/div>/);
  assert.match(examples, /Además, importa <code>@peipers\/x-dos<\/code>/);
  assert.doesNotMatch(section(body, 'uso-basico'), /Además/);
});

test('una etiqueta que no existe, o un id repetido, no pasa', async () => {
  assert.match(await fails(make(PAGE.replaceAll('x-dos', 'x-tres').replace('- `x-tres`: la onda.', '- `x-dos`: la onda.'))), /x-uno\.md:\d+: No hay ninguna etiqueta `x-tres`/);
  assert.match(await fails(make(PAGE.replace('<x-uno raised>Dos</x-uno>', '<x-uno id="otro">Dos</x-uno>'))), /el id «otro» está dos veces/);
  assert.match(await fails(make(PAGE.replace('id="otro"', 'id="ejemplos"'))), /el id «ejemplos» está dos veces/);
});

test('las comprobaciones no se ven: van aparte, cada una con su ejemplo', async () => {
  const { body, checks } = await make();
  assert.doesNotMatch(body, /stage\.children/);
  const check = checks.find(({ type }) => type === 'example');
  assert.equal(check.code, 'equal(stage.children.length, 1);');
  assert.match(body, new RegExp(`<paper-card class="example" data-example="${check.example}">\\n<div class="stage">\\n<x-dos`));
});

test('los controles salen del tipo de cada atributo', async () => {
  const demo = section((await make()).body, 'demostracion');
  assert.match(demo, /<paper-toggle-button data-control="raised" checked><code>raised<\/code><\/paper-toggle-button>/);
  assert.match(demo, /<paper-dropdown-menu data-control="type"[^>]*label="type"[^>]*><paper-listbox slot="dropdown-content" attr-for-selected="value" selected="button">/);
  assert.match(demo, /<paper-input data-control="min-length" type="number" label="min-length"/);
  assert.match(demo, /<paper-listbox[^>]*selected=""><paper-item value="">sin ponerlo<\/paper-item><paper-item value="a">a<\/paper-item><paper-item value="-b">-b<\/paper-item>/);
  assert.match(demo, /<paper-input data-control="texto" label="Texto" value="Uno"/);
  assert.match(demo, /<paper-swatch-picker data-control="--x-uno-color"/);
  // Los controles parten del código que se ve: no va dos veces.
  assert.equal(demo.match(/Uno/g).length, 3);
});

test('un control que no es de su API no pasa', async () => {
  assert.match(await fails(make(PAGE.replace('playground raised', 'playground raced'))), /x-uno\.md:7: `raced` no es un atributo ni una variable de `x-uno`/);
});

test('los nombres del marco no se pueden usar en una página', async () => {
  await assert.rejects(make(PAGE.replace('id="otro"', 'id="contenido"')), /x-uno\.md:\d+: el id «contenido» es del marco/);
});

test('en la lista de la anatomía no se lee el lado, tampoco detrás de un enlace', async () => {
  const linked = section((await make(PAGE.replace('`:host`, abajo', '`x-dos`, abajo'))).body, 'anatomia');
  assert.match(linked, /<code>x-dos<\/code><\/a>\): el fondo/);
  assert.doesNotMatch(linked, /abajo/);
});

test('la anatomía va en su propia página, con lo que señala cada número', async () => {
  const { body, anatomy } = await make();
  assert.match(section(body, 'anatomia'), /<iframe class="anatomy" src="x-uno\.anatomy\.html" title="Anatomía de x-uno"/);
  assert.match(section(body, 'anatomia'), /<ol class="legend">\n<li><strong>Superficie<\/strong> \(<code>:host<\/code>\): el fondo\.<\/li>/);
  assert.deepEqual(anatomy.pins, [{ target: ':host', side: 'abajo' }]);
  assert.match(anatomy.markup, /<x-uno raised>Uno<\/x-uno>/);
  assert.equal(anatomy.scale, undefined);
  assert.equal((await make(PAGE.replace('```html anatomy', '```html anatomy x3'))).anatomy.scale, 3);
});

test('la estructura interna avisa de lo que es, y se comprueba', async () => {
  const { body, checks } = await make();
  assert.match(section(body, 'estructura-interna'), /No es lo que se escribe para usarlo/);
  assert.deepEqual(checks.find(({ type }) => type === 'structure'), { type: 'structure', tag: 'x-uno', code: '<slot></slot>' });
});

test('sin nada en su shadow DOM no se pinta un cuadro vacío, y se comprueba igual', async () => {
  const { body, checks } = await make(PAGE.replace(/(```html structure[^\n]*\n)[\s\S]*?```/, '$1```'));
  assert.doesNotMatch(section(body, 'estructura-interna'), /class="code"/);
  assert.equal(checks.find(({ type }) => type === 'structure').code, '');
});

test('los estilos salen de la hoja montada', async () => {
  assert.match(section((await make()).body, 'estilos-internos'), /color[\s\S]*red[\s\S]*\/\* … \*\//);
  assert.match(await fails(make(PAGE.replace('css :host { color }', 'css :host([raised])'))), /x-uno\.md:\d+: no hay ninguna regla «:host\(\[raised\]\)»/);
});

test('cambios y pruebas', async () => {
  const { body } = await make();
  assert.match(section(body, 'cambios'), /<strong>1\.2\.0<\/strong>, 23 de diciembre de 2026\. Sin borde\./);
  assert.match(section(body, 'pruebas'), /2 pruebas propias/);
  assert.match(section(body, 'pruebas'), /<li>hace esto<\/li>/);
});

test('uno propio dice de dónde sale', async () => {
  const own = new Map(packages).set('x-uno', { ...packages.get('x-uno'), origin: 'Paper', adapted: '`mat-uno` de Angular Material' });
  const { body } = await make(PAGE.replace(/## Diferencias con Polymer\n\nNinguna a la vista\.\n/, ''), 'x-uno', { ...site, library: { ...library, packages: own } });
  assert.match(section(body, 'procedencia'), /No viene de Polymer.*<code>mat-uno<\/code> de Angular Material/s);
});

test('lo que hay que importar para un trozo de HTML: etiquetas, iconos y scripts', () => {
  assert.deepEqual(importsOf('<x-uno icon="menu"><b>&lt;x-dos></b></x-uno><i icon="social:share"></i><i slot="item-icon"></i>', library), ['@peipers/x-uno', '@peipers/iron-icons', '@peipers/iron-icons/social-icons.js']);
  assert.deepEqual(importsOf("<script type=\"module\">import '@peipers/x-uno'; import { a } from '@peipers/x-dos/otro.js';</script>", library), ['@peipers/x-uno', '@peipers/x-dos/otro.js']);
});

test('un evento que se puede cancelar lo dice, y también el que no sale del shadow root', async () => {
  const events = [{ name: 'uno', type: 'CustomEvent', bubbles: true, composed: false, cancelable: true, description: 'Uno.' }, { name: 'dos', type: 'CustomEvent', bubbles: 'según `bubbles`', composed: false, cancelable: false, description: 'Dos.' }];
  const api = section((await make(PAGE, 'x-uno', { ...site, library: { ...library, api: () => ({ ...API, events }) } })).body, 'api');
  assert.match(api, /<code>uno<\/code><span class="flags">se puede cancelar<\/span><\/paper-cell><paper-cell><code>CustomEvent<\/code><\/paper-cell><paper-cell>sí, dentro del shadow root</);
  assert.match(api, /<paper-cell>según <code>bubbles<\/code><\/paper-cell>/);
});

test('las descripciones empiezan en mayúscula y acaban en punto; la de un evento no repite lo que ya dicen sus columnas', async () => {
  const events = [{ ...API.events[1], description: 'cambió `active`, también por código; `detail.value`, no burbujea' }, { ...API.events[0], description: '`by` no existe; `detail.error`, burbujea' }];
  const api = section((await make(PAGE, 'x-uno', { ...site, library: { ...library, api: () => ({ ...API, events, slots: [{ name: '', description: 'el rótulo' }] }) } })).body, 'api');
  assert.match(api, /<paper-cell>Cambió <code>active<\/code>, también por código\.<\/paper-cell>/);
  assert.match(api, /<paper-cell><code>by<\/code> no existe\.<\/paper-cell>/);
  assert.match(api, /<paper-cell>El rótulo\.<\/paper-cell>/);
});

test('un evento del que solo se dice su `detail` no está descrito', async () => {
  const events = [{ ...API.events[1], description: '`detail.value`, no burbujean' }];
  assert.equal(await fails(make(PAGE, 'x-uno', { ...site, library: { ...library, api: () => ({ ...API, events }) } })), 'x-uno: el evento `active-changed` no tiene descripción: se escribe en su comentario');
});

test('lo que encuentra el buscador: la página, su API y sus ejemplos', async () => {
  const { entries } = await make();
  assert.deepEqual(entries[0], { title: 'x-uno', text: 'Un botón con ganas.', hash: '' });
  assert.deepEqual(entries.find(({ title }) => title === 'min-length'), { title: 'min-length', text: 'Atributo de x-uno. Cuántas letras.', hash: '#atributos-y-propiedades' });
  assert.deepEqual(entries.find(({ title }) => title === 'items'), { title: 'items', text: 'Propiedad de x-uno. Los datos.', hash: '#atributos-y-propiedades' });
  assert.deepEqual(entries.find(({ title }) => title === 'change'), { title: 'change', text: 'Evento de x-uno. Al cambiar.', hash: '#eventos' });
  assert.deepEqual(entries.find(({ title }) => title === 'Con otro'), { title: 'Con otro', text: 'Ejemplo de x-uno', hash: '#con-otro' });
});

test('una página de texto: su título, su índice y sus ejemplos en marcha', () => {
  const source = '# Empezar\n\nLo primero.\n\n## Uno\n\n```html demo\n<x-uno>Uno</x-uno>\n```\n\n### Dos\n\nVer [otra](components/x/x-dos.md#api) y `x-dos`.\n\n<!-- lista -->\n';
  const page = textPage(parse(source, 'index.md'), { path: 'dist/documentation/index.html', file: 'index.md', library, pages: site.pages, directives: { lista: () => '<p>la lista</p>' } });
  assert.equal(page.title, 'Empezar');
  assert.equal(page.description, 'Lo primero.');
  assert.match(page.body, /<header class="title">\n<h1>Empezar<\/h1>\n<p class="lead">Lo primero\.<\/p>\n<\/header>/);
  assert.match(page.body, /<paper-card class="example" data-example="1">\n<div class="stage">\n<x-uno>Uno<\/x-uno>/);
  assert.match(page.body, /<a href="components\/x\/x-dos\.html#api">otra<\/a> y <a href="components\/x\/x-dos\.html"><code>x-dos<\/code><\/a>/);
  assert.match(page.body, /<p>la lista<\/p>/);
  assert.deepEqual(page.index, [{ id: 'uno', title: 'Uno', children: [{ id: 'dos', title: 'Dos' }] }]);
  assert.deepEqual(page.entries, [{ title: 'Empezar', text: 'Lo primero.', hash: '' }, { title: 'Uno', text: 'En «Empezar»', hash: '#uno' }, { title: 'Dos', text: 'En «Empezar»', hash: '#dos' }]);
  assert.throws(() => textPage(parse('Sin título.', 'a.md'), { path: 'dist/documentation/a.html', file: 'a.md', library, pages: site.pages }), /a\.md: empieza por su título: `# …`/);
});
