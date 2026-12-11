/** Pruebas de `iron-cache-adapters` en navegador. Se abren con `test/index.html`. */
import { cacheJsonCodec, indexedDbStore, mapStore, webStorageStore } from '../iron-cache-adapters.js';
import { CacheCore, type CacheRecord } from '../../iron-cache-core/iron-cache-core.js';
import { equal, run, test, until, wait } from '../../test-support/harness.js';

const record = (value: unknown, created = 1): CacheRecord => ({ value, created, expires: null, stale: 0, keep: 0 });
const throwsType = (work: () => unknown) => {
  try {
    work();
    return false;
  } catch (error) {
    return error instanceof TypeError;
  }
};

/** Quita lo que dejaron las pruebas en Web Storage. */
function cleanWebStorage(): void {
  for (const storage of [localStorage, sessionStorage]) {
    for (let i = storage.length - 1; i >= 0; i--) {
      const name = storage.key(i);
      if (name?.startsWith('iron-cache:prueba')) storage.removeItem(name);
    }
  }
}

/** Un `Storage` pequeño, con cuota, para probar qué pasa al llenarse. */
function smallStorage(limit: number): Storage {
  const map = new Map<string, string>();
  const used = (skip: string) => [...map].reduce((total, [name, text]) => total + (name === skip ? 0 : name.length + text.length), 0);
  return {
    get length() {
      return map.size;
    },
    key: (index: number) => [...map.keys()][index] ?? null,
    getItem: (name: string) => map.get(name) ?? null,
    setItem(name: string, text: string) {
      if (used(name) + name.length + text.length > limit) throw new DOMException('lleno', 'QuotaExceededError');
      map.set(name, String(text));
    },
    removeItem: (name: string) => void map.delete(name),
    clear: () => map.clear(),
  } as Storage;
}

test('códec JSON: conserva fechas, Map, Set, BigInt, undefined, NaN, ±Infinity y -0', async () => {
  const value = {
    fecha: new Date('2026-12-10T10:00:00.000Z'),
    mala: new Date(NaN),
    mapa: new Map<unknown, unknown>([['a', 1], [2, { b: [3] }]]),
    conjunto: new Set([1, 'dos']),
    grande: 12345678901234567890n,
    nada: undefined,
    raros: [NaN, Infinity, -Infinity, -0, null],
    anidado: { lista: [{ fecha: new Date(0) }] },
  };
  const back = cacheJsonCodec.decode(cacheJsonCodec.encode(record(value))).value as typeof value;
  equal(back.fecha instanceof Date && back.fecha.toISOString(), '2026-12-10T10:00:00.000Z', 'fecha');
  equal(Number.isNaN(back.mala.getTime()), true, 'fecha no válida');
  equal(back.mapa instanceof Map && JSON.stringify([...back.mapa]), '[["a",1],[2,{"b":[3]}]]', 'Map');
  equal(back.conjunto instanceof Set && [...back.conjunto].join(), '1,dos', 'Set');
  equal(back.grande, 12345678901234567890n, 'BigInt');
  equal('nada' in back && back.nada === undefined, true, 'undefined en un objeto');
  const holes = cacheJsonCodec.decode(cacheJsonCodec.encode(record([undefined, 1]))).value as unknown[];
  equal(`${holes.length} ${0 in holes}`, '2 true', 'undefined en un arreglo, en su sitio');
  equal(`${Number.isNaN(back.raros[0])} ${back.raros[1]} ${back.raros[2]} ${Object.is(back.raros[3], -0)} ${back.raros[4]}`, 'true Infinity -Infinity true null', 'números especiales');
  equal(back.anidado.lista[0]!.fecha.getTime(), 0, 'anidado');
});

test('códec JSON: los datos no se hacen pasar por marcas y nunca crean __proto__', async () => {
  const sneaky = { $t: 'Date', v: '2020-01-01', $$doble: 1, normal: 2 };
  const back = cacheJsonCodec.decode(cacheJsonCodec.encode(record(sneaky))).value as Record<string, unknown>;
  equal(`${back['$t']} ${back['v']} ${back['$$doble']} ${back['normal']} ${back instanceof Date}`, 'Date 2020-01-01 1 2 false', 'un objeto con $t sigue siendo un objeto');
  const hostile = JSON.parse('{"__proto__": {"polluted": true}, "a": 1}') as Record<string, unknown>;
  const text = cacheJsonCodec.encode(record(hostile));
  equal(text.includes('__proto__'), false, 'al guardar, __proto__ propio no se escribe');
  const forged = cacheJsonCodec.decode('{"value": {"__proto__": {"polluted": true}, "a": 1}, "created": 1, "expires": null, "stale": 0, "keep": 0}');
  const value = forged.value as Record<string, unknown>;
  equal(`${value['a']} ${value['polluted']} ${Object.getPrototypeOf(value) === Object.prototype}`, '1 undefined true', 'al leer, __proto__ se descarta');
  const escaped = cacheJsonCodec.decode('{"value": {"$__proto__": {"polluted": true}}, "created": 1, "expires": null, "stale": 0, "keep": 0}');
  const plain = escaped.value as Record<string, unknown>;
  equal(`${plain['polluted']} ${Object.getPrototypeOf(plain) === Object.prototype}`, 'undefined true', 'ni escrito como $__proto__');
  equal(({} as Record<string, unknown>)['polluted'], undefined, 'Object.prototype intacto');
});

