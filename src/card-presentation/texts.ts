/** Textos literales aprobados en el Documento 06. Los conflictos y las redes se indexan por identificador. */

export const REDES_VISIBLES: Readonly<Record<string, string>> = {
  rupay: 'RuPay',
  troy: 'Troy',
  dankort: 'Dankort',
  gpn: 'otra red (GPN)',
};

export const AVISO_CONFLICTO: Readonly<Record<string, string>> = {
  C1: 'Aviso: el prefijo 55 figura también para Diners Club en una fuente secundaria. Está pendiente de verificar.',
  C2: 'Aviso: este intervalo figura para Discover y para UnionPay en fuentes públicas. Está pendiente de verificar.',
  C4: 'Aviso: el subrango 300–305 de Diners Club no está verificado.',
  C6: 'Aviso: el prefijo 81 figura también para RuPay en una fuente secundaria. La atribución de rangos está pendiente.',
};

export const E3_VACIA = 'Introduzca el número de la tarjeta.';
export const E8_SIN_MARCA = 'Cumple la política. Sin marca determinada: no se comprueba la longitud por marca.';
export const M1_DESCONOCIDA = 'Marca no reconocida en el alcance actual. No significa que el número sea inválido.';
export const K1_CORRECTO = 'Dígito de control correcto. No confirma que la tarjeta exista ni que pueda utilizarse.';
export const K3_FALLO = 'No supera la comprobación de Luhn.';

export const avisoSolapeMatch = (red: string): string =>
  `Aviso: este prefijo también aparece en fuentes para ${red}. Es una advertencia de prefijo, no una colisión confirmada.`;
export const avisoSolapePartial = (red: string): string =>
  `Aviso: con más dígitos, el número podría coincidir con un prefijo de ${red}. Es una advertencia, no una colisión confirmada.`;

/** «A», «A y B» o «A, B y C». */
export function lista(nombres: readonly string[]): string {
  if (nombres.length === 1) return nombres[0] as string;
  return `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1] as string}`;
}
