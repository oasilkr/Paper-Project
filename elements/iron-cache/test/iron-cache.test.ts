/** Pruebas de `iron-cache` en navegador. Se abren con `test/index.html`. */
import '../iron-cache.js';
import type { IronCache } from '../iron-cache.js';
import '../../iron-ajax/iron-ajax.js';
import type { IronAjax } from '../../iron-ajax/iron-ajax.js';
import '../../iron-paginate/iron-paginate.js';
import type { IronPaginate } from '../../iron-paginate/iron-paginate.js';
import '../../paper-button/paper-button.js';
import { count, equal, fixture, mountElement, run, settle, test, until, wait } from '../../test-support/harness.js';

const HERE = new URL('./', import.meta.url).href.replace('/dist/', '/');
const DATA = `${HERE}datos.json`;
const MISSING = `${HERE}no-existe.json`;
const PAGES = `${HERE}paginas/{page}.json`;
const $ = <E extends HTMLElement>(selector: string) => fixture.querySelector(selector) as E;
const ns = (list: readonly unknown[]) => (list as Array<{ n: number }>).map((one) => one.n).join(',');

/** Quita lo que dejaron las pruebas en Web Storage. */
function cleanWebStorage(): void {
  for (const storage of [localStorage, sessionStorage]) {
    for (let i = storage.length - 1; i >= 0; i--) {
      const name = storage.key(i);
      if (name?.startsWith('iron-cache:prueba')) storage.removeItem(name);
    }
  }
}

const ours = (storage: Storage, namespace: string) => {
  let total = 0;
  for (let i = 0; i < storage.length; i++) if (storage.key(i)?.startsWith(`iron-cache:${namespace}:`)) total++;
  return total;
};

/** Cuenta las peticiones XHR a una dirección. */
function countXhr(match: string) {
  const original = XMLHttpRequest.prototype.open;
  let calls = 0;
  XMLHttpRequest.prototype.open = function (this: XMLHttpRequest, ...args: unknown[]) {
    if (String(args[1]).includes(match)) calls++;
    return (original as (...rest: unknown[]) => void).apply(this, args);
  } as typeof original;
  return { calls: () => calls, restore: () => void (XMLHttpRequest.prototype.open = original) };
}

/** Cuenta las peticiones `fetch` a una dirección y deja cambiar la respuesta. */
function countFetch(match: string, change?: (call: number, response: Response) => Response | Promise<Response>) {
  const original = window.fetch;
  let calls = 0;
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const response = await original(input, init);
    if (!url.includes(match)) return response;
    calls++;
    return change ? change(calls, response) : response;
  };
  return { calls: () => calls, restore: () => void (window.fetch = original) };
}

test('atributos al motor; un valor mal escrito se avisa y no cambia nada', async () => {
  const element = await mountElement<IronCache>(
    'iron-cache',
    '<iron-cache ttl="1m" stale="10s" stale-if-error="1h" max-entries="50" max-size="1KB" max-entry-size="200" policy="fifo" jitter="0.1" timeout="5s" error-ttl="2s" clone></iron-cache>',
  );
  const cache = element.cache;
  equal(
    `${cache.ttl} ${cache.stale} ${cache.staleIfError} ${cache.maxEntries} ${cache.maxSize} ${cache.maxEntrySize} ${cache.policy} ${cache.jitter} ${cache.timeout} ${cache.errorTtl} ${cache.clone}`,
    '60000 10000 3600000 50 1024 200 fifo 0.1 5000 2000 true',
    'atributos',
  );
  element.ttl = '5m';
  element.get('cualquiera');
  equal(cache.ttl, 300_000, 'un cambio se aplica antes de la siguiente operación, sin esperar al dibujo');
  const errors: string[] = [];
  element.addEventListener('iron-cache-error', (event) => errors.push((event as CustomEvent<{ during: string }>).detail.during));
  element.policy = 'rara';
  element.ttl = '5 minutos';
  element.get('cualquiera');
  equal(`${cache.policy} ${cache.ttl} ${errors.join()}`, 'fifo 300000 config,config', 'se avisa y queda lo de antes');
  equal(getComputedStyle(element).display, 'none', 'invisible');
});

