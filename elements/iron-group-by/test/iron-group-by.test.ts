/** Pruebas de `iron-group-by` en navegador. Se abren con `test/index.html`. */
import { flattenGroups, groupItems, parseGroup, type Group } from '../iron-group-by.js';
import { equal, run, test } from '../../test-support/harness.js';

type P = { n: string; edad: number | null; ciudad: string | null; rol: string; alta: string; tags: string[]; dir?: { pais: string } };
const P: P[] = [
  { n: 'Ana', edad: 34, ciudad: 'Lima', rol: 'admin', alta: '2024-01-15', tags: ['a', 'b'], dir: { pais: 'PE' } },
  { n: 'Bruno', edad: 41, ciudad: 'Cusco', rol: 'lector', alta: '2024-02-03', tags: ['b'], dir: { pais: 'PE' } },
  { n: 'Carla', edad: 29, ciudad: 'lima', rol: 'lector', alta: '2023-12-30', tags: [], dir: { pais: 'CL' } },
  { n: 'Dani', edad: null, ciudad: 'Lima', rol: 'admin', alta: '2024-01-02', tags: ['a'] },
  { n: 'Eva', edad: 65, ciudad: null, rol: 'editor', alta: '2024-04-20', tags: ['c'], dir: { pais: 'CL' } },
];
/** `etiqueta=nombres` de cada grupo. */
const show = (groups: Group<P>[]) => groups.map((g) => `${g.label}=${g.items.map((p) => p.n[0]).join('')}`).join(' ');

test('por propiedad, anidada y sin valor', async () => {
  equal(show(groupItems(P, 'rol')), 'admin=AD lector=BC editor=E', 'por aparición');
  equal(show(groupItems(P, 'ciudad')), 'Lima=AD Cusco=B lima=C (sin valor)=E', 'exacto; el vacío al final');
  equal(show(groupItems(P, 'ciudad:ci')), 'Lima=ACD Cusco=B (sin valor)=E', 'sin mayúsculas');
  equal(show(groupItems(P, 'dir.pais')), 'PE=AB CL=CE (sin valor)=D', 'anidada');
  equal(show(groupItems(P, 'ciudad', { nulls: 'first', emptyLabel: '—' })), '—=E Lima=AD Cusco=B lima=C', 'al principio, otro nombre');
  equal(show(groupItems(P, 'ciudad', { nulls: 'skip' })), 'Lima=AD Cusco=B lima=C', 'fuera');
  const g = groupItems(P, 'rol')[0]!;
  equal(JSON.stringify([g.key, g.keys, g.path, g.level, g.count]), JSON.stringify(['admin', { rol: 'admin' }, ['admin'], 0, 2]), 'forma del grupo');
});

test('claves compuestas, funciones y cada valor de un arreglo', async () => {
  const c = groupItems(P, 'ciudad:ci, rol');
  equal(show(c), 'Lima · admin=AD Cusco · lector=B lima · lector=C (sin valor) · editor=E', 'compuesta');
  equal(JSON.stringify([c[0]!.key, c[0]!.keys]), JSON.stringify([['Lima', 'admin'], { ciudad: 'Lima', rol: 'admin' }]), 'clave y partes');
  equal(show(groupItems(P, [{ by: (p) => (p as P).n.length > 3, name: 'largo' }])), 'false=AE true=BCD', 'función');
  equal(show(groupItems(P, (p) => (p as P).rol[0])), 'a=AD l=BC e=E', 'función sola');
  equal(show(groupItems(P, 'tags:each')), 'a=AD b=AB c=E (sin valor)=C', 'un grupo por etiqueta');
  equal(show(groupItems(P, 'n:letter')), 'A=A B=B C=C D=D E=E', 'primera letra');
});

