// La plantilla de una página: qué secciones lleva cada clase de paquete, en qué
// orden, cuáles pone el generador y qué tiene que cumplir cada una. Dice todos
// los problemas de una vez, con su línea.
import { table } from './blocks.mjs';
import { escape } from './highlight.mjs';
import { SCOPE } from './library.mjs';
import { slug } from './markdown.mjs';

/** Las clases de paquete, y cómo se les llama. */
export const KINDS = { visual: 'Visual', data: 'No visual', motion: 'Animación', shared: 'Compartido' };

const ALL = Object.keys(KINDS);
/**
 * Las secciones, en su orden. `in`: las clases que la llevan. `optional`: las que
 * pueden no llevarla. `auto`: la pone el generador. `when`: solo si se cumple.
 */
export const SECTIONS = [
  { title: 'Demostración', in: ['visual', 'data', 'motion'], says: 'El componente funcionando, con controles que lo cambian' },
  { title: 'Cuándo usarlo', in: ALL, says: 'Para qué es, para qué no y qué usar en su lugar' },
  { title: 'Instalación', in: ALL, auto: true, says: 'El comando y lo que se importa' },
  { title: 'Uso básico', in: ALL, says: 'El ejemplo completo más pequeño, con su importación' },
  { title: 'Configuración', in: ['data', 'shared'], optional: ['shared'], says: 'Lo que se le puede decir, y cómo' },
  { title: 'Entrada y salida', in: ['data', 'shared'], optional: ['shared'], says: 'Qué recibe, qué devuelve y dónde lo deja' },
  { title: 'Ejemplos', in: ALL, says: 'Un apartado por cosa que se quiere explicar, cada uno con su código en marcha' },
  { title: 'Casos límite', in: ['data', 'shared'], optional: ['shared'], says: 'Sin datos, con huecos, con empates, con miles' },
  { title: 'Errores', in: ['data', 'shared'], optional: ['shared'], says: 'Qué puede fallar, cómo se sabe y qué queda' },
  { title: 'Complejidad', in: ['data', 'shared'], optional: ['shared'], says: 'Cuánto trabajo cuesta y cuántas veces se hace' },
  { title: 'API', in: ALL, auto: true, says: 'Las tablas, sacadas del código' },
  { title: 'Animación', in: ['motion'], says: 'Origen y destino, duración, fotogramas, eventos, interrupción y movimiento reducido' },
  { title: 'Anatomía', in: ['visual'], says: 'Sus partes, señaladas sobre el componente de verdad' },
  { title: 'Estructura interna', in: ['visual'], says: 'El HTML de su shadow DOM, comprobado contra el que está en marcha' },
  { title: 'Estilos internos', in: ['visual'], says: 'Cómo está construido, con fragmentos de su CSS' },
  { title: 'Personalización', in: ['visual', 'motion'], says: 'Solo por los medios que admite' },
  { title: 'Estados', in: ['visual'], says: 'Qué los activa, qué cambia a la vista y qué se anuncia' },
  { title: 'Accesibilidad', in: ALL, optional: ['data', 'shared'], says: 'Papel, teclado, foco, etiquetas y movimiento' },
  { title: 'Encaja con', in: ALL, optional: ['motion', 'shared'], says: 'Dónde se ha probado, y con qué prueba' },
  { title: 'Dependencias', in: ALL, says: 'Qué necesita, y para qué cada cosa', when: ({ needs }) => needs.size > 0 },
  { title: 'Diferencias con Polymer', in: ALL, says: 'Qué cambia respecto al original', when: ({ origin }) => origin === 'Polymer' },
  { title: 'Procedencia', in: ALL, auto: true, says: 'De dónde sale, si no es de Polymer', when: ({ origin }) => origin !== 'Polymer' },
  { title: 'Limitaciones', in: ALL, says: 'Lo que no hace, dicho claro' },
  { title: 'Cambios', in: ALL, auto: true, says: 'Lo que ha cambiado en cada versión' },
  { title: 'Pruebas', in: ALL, auto: true, says: 'Las que tiene' },
];