test('métodos del motor desde el elemento: load, set, get, delete, invalidate, wrap', async () => {
  const element = await mountElement<IronCache>('iron-cache', '<iron-cache stale="1m"></iron-cache>');
  let calls = 0;
  const loader = async () => {
    calls++;
    await wait(5);
    return { n: calls };
  };
  const [one, two] = await Promise.all([element.load('k', loader), element.load('k', loader)]);
  equal(`${calls} ${one === two} ${element.size} ${element.stats.coalesced}`, '1 true 1 1', 'una carga compartida');
  element.set(['producto', 1], 'uno', { tags: ['productos'] });
  equal(`${element.get(['producto', 1])} ${element.has(['producto', 1])}`, 'uno true', 'set y get');
  equal(element.invalidate({ tag: 'productos' }), 1, 'invalidate');
  equal(`${element.get(['producto', 1])} ${element.info(['producto', 1])?.stale}`, 'undefined true', 'caducada, conservada');
  equal(element.delete({ prefix: ['producto'] }), 1, 'delete');
  const double = element.wrap(async (n: number) => n * 2, { name: 'doble' });
  equal(`${await double(4)} ${element.has(['doble', 4])}`, '8 true', 'wrap');
});

test('sin script: clear-from, invalidate-from, prune-from y stats-to', async () => {
  const element = await mountElement<IronCache>(
    'iron-cache',
    `<iron-cache clear-from="vaciar" invalidate-from="caducar" prune-from="limpiar" stats-to="estado" stats-format="{entries}|{hits}|{misses}|{hitRate}"></iron-cache>
     <paper-button id="vaciar">Vaciar</paper-button>
     <paper-button id="caducar">Caducar</paper-button>
     <paper-button id="limpiar">Limpiar</paper-button>
     <span id="estado"></span>`,
  );
  const changes = count(element, 'stats-changed');
  element.set('a', 1);
  element.set('b', 2);
  element.get('a');
  element.get('c');
  equal(changes(), 0, 'no se escribe en cada operación');
  await until(() => changes() === 1, 'estadísticas');
  equal($('#estado').textContent, '2|1|1|50', 'estadísticas escritas una vez para las cuatro operaciones');
  $('#caducar').click();
  equal(`${element.size} ${element.get('a')} ${element.size}`, '2 undefined 1', 'caducar: no se sirven (sin stale, se quitan al leerlas)');
  $('#limpiar').click();
  equal(element.size, 0, 'limpiar quita lo caducado');
  element.set('a', 1);
  const before = changes();
  $('#vaciar').click();
  await until(() => changes() > before, 'estadísticas tras vaciar');
  equal(`${element.size} ${$('#estado').textContent?.split('|')[0]}`, '0 0', 'vaciar');
  ($('#vaciar') as HTMLElement & { disabled: boolean }).disabled = true;
  element.set('a', 1);
  $('#vaciar').click();
  equal(element.size, 1, 'un botón desactivado no hace nada');
});

test('clear-from y stats-to: pueden llegar después', async () => {
  const element = await mountElement<IronCache>('iron-cache', `<iron-cache clear-from="vaciar" stats-to="estado" stats-format="{entries}"></iron-cache>`);
  element.set('a', 1);
  await wait(150);
  fixture.insertAdjacentHTML('beforeend', '<paper-button id="vaciar">Vaciar</paper-button> <span id="estado"></span>');
  await until(() => $('#estado').textContent === '1', 'las estadísticas');
  $('#vaciar').click();
  equal(element.size, 0, 'y el botón');
});

test('loading mientras carga; iron-cache-refresh al renovar en segundo plano', async () => {
  const element = await mountElement<IronCache>('iron-cache', '<iron-cache ttl="0" stale="1m"></iron-cache>');
  let version = 0;
  const loader = async () => {
    await wait(20);
    return `v${++version}`;
  };
  const first = element.load('k', loader);
  equal(element.hasAttribute('loading'), true, 'loading al cargar');
  await first;
  equal(element.hasAttribute('loading'), false, 'sin loading al terminar');
  const refreshed: string[] = [];
  element.addEventListener('iron-cache-refresh', (event) => refreshed.push(String((event as CustomEvent<{ value: unknown }>).detail.value)));
  equal(await element.load('k', loader), 'v1', 'lo guardado, al momento');
  await until(() => refreshed.length === 1, 'renovado');
  equal(`${refreshed.join()} ${element.peek('k') ?? element.info('k')?.value}`, 'v2 v2', 'renovado en segundo plano');
});

