/** Pruebas de `iron-cache-core` en navegador. Se abren con `test/index.html`. */
import {
  CacheCore,
  cacheKey,
  cachePolicy,
  estimateCacheSize,
  parseCacheDuration,
  parseCacheSize,
  type CacheRecord,
  type CacheStore,
  type CachePolicyName,
} from '../iron-cache-core.js';
import { equal, run, test } from '../../test-support/harness.js';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Reloj de mentira: el tiempo solo avanza cuando la prueba lo dice. */
function clock(start = 1_000) {
  let now = start;
  return { now: () => now, advance: (ms: number) => void (now += ms) };
}

/** Nivel 2 síncrono sobre un Map, con copia (como uno de verdad). */
function memoryStore() {
  const map = new Map<string, CacheRecord>();
  const store: CacheStore = {
    sync: true,
    get: (key) => (map.has(key) ? structuredClone(map.get(key)) : undefined),
    set: (key, record) => void map.set(key, structuredClone(record)),
    delete: (key) => void map.delete(key),
    clear: () => map.clear(),
    keys: () => [...map.keys()],
  };
  return { map, store };
}

/** Nivel 2 asíncrono con esperas al azar: las escrituras deben seguir en orden. */
function slowStore() {
  const map = new Map<string, CacheRecord>();
  const later = <T>(work: () => T) => new Promise<T>((resolve) => setTimeout(() => resolve(work()), Math.random() * 6));
  const store: CacheStore = {
    get: (key) => later(() => (map.has(key) ? structuredClone(map.get(key)) : undefined)),
    set: (key, record) => later(() => void map.set(key, structuredClone(record))),
    delete: (key) => later(() => void map.delete(key)),
    clear: () => later(() => map.clear()),
    keys: () => later(() => [...map.keys()]),
  };
  return { map, store };
}

/** Carga de mentira: cuenta las llamadas y tarda lo que se diga. */
function counter<T>(make: (n: number) => T, ms = 5) {
  let calls = 0;
  const load = async ({ signal }: { signal: AbortSignal }) => {
    const n = ++calls;
    await sleep(ms);
    signal.throwIfAborted();
    return make(n);
  };
  return { load, calls: () => calls };
}

test('claves canónicas: sin colisiones y sin depender del orden', async () => {
  equal(cacheKey('a'), 'a', 'un texto queda igual');
  equal(cacheKey('1') === cacheKey(1), false, "'1' y 1 son distintas");
  equal(cacheKey(['a,b']) === cacheKey(['a', 'b']), false, 'la coma no confunde');
  equal(cacheKey([{ a: 1, b: 2 }]), cacheKey([{ b: 2, a: 1 }]), 'objetos sin importar el orden');
  equal(cacheKey([new Map([[1, 'x'], [2, 'y']])]), cacheKey([new Map([[2, 'y'], [1, 'x']])]), 'Map sin importar el orden');
  equal(cacheKey([new Set([1, 2])]), cacheKey([new Set([2, 1])]), 'Set sin importar el orden');
  equal(cacheKey([0]), cacheKey([-0]), '0 y -0 como en Map');
  equal(cacheKey([1n]) === cacheKey([1]), false, 'bigint y número');
  equal(cacheKey([null]) === cacheKey(['null']), false, 'null y "null"');
  equal(cacheKey([{ a: undefined }]), cacheKey([{}]), 'lo undefined de un objeto no cuenta');
  equal(cacheKey([new Date(0)]), cacheKey([new Date('1970-01-01T00:00:00.000Z')]), 'fechas por su valor');
  const escaped = cacheKey('\u0001[1]');
  equal(escaped === cacheKey([1]), false, 'un texto que imita una clave arreglo no choca con ella');
  equal(escaped.startsWith('\u0001s'), true, 'se escapa');
  const loop: unknown[] = [];
  loop.push(loop);
  const fails = (value: unknown) => {
    try {
      cacheKey(value as never);
      return false;
    } catch (error) {
      return error instanceof TypeError;
    }
  };
  equal(`${fails([loop])} ${fails([new (class Punto {})()])} ${fails([() => 1])} ${fails([Symbol('s')])}`, 'true true true true', 'ciclos, clases, funciones y símbolos no valen');
});

