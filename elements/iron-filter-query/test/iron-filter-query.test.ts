/** Pruebas de `iron-filter-query` en navegador. Se abren con `test/index.html`. */
import { compileFilter, defineOperator, filterItems, matchesFilter, parseSearch } from '../iron-filter-query.js';
import { equal, run, test } from '../../test-support/harness.js';

type Persona = {
  nombre: string;
  edad: number;
  alta: string;
  activo: boolean;
  dirección: { ciudad: string; calle?: string };
  etiquetas: string[];
  pedidos: { total: number; estado: string }[];
};

const PERSONAS: Persona[] = [
  { nombre: 'Ana Pérez', edad: 34, alta: '2021-03-10', activo: true, dirección: { ciudad: 'Lima' }, etiquetas: ['vip', 'norte'], pedidos: [{ total: 120, estado: 'pagado' }, { total: 40, estado: 'pendiente' }] },
  { nombre: 'Bruno Díaz', edad: 17, alta: '2023-07-01', activo: false, dirección: { ciudad: 'Cusco', calle: 'Sol' }, etiquetas: [], pedidos: [] },
  { nombre: 'Carla Ñúñez', edad: 52, alta: '2019-11-23', activo: true, dirección: { ciudad: 'Lima' }, etiquetas: ['norte'], pedidos: [{ total: 300, estado: 'pagado' }] },
  { nombre: 'Daniel Ruiz', edad: 25, alta: '2024-01-15', activo: true, dirección: { ciudad: 'Arequipa' }, etiquetas: ['vip'], pedidos: [{ total: 15, estado: 'cancelado' }] },
];

const names = (list: readonly unknown[]) => (list as Persona[]).map((one) => one.nombre.split(' ')[0]).join(',');
const pick = (query: Parameters<typeof filterItems>[1], options?: Parameters<typeof filterItems>[2]) => names(filterItems(PERSONAS, query, options));


test('igualdad, rutas anidadas y arreglos', async () => {
  equal(pick({ 'dirección.ciudad': 'Lima' }), 'Ana,Carla', 'ruta con punto');
  equal(pick({ dirección: { ciudad: 'Lima' } }), 'Ana,Carla', 'objeto anidado');
  equal(pick({ etiquetas: 'vip' }), 'Ana,Daniel', 'un arreglo contiene el valor');
  equal(pick({ 'pedidos.estado': 'cancelado' }), 'Daniel', 'por cada elemento del arreglo');
  equal(pick({ 'pedidos.0.total': 120 }), 'Ana', 'con índice');
  equal(pick({ activo: false }), 'Bruno', 'booleano');
  equal(pick({ edad: '34' }), 'Ana', 'número escrito como texto');
});

test('un sí o un no escrito vale como el de verdad', async () => {
  const items = [{ activo: true }, { activo: 'true' }, { activo: 'false' }, { activo: 1 }, {}];
  equal(filterItems(items, { activo: true }).length, 2, 'los que sí');
  equal(filterItems(items, 'activo=false').length, 1, 'el que no');
});

test('comparaciones de números, fechas y textos', async () => {
  equal(pick({ edad: { $gte: 25, $lt: 50 } }), 'Ana,Daniel', 'rango');
  equal(pick({ alta: { $gt: new Date('2022-01-01') } }), 'Bruno,Daniel', 'fecha con Date');
  equal(pick({ alta: { $lte: '2020-01-01' } }), 'Carla', 'fecha ISO como texto');
  equal(pick({ edad: { $between: [20, 40] } }), 'Ana,Daniel', '$between');
  equal(pick({ nombre: { $lt: 'C' } }), 'Ana,Bruno', 'orden de textos');
  equal(pick({ 'pedidos.total': { $gt: 200 } }), 'Carla', 'algún pedido');
});

test('$and, $or, $nor, $not y negaciones de campo', async () => {
  equal(pick({ $or: [{ edad: { $lt: 18 } }, { etiquetas: 'vip' }] }), 'Ana,Bruno,Daniel', '$or');
  equal(pick({ $and: [{ activo: true }, { 'dirección.ciudad': 'Lima' }], edad: { $gt: 40 } }), 'Carla', '$and');
  equal(pick({ $nor: [{ activo: false }, { etiquetas: 'vip' }] }), 'Carla', '$nor');
  equal(pick({ $not: { 'dirección.ciudad': 'Lima' } }), 'Bruno,Daniel', '$not de consulta');
  equal(pick({ edad: { $not: { $gt: 30 } } }), 'Bruno,Daniel', '$not de campo');
  equal(pick({ etiquetas: { $ne: 'vip' } }), 'Bruno,Carla', '$ne mira todo el arreglo');
  equal(pick({ 'dirección.ciudad': { $nin: ['Lima', 'Cusco'] } }), 'Daniel', '$nin');
  equal(pick({ 'dirección.calle': { $exists: true } }), 'Bruno', '$exists');
  equal(pick({ 'dirección.calle': { $ne: 'Sol' } }), 'Ana,Carla,Daniel', '$ne sin valor se cumple');
});