test('persist="local": sobrevive al elemento; el espacio es el id; vaciar borra también lo guardado', async () => {
  cleanWebStorage();
  let element = await mountElement<IronCache>('iron-cache', '<iron-cache id="prueba-local" persist="local" version="1"></iron-cache>');
  element.set('usuario', { nombre: 'Ana' });
  equal(localStorage.getItem('iron-cache:prueba-local:usuario') !== null, true, 'guardado con el id como espacio');
  fixture.innerHTML = '';
  element = await mountElement<IronCache>('iron-cache', '<iron-cache id="prueba-local" persist="local" version="1"></iron-cache>');
  equal((element.get('usuario') as { nombre: string }).nombre, 'Ana', 'otro elemento lo lee');
  element.version = '2';
  equal(element.get('usuario'), undefined, 'otra versión no lo usa');
  element.version = '1';
  element.set('usuario', { nombre: 'Ana' });
  element.clear();
  equal(ours(localStorage, 'prueba-local'), 0, 'vaciar borra lo guardado');
  element.persist = 'session';
  element.namespace = 'prueba-sesion';
  element.set('k', 1);
  equal(`${ours(sessionStorage, 'prueba-sesion')} ${ours(localStorage, 'prueba-local')}`, '1 0', 'persist="session" y namespace');
  element.clear();
  cleanWebStorage();
});

test('persist="indexeddb": read espera al nivel 2; fuera de la página se cierra todo', async () => {
  const namespace = `prueba-idb-${Date.now()}`;
  let element = await mountElement<IronCache>('iron-cache', `<iron-cache persist="indexeddb" namespace="${namespace}" prune-interval="1m"></iron-cache>`);
  element.set('k', { fecha: new Date(7) });
  await element.flush();
  equal(`${element.cache.pruneInterval} ${element.cache.store !== null}`, '60000 true', 'dentro: limpieza programada y nivel 2');
  fixture.innerHTML = '';
  equal(`${element.cache.pruneInterval} ${element.cache.store}`, '0 null', 'fuera: sin temporizador ni nivel 2');
  element = await mountElement<IronCache>('iron-cache', `<iron-cache persist="indexeddb" namespace="${namespace}"></iron-cache>`);
  equal(element.get('k'), undefined, 'get no espera al disco');
  const value = (await element.read('k')) as { fecha: Date };
  equal(value.fecha.getTime(), 7, 'read lo trae, con su fecha');
  element.clear();
  await element.flush();
  fixture.innerHTML = '';
});

test('iron-ajax con cache: varias piezas a la vez hacen una sola petición; después, de la caché', async () => {
  const xhr = countXhr('datos.json');
  try {
    await mountElement<IronCache>(
      'iron-cache',
      `<iron-cache id="api"></iron-cache>
       <iron-ajax id="uno" url="${DATA}" cache="api"></iron-ajax>
       <iron-ajax id="dos" url="${DATA}" cache="api"></iron-ajax>`,
    );
    const one = $<IronAjax>('#uno');
    const two = $<IronAjax>('#dos');
    const responses = count(two, 'response');
    const [a, b] = [one.generateRequest(), two.generateRequest()];
    await Promise.all([a.completes, b.completes]);
    equal(`${xhr.calls()} ${(one.lastResponse as { saludo: string }).saludo} ${(two.lastResponse as { saludo: string }).saludo}`, '1 hola hola', 'una petición, dos respuestas');
    equal(`${a.fromCache} ${b.fromCache} ${a.status} ${b.status} ${responses()}`, 'false true 200 200 1', 'la segunda la compartió');
    const again = one.generateRequest();
    await again.completes;
    equal(`${xhr.calls()} ${again.fromCache} ${one.loading}`, '1 true false', 'después, de la caché');
  } finally {
    xhr.restore();
  }
});

