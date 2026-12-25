/**
 * Acciones dentro de una fila. Son acciones todo lo puesto con
 * `slot="item-action"` (al final) y, al inicio, lo puesto con
 * `slot="item-icon"` que sea un control: un botón, un enlace, una casilla. Un
 * icono o un avatar siguen siendo parte de la fila.
 *
 * Lo que ocurre en una acción es suyo; ni la fila ni la lista deben tomarlo
 * como propio. Tampoco lo que ocurre en un diálogo o un desplegable declarado
 * dentro de la fila. No está en los originales de Polymer.
 */
import { fromNestedPopup, isAside, isHelper, pressPath } from './composition.js';

/** El `slot` del inicio de una fila. */
export const ROW_ICON_SLOT = 'item-icon';
/** El `slot` de las acciones de una fila, al final. */
export const ROW_ACTION_SLOT = 'item-action';

/** La parte de la fila que envuelve el inicio. */
export const ROW_ICON_PART = 'content-icon';
/** La parte de la fila que envuelve las acciones. */
export const ROW_ACTION_PART = 'content-action';

/* Los elementos propios van por su nombre: valen aunque aún no estén registrados. */
const CONTROL =
  'button, a[href], input, select, textarea, paper-button, paper-icon-button, paper-fab, paper-toggle-button, ' +
  'paper-checkbox, paper-radio-button, paper-radio-group, paper-input, paper-textarea, paper-menu-button, ' +
  'paper-dropdown-menu, paper-dropdown-menu-light, paper-dropdown-menu-multi, paper-listbox, paper-tabs, ' +
  'paper-slider, paper-slider-range, paper-swatch-picker, paper-expansion-panel, paper-accordion, ' +
  'paper-calendar, paper-date-picker, paper-date-picker-range, paper-timepicker, paper-autocomplete, paper-country-picker, paper-page-indicator, paper-paginator, ' +
  'paper-search, paper-carousel, paper-navigation-bar, paper-navigation-rail, paper-navigation-drawer, paper-navigation-item, ' +
  'paper-segmented-button, paper-segment, paper-menu, paper-tree, paper-tree-node, paper-color-picker, ' +
  'paper-stepper, paper-table, paper-card-stack, iron-autogrow-textarea, ' +
  '[role="button"], [role="checkbox"], [role="switch"], [role="link"], [tabindex]';

/** `true` si `element` es un control. Un rótulo o una insignia no lo son. */
export const isControl = (element: Element): boolean => element.matches(CONTROL) && !isHelper(element);

/** `true` si `element` es un control o envuelve alguno. */
export function isRowControl(element: Element): boolean {
  return isControl(element) || [...element.querySelectorAll(CONTROL)].some(isControl);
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
 * Texto propio de un elemento de una lista: sin el de su icono, sus acciones,
 * sus rótulos ni lo que despliegue.
 */
export function itemText(item: Element): string {
  const read = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent!;
    if (!(node instanceof Element) || isAside(node) || node.matches('script, style, template')) return '';
    const slot = node.getAttribute('slot');
    if (slot === 'dropdown-content') return '';
    if (node.parentElement === item && (slot === ROW_ICON_SLOT || slot === ROW_ACTION_SLOT)) return '';
    return [...node.childNodes].map(read).join('');
  };
  return [...item.childNodes].map(read).join('').trim();
}

/**
 * `true` si el evento nace en una acción de la fila `row`, o en una
 * superposición declarada dentro de ella. Un clic cuya pulsación empezó ahí y
 * se soltó fuera también cuenta.
 *
 * Una acción deshabilitada no recibe el puntero (`pointer-events: none`) y su
 * clic cae en lo que la envuelve, así que eso también cuenta: la zona del final
 * entera, y la del inicio cuando su control está deshabilitado o la fila lo
 * descubre al deslizarse.
 */
export function fromRowAction(event: Event, row: EventTarget): boolean {
  if (fromNestedPopup(event, row)) return true;
  return pressPath(event).some((node) => {
    if (!(node instanceof Element)) return false;
    if (node.parentElement === row) return isRowAction(node);
    const root = node.getRootNode();
    if (!(root instanceof ShadowRoot) || root.host !== row) return false;
    const part = node.getAttribute('part');
    if (part === ROW_ACTION_PART) return true;
    return part === ROW_ICON_PART && isStartZone(root.host);
  });
}
