/** Pruebas de `iron-sort-compare` en navegador. Se abren con `test/index.html`. */
import { compileSort, defineSortType, parseSort, sortItems } from '../iron-sort-compare.js';
import { equal, run, test } from '../../test-support/harness.js';

const s = (list: readonly unknown[], spec: Parameters<typeof sortItems>[1], options?: Parameters<typeof sortItems>[2]) =>
  sortItems(list, spec, options)
    .map((one) => (one instanceof Date ? one.toISOString().slice(0, 10) : typeof one === 'object' && one !== null ? JSON.stringify(one) : String(one)))
    .join(',');

type Tarea = { t: string; p?: string | null; d?: string; n?: number | null; tags?: string[]; who?: { name: string } };
const TAREAS: Tarea[] = [
  { t: 'b', p: 'media', d: '2024-05-01', n: 3, tags: ['x'], who: { name: 'Zoe' } },
  { t: 'a', p: 'alta', d: '2023-01-15', n: null, tags: [], who: { name: 'ana' } },
  { t: 'c', p: 'baja', d: '2024-01-10', n: 10, tags: ['x', 'y', 'z'], who: { name: 'Bea' } },
  { t: 'd', p: 'urgente', d: '2022-12-31', n: 2, tags: ['x', 'y'], who: { name: 'Ángel' } },
  { t: 'e', p: null, n: 3, who: { name: 'beto' } },
];
const ts = (list: Tarea[]) => list.map((one) => one.t).join('');

test('números, textos, fechas, booleanos y BigInt', async () => {
  equal(s([10, 2, -1, 2.5], ''), '10,2,-1,2.5', 'sin criterio, igual');
  equal(s([10, 2, -1, 2.5], ':number'), '-1,2,2.5,10', 'números');
  equal(s([10, 2, -1, 2.5], '-'), '10,2.5,2,-1', 'descendente sin ruta');
  equal(s(['b', 'A', 'a', 'B'], ''), 'b,A,a,B', 'nada');
  equal(s(['b', 'A', 'a', 'B'], ':string'), 'A,a,b,B', 'sin mayúsculas: empatan y quedan como estaban');
  equal(s(['b', 'A', 'a', 'B'], ':string:cs'), 'A,a,B,b', 'cs: la mayúscula antes');
  equal(s([new Date('2024-02-01'), new Date('2023-05-05')], ':date'), '2023-05-05,2024-02-01', 'fechas');
  equal(s(['2024-02-01', '2023-05-05T10:00', '2023-05-05'], ':date'), '2023-05-05,2023-05-05T10:00,2024-02-01', 'fechas en texto');
  equal(s([true, false, true], ':boolean'), 'false,true,true', 'booleanos');
  equal(s(['sí', 'no', '', 'true'], ':boolean'), 'no,,sí,true', 'texto como booleano');
  equal(s([10n ** 20n, 5, 3n, 4.5], ':number'), `3,4.5,5,${10n ** 20n}`, 'BigInt con números');
  equal(s(['10', '9', '100', 'x'], ':number'), '9,10,100,x', 'números escritos; lo demás al final');
});

test('null, undefined, NaN y fechas inválidas van al final, también al revés', async () => {
  const list = [3, null, 1, undefined, NaN, 2];
  equal(s(list, ''), '3,null,1,undefined,NaN,2', 'sin criterio');
  equal(s(list, ':number'), '1,2,3,null,undefined,NaN', 'al final');
  equal(s(list, '-:number'), '3,2,1,null,undefined,NaN', 'al final también descendente');
  equal(s(list, ':number:nulls-first'), 'null,undefined,NaN,1,2,3', 'al principio');
  const dates = sortItems([new Date('x'), new Date('2020-01-01')], ':date');
  equal(`${dates[0]!.getUTCFullYear()} ${Number.isNaN(dates[1]!.getTime())}`, '2020 true', 'inválida al final');
});

