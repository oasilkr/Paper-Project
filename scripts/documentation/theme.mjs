// Las tablas del tema: las variables que comparten los componentes. El valor de
// reserva y quién la lee salen del código; qué es, de `documentation/theme.json`,
// en grupos: `{ "Colores": { "--primary-color": "El color…" } }`.
import { table } from './blocks.mjs';
import { escape } from './highlight.mjs';
import { codeText, inline } from './markdown.mjs';

/** Con más paquetes que estos, solo se dice cuántos. */
const FEW = 3;
const COLOR = /^(?:#[\da-f]{3,8}|rgba?\([^()]*\))$/i;
/** `light-dark(claro, oscuro)`: los dos colores. */
const BOTH = /^light-dark\(((?:[^(),]|\([^()]*\))+), (.+)\)$/;

const colored = (value) => `<span class="colored"><span class="sample" style="background: ${escape(value)}"></span>${codeText(value)}</span>`;

function shown(value) {
  const both = BOTH.exec(value);
  if (both) return `${colored(both[1])}<span class="flags">en oscuro</span>${colored(both[2])}`;
  return COLOR.test(value) ? colored(value) : codeText(value);
}

/** Lo que pone el generador donde dice `<!-- tema Colores -->`: la tabla de ese grupo. */
export const themeTable = (library, about) => (group) => {
  const theme = library.theme();
  const told = Object.values(about).flatMap((one) => Object.keys(one));
  const problems = [
    ...[...theme.keys()].filter((one) => !told.includes(one)).map((one) => `theme.json: falta \`${one}\``),
    ...told.filter((one) => !theme.has(one)).map((one) => `theme.json: \`${one}\` no la lee nadie`),
    ...(about[group] ? [] : [`theme.json: no hay ningún grupo «${group}»`]),
  ];
  if (problems.length) throw new Error(problems.join('\n'));
  const rows = Object.entries(about[group]).map(([name, says]) => {
    const { value, used } = theme.get(name);
    return [
      codeText(name),
      shown(value),
      `${inline(says)}<span class="flags">${used.length > FEW ? `en ${used.length} paquetes` : `en ${used.map((one) => codeText(one)).join(', ')}`}</span>`,
    ];
  });
  return table(['Variable', 'De serie', 'Qué es y dónde se usa'], rows, `Variables: ${group}`);
};