test('get, set, has, peek, delete; undefined borra y null se guarda', async () => {
  const cache = new CacheCore<unknown>();
  equal(cache.set('a', 1), true, 'set');
  equal(`${cache.get('a')} ${cache.has('a')} ${cache.peek('a')} ${cache.size}`, '1 true 1 1', 'lectura');
  cache.set('n', null);
  equal(`${cache.get('n')} ${cache.has('n')}`, 'null true', 'null');
  equal(cache.set('a', undefined), false, 'undefined');
  equal(`${cache.has('a')} ${cache.size}`, 'false 1', 'borrado');
  cache.set(['u', 1], 'x');
  equal(`${cache.get(['u', 1])} ${cache.get(['u', '1'])}`, 'x undefined', 'claves arreglo');
  equal(cache.delete(['u', 1]), 1, 'delete cuenta');
  equal(cache.delete('nada'), 0, 'nada que borrar');
  const stats = cache.stats;
  equal(`${stats.hits} ${stats.misses} ${stats.sets}`, '3 1 3', 'estadísticas (has y peek no cuentan)');
});

test('caducidad con reloj: fresco, caducado, stale, stale-if-error y limpieza', async () => {
  const time = clock();
  const cache = new CacheCore<string>({ now: time.now, ttl: 100, stale: 50, staleIfError: 200 });
  cache.set('k', 'v');
  time.advance(99);
  equal(cache.get('k'), 'v', 'fresco');
  time.advance(2);
  equal(`${cache.get('k')} ${cache.has('k')} ${cache.info('k')?.stale}`, 'undefined false true', 'caducado, dentro de stale');
  time.advance(100);
  equal(`${cache.info('k')?.stale} ${cache.size}`, 'false 1', 'fuera de stale, se conserva para fallos');
  time.advance(100);
  equal(`${cache.info('k')} ${cache.prune()} ${cache.size}`, 'undefined 1 0', 'muerto: prune lo quita');
  cache.set('p', 'v', { ttl: 10 });
  cache.set('q', 'w');
  time.advance(10);
  equal(`${cache.get('p')} ${cache.get('q')}`, 'undefined w', 'ttl por entrada');
  const forever = new CacheCore<string>({ now: time.now });
  forever.set('k', 'v');
  time.advance(1e12);
  equal(forever.get('k'), 'v', 'sin ttl no caduca');
});

test('invalidate caduca sin borrar; delete borra', async () => {
  const time = clock();
  const cache = new CacheCore<string>({ now: time.now, stale: 1000 });
  cache.set('a', '1');
  cache.set('b', '2');
  equal(cache.invalidate('a'), 1, 'invalidate cuenta');
  equal(`${cache.get('a')} ${cache.info('a')?.stale} ${cache.get('b')}`, 'undefined true 2', 'caducado pero conservado');
  let calls = 0;
  const value = await cache.load('a', () => `${++calls}nuevo`);
  equal(`${value} ${calls}`, '1 1', 'load sirve lo caducado al momento y empieza a renovarlo');
  await sleep(0);
  equal(`${cache.get('a')} ${calls}`, '1nuevo 1', 'renovado en segundo plano, una vez');
});

const POLICY_CASES: Array<[CachePolicyName, string]> = [
  ['lru', 'a,c,d'],
  ['fifo', 'b,c,d'],
  ['sieve', 'a,c,d'],
  ['lfu', 'a,c,d'],
];

test('políticas: qué sale al llenarse (lru, fifo, sieve, lfu)', async () => {
  for (const [policy, expected] of POLICY_CASES) {
    const cache = new CacheCore<number>({ maxEntries: 3, policy });
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('c', 3);
    cache.get('a');
    if (policy === 'lfu') cache.get('c');
    cache.set('d', 4);
    equal([...cache.keys()].sort().join(','), expected, policy);
    equal(cache.stats.evictions, 1, `${policy}: una expulsión`);
  }
});

test('sieve: lo leído aguanta una vuelta; la mano sigue donde se quedó', async () => {
  const cache = new CacheCore<number>({ maxEntries: 3, policy: 'sieve' });
  for (const key of ['a', 'b', 'c']) cache.set(key, 1);
  cache.get('a');
  cache.set('d', 1);
  cache.set('e', 1);
  equal([...cache.keys()].sort().join(','), 'a,d,e', 'salen b y después c');
});

test('lfu: con envejecimiento, lo que fue popular y ya no lo es acaba saliendo', async () => {
  const cache = new CacheCore<number>({ maxEntries: 2, policy: 'lfu' });
  cache.set('a', 1);
  for (let i = 0; i < 60; i++) cache.get('a');
  cache.set('b', 1);
  for (let i = 0; i < 40; i++) cache.get('b');
  cache.set('c', 1);
  equal([...cache.keys()].sort().join(','), 'b,c', 'sale a (sin envejecer saldría b)');
});

