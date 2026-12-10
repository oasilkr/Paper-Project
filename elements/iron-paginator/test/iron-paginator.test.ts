/** Pruebas de `iron-paginator` en navegador. Se abren con `test/index.html`. */
import { Paginator, arraySource, fetchSource, iterableSource, pageWindow, paginate, type PageRequest, type PageResult } from '../iron-paginator.js';
import { equal, run, test } from '../../test-support/harness.js';

const N = Array.from({ length: 23 }, (_, i) => i + 1);
const brief = (p: { state: { items: unknown[]; info: { page: number; from: number; to: number; total: number | null; pageCount: number | null; hasNext: boolean; hasPrevious: boolean } } }) => {
  const { items, info } = p.state;
  return `p${info.page} ${info.from}-${info.to}/${info.total ?? '?'} [${items.join(',')}] ${info.hasPrevious ? '<' : ''}${info.hasNext ? '>' : ''}`;
};
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Fuente remota de mentira: tarda y cuenta las llamadas. */
function slowSource(list: number[], ms = 10, extra: Partial<PageResult<number>> = {}) {
  const calls: PageRequest[] = [];
  const source = async (request: PageRequest): Promise<PageResult<number>> => {
    calls.push(request);
    await sleep(ms);
    if (request.signal.aborted) throw new DOMException('cancelado', 'AbortError');
    return { items: list.slice(request.offset, request.offset + request.limit), total: list.length, ...extra };
  };
  return { source, calls };
}

test('paginate y pageWindow', async () => {
  const a = paginate(N, 3, 10);
  equal(`${a.items.join(',')} ${a.info.from}-${a.info.to} ${a.info.pageCount} ${a.info.hasNext}`, '21,22,23 21-23 3 false', 'última página');
  equal(paginate(N, 99, 10).info.page, 3, 'se ajusta a la última');
  equal(paginate([], 1, 10).info.empty, true, 'vacía');
  equal(JSON.stringify(pageWindow(7, 20)), '[1,null,6,7,8,null,20]', 'con huecos');
  equal(JSON.stringify(pageWindow(2, 20)), '[1,2,3,4,5,null,20]', 'al principio');
  equal(JSON.stringify(pageWindow(4, 5)), '[1,2,3,4,5]', 'pocas: todas');
  equal(JSON.stringify(pageWindow(5, null, { hasNext: true })), '[1,null,4,5,6]', 'sin total');
});

test('lista local: síncrona, al momento', async () => {
  const p = new Paginator(N, { pageSize: 10 });
  const done = p.goTo(1);
  equal(brief(p), 'p1 1-10/23 [1,2,3,4,5,6,7,8,9,10] >', 'ya cambió al volver');
  await done;
  await p.next();
  equal(brief(p), 'p2 11-20/23 [11,12,13,14,15,16,17,18,19,20] <>', 'siguiente');
  await p.last();
  equal(brief(p), 'p3 21-23/23 [21,22,23] <', 'última');
  await p.next();
  equal(p.state.info.page, 3, 'no pasa de la última');
  await p.goTo(99);
  equal(p.state.info.page, 3, 'goTo se ajusta');
  await p.setPageSize(5);
  equal(brief(p), 'p5 21-23/23 [21,22,23] <', 'cambiar el tamaño sigue mostrando el mismo elemento');
  await p.first();
  equal(`${p.state.info.page} ${p.state.info.isFirst}`, '1 true', 'primera');
});

test('fuente asíncrona: cargando, cancela la anterior, recuerda y adelanta', async () => {
  const { source, calls } = slowSource(N);
  const p = new Paginator(source, { pageSize: 5, prefetch: true });
  const states: string[] = [];
  p.subscribe((s) => states.push(`${s.info.page}${s.info.loading ? 'L' : ''}`));
  const first = p.reset();
  equal(p.state.info.loading, true, 'cargando');
  await first;
  equal(brief(p), 'p1 1-5/23 [1,2,3,4,5] >', 'llegó');
  await sleep(30);
  equal(calls.map((c) => c.page).join(','), '1,2', 'adelantó la 2');
  await p.next();
  equal(calls.filter((c) => c.page === 2).length, 1, 'la 2 ya estaba: no la vuelve a pedir');
  await sleep(30);
  equal(calls.at(-1)?.page, 3, 'y adelanta la 3');
  const a = p.goTo(4);
  const b = p.goTo(5);
  await Promise.all([a, b]);
  equal(p.state.info.page, 5, 'gana la última navegación');
  equal(calls.find((c) => c.page === 4)?.signal.aborted, true, 'la anterior se canceló');
  await p.reload();
  equal(calls.filter((c) => c.page === 5).length, 2, 'reload vuelve a pedir');
  equal(states.slice(0, 2).join(' '), '1L 1', 'avisos de carga');
});

