/**
 * Comprobación de Luhn (dígito de control). Aplica a cualquier secuencia de dígitos.
 * Es una comprobación de Polymorph sobre la entrada: no prueba que una tarjeta exista ni que se pueda utilizar.
 */
export function passesLuhn(digits: string): boolean {
  let sum = 0;
  for (let i = 0; i < digits.length; i += 1) {
    let n = digits.charCodeAt(digits.length - 1 - i) - 48;
    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
  }
  return sum % 10 === 0;
}
