/** Pruebas de `paper-tree` en navegador. Se abren con `test/index.html`. */
import '../paper-tree.js';
import type { PaperTree } from '../paper-tree.js';
import '../../paper-tree-node/paper-tree-node.js';
import type { PaperTreeNode } from '../../paper-tree-node/paper-tree-node.js';
import { count, equal, fixture, key, run, settle, test, until, wait } from '../../test-support/harness.js';

const MARKUP = `<paper-tree>
  <paper-tree-node label="proyecto" value="proyecto" expanded>
    <paper-tree-node label="src" value="src" expanded>
      <paper-tree-node label="index" value="index"></paper-tree-node>
      <paper-tree-node label="utils" value="utils">
        <paper-tree-node label="fechas" value="fechas"></paper-tree-node>
      </paper-tree-node>
    </paper-tree-node>
    <paper-tree-node label="docs" value="docs"><paper-tree-node label="leeme" value="leeme"></paper-tree-node></paper-tree-node>
    <paper-tree-node label="secreto" value="secreto" disabled></paper-tree-node>
  </paper-tree-node>
</paper-tree>`;

async function mount(markup = MARKUP, attributes = '') {
  fixture.innerHTML = markup.replace('<paper-tree>', `<paper-tree ${attributes}>`);
  const tree = fixture.querySelector<PaperTree>('paper-tree')!;
  await settle(tree);
  const nodes: Record<string, PaperTreeNode> = Object.fromEntries([...tree.querySelectorAll<PaperTreeNode>('paper-tree-node')].map((node) => [node.value ?? node.label ?? '', node]));
  for (const node of Object.values(nodes)) await settle(node);
  await wait(30);
  return { tree, nodes };
}
const down = (node: Element, name: string, init?: KeyboardEventInit) => key(node, 'keydown', name, init);
const row = (node: PaperTreeNode) => node.shadowRoot!.getElementById('row')!;

test('roles, niveles y estado de cada nodo', async () => {
  const { tree, nodes } = await mount();
  equal(tree.getAttribute('role'), 'tree', 'árbol');
  equal(`${nodes.proyecto!.getAttribute('role')} ${nodes.proyecto!.getAttribute('aria-level')} ${nodes.src!.getAttribute('aria-level')} ${nodes.fechas!.getAttribute('aria-level')}`, 'treeitem 1 2 4', 'niveles');
  equal(`${nodes.src!.getAttribute('aria-expanded')} ${nodes.utils!.getAttribute('aria-expanded')} ${nodes.index!.hasAttribute('aria-expanded')}`, 'true false false', 'expanded solo en los que tienen hijos');
  equal(nodes.secreto!.getAttribute('aria-disabled'), 'true', 'deshabilitado');
});

test('pulsar un nodo lo elige: selected, avisos y aria-selected', async () => {
  const { tree, nodes } = await mount();
  const changes = count(tree, 'selected-changed');
  const picks: string[] = [];
  tree.addEventListener('tree-select', (event) => picks.push((event as CustomEvent).detail.value));
  row(nodes.index!).click();
  await settle(tree);
  equal(`${tree.selected} ${nodes.index!.selected} ${nodes.index!.getAttribute('aria-selected')} ${changes()} ${picks.join()}`, 'index true true 1 index', 'elegido');
  row(nodes.src!).click();
  await settle(tree);
  equal(`${nodes.index!.selected} ${nodes.src!.selected} ${tree.selectedItem === nodes.src}`, 'false true true', 'solo uno');
  nodes.secreto!.click();
  equal(tree.selected, 'src', 'un deshabilitado no se elige');
});

test('selected desde el atributo; sin value, se usa el rótulo', async () => {
  const { tree, nodes } = await mount(MARKUP, 'selected="fechas"');
  equal(`${nodes.fechas!.selected} ${tree.selectedItem === nodes.fechas}`, 'true true', 'por value');
  const { tree: other } = await mount('<paper-tree><paper-tree-node label="Uno"></paper-tree-node></paper-tree>', 'selected="Uno"');
  equal(other.selectedItem?.label, 'Uno', 'por rótulo');
});

test('la flecha o dos pulsaciones despliegan; expanded-changed y aria-expanded', async () => {
  const { tree, nodes } = await mount();
  const changes = count(tree, 'expanded-changed');
  (nodes.utils!.shadowRoot!.querySelector('.toggle') as HTMLElement).click();
  await settle(nodes.utils!);
  equal(`${nodes.utils!.expanded} ${nodes.utils!.getAttribute('aria-expanded')} ${changes()}`, 'true true 1', 'abierto');
  equal(tree.selected == null, true, 'la flecha no elige');
  row(nodes.utils!).dispatchEvent(new MouseEvent('dblclick', { bubbles: true, composed: true }));
  await settle(nodes.utils!);
  equal(nodes.utils!.expanded, false, 'doble pulsación cierra');
});

test('visibleNodes, expandAll y collapseAll', async () => {
  const { tree, nodes } = await mount();
  equal(tree.visibleNodes.map((node) => node.value).join(), 'proyecto,src,index,utils,docs,secreto', 'los que se ven');
  tree.expandAll();
  await wait(30);
  equal(tree.visibleNodes.length, 8, 'todos');
  tree.collapseAll();
  await wait(30);
  equal(tree.visibleNodes.map((node) => node.value).join(), 'proyecto', 'solo la raíz');
  equal(nodes.proyecto!.expanded, false, 'cerrada');
});