test('none: al llenarse rechaza lo nuevo, lo avisa y lo cuenta', async () => {
  const cache = new CacheCore<number>({ maxEntries: 2, policy: 'none' });
  const rejected: string[] = [];
  cache.on('reject', ({ key, reason }) => rejected.push(`${key}:${reason}`));
  cache.set('a', 1);
  cache.set('b', 2);
  equal(cache.set('c', 3), false, 'rechazada');
  equal(`${[...cache.keys()].join(',')} ${rejected.join()} ${cache.stats.rejections}`, 'a,b c:full 1', 'se quedan las de antes');
  equal(cache.set('a', 10), true, 'reemplazar sí se puede');
  cache.delete('b');
  equal(cache.set('c', 3), true, 'con sitio, entra');
});

test('peso: max-size con sizeOf, estimación por defecto y max-entry-size', async () => {
  const cache = new CacheCore<string>({ maxSize: 10, sizeOf: (value) => value.length });
  cache.set('a', 'xxxx');
  cache.set('b', 'yyyy');
  cache.set('c', 'zzzz');
  equal(`${[...cache.keys()].join(',')} ${cache.stats.size}`, 'b,c 8', 'sale la más vieja por peso');
  equal(cache.set('grande', 'x'.repeat(11)), false, 'más que todo: no entra');
  equal(`${[...cache.keys()].join(',')}`, 'b,c', 'y no vacía la caché');
  cache.set('b', 'yyyyyyyyy');
  equal(`${[...cache.keys()].join(',')} ${cache.stats.size}`, 'b 9', 'un reemplazo más pesado saca a las otras, no a sí mismo');
  const guess = new CacheCore<unknown>({ maxSize: 1_000, maxEntrySize: 400 });
  equal(guess.set('lista', Array.from({ length: 100 }, (_, i) => i)), false, 'estimado: más de 400 bytes');
  equal(guess.set('poco', { a: 1 }), true, 'poco peso');
  equal(estimateCacheSize('abcd') > estimateCacheSize('ab'), true, 'los textos pesan por su largo');
  equal(estimateCacheSize(new Uint8Array(1000)) >= 1000, true, 'los búferes por sus bytes');
  const loop: Record<string, unknown> = {};
  loop['self'] = loop;
  equal(estimateCacheSize(loop) > 0, true, 'los ciclos no cuelgan');
});

test('load: muchas llamadas a la vez comparten una sola carga', async () => {
  const cache = new CacheCore<string>();
  const source = counter((n) => `v${n}`, 10);
  const values = await Promise.all(Array.from({ length: 50 }, () => cache.load('k', source.load)));
  equal(`${source.calls()} ${new Set(values).size} ${values[0]}`, '1 1 v1', 'una carga');
  equal(`${cache.stats.coalesced} ${cache.stats.loads}`, '49 1', 'contadas');
  equal(await cache.load('k', source.load), 'v1', 'después, de la caché');
  equal(source.calls(), 1, 'sin cargar otra vez');
});

test('load: stale-while-revalidate da lo viejo al momento y renueva una sola vez', async () => {
  const time = clock();
  const cache = new CacheCore<string>({ now: time.now, ttl: 100, stale: 1000 });
  const source = counter((n) => `v${n}`, 5);
  const refreshed: string[] = [];
  cache.on('refresh', ({ value }) => refreshed.push(value));
  equal(await cache.load('k', source.load), 'v1', 'primera carga');
  time.advance(150);
  const stale = await Promise.all([cache.load('k', source.load), cache.load('k', source.load), cache.load('k', source.load)]);
  equal(`${stale.join()} ${source.calls()}`, 'v1,v1,v1 2', 'lo viejo al momento y una renovación');
  await sleep(20);
  equal(`${cache.get('k')} ${refreshed.join()} ${cache.stats.staleHits} ${cache.stats.refreshes}`, 'v2 v2 3 1', 'renovado');
  time.advance(150);
  const failing = async () => {
    await sleep(1);
    throw new Error('caído');
  };
  equal(await cache.load('k', failing), 'v2', 'con la fuente caída, lo de antes');
  await sleep(10);
  equal(`${cache.info('k')?.value} ${cache.stats.loadErrors}`, 'v2 1', 'el fallo de la renovación no borra lo anterior');
  equal(await cache.load('k', source.load, { revalidate: false }), 'v2', 'revalidate: false');
  equal(source.calls(), 2, 'sin renovar');
});