test('iron-ajax con cache: no-store y los errores no se guardan; POST va a la red', async () => {
  const xhr = countXhr('.json');
  const header = XMLHttpRequest.prototype.getResponseHeader;
  try {
    const cache = await mountElement<IronCache>('iron-cache', `<iron-cache id="api"></iron-cache><iron-ajax url="${DATA}" cache="api"></iron-ajax>`);
    const ajax = $<IronAjax>('iron-ajax');
    XMLHttpRequest.prototype.getResponseHeader = function (this: XMLHttpRequest, name: string) {
      return name.toLowerCase() === 'cache-control' ? 'no-store' : header.call(this, name);
    };
    await ajax.generateRequest().completes;
    equal(`${cache.size} ${(ajax.lastResponse as { saludo: string }).saludo}`, '0 hola', 'no-store: llega, pero no se guarda');
    XMLHttpRequest.prototype.getResponseHeader = header;
    const errors = count(ajax, 'error');
    ajax.url = MISSING;
    await ajax.generateRequest().completes.catch(() => undefined);
    equal(`${cache.size} ${errors()} ${ajax.lastError?.status} ${ajax.lastRequest?.succeeded}`, '0 1 404 false', '404: llega como error, con su estado, y no se guarda');
    const before = xhr.calls();
    ajax.url = DATA;
    ajax.method = 'POST';
    await ajax.generateRequest().completes.catch(() => undefined);
    equal(`${xhr.calls() - before} ${cache.size}`, '1 0', 'POST no pasa por la caché');
  } finally {
    XMLHttpRequest.prototype.getResponseHeader = header;
    xhr.restore();
  }
});

test('iron-ajax con cache: con credenciales o cabeceras propias, solo en memoria', async () => {
  cleanWebStorage();
  const cache = await mountElement<IronCache>('iron-cache', `<iron-cache id="api" persist="local" namespace="prueba-ajax"></iron-cache><iron-ajax url="${DATA}" cache="api"></iron-ajax>`);
  const ajax = $<IronAjax>('iron-ajax');
  await ajax.generateRequest().completes;
  equal(`${cache.size} ${ours(localStorage, 'prueba-ajax')}`, '1 1', 'una respuesta pública se guarda también fuera');
  ajax.withCredentials = true;
  await ajax.generateRequest().completes;
  equal(`${cache.size} ${ours(localStorage, 'prueba-ajax')}`, '2 1', 'con credenciales: solo en memoria');
  ajax.withCredentials = false;
  ajax.headers = { Authorization: 'Bearer prueba' };
  await ajax.generateRequest().completes;
  equal(`${cache.size} ${ours(localStorage, 'prueba-ajax')}`, '3 1', 'con Authorization: solo en memoria (y otra clave)');
  ajax.headers = { Accept: 'application/json' };
  await ajax.generateRequest().completes;
  equal(ours(localStorage, 'prueba-ajax'), 2, 'Accept no dice quién pide');
  const header = XMLHttpRequest.prototype.getResponseHeader;
  XMLHttpRequest.prototype.getResponseHeader = function (this: XMLHttpRequest, name: string) {
    return name.toLowerCase() === 'cache-control' ? 'private' : header.call(this, name);
  };
  try {
    ajax.headers = { 'Accept-Language': 'es' };
    await ajax.generateRequest().completes;
    equal(ours(localStorage, 'prueba-ajax'), 2, 'private: solo en memoria');
  } finally {
    XMLHttpRequest.prototype.getResponseHeader = header;
  }
  cache.clear();
  cleanWebStorage();
});

test('iron-ajax con cache: lo caducado llega al momento y lo renovado después', async () => {
  const xhr = countXhr('datos.json');
  try {
    await mountElement<IronCache>('iron-cache', `<iron-cache id="api" ttl="0" stale="1m"></iron-cache><iron-ajax url="${DATA}" cache="api"></iron-ajax>`);
    const ajax = $<IronAjax>('iron-ajax');
    await ajax.generateRequest().completes;
    const responses = count(ajax, 'response');
    const request = ajax.generateRequest();
    await request.completes;
    equal(`${request.fromCache} ${responses()}`, 'true 1', 'lo guardado, al momento');
    await until(() => responses() === 2, 'la renovada llega como otra response');
    await wait(50);
    equal(`${xhr.calls()} ${responses()} ${ajax.lastRequest?.fromCache}`, '2 2 false', 'una sola renovación, sin bucles');
  } finally {
    xhr.restore();
  }
});