test('errores: avisa y se queda lo que había', async () => {
  let fail = false;
  const p = new Paginator(async (request: PageRequest) => {
    await sleep(1);
    if (fail) throw new Error('caído');
    return { items: N.slice(request.offset, request.offset + 5), total: 23 };
  }, { pageSize: 5, cache: false });
  await p.reset();
  fail = true;
  await p.next();
  equal(`${p.state.info.page} ${String(p.state.info.error)} ${p.state.info.loading}`, '1 Error: caído false', 'error');
});

test('cursores: historial para volver, sin saltos', async () => {
  // Fuente con cursores opacos: «c5» = empieza en 5.
  const source = (request: PageRequest): PageResult<number> => {
    const start = request.cursor ? Number(request.cursor.slice(1)) : 0;
    const end = Math.min(N.length, start + request.limit);
    return { items: N.slice(start, end), nextCursor: end < N.length ? `c${end}` : null };
  };
  const p = new Paginator(source, { pageSize: 10, cursor: true });
  await p.reset();
  await p.next();
  await p.next();
  equal(brief(p), 'p3 21-23/? [21,22,23] <', 'tercera, sin total');
  await p.previous();
  equal(`${brief(p)} ${p.state.info.cursor}`, 'p2 11-20/? [11,12,13,14,15,16,17,18,19,20] <> c10', 'vuelve con su cursor');
  await p.goTo(3);
  equal(p.state.info.page, 3, 'a una ya visitada');
  let failed = '';
  await p.goTo(9).catch((error: unknown) => (failed = String(error)));
  equal(failed.includes('cursores'), true, 'no se salta a una sin visitar');
  await p.last();
  equal(p.state.info.page, 3, 'last no hace nada sin total');
});

test('cargar más, hacia delante y hacia atrás', async () => {
  const p = new Paginator(N, { pageSize: 10, append: true });
  await p.reset(2);
  await p.loadMore();
  equal(`${p.state.items.length} ${p.state.info.firstLoaded}-${p.state.info.lastLoaded} ${p.state.info.from}-${p.state.info.to}`, '13 2-3 11-23', 'suma la siguiente');
  await p.loadMore();
  equal(p.state.items.length, 13, 'no hay más');
  await p.loadPrevious();
  equal(`${p.state.items[0]} ${p.state.items.length} ${p.state.info.hasPrevious}`, '1 23 false', 'y la anterior delante');
  await p.reload();
  equal(p.state.items.length, 23, 'reload vuelve a pedir todas las cargadas');
  const c = new Paginator(N, { pageSize: 10, append: true, cursor: true });
  await c.reset();
  await c.loadMore();
  await c.loadMore();
  equal(`${c.state.items.length} ${c.state.info.hasNext}`, '23 false', 'con cursores también');
});

test('sin total: una página incompleta dice dónde se acaba', async () => {
  const p = new Paginator((r: PageRequest) => N.slice(r.offset, r.offset + r.limit), { pageSize: 10 });
  await p.reset();
  equal(`${p.state.info.total} ${p.state.info.hasNext}`, 'null true', 'no se sabe');
  await p.next();
  await p.next();
  equal(`${p.state.info.total} ${p.state.info.pageCount} ${p.state.info.hasNext}`, '23 3 false', 'ahora sí');
});

test('iterables, generadores y fetch', async () => {
  let pulled = 0;
  function* gen() {
    for (const n of N) {
      pulled++;
      yield n;
    }
  }
  const g = new Paginator(iterableSource(gen()), { pageSize: 5 });
  await g.reset();
  equal(`${brief(g)} ${pulled}`, 'p1 1-5/? [1,2,3,4,5] > 6', 'solo lee lo necesario');
  await g.goTo(5);
  equal(brief(g), 'p5 21-23/23 [21,22,23] <', 'al final sabe el total');
  async function* agen() {
    for (const n of N.slice(0, 7)) {
      await sleep(1);
      yield n;
    }
  }
  const a = new Paginator(agen(), { pageSize: 5 });
  await a.reset();
  await a.next();
  equal(brief(a), 'p2 6-7/7 [6,7] <', 'asíncrono');
  const urls: string[] = [];
  const fake = (async (url: string) => {
    urls.push(url);
    const page = Number(new URL(url, location.href).searchParams.get('p'));
    return new Response(JSON.stringify({ data: N.slice((page - 1) * 10, page * 10), meta: { total: 23 } }));
  }) as typeof fetch;
  const f = new Paginator(fetchSource({ url: '/api?p={page}&n={pageSize}&q={q}', params: { q: 'a b' }, total: 'meta.total', fetch: fake }));
  await f.reset();
  await f.next();
  equal(`${brief(f).slice(0, 11)} ${urls.join(' ')}`, 'p2 11-20/23 /api?p=1&n=10&q=a%20b /api?p=2&n=10&q=a%20b', 'plantilla, params y rutas');
  const local = arraySource(N)({ page: 1, pageSize: 5, offset: 0, limit: 5, cursor: '20', direction: 'next', signal: new AbortController().signal }) as PageResult<number>;
  equal(`${local.items.join(',')} ${local.nextCursor}`, '21,22,23 null', 'lista local con cursor');
});

run();
