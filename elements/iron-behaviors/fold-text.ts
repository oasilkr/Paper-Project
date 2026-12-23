/** Para comparar textos: sin mayúsculas, sin tildes y con un espacio entre palabras. No está en los originales de Polymer. */
export const foldText = (text: string): string =>
  text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase().replace(/\s+/g, ' ').trim();