test('texto: parcial, exacto, sin acentos ni mayúsculas, y expresiones regulares', async () => {
  equal(pick({ nombre: { $contains: 'nunez' } }), 'Carla', 'sin acentos ni mayúsculas');
  equal(pick({ nombre: { $contains: 'nunez' } }, { diacriticSensitive: true }), '', 'distingue acentos');
  equal(pick({ nombre: { $contains: 'PÉREZ' } }, { caseSensitive: true }), '', 'distingue mayúsculas');
  equal(pick({ nombre: { $startsWith: 'da' } }), 'Daniel', '$startsWith');
  equal(pick({ nombre: { $endsWith: 'ruiz' } }), 'Daniel', '$endsWith');
  equal(pick({ nombre: 'Ana' }), '', 'la igualdad es exacta');
  equal(pick({ nombre: /^[ab]/i }), 'Ana,Bruno', 'RegExp');
  equal(pick({ nombre: { $regex: 'z$', $options: 'i' } }), 'Ana,Bruno,Carla,Daniel', '$regex con $options');
  equal(pick({ etiquetas: { $in: [/^no/] } }), 'Ana,Carla', '$in con RegExp');
});

test('arreglos: $size, $all, $elemMatch, $empty y $type', async () => {
  equal(pick({ etiquetas: { $size: 2 } }), 'Ana', '$size');
  equal(pick({ pedidos: { $size: { $gte: 1 } } }), 'Ana,Carla,Daniel', '$size con condición');
  equal(pick({ etiquetas: { $all: ['norte', 'vip'] } }), 'Ana', '$all');
  equal(pick({ pedidos: { $elemMatch: { estado: 'pagado', total: { $lt: 200 } } } }), 'Ana', '$elemMatch');
  equal(pick({ etiquetas: { $empty: true } }), 'Bruno', '$empty');
  equal(pick({ edad: { $type: 'number' }, 'dirección.calle': { $type: 'string' } }), 'Bruno', '$type');
});

test('funciones, $where y operadores propios', async () => {
  equal(pick((one) => (one as Persona).edad > 50), 'Carla', 'función');
  equal(pick({ $where: (one: Persona) => one.pedidos.length === 0 }), 'Bruno', '$where');
  equal(pick({ edad: (edad: number) => edad % 2 === 1 }), 'Bruno,Daniel', 'función de campo');
  defineOperator('$par', (value) => typeof value === 'number' && value % 2 === 0);
  equal(pick({ edad: { $par: true } }), 'Ana,Carla', 'operador global');
  equal(pick({ edad: { $decada: 3 } }, { operators: { $decada: (value, operand) => Math.floor(Number(value) / 10) === operand } }), 'Ana', 'operador local');
  let failed = '';
  try {
    compileFilter({ edad: { $nada: 1 } })(PERSONAS[0]);
  } catch (error) {
    failed = String(error);
  }
  equal(failed.includes('$nada'), true, 'operador desconocido');
  equal(matchesFilter('hola', { $contains: 'OL' }), true, 'sobre valores sueltos');
});

test('búsqueda escrita', async () => {
  equal(pick('ana'), 'Ana', 'una palabra, en todo el dato');
  equal(pick('lima pagado'), 'Ana,Carla', 'todas las palabras, en cualquier parte');
  equal(pick('"carla ñúñez"'), 'Carla', 'frase');
  equal(pick('-lima'), 'Bruno,Daniel', 'negación');
  equal(pick('dirección.ciudad:lim edad>30'), 'Ana,Carla', 'campo y comparación');
  equal(pick('edad:20..40'), 'Ana,Daniel', 'rango');
  equal(pick('edad:..20'), 'Bruno', 'rango abierto');
  equal(pick('activo=false OR etiquetas=vip'), 'Ana,Bruno,Daniel', 'OR');
  equal(pick('!activo=true'), 'Bruno', 'negación con !');
  equal(pick('alta>=2023-01-01'), 'Bruno,Daniel', 'fecha');
  equal(pick('nombre:/^c/i'), 'Carla', 'expresión regular en campo');
  equal(pick('ruiz', { fields: ['dirección.ciudad'] }), '', 'solo en los campos dados');
  equal(JSON.stringify(parseSearch('   ')), '{}', 'vacía');
});

run();