test('load: stale-if-error da lo anterior; sin anterior, el fallo llega', async () => {
  const time = clock();
  const cache = new CacheCore<string>({ now: time.now, ttl: 100, staleIfError: 1000 });
  cache.set('k', 'viejo');
  time.advance(200);
  const boom = () => Promise.reject(new Error('caído'));
  equal(await cache.load('k', boom), 'viejo', 'rescatado');
  equal(`${cache.stats.hits} ${cache.stats.misses} ${cache.stats.staleHits}`, '1 0 1', 'cuenta como acierto viejo, no como fallo');
  let message = '';
  await cache.load('otra', boom).catch((error: Error) => (message = error.message));
  equal(message, 'caído', 'sin nada guardado');
});

test('load: lo que se carga mientras se invalida o se borra no se guarda', async () => {
  const cache = new CacheCore<string>();
  const slow = cache.load('k', async () => {
    await sleep(15);
    return 'de antes';
  });
  await sleep(2);
  cache.invalidate('k');
  equal(await slow, 'de antes', 'quien esperaba lo recibe');
  equal(cache.has('k'), false, 'pero no se guarda');
  const tagged = cache.load('t', async () => {
    await sleep(15);
    return 'de antes';
  }, { tags: ['grupo'] });
  await sleep(2);
  cache.invalidate({ tag: 'grupo' });
  await tagged;
  equal(cache.has('t'), false, 'tampoco por etiqueta');
  const cleared = cache.load('c', async () => {
    await sleep(15);
    return 'de antes';
  });
  cache.clear();
  await cleared;
  equal(cache.size, 0, 'ni tras clear');
});

test('load: cancelar una espera no cancela la de otros; sin nadie, se cancela la carga', async () => {
  const cache = new CacheCore<string>();
  let aborted = 0;
  const loader = ({ signal }: { signal: AbortSignal }) =>
    new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => resolve('listo'), 30);
      signal.addEventListener('abort', () => {
        aborted++;
        clearTimeout(timer);
        reject(signal.reason);
      });
    });
  const one = new AbortController();
  const first = cache.load('k', loader, { signal: one.signal });
  const second = cache.load('k', loader);
  one.abort(new Error('ya no'));
  let firstError = '';
  await first.catch((error: Error) => (firstError = error.message));
  equal(`${firstError} ${await second} ${aborted}`, 'ya no listo 0', 'la otra sigue');
  const a = new AbortController();
  const b = new AbortController();
  const p1 = cache.load('z', loader, { signal: a.signal }).catch(() => 'cancelada');
  const p2 = cache.load('z', loader, { signal: b.signal }).catch(() => 'cancelada');
  a.abort();
  await sleep(1);
  equal(aborted, 0, 'queda una esperando');
  b.abort();
  equal(`${await p1} ${await p2} ${aborted} ${cache.has('z')} ${cache.stats.loadErrors}`, 'cancelada cancelada 1 false 0', 'sin nadie, se cancela y no cuenta como fallo');
});

test('load: timeout cancela la carga y lo avisa', async () => {
  const cache = new CacheCore<string>({ timeout: 20 });
  const errors: string[] = [];
  cache.on('error', ({ error, during }) => errors.push(`${during}:${(error as DOMException).name}`));
  let signalled = false;
  const result = await cache
    .load('k', ({ signal }) => {
      signal.addEventListener('abort', () => (signalled = true));
      return new Promise<string>(() => undefined);
    })
    .catch((error: DOMException) => error.name);
  equal(`${result} ${signalled} ${errors.join()}`, 'TimeoutError true load:TimeoutError', 'agotado');
});

test('errorTtl: un fallo se recuerda un tiempo y protege la fuente', async () => {
  const time = clock();
  const cache = new CacheCore<string>({ now: time.now, errorTtl: 1000 });
  let calls = 0;
  const boom = () => {
    calls++;
    return Promise.reject(new Error('caído'));
  };
  for (let i = 0; i < 5; i++) await cache.load('k', boom).catch(() => undefined);
  equal(calls, 1, 'una sola llamada');
  time.advance(1001);
  await cache.load('k', boom).catch(() => undefined);
  equal(calls, 2, 'pasado el tiempo, se vuelve a intentar');
  cache.set('k', 'bien');
  equal(await cache.load('k', boom), 'bien', 'un valor nuevo borra el fallo recordado');
});