test('iron-ajax con cache: abortar una no cancela la de las demás; sin caché, a la red', async () => {
  const xhr = countXhr('datos.json');
  try {
    await mountElement<IronCache>(
      'iron-cache',
      `<iron-cache id="api"></iron-cache>
       <iron-ajax id="uno" url="${DATA}" cache="api"></iron-ajax>
       <iron-ajax id="dos" url="${DATA}" cache="api"></iron-ajax>
       <iron-ajax id="tres" url="${DATA}" cache="no-existe"></iron-ajax>`,
    );
    const a = $<IronAjax>('#uno').generateRequest();
    const b = $<IronAjax>('#dos').generateRequest();
    a.abort();
    const aborted = await a.completes.then(
      () => 'respondió',
      () => 'cancelada',
    );
    await b.completes;
    equal(`${aborted} ${a.aborted} ${(b.response as { saludo: string }).saludo} ${xhr.calls()}`, 'cancelada true hola 1', 'la otra sigue');
    await $<IronAjax>('#tres').generateRequest().completes;
    equal(xhr.calls(), 2, 'con un id que no existe, va a la red como siempre');
  } finally {
    xhr.restore();
  }
});

test('iron-ajax con cache: espera a que la caché se defina; vale cualquier pieza con load y keyOf', async () => {
  const name = `prueba-cache-${Date.now()}`;
  fixture.innerHTML = `<${name} id="tarde"></${name}><iron-ajax id="uno" url="${DATA}" cache="tarde"></iron-ajax><iron-ajax id="dos" url="${DATA}" cache="tarde"></iron-ajax>`;
  await settle($<IronAjax>('#uno'));
  const first = $<IronAjax>('#uno').generateRequest();
  const second = $<IronAjax>('#dos').generateRequest();
  first.abort();
  equal(await first.completes.then(() => 'respondió', () => 'cancelada'), 'cancelada', 'abortada mientras espera: termina');
  let loads = 0;
  customElements.define(
    name,
    class extends HTMLElement {
      load(_key: unknown, loader: (context: { signal: AbortSignal; cacheable: boolean; persist: boolean }) => Promise<unknown>) {
        loads++;
        return loader({ signal: new AbortController().signal, cacheable: true, persist: true });
      }
      keyOf(key: unknown) {
        return JSON.stringify(key);
      }
    },
  );
  await second.completes;
  equal(`${loads} ${(second.response as { saludo: string }).saludo} ${second.status}`, '1 hola 200', 'definida después: la usa');
});

test('iron-paginate con cache: volver a una página no la pide otra vez; reload sí', async () => {
  const fetches = countFetch('/paginas/');
  try {
    await mountElement<IronCache>(
      'iron-cache',
      `<iron-cache id="paginas"></iron-cache>
       <iron-paginate src="${PAGES}" items-path="data" total-path="meta.total" cache="paginas"></iron-paginate>`,
    );
    const pager = $<IronPaginate>('iron-paginate');
    const cache = $<IronCache>('iron-cache');
    await until(() => pager.paged.length === 10, 'primera página');
    await pager.goTo(2);
    await pager.goTo(1);
    equal(`${ns(pager.paged).slice(0, 5)} ${fetches.calls()} ${cache.size}`, '1,2,3 2 2', 'la primera, de la caché');
    await pager.reload();
    equal(`${fetches.calls()} ${ns(pager.paged).slice(0, 5)}`, '3 1,2,3', 'reload la pide otra vez');
  } finally {
    fetches.restore();
  }
});

test('iron-paginate con cache: dos listas con la misma fuente comparten las páginas', async () => {
  const fetches = countFetch('/paginas/');
  try {
    await mountElement<IronCache>(
      'iron-cache',
      `<iron-cache id="paginas"></iron-cache>
       <iron-paginate id="uno" src="${PAGES}" items-path="data" total-path="meta.total" cache="paginas"></iron-paginate>
       <iron-paginate id="dos" src="${PAGES}" items-path="data" total-path="meta.total" cache="paginas"></iron-paginate>`,
    );
    await until(() => $<IronPaginate>('#uno').paged.length === 10 && $<IronPaginate>('#dos').paged.length === 10, 'las dos');
    equal(fetches.calls(), 1, 'una sola petición');
  } finally {
    fetches.restore();
  }
});

