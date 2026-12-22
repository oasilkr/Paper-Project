/**
 * `true` si la persona ha pedido a su sistema menos movimiento
 * (`prefers-reduced-motion`). Se pregunta cada vez: puede cambiar con la
 * página abierta.
 */
export const reducedMotion = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