/** Las secciones que le tocan a un paquete. */
export const sectionsFor = (about) => SECTIONS.filter((one) => one.in.includes(about.kind) && (one.when?.(about) ?? true));

const code = (blocks, option) => blocks.filter((one) => one.type === 'code' && one.info.includes(option));
const items = (blocks) => blocks.filter(({ type }) => type === 'list').flatMap((one) => one.items);

/** Lo que apunta una entrada de la leyenda: `**Nombre** (`selector`, lado): …`. */
export function pin({ text }) {
  const [, name, target, side] = /^\*\*(.+?)\*\*(?:\s*\(`([^`]+)`(?:,\s*([a-z]+))?\))?/.exec(text) ?? [];
  return { name, target, side };
}

/** Los apartados `###` de una sección: `{ title, line, blocks }`. */
export function parts(blocks) {
  const found = [];
  for (const block of blocks) {
    if (block.type === 'heading') found.push({ title: block.text, id: block.id, line: block.line, blocks: [] });
    else found.at(-1)?.blocks.push(block);
  }
  return found;
}

/** Lo que se pide a cada sección, además de que esté. Devuelve los problemas. */
const RULES = {
  Demostración: ({ blocks }) => (code(blocks, 'playground').length || blocks.length ? [] : ['«Demostración» está vacía: si no se puede, di por qué']),
  'Uso básico': ({ blocks }, { name, kind }) => {
    const wanted = `${kind === 'shared' ? 'from' : 'import'} '${SCOPE}/${name}`;
    // De un paquete compartido se toma algo, o basta con cargarlo, como los iconos.
    const enough = kind === 'shared' ? [wanted, `import '${SCOPE}/${name}`] : [wanted];
    return code(blocks, 'demo').some((one) => enough.some((line) => one.code.includes(line))) ? [] : [`«Uso básico» lleva un ejemplo que se pueda copiar entero, con su ${wanted}'`];
  },
  Ejemplos: ({ blocks }) => {
    const all = parts(blocks);
    if (!all.length) return ['«Ejemplos» lleva un apartado (###) por ejemplo'];
    return all.filter((one) => !code(one.blocks, 'demo').length).map(({ title, line }) => [line, `«${title}» no tiene ningún ejemplo en marcha`]);
  },
  Anatomía: ({ blocks }) => {
    const legend = items(blocks);
    const said = [];
    if (code(blocks, 'anatomy').filter(({ lang }) => lang === 'html').length !== 1) said.push('«Anatomía» lleva un bloque `html anatomy`');
    if (!legend.length) said.push('«Anatomía» no tiene leyenda: una lista numerada con sus partes');
    for (const one of legend) {
      const { name, target } = pin(one);
      if (!target) said.push(`«${name ?? one.text}» no dice a qué apunta: \`**Nombre** (\`selector\`): …\``);
    }
    return said;
  },
  'Estructura interna': ({ blocks }) => (code(blocks, 'structure').length ? [] : ['«Estructura interna» lleva un bloque `html structure`']),
  'Encaja con': ({ blocks }) => items(blocks).filter(({ proofs }) => !proofs).map(({ text }) => `«${text}» no dice qué prueba lo respalda`),
  Dependencias: ({ blocks }, { needs }) => {
    const said = items(blocks).map(({ text }) => /^`([\w-]+)`:/.exec(text)?.[1] ?? text);
    return [...[...needs.keys()].filter((one) => !said.includes(one)).map((one) => `falta por qué usa \`${one}\``), ...said.filter((one) => !needs.has(one)).map((one) => `\`${one}\` no es una dependencia`)];
  },
};

/** Las pruebas que se citan en cualquier parte de unos bloques. */
function* cited(blocks) {
  for (const { proofs = [], line, items: list = [] } of blocks) {
    for (const name of proofs) yield { name, line };
    for (const { name } of cited(list.flatMap((one) => [one, ...(one.list ? [one.list] : [])]))) yield { name, line };
  }
}

/**
 * Las secciones de una página, en su orden; las del generador, con `auto`. `proof`
 * da el archivo de una prueba por su nombre; sin él (en Paper no están las que
 * cruzan varios componentes) las citas no se comprueban.
 */
export function arrange({ blocks }, about, { file = `${about.name}.md`, proof } = {}) {
  const problems = [];
  const say = (line, message) => problems.push(`${file}:${line ? `${line}:` : ''} ${message}`);
  const mine = sectionsFor(about);
  const written = new Map();
  const intro = { title: '', id: '', blocks: [] };
  let section = intro;
  for (const block of blocks) {
    if (block.type !== 'heading' || block.level > 3) {
      if (block.type === 'heading') say(block.line, 'los apartados llevan tres almohadillas, no más');
      section.blocks.push(block);
      continue;
    }
    if (block.level === 3) {
      section.blocks.push(block);
      continue;
    }
    const { text: title, line, id } = block;
    section = { title, id, line, blocks: [] };
    if (block.level === 1) say(line, 'el título lo pone el generador: las secciones llevan dos almohadillas');
    else if (written.has(title)) say(line, `«${title}» está dos veces`);
    else if (!mine.some((one) => one.title === title)) say(line, `sobra la sección «${title}»`);
    else if (mine.find((one) => one.title === title).auto) say(line, `«${title}» la pone el generador`);
    else written.set(title, section);
  }
  if (!intro.blocks.some(({ type }) => type === 'paragraph')) say(undefined, 'empieza por un párrafo que diga qué es');

  const arranged = [intro];
  for (const { title, auto, optional } of mine) {
    const found = written.get(title);
    if (auto) arranged.push({ title, id: slug(title), blocks: [], auto: true });
    else if (found) {
      arranged.push(found);
      for (const problem of RULES[title]?.(found, about) ?? []) {
        if (Array.isArray(problem)) say(...problem);
        else say(found.line, problem);
      }
    } else if (!optional?.includes(about.kind)) say(undefined, `falta la sección «${title}»`);
  }
  if (proof) for (const { name, line } of cited(blocks)) if (!proof(name)) say(line, `no hay ninguna prueba que se llame «${name}»`);
  if (problems.length) throw new Error(problems.join('\n'));
  return arranged;
}

/** La plantilla en una tabla: qué lleva cada clase de paquete, para `project/template.md`. */
export const templateTable = () =>
  table(
    ['Sección', ...ALL.map((kind) => KINDS[kind]), 'Quién la escribe', 'Qué dice'],
    SECTIONS.map(({ title, in: kinds, optional = [], auto, when, says }) => [escape(title), ...ALL.map((kind) => (!kinds.includes(kind) ? '—' : optional.includes(kind) ? 'si hace falta' : when ? 'si le toca' : 'sí')), auto ? 'el generador' : 'a mano', escape(says)]),
    'Secciones de una página',
  );

/** Con quién dice encajar una página: los nombres de delante de los dos puntos o, si no hay, los del principio. */
export function fitsWith({ blocks }) {
  const from = blocks.findIndex(({ type, level, text }) => type === 'heading' && level === 2 && text === 'Encaja con');
  if (from < 0) return new Set();
  const next = blocks.findIndex(({ type, level }, i) => i > from && type === 'heading' && level === 2);
  const said = blocks.slice(from, next < 0 ? undefined : next).filter(({ type }) => type === 'list').flatMap(({ items }) => items);
  return new Set(said.flatMap(({ text }) => [...(text.match(/^[^:]*(?=:)|^(?:`[\w-]+`(?:, | y | e )?)+/)?.[0] ?? '').matchAll(/`([\w-]+)`/g)].map(([, name]) => name)));
}