test('teclado: arriba y abajo, derecha e izquierda, Inicio, Fin, búsqueda, Intro', async () => {
  const { tree, nodes } = await mount();
  nodes.index!.focus();
  down(nodes.index!, 'ArrowDown');
  equal(document.activeElement, nodes.utils, 'abajo');
  down(nodes.utils!, 'ArrowRight');
  await settle(nodes.utils!);
  equal(nodes.utils!.expanded, true, 'derecha abre');
  await wait(450);
  down(nodes.utils!, 'ArrowRight');
  equal(document.activeElement, nodes.fechas, 'derecha entra en el primer hijo');
  down(nodes.fechas!, 'ArrowLeft');
  equal(document.activeElement, nodes.utils, 'izquierda sube al padre');
  down(nodes.utils!, 'ArrowLeft');
  await settle(nodes.utils!);
  equal(nodes.utils!.expanded, false, 'izquierda cierra');
  down(nodes.utils!, 'End');
  equal(document.activeElement, nodes.docs, 'Fin salta lo deshabilitado');
  down(nodes.docs!, 'Home');
  equal(document.activeElement, nodes.proyecto, 'Inicio');
  down(nodes.proyecto!, 's');
  equal(document.activeElement, nodes.src, 'escribir busca por rótulo');
  down(nodes.src!, 'Enter');
  await settle(tree);
  equal(tree.selected, 'src', 'Intro elige');
});

test('un solo punto de tabulación, que sigue al foco', async () => {
  const { tree, nodes } = await mount(MARKUP, 'selected="index"');
  const stops = () => tree.nodes.filter((node) => node.tabIndex === 0).map((node) => node.value).join();
  equal(stops(), 'index', 'el elegido');
  nodes.src!.focus();
  nodes.src!.dispatchEvent(new FocusEvent('focusin', { bubbles: true, composed: true }));
  await wait(20);
  equal(stops(), 'src', 'el enfocado');
  tree.collapseAll();
  await wait(40);
  equal(tree.nodes.filter((node) => node.tabIndex === 0).length, 1, 'sigue habiendo uno');
});

test('branch: la flecha sin hijos, y tree-expand cancelable para cargarlos', async () => {
  const { tree, nodes } = await mount('<paper-tree><paper-tree-node label="Etiquetas" value="e" branch></paper-tree-node></paper-tree>');
  equal(nodes.e!.shadowRoot!.querySelector('.toggle iron-icon') !== null, true, 'flecha');
  let allow = false;
  tree.addEventListener('tree-expand', (event) => {
    if (!allow) event.preventDefault();
  });
  nodes.e!.expand();
  equal(nodes.e!.expanded, false, 'cancelado');
  allow = true;
  tree.addEventListener('tree-expand', () => {
    const child = document.createElement('paper-tree-node');
    child.label = 'Trabajo';
    nodes.e!.append(child);
  });
  nodes.e!.expand();
  await until(() => nodes.e!.childNodesList.length === 1, 'hijos cargados');
  equal(`${nodes.e!.expanded} ${nodes.e!.childNodesList[0]!.getAttribute('aria-level')}`, 'true 2', 'abierto con hijo nuevo');
});

test('con slot="label" y sin value se identifica por lo escrito en él', async () => {
  const { tree } = await mount(`<paper-tree>
    <paper-tree-node><b slot="label">Uno</b><paper-tree-node label="dentro"></paper-tree-node></paper-tree-node>
    <paper-tree-node><b slot="label">Dos</b></paper-tree-node>
  </paper-tree>`);
  const [one, , two] = tree.nodes;
  two!.shadowRoot!.getElementById('row')!.click();
  await settle(tree);
  equal(tree.selected, 'Dos', 'el valor');
  equal(`${one!.selected} ${two!.selected}`, 'false true', 'solo ese');
});

test('el nodo elegido es un tinte del color principal', async () => {
  const { tree, nodes } = await mount(MARKUP, 'selected="src"');
  const row = nodes.src!.shadowRoot!.getElementById('row')!;
  const before = getComputedStyle(row).backgroundColor;
  tree.style.setProperty('--primary-color', '#00695c');
  equal(getComputedStyle(row).color, 'rgb(0, 105, 92)', 'el texto');
  equal(getComputedStyle(row).backgroundColor !== before, true, 'el fondo también cambia');
});

test('un doble clic en la flecha la deja como estaba; en el resto de la fila, despliega', async () => {
  const { nodes } = await mount();
  const inside = (name: string) => nodes.docs!.shadowRoot!.querySelector<HTMLElement>(name)!;
  const twice = (where: HTMLElement) => {
    where.click();
    where.click();
    where.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, composed: true }));
  };
  twice(inside('.toggle'));
  equal(nodes.docs!.expanded, false, 'la flecha: abre y cierra');
  twice(inside('#label'));
  equal(nodes.docs!.expanded, true, 'el rótulo: abre');
});

await run();