test('orden natural, numérico y por idioma', async () => {
  equal(s(['item10', 'item2', 'Item1', 'item1'], ''), 'item10,item2,Item1,item1', 'nada');
  equal(s(['item10', 'item2', 'Item1', 'item1'], ':string'), 'Item1,item1,item2,item10', 'natural');
  equal(s(['item10', 'item2', 'item1'], ':string:raw'), 'item1,item10,item2', 'raw');
  equal(s(['ä', 'z', 'a'], ':string:locale=de'), 'a,ä,z', 'alemán');
  equal(s(['ä', 'z', 'a'], ':string:locale=sv'), 'a,z,ä', 'sueco');
  equal(s(['Ángel', 'beto', 'ana', 'Bea'], ':string:locale=es'), 'ana,Ángel,Bea,beto', 'acentos junto a su letra');
});

test('auto mezcla especies: números, textos, fechas, booleanos', async () => {
  equal(s([true, 'b', 2, '2024-01-01', 1, 'a'], ':auto'), '1,2,a,b,2024-01-01,true', 'por especie y luego dentro');
  equal(s([[1, 2], [1], [0, 9]], ':auto'), '[0,9],[1],[1,2]', 'arreglos elemento a elemento');
});

test('rutas anidadas, varios criterios, prioridad y largo', async () => {
  equal(ts(sortItems(TAREAS, 'who.name:locale=es')), 'adceb', 'ruta anidada, por idioma');
  equal(ts(sortItems(TAREAS, 'p:[urgente|alta|media|baja]')), 'dabce', 'prioridad; null al final');
  equal(ts(sortItems(TAREAS, 'p:[baja|*]')), 'abdce', 'lo demás delante, en su orden');
  equal(ts(sortItems(TAREAS, '-n, t')), 'cbeda', 'varios criterios; empate por t');
  equal(ts(sortItems(TAREAS, '-tags.length, t')), 'cdbae', 'largo de un arreglo con .length');
  equal(ts(sortItems(TAREAS, 'tags:length:desc')), 'cdbae', 'tipo length');
  equal(ts(sortItems(TAREAS, '-d:date')), 'bcade', 'fecha descendente; sin fecha al final');
});

test('criterios como objetos, funciones y comparadores', async () => {
  equal(ts(sortItems(TAREAS, [{ by: (one: unknown) => (one as Tarea).who!.name.length, order: 'desc' }, 't'])), 'deabc', 'función que saca el valor');
  equal(ts(sortItems(TAREAS, { by: 't', compare: (a, b) => String(b).localeCompare(String(a)) })), 'edcba', 'comparador del criterio');
  equal(ts(sortItems(TAREAS, (a, b) => (a as Tarea).t.charCodeAt(0) - (b as Tarea).t.charCodeAt(0))), 'abcde', 'comparador entero');
  defineSortType('talla', (a, b) => ['S', 'M', 'L', 'XL'].indexOf(String(a)) - ['S', 'M', 'L', 'XL'].indexOf(String(b)));
  equal(s(['XL', 'S', 'L', 'M'], ':talla'), 'S,M,L,XL', 'tipo propio');
  let failed = '';
  try {
    compileSort('x:nada');
  } catch (error) {
    failed = String(error);
  }
  equal(failed.includes('nada'), true, 'tipo desconocido');
});

test('estable y sin tocar el original', async () => {
  const list = [{ k: 1, i: 'a' }, { k: 0, i: 'b' }, { k: 1, i: 'c' }, { k: 0, i: 'd' }];
  equal(sortItems(list, 'k').map((one) => one.i).join(''), 'bdac', 'los empates conservan su orden');
  equal(list.map((one) => one.i).join(''), 'abcd', 'copia');
  equal(JSON.stringify(parseSort('-a.b:date:cs:nulls-first, c:[x|y]')), JSON.stringify([
    { order: 'desc', by: 'a.b', type: 'date', caseSensitive: true, nulls: 'first' },
    { by: 'c', priority: ['x', 'y'] },
  ]), 'parseSort');
});

run();
