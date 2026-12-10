/** Pruebas de `iron-aggregate` en navegador. Se abren con `test/index.html`. */
import { aggregate, aggregatorNames, compileAggregate, defineAggregator } from '../iron-aggregate.js';
import { equal, run, test } from '../../test-support/harness.js';

const VENTAS = [
  { id: 1, importe: 10, cliente: { ciudad: 'Lima' }, pagado: true, alta: '2024-03-01', tags: ['a', 'b'] },
  { id: 2, importe: '25.5', cliente: { ciudad: 'Cusco' }, pagado: false, alta: '2023-12-31', tags: [] },
  { id: 3, importe: null, cliente: { ciudad: 'Lima' }, pagado: true, alta: '2024-01-15', tags: ['a'] },
  { id: 4, importe: 4.5, cliente: null, pagado: 'no', alta: null, tags: ['c'] },
];
const j = (value: unknown) => JSON.stringify(value, (_k, v) => (typeof v === 'bigint' ? `${v}n` : v));

test('contar, sumar, promedios, mínimos y máximos', async () => {
  const r = aggregate(VENTAS, 'n: count, conImporte: count(importe), total: sum(importe), media: avg(importe), menor: min(importe), mayor: max(importe)');
  equal(j(r), j({ n: 4, conImporte: 3, total: 40, media: 40 / 3, menor: 4.5, mayor: '25.5' }), 'números y números escritos (tal como vienen); null no cuenta');
  equal(j(aggregate(VENTAS, 'sum(importe), count')), j({ sum_importe: 40, count: 4 }), 'nombres por defecto');
  equal(j(aggregate(VENTAS, 'media: avg(importe)', { precision: 2 })), j({ media: 13.33 }), 'precision');
  equal(j(aggregate([0.1, 0.2, 0.3], 'sum')), j({ sum: 0.6 }), 'suma sin error de coma flotante');
  equal(j(aggregate([2n, 3n], 'sum')), j({ sum: '5n' }), 'BigInt');
  equal(j(aggregate([], 'n: count, s: sum(x), m: avg(x), lo: min(x)')), j({ n: 0, s: 0, m: null, lo: null }), 'vacío');
});

test('fechas y textos en mínimo y máximo; primero y último', async () => {
  equal(j(aggregate(VENTAS, 'primera: min(alta), última: max(alta), ciudad: min(cliente.ciudad)')), j({ primera: '2023-12-31', última: '2024-03-01', ciudad: 'Cusco' }), 'ruta anidada, vacíos fuera');
  equal(j(aggregate(VENTAS, 'a: first(id), b: last(importe)')), j({ a: 1, b: 4.5 }), 'valores');
  equal((aggregate(VENTAS, 'p: first') as { p: { id: number } }).p.id, 1, 'sin ruta, el elemento');
  equal(j(aggregate(['item10', 'item9'], 'm: max')), j({ m: 'item10' }), 'orden natural');
});

test('estadística: mediana, percentil, moda, varianza, desviación', async () => {
  const datos = [2, 4, 4, 4, 5, 5, 7, 9];
  const r = aggregate(datos, 'md: median, p25: percentile(, 25), p90: percentile("", 90), mo: mode, v: variance, s: stddev, vs: varianceSample, ss: stddevSample, r: range', { precision: 4 });
  equal(j(r), j({ md: 4.5, p25: 4, p90: 7.6, mo: 4, v: 4, s: 2, vs: 4.5714, ss: 2.1381, r: 7 }), 'como NumPy');
  equal(j(aggregate([5], 'vs: varianceSample, v: variance')), j({ vs: null, v: 0 }), 'un solo dato');
});

test('distintos, listas, unir, alguno y todos; arreglos del camino', async () => {
  equal(j(aggregate(VENTAS, 'c: distinct(cliente.ciudad), n: countDistinct(cliente.ciudad)')), j({ c: ['Lima', 'Cusco'], n: 2 }), 'distintos');
  equal(j(aggregate(VENTAS, 't: list(tags), n: countDistinct(tags)')), j({ t: ['a', 'b', 'a', 'c'], n: 3 }), 'los arreglos se recorren');
  equal(j(aggregate(VENTAS, 'j: join(id, " / ")')), j({ j: '1 / 2 / 3 / 4' }), 'unir con separador');
  equal(j(aggregate(VENTAS, 'alguno: any(pagado), todos: every(pagado)')), j({ alguno: true, todos: false }), '"no" es falso');
  equal(j(aggregate([{ p: [{ t: 2 }, { t: 3 }] }, { p: [{ t: 5 }] }], 'sum(p.t), n: count(p.t)')), j({ sum_p_t: 10, n: 3 }), 'pedidos.total');
  equal(j(aggregate(new Set([1, 2, 3]), 'sum')), j({ sum: 6 }), 'Set');
  equal(j(aggregate((function* () { yield 4; yield 6; })(), 'avg')), j({ avg: 5 }), 'generador');
});

test('objetos, funciones, operaciones propias y errores', async () => {
  equal(j(aggregate(VENTAS, { total: 'sum(importe)', n: ['count'], caros: (list) => list.filter((v) => Number((v as { importe: unknown }).importe) > 5).length })), j({ total: 40, n: 4, caros: 2 }), 'objeto');
  defineAggregator('producto', (values) => values.reduce((a: number, b) => a * Number(b), 1));
  equal(j(aggregate([2, 3, 4], 'producto')), j({ producto: 24 }), 'operación propia');
  equal(aggregatorNames().includes('producto'), true, 'en la lista');
  let failed = '';
  try {
    compileAggregate('x: nada(y)');
  } catch (error) {
    failed = String(error);
  }
  equal(failed.includes('nada'), true, 'operación desconocida');
});

run();