test('la carga decide: cacheable false no guarda (y quita lo de antes); ttl y etiquetas propias', async () => {
  const time = clock();
  const cache = new CacheCore<string>({ now: time.now, ttl: 1000 });
  cache.set('k', 'viejo', { ttl: 0 });
  await cache.load('k', (context) => {
    context.cacheable = false;
    return 'no-store';
  });
  equal(`${cache.size} ${cache.has('k')}`, '0 false', 'no se guarda ni queda lo anterior');
  await cache.load('t', (context) => {
    context.ttl = 10;
    context.tags = ['x'];
    return 'corto';
  });
  equal(`${cache.info('t')?.tags.join()} ${cache.info('t')?.expires}`, `x ${time.now() + 10}`, 'ttl y etiquetas desde la carga');
});

test('loadSync y wrapSync: memoización síncrona; wrap y claves por argumentos', async () => {
  const cache = new CacheCore<number>();
  let calls = 0;
  const area = cache.wrapSync((w: number, h: number) => {
    calls++;
    return w * h;
  });
  equal(`${area(2, 3)} ${area(2, 3)} ${area(3, 2)} ${calls}`, '6 6 6 2', 'una vez por combinación');
  let asyncCalls = 0;
  const twice = cache.wrap(async (n: number) => {
    asyncCalls++;
    await sleep(2);
    return n * 2;
  });
  const results = await Promise.all([twice(4), twice(4), twice(5)]);
  equal(`${results.join()} ${asyncCalls}`, '8,8,10 2', 'wrap comparte y recuerda');
  const square = cache.wrapSync((n: number) => n * n, { name: 'cuadrado', key: (n) => n });
  equal(`${square(3)} ${cache.has(['cuadrado', 3])}`, '9 true', 'name y key');
  let message = '';
  try {
    cache.loadSync('p', () => Promise.resolve(1) as unknown as number);
  } catch (error) {
    message = (error as Error).message;
  }
  equal(message.includes('load()'), true, 'loadSync no acepta promesas');
  const persistent = new CacheCore<number>({ store: memoryStore().store });
  let named = '';
  try {
    persistent.wrap(async () => 1);
  } catch (error) {
    named = (error as Error).message;
  }
  equal(named.includes('name'), true, 'con nivel 2, wrap pide name');
});

test('invalidate y delete por etiqueta, prefijo, condición o todo', async () => {
  const time = clock();
  const cache = new CacheCore<number>({ now: time.now, stale: 1000 });
  cache.set('user:1', 1, { tags: ['users'] });
  cache.set('user:2', 2, { tags: ['users', 'vip'] });
  cache.set('post:1', 3, { tags: 'posts' });
  cache.set(['users', 1, 'posts'], 4);
  cache.set(['users', 2], 5);
  cache.set(['usersx'], 6);
  equal(cache.invalidate({ tag: 'vip' }), 1, 'por etiqueta');
  equal(`${cache.get('user:2')} ${cache.info('user:2')?.stale}`, 'undefined true', 'caducada, conservada');
  equal(cache.delete({ prefix: 'user:' }), 2, 'prefijo de texto');
  equal(cache.delete({ prefix: ['users'] }), 2, 'prefijo de arreglo (no toca usersx)');
  equal(cache.delete({ where: (value) => value > 5 }), 1, 'condición');
  equal(cache.info('post:1')?.tags.join(), 'posts', 'un texto suelto es una etiqueta');
  equal(cache.invalidate({}), 1, '{} es todo');
  let message = '';
  try {
    cache.delete({ etiqueta: 'x' } as never);
  } catch (error) {
    message = (error as Error).message;
  }
  equal(message.includes('selección desconocida'), true, 'selección mal escrita');
});

test('nivel 2 síncrono: escribe, sube a memoria, versión, persist false y registros dañados', async () => {
  const { map, store } = memoryStore();
  const errors: string[] = [];
  const cache = new CacheCore<unknown>({ store, version: 2, maxEntries: 2 });
  cache.on('error', ({ during }) => errors.push(during));
  cache.set('a', { n: 1 });
  cache.set('secreto', 'x', { persist: false });
  equal(`${map.has('a')} ${map.has('secreto')} ${map.get('a')?.version}`, 'true false 2', 'escrito, salvo lo de solo memoria');
  cache.set('b', 2);
  cache.set('c', 3);
  equal(`${cache.peek('a')} ${map.has('a')}`, 'undefined true', 'expulsada de memoria, sigue en el nivel 2');
  equal((cache.get('a') as { n: number }).n, 1, 'get la sube del nivel 2 síncrono');
  equal(`${cache.stats.storeHits} ${cache.peek('a') !== undefined}`, '1 true', 'en memoria otra vez');
  map.set('vieja', { value: 'v', created: 0, expires: null, stale: 0, keep: 0, version: 1 });
  equal(`${cache.get('vieja')} ${map.has('vieja')}`, 'undefined false', 'otra versión: se descarta');
  map.set('rota', { valor: 1 } as never);
  equal(`${cache.get('rota')} ${map.has('rota')} ${errors.join()}`, 'undefined false store', 'dañada: se descarta y se avisa');
  const other = new CacheCore<unknown>({ store, version: 2 });
  equal(await other.read('b'), 2, 'otra caché sobre el mismo nivel 2');
  cache.clear();
  equal(map.size, 0, 'clear vacía el nivel 2');
});

