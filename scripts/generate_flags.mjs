/**
 * Genera `elements/paper-country-picker/paper-country-picker-flags.ts` con los
 * dibujos cuadrados de `country-flag-icons` (MIT).
 *
 *   node scripts/generate_flags.mjs <carpeta del paquete country-flag-icons>
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const source = process.argv[2];
if (!source) throw new Error('Falta la carpeta del paquete country-flag-icons');
const target = new URL('../elements/paper-country-picker/paper-country-picker-flags.ts', import.meta.url);
const { version } = JSON.parse(readFileSync(join(source, 'package.json'), 'utf8'));

/** Códigos del paquete que no son de un país ni de un territorio. */
const SKIPPED = new Set(['XA', 'XC', 'XO']);

const flags = readdirSync(join(source, '1x1'))
  .filter((file) => /^[A-Z]{2}\.svg$/.test(file) && !SKIPPED.has(file.slice(0, 2)))
  .sort()
  .map((file) => {
    const svg = readFileSync(join(source, '1x1', file), 'utf8').trim();
    const [, viewBox, drawing] = /^<svg(?=[^>]* viewBox="([^"]+)")[^>]*>(.*)<\/svg>$/s.exec(svg) ?? [];
    if (!drawing || /\sid=|url\(|<(?!\/?(?:g|path|circle|ellipse)\b)|[`$\\]/.test(drawing)) throw new Error(`${file}: no es un dibujo simple`);
    return `<g id="${file.slice(0, 2).toLowerCase()}" viewBox="${viewBox}" fill="#000">${drawing.replace(/ class="[^"]*"/g, '').replace(/>\s+</g, '><')}</g>`;
  });

writeFileSync(
  target,
  `/**
 * Las banderas de \`paper-country-picker\`, cuadradas: el conjunto de iconos
 * \`paper-country-picker-flags\`, con el código del país en minúsculas (\`cr\`).
 * El selector lo carga aparte, cuando va a enseñar alguna.
 *
 * Generado por \`scripts/generate_flags.mjs\`; no lo edite a mano.
 * Dibujos de \`country-flag-icons\` ${version} (MIT, Copyright (c) 2020
 * @catamphetamine). Licencia completa en NOTICE.md.
 */
import { defineIconset } from '../iron-icons/define-iconset.js';

defineIconset(
  'paper-country-picker-flags',
  \`${flags.join('\n')}\`,
);
`,
);
console.log(`${flags.length} banderas`);