test('rangos numéricos e intervalos de fecha', async () => {
  equal(show(groupItems(P, 'edad:range=10', { sort: 'key' })), '20–30=C 30–40=A 40–50=B 60–70=E (sin valor)=D', 'cubos de 10');
  equal(show(groupItems(P, 'edad:range=10:origin=5', { sort: 'key' })), '25–35=AC 35–45=B 65–75=E (sin valor)=D', 'con origen');
  equal(show(groupItems(P, 'edad:ranges=30|65', { sort: 'key' })), '<30=C 30–65=AB ≥65=E (sin valor)=D', 'límites propios');
  equal(show(groupItems(P, 'alta:year', { sort: 'key' })), '2023=C 2024=ABDE', 'año');
  equal(show(groupItems(P, 'alta:quarter', { sort: 'key' })), '2023-T4=C 2024-T1=ABD 2024-T2=E', 'trimestre');
  equal(show(groupItems(P, 'alta:month', { sort: 'key' })), '2023-12=C 2024-01=AD 2024-02=B 2024-04=E', 'mes');
  equal(show(groupItems(P, 'alta:week', { sort: 'key' })), '2023-S52=C 2024-S01=D 2024-S03=A 2024-S05=B 2024-S16=E', 'semana ISO');
  equal(show(groupItems(P, 'alta:weekday', { sort: 'key', locale: 'es' })), 'lunes=A martes=D sábado=BCE', 'día de la semana');
  equal(show(groupItems(P, 'alta:monthOfYear', { sort: 'key', locale: 'es' })), 'enero=AD febrero=B abril=E diciembre=C', 'mes del año');
});

test('niveles, cálculos, orden y transformar', async () => {
  const g = groupItems(P, 'dir.pais > rol', { aggregate: 'n: count, media: avg(edad), mayor: max(edad)', precision: 1 });
  equal(show(g), 'PE=AB CL=CE (sin valor)=D', 'primer nivel');
  equal(show(g[0]!.groups!), 'admin=A lector=B', 'segundo nivel');
  equal(JSON.stringify([g[1]!.media, g[1]!.mayor, g[1]!.groups![1]!.path, g[1]!.groups![1]!.level]), JSON.stringify([47, 65, ['CL', 'editor'], 1]), 'cálculos y camino');
  equal(show(groupItems(P, 'rol', { aggregate: 'media: avg(edad)', sort: '-media' })), 'editor=E lector=BC admin=AD', 'ordenar por un cálculo');
  equal(show(groupItems(P, 'rol', { sort: '-count, key' })), 'admin=AD lector=BC editor=E', 'por cantidad y clave');
  const t = groupItems(P, 'rol', { transform: (group) => `${group.key}:${group.count}` });
  equal(JSON.stringify(t), JSON.stringify(['admin:2', 'lector:2', 'editor:1']), 'transformar');
  let failed = '';
  try {
    groupItems(P, 'rol', { aggregate: 'count: count' });
  } catch (error) {
    failed = String(error);
  }
  equal(failed.includes('count'), true, 'un cálculo no puede pisar una propiedad del grupo');
});

test('filas planas, iterables y especificación', async () => {
  const rows = flattenGroups(groupItems(P.slice(0, 3), 'dir.pais > rol'), { items: true });
  equal(rows.map((r) => (r.isGroup ? `${r.level}${r.label}` : `·${(r.item as P).n[0]}`)).join(' '), '0PE 1admin ·A 1lector ·B 0CL 1lector ·C', 'cabeceras y elementos');
  equal(flattenGroups(groupItems(P, 'rol')).length, 3, 'solo grupos');
  equal(show(groupItems(new Set(P.slice(0, 2)), 'rol')), 'admin=A lector=B', 'Set');
  equal(show(groupItems((function* () { yield* P.slice(3); })(), 'rol')), 'admin=D editor=E', 'generador');
  equal(groupItems(P, '').length, 0, 'sin clave, sin grupos');
  equal(JSON.stringify(parseGroup('a.b:range=5, c > d:month:as=mes')), JSON.stringify([[{ by: 'a.b', range: 5 }, { by: 'c' }], [{ by: 'd', date: 'month', name: 'mes' }]]), 'parseGroup');
  let failed = '';
  try {
    groupItems(P, 'rol:nada');
  } catch (error) {
    failed = String(error);
  }
  equal(failed.includes('nada'), true, 'modificador desconocido');
});

run();