test('nivel 2 asíncrono: escrituras en orden y lecturas detrás de ellas', async () => {
  const { map, store } = slowStore();
  const cache = new CacheCore<number>({ store, maxEntries: 1 });
  for (let i = 0; i < 20; i++) cache.set('k', i);
  cache.delete('k');
  cache.set('k', 99);
  cache.set('otra', 1);
  await cache.flush();
  equal(`${map.get('k')?.value} ${map.get('otra')?.value}`, '99 1', 'la última escritura gana');
  equal(cache.peek('k'), undefined, 'k salió de memoria');
  equal(await cache.read('k'), 99, 'read la trae del nivel 2');
  const loader = counter(() => 7);
  equal(await cache.load('nueva', loader.load), 7, 'load carga');
  await cache.flush();
  cache.delete('nueva');
  equal(await cache.read('nueva'), undefined, 'leer justo tras borrar no devuelve lo borrado');
  cache.set('x', 1, { tags: ['t'] });
  cache.set('y', 2, { tags: ['t'] });
  cache.invalidate({ tag: 't' });
  await cache.flush();
  equal(`${map.get('y')?.expires !== null}`, 'true', 'invalidar llega al nivel 2');
});

test('eventos: un error en quien oye no rompe la caché', async () => {
  const cache = new CacheCore<number>();
  const original = (globalThis as { reportError?: unknown }).reportError;
  const reported: unknown[] = [];
  (globalThis as { reportError?: unknown }).reportError = (error: unknown) => reported.push(error);
  try {
    const off = cache.on('set', () => {
      throw new Error('quien oye falla');
    });
    const seen: string[] = [];
    cache.on('set', ({ key }) => seen.push(key));
    equal(cache.set('a', 1), true, 'se guarda igual');
    equal(`${cache.get('a')} ${seen.join()} ${reported.length}`, '1 a 1', 'los demás oyen y el error se informa');
    off();
    cache.set('b', 2);
    equal(reported.length, 1, 'off deja de oír');
  } finally {
    (globalThis as { reportError?: unknown }).reportError = original;
  }
});

test('clone: lo guardado no cambia desde fuera', async () => {
  const cache = new CacheCore<{ list: number[] }>({ clone: true });
  const value = { list: [1, 2] };
  cache.set('k', value);
  value.list.push(3);
  const read = cache.get('k')!;
  read.list.push(4);
  equal(cache.get('k')!.list.join(), '1,2', 'ni el original ni lo leído tocan lo guardado');
  const shared = new CacheCore<{ list: number[] }>();
  shared.set('k', value);
  shared.get('k')!.list.push(5);
  equal(shared.get('k')!.list.length, 4, 'sin clone se comparte (más rápido)');
});

test('cambiar política, límites y versión en marcha', async () => {
  const cache = new CacheCore<number>({ maxEntries: 5 });
  for (const key of ['a', 'b', 'c', 'd', 'e']) cache.set(key, 1);
  cache.policy = 'fifo';
  equal(`${cache.policy} ${cache.size}`, 'fifo 5', 'conserva las entradas');
  cache.maxEntries = 3;
  equal([...cache.keys()].join(','), 'c,d,e', 'bajar el límite saca las que sobran');
  cache.version = 'v2';
  equal(cache.size, 0, 'otra versión vacía la memoria');
  const custom = new CacheCore<number>({ policy: () => cachePolicy('lru'), maxEntries: 1 });
  custom.set('a', 1);
  custom.set('b', 2);
  equal([...custom.keys()].join(), 'b', 'una política propia por función');
});

test('duraciones y tamaños escritos', async () => {
  equal(parseCacheDuration('1h30m'), 5_400_000, '1h30m');
  equal(`${parseCacheDuration('500ms')} ${parseCacheDuration('30s')} ${parseCacheDuration('2d')} ${parseCacheDuration(250)}`, '500 30000 172800000 250', 'unidades');
  equal(`${parseCacheDuration('')} ${parseCacheDuration('never')} ${parseCacheDuration('0')}`, 'undefined Infinity 0', 'vacío, nunca y cero');
  equal(`${parseCacheSize('64KB')} ${parseCacheSize('5 MB')} ${parseCacheSize('100')}`, '65536 5242880 100', 'tamaños');
  const bad = (value: string) => {
    try {
      parseCacheDuration(value);
      return false;
    } catch (error) {
      return error instanceof RangeError;
    }
  };
  equal(`${bad('5 minutos')} ${bad('abc')} ${bad('-1')}`, 'true true true', 'lo que no vale se avisa');
});

