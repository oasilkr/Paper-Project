/** Pruebas de `app-storage` en navegador. Se abren con `test/index.html`. */
import { LitElement } from 'lit';
import '../app-localstorage-document.js';
import '../app-indexeddb-mirror.js';
import '../../iron-ajax/iron-ajax.js';
import '../../iron-list/iron-list.js';
import '../../iron-sort/iron-sort.js';
import '../../paper-input/paper-input.js';
import '../../paper-checkbox/paper-checkbox.js';
import type { AppLocalstorageDocument } from '../app-localstorage-document.js';
import { getMirrored, setMirrored, type AppIndexeddbMirror } from '../app-indexeddb-mirror.js';
import { AppStorageMixin } from '../app-storage-behavior.js';
import type { IronList } from '../../iron-list/iron-list.js';
import { count, equal, fixture, run, settle, test, until, wait } from '../../test-support/harness.js';

const KEY = 'prueba-app-storage';
const byId = <T extends HTMLElement>(id: string) => fixture.querySelector<T>(`#${id}`)!;

async function mount(markup: string): Promise<void> {
  fixture.innerHTML = markup;
  for (const element of fixture.querySelectorAll('*')) if (element instanceof LitElement) await settle(element);
}

function offline(value: boolean): void {
  if (value) Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
  else delete (navigator as { onLine?: boolean }).onLine;
  window.dispatchEvent(new Event(value ? 'offline' : 'online'));
}

const clean = () => {
  for (const key of [KEY, `${KEY}-2`]) {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  }
};

test('sin nada guardado guarda el valor inicial; asignar data guarda', async () => {
  clean();
  await mount(`<app-localstorage-document id="d" key="${KEY}" data='{"tema":"claro"}'></app-localstorage-document>`);
  const d = byId<AppLocalstorageDocument>('d');
  await d.transactionsComplete;
  equal(localStorage.getItem(KEY), '{"tema":"claro"}', 'inicial');
  d.data = { tema: 'oscuro' };
  await d.transactionsComplete;
  equal(localStorage.getItem(KEY), '{"tema":"oscuro"}', 'guardado');
});

test('carga lo guardado y sigue a otros documentos y pestañas', async () => {
  clean();
  localStorage.setItem(KEY, '[1,2]');
  await mount(`
    <app-localstorage-document id="a" key="${KEY}" data='[]'></app-localstorage-document>
    <app-localstorage-document id="b" key="${KEY}"></app-localstorage-document>`);
  const [a, b] = [byId<AppLocalstorageDocument>('a'), byId<AppLocalstorageDocument>('b')];
  await Promise.all([a.transactionsComplete, b.transactionsComplete]);
  equal(`${JSON.stringify(a.data)} ${JSON.stringify(b.data)}`, '[1,2] [1,2]', 'cargado');
  const changes = count(b, 'data-changed');
  a.data = [3];
  await a.transactionsComplete;
  equal(`${JSON.stringify(b.data)} ${changes()}`, '[3] 1', 'otro documento');
  localStorage.setItem(KEY, '[4]');
  window.dispatchEvent(new StorageEvent('storage', { key: KEY, storageArea: localStorage }));
  equal(`${JSON.stringify(a.data)} ${JSON.stringify(b.data)}`, '[4] [4]', 'otra pestaña');
  await wait(10);
  equal(localStorage.getItem(KEY), '[4]', 'sin volver a guardar');
});

test('key, session-only, saveValue, reset y destroy', async () => {
  clean();
  await mount(`<app-localstorage-document id="d" session-only></app-localstorage-document>`);
  const d = byId<AppLocalstorageDocument>('d');
  equal(d.isNew, true, 'sin clave');
  d.data = { a: 1 };
  await d.transactionsComplete;
  equal(sessionStorage.length === 0 || sessionStorage.getItem(KEY) === null, true, 'sin clave no guarda');
  await d.saveValue(KEY);
  equal(`${d.key} ${sessionStorage.getItem(KEY)} ${localStorage.getItem(KEY)}`, `${KEY} {"a":1} null`, 'saveValue');
  d.key = `${KEY}-2`;
  await until(() => sessionStorage.getItem(`${KEY}-2`) === '{"a":1}', 'otra clave vacía: guarda data');
  await d.destroy();
  equal(`${d.key} ${sessionStorage.getItem(`${KEY}-2`)}`, 'null null', 'destroy');
  clean();
});

test('for enlaza data con un control', async () => {
  clean();
  localStorage.setItem(KEY, '"guardado"');
  await mount(`
    <app-localstorage-document id="d" key="${KEY}" for="campo"></app-localstorage-document>
    <paper-input id="campo" label="c"></paper-input>
    <app-localstorage-document id="e" key="${KEY}-2" for="casilla" data="true"></app-localstorage-document>
    <paper-checkbox id="casilla">c</paper-checkbox>`);
  const [d, e] = [byId<AppLocalstorageDocument>('d'), byId<AppLocalstorageDocument>('e')];
  await Promise.all([d.transactionsComplete, e.transactionsComplete]);
  const campo = byId<HTMLElement & { value: string }>('campo');
  const casilla = byId<HTMLElement & { checked: boolean }>('casilla');
  equal(`${campo.value} ${casilla.checked}`, 'guardado true', 'al control');
  campo.value = 'nuevo';
  casilla.click();
  await Promise.all([d.transactionsComplete, e.transactionsComplete]);
  equal(`${localStorage.getItem(KEY)} ${localStorage.getItem(`${KEY}-2`)}`, '"nuevo" false', 'del control');
  clean();
});