test('códec JSON: rechaza funciones, símbolos, clases y ciclos; avisa de marcas dañadas', async () => {
  const loop: Record<string, unknown> = {};
  loop['self'] = loop;
  equal(
    `${throwsType(() => cacheJsonCodec.encode(record(() => 1)))} ${throwsType(() => cacheJsonCodec.encode(record(Symbol('s'))))} ${throwsType(() => cacheJsonCodec.encode(record(new (class Punto {})())))} ${throwsType(() => cacheJsonCodec.encode(record(loop)))}`,
    'true true true true',
    'no se guarda lo que no se podría devolver tal cual',
  );
  const shared = { a: 1 };
  equal(cacheJsonCodec.encode(record([shared, shared])).length > 0, true, 'un objeto repetido (sin ciclo) sí vale');
  equal(throwsType(() => cacheJsonCodec.decode('{"value": {"$t": "BigInt", "v": "1e9; alert(1)"}, "created": 1}')), true, 'BigInt dañado');
  equal(throwsType(() => cacheJsonCodec.decode('{"value": {"$t": "Funcion", "v": "x"}, "created": 1}')), true, 'marca desconocida');
});

test('Web Storage: prefijo y espacio de nombres; clear y keys solo tocan lo suyo', async () => {
  cleanWebStorage();
  localStorage.setItem('ajeno', 'no tocar');
  try {
    for (const storage of [localStorage, sessionStorage]) {
      const one = webStorageStore({ storage, namespace: 'prueba-uno' });
      const two = webStorageStore({ storage, namespace: 'prueba-dos' });
      one.set('a', record({ n: 1 }));
      one.set('b', record(2));
      two.set('a', record('otro'));
      equal(storage.getItem('iron-cache:prueba-uno:a') !== null, true, 'clave con prefijo');
      equal(`${(one.get('a') as CacheRecord).value instanceof Object} ${(two.get('a') as CacheRecord).value}`, 'true otro', 'cada uno lo suyo');
      equal([...(one.keys!() as string[])].sort().join(), 'a,b', 'keys');
      one.delete('b');
      equal(one.get('b'), undefined, 'delete');
      one.clear();
      equal(`${one.get('a')} ${(two.get('a') as CacheRecord).value}`, 'undefined otro', 'clear no toca el otro espacio');
      two.clear();
    }
    equal(localStorage.getItem('ajeno'), 'no tocar', 'ni lo ajeno');
    equal(`${throwsType(() => webStorageStore({ namespace: 'con espacio' }))} ${throwsType(() => webStorageStore({ namespace: 'x:y' }))} ${throwsType(() => webStorageStore({ namespace: 'a'.repeat(65) }))}`, 'true true true', 'espacios no válidos');
  } finally {
    localStorage.removeItem('ajeno');
    cleanWebStorage();
  }
});

test('Web Storage: al llenarse quita lo más viejo de lo suyo, nunca lo ajeno', async () => {
  const storage = smallStorage(2_000);
  storage.setItem('ajeno', 'x'.repeat(300));
  const store = webStorageStore({ storage, namespace: 'prueba' });
  for (let i = 0; i < 40; i++) store.set(`k${i}`, record('v'.repeat(40), i));
  const keys = (store.keys!() as string[]).map((name) => Number(name.slice(1)));
  equal(`${storage.getItem('ajeno')?.length} ${keys.includes(39)} ${keys.includes(0)}`, '300 true false', 'lo ajeno queda, lo nuevo entra y lo viejo sale');
  equal(Math.min(...keys) > 0, true, 'salen las más viejas');
  let error = '';
  try {
    store.set('enorme', record('v'.repeat(5_000)));
  } catch (caught) {
    error = (caught as DOMException).name;
  }
  equal(error, 'QuotaExceededError', 'lo que no cabe nunca se avisa (sin vaciar en bucle)');
  equal(storage.getItem('ajeno')?.length, 300, 'y lo ajeno sigue');
});