test('seguridad: __proto__ y constructor como claves no tocan los prototipos', async () => {
  const cache = new CacheCore<unknown>();
  cache.set('__proto__', { polluted: true });
  cache.set('constructor', 1);
  cache.set(['__proto__'], 2);
  equal(`${(cache.get('__proto__') as { polluted: boolean }).polluted} ${cache.get('constructor')} ${cache.get(['__proto__'])}`, 'true 1 2', 'claves normales');
  equal(`${({} as Record<string, unknown>)['polluted']} ${Object.prototype.hasOwnProperty.call(Object.prototype, 'polluted')}`, 'undefined false', 'Object.prototype intacto');
  const fromJson = JSON.parse('{"__proto__": {"x": 1}, "a": 1}') as Record<string, unknown>;
  equal(cacheKey([fromJson]).includes('__proto__'), true, 'una clave propia __proto__ es un dato más');
});

test('seguridad: on() solo acepta sus eventos', async () => {
  const cache = new CacheCore<number>();
  const fails = (type: string) => {
    try {
      cache.on(type as 'set', () => undefined);
      return false;
    } catch (error) {
      return error instanceof TypeError;
    }
  };
  equal(`${fails('__proto__')} ${fails('constructor')} ${fails('toString')} ${fails('sett')}`, 'true true true true', 'eventos desconocidos');
  cache.off('__proto__' as 'set', () => undefined);
  equal(`${cache.set('a', 1)} ${({} as Record<string, unknown>)['add']}`, 'true undefined', 'nada roto ni contaminado');
});

test('seguridad: los fallos recordados tienen el mismo límite que las entradas', async () => {
  const cache = new CacheCore<string>({ maxEntries: 10, errorTtl: 60_000 });
  let calls = 0;
  const boom = () => {
    calls++;
    return Promise.reject(new Error('caído'));
  };
  for (let i = 0; i < 50; i++) await cache.load(`k${i}`, boom).catch(() => undefined);
  await cache.load('k49', boom).catch(() => undefined);
  equal(calls, 50, 'el último fallo sigue recordado');
  await cache.load('k0', boom).catch(() => undefined);
  equal(calls, 51, 'el más viejo ya no: no crecen sin fin');
});

test('seguridad: por defecto, la memoria tiene límite (1000 entradas)', async () => {
  const cache = new CacheCore<number>();
  for (let i = 0; i < 5000; i++) cache.set(`k${i}`, i);
  equal(`${cache.size} ${cache.stats.evictions} ${cache.get('k4999')} ${cache.get('k0')}`, '1000 4000 4999 undefined', 'acotada');
});

/* ---------- Rendimiento ---------- */

/** Operaciones por segundo de `work` (repetido hasta pasar `ms`). */
function opsPerSecond(work: (i: number) => void, ms = 60): number {
  let done = 0;
  const start = performance.now();
  let elapsed = 0;
  while (elapsed < ms) {
    for (let i = 0; i < 2_000; i++) work(done + i);
    done += 2_000;
    elapsed = performance.now() - start;
  }
  return (done / elapsed) * 1000;
}

const POLICIES: CachePolicyName[] = ['lru', 'lfu', 'fifo', 'sieve'];
const report: string[] = [];

/**
 * Lo mínimo para guardar entradas con caducidad: un `Map` de objetos. Con
 * 100 000 entradas leídas al azar, hasta él se frena mucho (los objetos ya no
 * caben en la memoria rápida del procesador); la caché es O(1) si se frena lo
 * mismo que él, no más.
 */
function baselineRate(keys: string[], size: number): number {
  const map = new Map<string, { value: number; expires: number; older: unknown; newer: unknown }>();
  for (let i = 0; i < size; i++) map.set(keys[i]!, { value: i, expires: Infinity, older: null, newer: null });
  let sink = 0;
  const rate = opsPerSecond((i) => {
    const entry = map.get(keys[(i * 7919) % size]!)!;
    if (entry.expires === Infinity) sink += entry.value;
  });
  return sink >= 0 ? rate : 0;
}