test('cola de operaciones en orden y valueIsEmpty', async () => {
  class Prueba extends AppStorageMixin(HTMLElement) {}
  customElements.define('prueba-app-storage', Prueba);
  const element = new Prueba();
  element.sequentialTransactions = true;
  const order: number[] = [];
  void element._enqueueTransaction(() => wait(20).then(() => order.push(1)));
  void element._enqueueTransaction(() => order.push(2));
  await element.transactionsComplete;
  equal(order.join(), '1,2', 'en orden');
  equal([null, undefined, [], {}, 0, '', [1], { a: 1 }].map((value) => element.valueIsEmpty(value)).join(), 'true,true,true,true,false,false,false,false', 'vacío');
});

test('app-indexeddb-mirror: con conexión pasa data y guarda; sin conexión, la copia', async () => {
  await setMirrored(KEY, null);
  await mount(`<app-indexeddb-mirror id="m" key="${KEY}"></app-indexeddb-mirror>`);
  const m = byId<AppIndexeddbMirror>('m');
  await m.transactionsComplete;
  m.data = ['a', 'b'];
  await m.transactionsComplete;
  equal(`${JSON.stringify(m.persistedData)} ${JSON.stringify(await getMirrored(KEY))}`, '["a","b"] ["a","b"]', 'con conexión');
  const online = count(m, 'online-changed');
  offline(true);
  try {
    await until(() => JSON.stringify(m.persistedData) === '["a","b"]' && !m.online, 'sin conexión');
    m.data = ['c'];
    await m.transactionsComplete;
    equal(`${JSON.stringify(m.persistedData)} ${JSON.stringify(await getMirrored(KEY))} ${online()}`, '["a","b"] ["a","b"] 1', 'la copia no cambia');
  } finally {
    offline(false);
  }
  await m.transactionsComplete;
  equal(`${m.online} ${JSON.stringify(m.persistedData)}`, 'true ["c"]', 'de vuelta');
});

test('app-indexeddb-mirror: una sesión nueva borra lo guardado', async () => {
  await mount(`<app-indexeddb-mirror id="m" key="${KEY}" session="ana"></app-indexeddb-mirror>`);
  const m = byId<AppIndexeddbMirror>('m');
  await m.transactionsComplete;
  m.data = { de: 'ana' };
  await m.transactionsComplete;
  equal(JSON.stringify(await getMirrored(KEY)), '{"de":"ana"}', 'guardado');
  m.session = 'beto';
  await m.transactionsComplete;
  equal(await getMirrored(KEY), undefined, 'borrado');
});

test('app-indexeddb-mirror: from iron-ajax y for iron-list, sin script', async () => {
  await mount(`
    <iron-ajax id="ajax" url="libros.json" handle-as="json" auto></iron-ajax>
    <app-indexeddb-mirror id="m" key="${KEY}" from="ajax" for="lista"></app-indexeddb-mirror>
    <iron-list id="lista" style="height:200px"><template><div>[[item.titulo]]</div></template></iron-list>`);
  const lista = byId<IronList>('lista');
  await until(() => (lista.items?.length ?? 0) === 8, 'llega');
  await byId<AppIndexeddbMirror>('m').transactionsComplete;
  equal(((await getMirrored(KEY)) as unknown[]).length, 8, 'guardado');
  await wait(30);
  equal(lista.querySelector('div')?.textContent, 'Cien años de soledad', 'dibujado');
  await setMirrored(KEY, null);
});

test('app-indexeddb-mirror: from iron-sort toma la lista ya ordenada', async () => {
  await mount(`
    <iron-sort id="orden" by="n"></iron-sort>
    <app-indexeddb-mirror id="m" key="${KEY}" from="orden"></app-indexeddb-mirror>`);
  const m = byId<AppIndexeddbMirror>('m');
  (byId('orden') as HTMLElement & { items: unknown[] }).items = [{ n: 2 }, { n: 1 }];
  await until(() => Array.isArray(m.persistedData) && m.persistedData.length === 2, 'llega');
  equal(JSON.stringify(m.persistedData), '[{"n":1},{"n":2}]', 'ordenada');
  await m.transactionsComplete;
  await setMirrored(KEY, null);
});

test('for: una pieza que se define después recibe los datos, no los pisa', async () => {
  clean();
  localStorage.setItem(KEY, 'true');
  await setMirrored(KEY, [{ n: 1 }]);
  const [box, list] = [`prueba-casilla-${Date.now()}`, `prueba-lista-${Date.now()}`];
  await mount(`
    <${box} id="casilla"></${box}><app-localstorage-document id="d" key="${KEY}" for="casilla"></app-localstorage-document>
    <${list} id="lista"></${list}><app-indexeddb-mirror id="m" key="${KEY}" for="lista"></app-indexeddb-mirror>`);
  const [d, m] = [byId<AppLocalstorageDocument>('d'), byId<AppIndexeddbMirror>('m')];
  await d.transactionsComplete;
  m.data = [{ n: 2 }];
  await settle(m);
  await until(() => m.persistedData !== undefined, 'datos en el espejo');
  customElements.define(
    box,
    class extends HTMLElement {
      checked = false;
    },
  );
  customElements.define(
    list,
    class extends HTMLElement {
      items: unknown[] = [];
    },
  );
  await wait(20);
  await d.transactionsComplete;
  equal(`${byId<HTMLElement & { checked: boolean }>('casilla').checked} ${localStorage.getItem(KEY)}`, 'true true', 'app-localstorage-document');
  equal(JSON.stringify(byId<HTMLElement & { items: unknown[] }>('lista').items), '[{"n":2}]', 'app-indexeddb-mirror');
  clean();
});

await run();
