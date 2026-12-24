// El inventario: todos los paquetes, con lo que tienen y lo que les falta. Los datos
// van aparte (`inventory.json`) y la página los lee, los filtra y los ordena con las
// piezas de la biblioteca, sin script.
import { escape } from './highlight.mjs';
import { OUT, undescribed } from './page.mjs';
import { KINDS } from './template.mjs';

/** Qué parte de su API está descrita, en tanto por ciento; nada si no tiene etiquetas. */
function described(tags, library) {
  let all = 0;
  let missing = 0;
  for (const tag of tags) {
    const api = library.api(tag);
    all += Object.values(api).reduce((sum, list) => sum + list.length, 0);
    missing += undescribed(tag, api).filter((one) => one.includes('no tiene descripción')).length;
  }
  return all ? Math.round((100 * (all - missing)) / all) : undefined;
}

export const inventoryRows = (library, pages) =>
  [...library.packages.values()].map((one) => ({
    name: one.name,
    family: one.family,
    kind: KINDS[one.kind],
    category: one.category,
    origin: one.origin,
    description: one.description,
    tags: one.tags.length,
    names: one.tags.join(', '),
    needs: one.needs.size,
    tests: one.tests.names.length,
    described: described(one.tags, library),
    ...(pages.has(one.name) && { page: pages.get(one.name).replace(`${OUT}/components/`, '') }),
    status: pages.has(one.name) ? 'Documentado' : 'Pendiente',
  }));

const menu = (id, label, options) => `<paper-dropdown-menu label="${label}" always-float-label>
<paper-listbox slot="dropdown-content" id="${id}" attr-for-selected="value" selected="">
<paper-item value="">Todas</paper-item>
${options.map((one) => `<paper-item value="${escape(one)}">${escape(one)}</paper-item>`).join('\n')}
</paper-listbox>
</paper-dropdown-menu>`;

export function inventoryPage(rows, library) {
  const values = (key) => [...new Set(rows.map((one) => one[key]))].sort((a, b) => a.localeCompare(b, 'es'));
  const tags = rows.reduce((sum, one) => sum + one.tags, 0);
  const description = `Los ${rows.length} paquetes de Paper ${library.version}, con sus ${tags} etiquetas.`;
  const body = `<header class="title">
<h1>Componentes</h1>
<p class="lead">${description}</p>
</header>
<iron-ajax id="paquetes" url="inventory.json" handle-as="json" auto></iron-ajax>
<iron-filter id="elegidos" from="paquetes" query-from="buscar" where-from="family=familia, category=categoria, status=estado"></iron-filter>
<paper-card class="inventory">
<div class="filters">
<paper-input id="buscar" label="Buscar" always-float-label></paper-input>
${menu('familia', 'Familia', values('family'))}
${menu('categoria', 'Categoría', values('category'))}
${menu('estado', 'Página', values('status'))}
</div>
<paper-table from="elegidos" aria-label="Paquetes" sort-by="name" locale="es">
<paper-column key="name" label="Paquete" width="minmax(240px, 1fr)" sortable><template><paper-item-body two-line><div><a href$="[[item.page]]">[[item.name]]</a></div><div secondary>[[item.description]]</div></paper-item-body></template></paper-column>
<paper-column key="kind" label="Clase" sortable></paper-column>
<paper-column key="category" label="Categoría" sortable></paper-column>
<paper-column key="origin" label="Procedencia" sortable></paper-column>
<paper-column key="tags" label="Etiquetas" format="integer" sortable></paper-column>
<paper-column key="tests" label="Pruebas" format="integer" sortable></paper-column>
<paper-column key="described" label="API descrita" format="integer" suffix=" %" placeholder="—" sortable></paper-column>
<paper-column key="status" label="Página" sortable></paper-column>
<div slot="empty">Ningún paquete cumple lo elegido</div>
</paper-table>
</paper-card>
<p>«API descrita» es la parte de sus atributos, métodos, eventos, slots, partes y variables que tiene descripción en el código. Una página no sale hasta que llega al 100 %. Los que no tienen etiquetas son módulos que usan los demás.</p>`;
  return { name: 'Componentes', title: 'Componentes', description, path: `${OUT}/components/index.html`, body, index: [], entries: [{ title: 'Componentes', text: description, hash: '' }] };
}