test('rendimiento: get y set en O(1) con cada política (1 000 frente a 100 000 entradas)', async () => {
  const keys = Array.from({ length: 100_000 }, (_, i) => `k${i}`);
  const base = [baselineRate(keys, 1_000), baselineRate(keys, 100_000)];
  report.push(`Map de objetos: ${(base[0]! / 1e6).toFixed(1)} M/s (1k) · ${(base[1]! / 1e6).toFixed(1)} M/s (100k)`);
  for (const policy of POLICIES) {
    const rates: number[] = [];
    for (const size of [1_000, 100_000]) {
      const cache = new CacheCore<number>({ maxEntries: size, policy });
      for (let i = 0; i < size; i++) cache.set(keys[i]!, i);
      rates.push(opsPerSecond((i) => cache.get(keys[(i * 7919) % size]!)));
    }
    const writes = (() => {
      const cache = new CacheCore<number>({ maxEntries: 1_000, policy });
      return opsPerSecond((i) => cache.set(keys[i % 100_000]!, i));
    })();
    report.push(`${policy}: get ${(rates[0]! / 1e6).toFixed(1)} M/s (1k) · ${(rates[1]! / 1e6).toFixed(1)} M/s (100k) · set con expulsión ${(writes / 1e6).toFixed(1)} M/s`);
    const slowdown = rates[0]! / rates[1]!;
    const baseSlowdown = base[0]! / base[1]!;
    equal(slowdown < baseSlowdown * 2, true, `${policy}: lectura O(1) (se frena ${slowdown.toFixed(1)}×; el Map de objetos, ${baseSlowdown.toFixed(1)}×)`);
    equal(rates[1]! > 500_000, true, `${policy}: más de 500 000 lecturas por segundo con 100 000 entradas`);
    equal(writes > 200_000, true, `${policy}: más de 200 000 escrituras con expulsión por segundo`);
  }
});

/** Tráfico realista: unas pocas claves se piden mucho (Zipf, s = 1). */
function zipf(count: number, total: number): number[] {
  const weights = Array.from({ length: count }, (_, i) => 1 / (i + 1));
  const sum = weights.reduce((a, b) => a + b, 0);
  const cumulative: number[] = [];
  let acc = 0;
  for (const weight of weights) cumulative.push((acc += weight / sum));
  let seed = 42;
  const random = () => ((seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648) / 2_147_483_648);
  return Array.from({ length: total }, () => {
    const r = random();
    let low = 0;
    let high = count - 1;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (cumulative[mid]! < r) low = mid + 1;
      else high = mid;
    }
    return low;
  });
}

test('rendimiento: aciertos de cada política con tráfico Zipf', async () => {
  const requests = zipf(10_000, 200_000);
  const ratios: Record<string, number> = {};
  for (const policy of POLICIES) {
    const cache = new CacheCore<number>({ maxEntries: 500, policy });
    for (const n of requests) if (cache.get(`k${n}`) === undefined) cache.set(`k${n}`, n);
    ratios[policy] = cache.stats.hitRate;
  }
  report.push(`aciertos (500 de 10 000 claves, 200 000 lecturas): ${POLICIES.map((p) => `${p} ${(ratios[p]! * 100).toFixed(1)} %`).join(' · ')}`);
  equal(ratios['lfu']! > ratios['fifo']! && ratios['sieve']! > ratios['fifo']! && ratios['lru']! > ratios['fifo']!, true, 'todas aciertan más que fifo');
  equal(ratios['sieve']! >= ratios['lru']! - 0.01, true, 'sieve, al menos como lru');
  equal(Math.min(...Object.values(ratios)) > 0.4, true, 'más del 40 % en todas');
});

test('rendimiento: 20 000 cargas a la vez sobre 200 claves hacen 200 llamadas', async () => {
  const cache = new CacheCore<number>({ maxEntries: 1_000 });
  let calls = 0;
  const start = performance.now();
  await Promise.all(
    Array.from({ length: 20_000 }, (_, i) =>
      cache.load(['item', i % 200], async () => {
        calls++;
        await sleep(1);
        return i % 200;
      }),
    ),
  );
  const ms = performance.now() - start;
  report.push(`20 000 cargas compartidas: ${calls} llamadas en ${Math.round(ms)} ms`);
  equal(calls, 200, 'una por clave');
  equal(ms < 2_000, true, `en menos de 2 s (${Math.round(ms)} ms)`);
  console.log(`iron-cache-core, rendimiento:\n${report.join('\n')}`);
  (globalThis as { ironCacheReport?: string[] }).ironCacheReport = report;
});

await run();
