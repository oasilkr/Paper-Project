/** Avisos de axe-core que no son fallos, y por qué. Uno que deje de salir se quita de aquí. */

/** El elemento señalado está dentro del shadow root de `host`. */
const inside = (element: Element, host: string) => (element.getRootNode() as ShadowRoot).host?.matches(host) ?? false;

/** `light`: solo sale con el tema claro. */
export const ALLOWED: { rule: string; why: string; light?: boolean; applies: (element: Element) => boolean }[] = [
  {
    rule: 'label-content-name-mismatch',
    why: '«ene» se llama «enero de 2026»: la regla de la que sale (ACT 2ee8b8) no se aplica a las abreviaturas',
    applies: (element) => element.matches('button[data-key]') && inside(element, 'paper-calendar'),
  },
  {
    rule: 'nested-interactive',
    why: 'una fila puede llevar controles: Chrome, Firefox y Safari enseñan los que hay en una opción',
    applies: (element) => element.matches('paper-item, paper-icon-item'),
  },
  {
    rule: 'nested-interactive',
    why: 'el enlace de una pestaña no es otra parada: solo da su dirección, como en Polymer',
    applies: (element) => element.matches('paper-tab[link]'),
  },
  {
    rule: 'scrollable-region-focusable',
    why: 'la parada es el propio carrusel, y sus flechas mueven lo de dentro',
    applies: (element) => element.id === 'scroller' && inside(element, 'paper-carousel'),
  },
  {
    rule: 'color-contrast',
    why: 'aplica dos veces la opacidad del rótulo: es blanco sobre #717171, 4.88',
    light: true,
    applies: (element) => element.id === 'tooltip' && inside(element, 'paper-tooltip'),
  },
];
