import type { BrandsData, Certainty, OverlapCertainty } from './types';

const CERTAINTIES: ReadonlySet<string> = new Set(['secondary', 'official-scope-limited', 'verified-primary']);
const OVERLAP_CERTAINTIES: ReadonlySet<string> = new Set(['secondary']);
const DIGITS = /^[0-9]+$/;

function fail(path: string, detail: string): never {
  throw new Error(`Datos de marcas no válidos en ${path}: ${detail}`);
}

/**
 * Comprueba la forma de los datos antes de usarlos. No modifica el objeto.
 * Lanza un Error con la ruta del campo, nunca con un número de tarjeta.
 */
export function validateBrandsData(data: BrandsData): void {
  const { minimoDigitos, maximoDigitos } = data.politicaEstructural;
  if (!Number.isInteger(minimoDigitos) || minimoDigitos < 1) fail('politicaEstructural.minimoDigitos', 'debe ser un entero positivo');
  if (!Number.isInteger(maximoDigitos) || maximoDigitos < minimoDigitos) fail('politicaEstructural.maximoDigitos', 'debe ser un entero mayor o igual que el mínimo');

  const brandIds = new Set<string>();
  data.redes.forEach((brand, bi) => {
    const bp = `redes[${bi}]`;
    if (typeof brand.id !== 'string' || brand.id.length === 0) fail(`${bp}.id`, 'debe ser una cadena no vacía');
    if (brandIds.has(brand.id)) fail(`${bp}.id`, `identificador duplicado '${brand.id}'`);
    brandIds.add(brand.id);
    if (!Array.isArray(brand.longitudes) || brand.longitudes.some((l) => !Number.isInteger(l) || l < 1)) {
      fail(`${bp}.longitudes`, 'debe ser una lista de enteros positivos');
    }
    brand.rangos.forEach((r, ri) => {
      const rp = `${bp}.rangos[${ri}]`;
      if (!DIGITS.test(r.from) || !DIGITS.test(r.to)) fail(rp, 'from y to deben contener solo dígitos');
      if (r.from.length !== r.to.length) fail(rp, 'from y to deben tener la misma longitud');
      if (r.from > r.to) fail(rp, 'from debe ser menor o igual que to');
      if (!CERTAINTIES.has(r.certeza)) fail(`${rp}.certeza`, `valor no permitido '${r.certeza}'`);
      if (typeof r.alcance !== 'string' || r.alcance.length === 0) fail(`${rp}.alcance`, 'debe ser una cadena no vacía');
      if (!Array.isArray(r.fuentes) || !Array.isArray(r.conflictos)) fail(rp, 'fuentes y conflictos deben ser listas');
      r.solapesFueraDeAlcance.forEach((o, oi) => {
        const op = `${rp}.solapesFueraDeAlcance[${oi}]`;
        if (!DIGITS.test(o.from) || !DIGITS.test(o.to) || o.from.length !== o.to.length) fail(op, 'from y to deben ser dígitos de la misma longitud');
        if (o.from > o.to) fail(op, 'from debe ser menor o igual que to');
        if (!OVERLAP_CERTAINTIES.has(o.certeza)) fail(`${op}.certeza`, `valor no permitido '${o.certeza}'`);
        if (typeof o.red !== 'string' || o.red.length === 0) fail(`${op}.red`, 'debe ser una cadena no vacía');
      });
    });
  });
}

export type { Certainty, OverlapCertainty };