test('Web Storage: avisa de cambios de otras pestañas (evento storage)', async () => {
  cleanWebStorage();
  const store = webStorageStore({ storage: localStorage, namespace: 'prueba-avisos' });
  const heard: Array<string | null> = [];
  const off = store.subscribe!((key) => heard.push(key));
  const fire = (key: string | null, storageArea: Storage) => window.dispatchEvent(new StorageEvent('storage', { key, storageArea }));
  fire('iron-cache:prueba-avisos:k', localStorage);
  fire('iron-cache:otro:k', localStorage);
  fire('iron-cache:prueba-avisos:s', sessionStorage);
  fire(null, localStorage);
  off();
  fire('iron-cache:prueba-avisos:tarde', localStorage);
  equal(JSON.stringify(heard), '["k",null]', 'solo lo suyo; null es todo; off deja de oír');

  // La caché quita de memoria lo que otra pestaña cambió y lee lo nuevo.
  const cache = new CacheCore<number>({ store: webStorageStore({ storage: localStorage, namespace: 'prueba-avisos' }) });
  cache.set('k', 1);
  localStorage.setItem('iron-cache:prueba-avisos:k', cacheJsonCodec.encode(record(2)));
  fire('iron-cache:prueba-avisos:k', localStorage);
  equal(`${cache.peek('k')} ${cache.get('k')}`, 'undefined 2', 'lo cambiado fuera se vuelve a leer');
  cache.dispose();
  cleanWebStorage();
});

test('Web Storage y caché: sobrevive a la instancia; versión; registro dañado se quita', async () => {
  cleanWebStorage();
  const options = { store: webStorageStore({ namespace: 'prueba-vida' }), version: 1 };
  const first = new CacheCore<unknown>(options);
  first.set('usuario', { nombre: 'Ana', alta: new Date(0) });
  first.dispose();
  const second = new CacheCore<unknown>({ store: webStorageStore({ namespace: 'prueba-vida' }), version: 1 });
  const value = second.get('usuario') as { nombre: string; alta: Date };
  equal(`${value.nombre} ${value.alta instanceof Date}`, 'Ana true', 'otra instancia lo lee (con su fecha)');
  const newer = new CacheCore<unknown>({ store: webStorageStore({ namespace: 'prueba-vida' }), version: 2 });
  equal(`${newer.get('usuario')} ${localStorage.getItem('iron-cache:prueba-vida:usuario')}`, 'undefined null', 'con otra versión se descarta y se borra');
  localStorage.setItem('iron-cache:prueba-vida:roto', '{esto no es JSON');
  const errors: string[] = [];
  newer.on('error', ({ during }) => errors.push(during));
  equal(newer.get('roto'), undefined, 'dañado: no se sirve');
  await newer.flush();
  equal(`${errors.join()} ${localStorage.getItem('iron-cache:prueba-vida:roto')}`, 'store null', 'se avisa y se quita');
  second.dispose();
  newer.dispose();
  cleanWebStorage();
});

test('seguridad: un registro hostil en Web Storage no contamina prototipos', async () => {
  cleanWebStorage();
  localStorage.setItem(
    'iron-cache:prueba-hostil:k',
    '{"value": {"__proto__": {"isAdmin": true}, "constructor": {"prototype": {"isAdmin": true}}}, "created": 1, "expires": null, "stale": 0, "keep": 0}',
  );
  const cache = new CacheCore<Record<string, unknown>>({ store: webStorageStore({ namespace: 'prueba-hostil' }) });
  const value = cache.get('k')!;
  equal(`${value['isAdmin']} ${({} as Record<string, unknown>)['isAdmin']} ${Object.getPrototypeOf(value) === Object.prototype}`, 'undefined undefined true', 'sin contaminar');
  cache.dispose();
  cleanWebStorage();
});

const DB = `iron-cache-prueba-${Date.now()}`;

test('IndexedDB: guarda valores tal cual; espacios separados; clear y keys', async () => {
  const one = indexedDbStore({ database: DB, namespace: 'uno', listen: false });
  const two = indexedDbStore({ database: DB, namespace: 'dos', listen: false });
  const bytes = new Uint8Array([1, 2, 3]);
  await one.set('a', record({ fecha: new Date(5), mapa: new Map([[1, 'x']]), bytes }));
  await one.set('b', record(2));
  await two.set('a', record('otro'));
  const value = ((await one.get('a')) as CacheRecord).value as { fecha: Date; mapa: Map<number, string>; bytes: Uint8Array };
  equal(`${value.fecha.getTime()} ${value.mapa.get(1)} ${value.bytes.join()}`, '5 x 1,2,3', 'fecha, Map y bytes sin pasar a texto');
  equal(((await one.keys!()) as string[]).sort().join(), 'a,b', 'keys de su espacio');
  await one.clear();
  equal(`${await one.get('a')} ${((await two.get('a')) as CacheRecord).value}`, 'undefined otro', 'clear no toca el otro espacio');
  await two.delete('a');
  equal(await two.get('a'), undefined, 'delete');
  one.close();
  two.close();
});

