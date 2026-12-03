/**
 * Tipos de la presentación (Documento 06). La presentación consume el resultado del servicio de validación
 * y construye los mensajes visibles. No altera ni sustituye el objeto de resultado.
 */

/** Nombre visible por identificador de marca (campo `nombre` de los datos). */
export type BrandNames = Readonly<Record<string, string>>;

export interface PresentationOptions {
  /** Mínimo de dígitos de la política estructural, para el texto de E4. Por defecto 10. */
  readonly minDigits?: number;
}

export interface Presentation {
  /** Línea de Entrada (incluye la longitud por marca). Siempre presente. */
  readonly entrada: string;
  /** Línea de Marca. `null` si el contrato devuelve `not-evaluated`. */
  readonly marca: string | null;
  /** Línea de Luhn. `null` si Luhn no se ejecutó (K4 y K5: sin línea). */
  readonly luhn: string | null;
  /** Avisos de conflicto, una línea por identificador, visibles. */
  readonly avisos: readonly string[];
  /** Solapes de prefijo dentro del control expandible «Avisos de prefijo (n)». `null` si no hay. */
  readonly avisosPrefijo: { readonly etiqueta: string; readonly lineas: readonly string[] } | null;
}

/** Se lanza cuando el Documento 06 no define un texto (por ejemplo `identified`). No incluye datos de entrada. */
export class PresentationNotDefinedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PresentationNotDefinedError';
  }
}