test('iron-paginate con cache: no-store no se guarda; lo renovado se ve sin bucles', async () => {
  let fetches = countFetch('/paginas/', (_, response) => {
    const headers = new Headers(response.headers);
    headers.set('cache-control', 'no-store');
    return new Response(response.body, { status: response.status, headers });
  });
  try {
    await mountElement<IronCache>(
      'iron-cache',
      `<iron-cache id="paginas"></iron-cache>
       <iron-paginate src="${PAGES}" items-path="data" total-path="meta.total" cache="paginas"></iron-paginate>`,
    );
    const pager = $<IronPaginate>('iron-paginate');
    await until(() => pager.paged.length === 10, 'primera página');
    await pager.goTo(2);
    await pager.goTo(1);
    equal(`${fetches.calls()} ${$<IronCache>('iron-cache').size}`, '3 0', 'no-store: siempre a la red');
  } finally {
    fetches.restore();
  }
  // La tercera petición trae otros datos: así se ve que la lista se actualizó.
  fetches = countFetch('/paginas/', async (call, response) => {
    if (call < 3) return response;
    const body = (await response.json()) as { data: Array<{ n: number }>; meta: unknown };
    return new Response(JSON.stringify({ ...body, data: body.data.map((item) => ({ n: item.n + 100 })) }), { headers: { 'content-type': 'application/json' } });
  });
  try {
    await mountElement<IronCache>(
      'iron-cache',
      `<iron-cache id="paginas" ttl="0" stale="1m"></iron-cache>
       <iron-paginate src="${PAGES}" items-path="data" total-path="meta.total" cache="paginas"></iron-paginate>`,
    );
    const pager = $<IronPaginate>('iron-paginate');
    await until(() => pager.paged.length === 10, 'primera página');
    await pager.goTo(2);
    await pager.goTo(1);
    equal(ns(pager.paged).slice(0, 5), '1,2,3', 'lo caducado, al momento');
    await until(() => ns(pager.paged).startsWith('101'), 'lo renovado en la lista');
    await wait(100);
    await settle(pager);
    equal(`${fetches.calls()} ${ns(pager.paged).slice(0, 11)}`, '3 101,102,103', 'una renovación, sin bucles');
  } finally {
    fetches.restore();
  }
});

test('iron-paginate con cache: con credenciales, cabeceras propias o private, solo en memoria', async () => {
  cleanWebStorage();
  let control: string | null = null;
  const fetches = countFetch('/paginas/', (_, response) => {
    const headers = new Headers(response.headers);
    if (control) headers.set('cache-control', control);
    return new Response(response.body, { status: response.status, headers });
  });
  const saved = async (options: RequestInit) => {
    const pager = document.createElement('iron-paginate');
    Object.assign(pager, { src: PAGES, itemsPath: 'data', totalPath: 'meta.total', cache: 'paginas', fetchOptions: options });
    const before = cache.size;
    fixture.append(pager);
    await until(() => pager.paged.length === 10, 'primera página');
    pager.remove();
    return `${cache.size - before} ${ours(localStorage, 'prueba-paginas')}`;
  };
  const cache = await mountElement<IronCache>('iron-cache', '<iron-cache id="paginas" persist="local" namespace="prueba-paginas"></iron-cache>');
  try {
    equal(await saved({}), '1 1', 'una página pública se guarda también fuera');
    equal(await saved({ credentials: 'include' }), '1 1', 'con credenciales: solo en memoria');
    equal(await saved({ headers: { Authorization: 'Bearer prueba' } }), '1 1', 'con Authorization: solo en memoria');
    equal(await saved({ headers: { Accept: 'application/json' } }), '1 2', 'Accept no dice quién pide');
    control = 'private, max-age=60';
    equal(await saved({ headers: { 'Accept-Language': 'es' } }), '1 2', 'private: solo en memoria');
  } finally {
    fetches.restore();
    cache.clear();
    cleanWebStorage();
  }
});

await run();
