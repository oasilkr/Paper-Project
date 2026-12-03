/** Contrato de los añadidos de `paper-input-container`. */
export interface PaperInputState {
  inputElement?: HTMLElement;
  value?: unknown;
  invalid: boolean;
}

/**
 * En el original el método se llamaba `update`, pero ese nombre es del ciclo
 * de vida de Lit.
 */
export interface PaperInputAddon extends HTMLElement {
  updateAddon(state: PaperInputState): void;
}

/** Avisa al contenedor de que hay un añadido nuevo. */
export function announceAddon(addon: HTMLElement): void {
  // Sin `composed`: no debe salir del shadow root que contiene el campo.
  addon.dispatchEvent(new CustomEvent('addon-attached', { bubbles: true }));
}
