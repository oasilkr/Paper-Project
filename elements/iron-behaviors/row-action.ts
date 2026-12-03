/**
 * Acciones dentro de una fila. Son acciones todo lo puesto con
 * `slot="item-action"` (al final) y, al inicio, lo puesto con
 * `slot="item-icon"` que sea un control: un botón, un enlace, una casilla. Un
 * icono o un avatar siguen siendo parte de la fila.
 *
 * Lo que ocurre en una acción es suyo; ni la fila ni la lista deben tomarlo
 * como propio. No está en los originales de Polymer.
 */
export const ROW_ICON_SLOT = 'item-icon';
export const ROW_ACTION_SLOT = 'item-action';

/** Partes del `shadowRoot` de la fila que envuelven el inicio y el final. */
export const ROW_ICON_PART = 'content-icon';
export const ROW_ACTION_PART = 'content-action';

const CONTROL =
  'button, a[href], input, select, textarea, paper-button, paper-icon-button, ' +
  '[role="button"], [role="checkbox"], [role="switch"], [role="link"], [tabindex]';

/** `true` si `element` es un control o envuelve alguno. */
export function isRowControl(element: Element): boolean {
  return element.matches(CONTROL) || element.querySelector(CONTROL) !== null;
}

/** `true` si `element`, hijo directo de una fila, es una de sus acciones. */
export function isRowAction(element: Element): boolean {
  const slot = element.getAttribute('slot');
  return slot === ROW_ACTION_SLOT || (slot === ROW_ICON_SLOT && isRowControl(element));
}

const isDisabled = (element: Element) =>
  element.matches('[disabled]') || element.querySelector('[disabled]') !== null;

/** La zona del inicio es acción si se descubre deslizando o si su control está deshabilitado. */
const isStartZone = (row: Element) =>
  [...row.children].some(
    (child) =>
      child.getAttribute('slot') === ROW_ICON_SLOT &&
      isRowControl(child) &&
      (row.hasAttribute('swipe') || isDisabled(child)),
  );

/**
 * `true` si el evento nace en una acción de la fila `row`.
 *
 * Una acción deshabilitada no recibe el puntero (`pointer-events: none`) y su
 * clic cae en lo que la envuelve, así que eso también cuenta: la zona del final
 * entera, y la del inicio cuando su control está deshabilitado o la fila lo
 * descubre al deslizarse.
 */
export function fromRowAction(event: Event, row: EventTarget): boolean {
  return event.composedPath().some((node) => {
    if (!(node instanceof Element)) return false;
    if (node.parentElement === row) return isRowAction(node);
    const root = node.getRootNode();
    if (!(root instanceof ShadowRoot) || root.host !== row) return false;
    const part = node.getAttribute('part');
    if (part === ROW_ACTION_PART) return true;
    return part === ROW_ICON_PART && isStartZone(root.host);
  });
}
