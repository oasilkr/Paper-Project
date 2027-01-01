/**
 * La tecla Escape de los `xenon-*`: uno por uno, de dentro afuera.
 *
 * Propio de Paper: Polymer no lo tiene.
 */

/**
 * Llama a `back` con Escape, si nadie de dentro lo ha usado ya. `back` dice si
 * le ha servido. Los menús y los diálogos lo usan antes de que llegue aquí, y
 * solo lo cuentan con `iron-overlay-canceled`.
 */
export function onEscape(host: HTMLElement, back: () => boolean): void {
  let used: unknown;
  host.addEventListener('iron-overlay-canceled', (event) => { used = (event as CustomEvent).detail; });
  host.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !event.defaultPrevented && event !== used && back()) event.preventDefault();
  });
}