test('IndexedDB: dos almacenamientos (dos pestañas) se avisan', async () => {
  const writer = indexedDbStore({ database: DB, namespace: 'avisos' });
  const reader = indexedDbStore({ database: DB, namespace: 'avisos' });
  const other = indexedDbStore({ database: DB, namespace: 'otro' });
  const heard: Array<string | null> = [];
  const heardOther: Array<string | null> = [];
  reader.subscribe!((key) => heard.push(key));
  other.subscribe!((key) => heardOther.push(key));
  await writer.set('k', record(1));
  await writer.clear();
  await until(() => heard.length === 2, 'avisos');
  await wait(20);
  equal(`${JSON.stringify(heard)} ${heardOther.length}`, '["k",null] 0', 'solo a su espacio');
  writer.close();
  reader.close();
  other.close();
});

test('IndexedDB y caché: read de otra instancia, invalidar y prune en el nivel 2', async () => {
  let now = 1_000;
  const first = new CacheCore<string>({ store: indexedDbStore({ database: DB, namespace: 'cache', listen: false }), now: () => now });
  first.set('a', 'uno', { ttl: 100 });
  first.set('b', 'dos', { tags: ['grupo'] });
  await first.flush();
  const store = indexedDbStore({ database: DB, namespace: 'cache', listen: false });
  const second = new CacheCore<string>({ store, now: () => now });
  equal(`${second.get('a')} ${await second.read('a')} ${second.get('a')}`, 'undefined uno uno', 'get no espera; read sí, y lo sube a memoria');
  second.invalidate({ tag: 'grupo' });
  await second.flush();
  equal(((await store.get('b')) as CacheRecord).expires, now, 'invalidar por etiqueta llega al nivel 2');
  now += 1_000;
  second.prune();
  await second.flush();
  equal(((await store.keys!()) as string[]).length, 0, 'prune quita lo muerto del nivel 2');
  first.dispose();
  second.dispose();
  store.close();
});

test('mapStore: varias cachés de una página comparten datos', async () => {
  const shared = new Map<string, CacheRecord>();
  const one = new CacheCore<number>({ store: mapStore(shared) });
  const two = new CacheCore<number>({ store: mapStore(shared) });
  one.set('k', 7);
  equal(`${two.get('k')} ${shared.size}`, '7 1', 'compartido');
});

test('rendimiento: Web Storage e IndexedDB', async () => {
  cleanWebStorage();
  const report: string[] = [];
  const local = webStorageStore({ namespace: 'prueba-rendimiento' });
  const value = { id: 1, nombre: 'producto', precio: 9.99, etiquetas: ['a', 'b'], alta: new Date(0) };
  let start = performance.now();
  for (let i = 0; i < 2_000; i++) local.set(`k${i}`, record(value));
  for (let i = 0; i < 2_000; i++) local.get(`k${i}`);
  const localRate = 4_000 / ((performance.now() - start) / 1000);
  report.push(`localStorage: ${Math.round(localRate)} operaciones/s (escribir y leer con el códec)`);
  local.clear();
  const idb = indexedDbStore({ database: DB, namespace: 'rendimiento', listen: false });
  start = performance.now();
  await Promise.all(Array.from({ length: 300 }, (_, i) => idb.set(`k${i}`, record(value))));
  await Promise.all(Array.from({ length: 300 }, (_, i) => idb.get(`k${i}`)));
  const idbRate = 600 / ((performance.now() - start) / 1000);
  report.push(`IndexedDB: ${Math.round(idbRate)} operaciones/s (300 escrituras y 300 lecturas)`);
  const cache = new CacheCore<unknown>({ store: idb, maxEntries: 100 });
  start = performance.now();
  for (let i = 0; i < 300; i++) cache.get(`k${i}`);
  const missMs = performance.now() - start;
  report.push(`get sin memoria con IndexedDB detrás: ${(missMs / 300 * 1000).toFixed(1)} µs (no espera al disco)`);
  idb.close();
  console.log(`iron-cache-adapters, rendimiento:\n${report.join('\n')}`);
  (globalThis as { ironCacheAdaptersReport?: string[] }).ironCacheAdaptersReport = report;
  equal(localRate > 5_000, true, `localStorage, más de 5 000 por segundo (${Math.round(localRate)})`);
  equal(idbRate > 100, true, `IndexedDB, más de 100 por segundo (${Math.round(idbRate)})`);
  equal(missMs < 50, true, 'get nunca se queda esperando a un nivel 2 asíncrono');
  await new Promise<void>((resolve) => {
    const request = indexedDB.deleteDatabase(DB);
    request.onsuccess = request.onerror = request.onblocked = () => resolve();
  });
});

await run();
