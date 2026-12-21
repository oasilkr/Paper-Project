/** Nodos alcanzables con Tab dentro de un elemento, siguiendo el árbol compuesto. */
const NATIVE = 'input, select, textarea, button, object';
const OTHER = 'a[href], area[href], iframe, [tabindex], [contenteditable]';

const isVisible = (element: Element): boolean => {
  const style = getComputedStyle(element);
  return style.display !== 'none' && style.visibility !== 'hidden';
};

const tabIndexOf = (element: Element): number => {
  const focusable = element.matches(NATIVE) ? !element.matches(':disabled') : element.matches(OTHER);
  return focusable ? Number(element.getAttribute('tabindex') ?? 0) : -1;
};

export function getTabbableNodes(root: Element): HTMLElement[] {
  const found: HTMLElement[] = [];
  const visit = (element: Element) => {
    if (element.hasAttribute('inert') || !isVisible(element)) return;
    if (tabIndexOf(element) >= 0) found.push(element as HTMLElement);
    const children =
      element instanceof HTMLSlotElement
        ? element.assignedElements({ flatten: true })
        : (element.shadowRoot ?? element).children;
    for (const child of children) visit(child);
  };
  visit(root);
  // Primero los de tabindex positivo, en su orden; `sort` es estable.
  const order = (element: Element) => tabIndexOf(element) || Number.MAX_SAFE_INTEGER;
  return found.sort((a, b) => order(a) - order(b));
}

/**
 * Para la tecla Tab dentro de `root`: en el último nodo alcanzable pasa al
 * primero y, con Mayús, del primero al último. Sin ninguno, la retiene.
 */
export function keepTabInside(event: KeyboardEvent, root: Element): void {
  if (event.key !== 'Tab' || event.defaultPrevented) return;
  const stops = getTabbableNodes(root).filter((node) => node !== root);
  const from = event.shiftKey ? stops[0] : stops.at(-1);
  const to = event.shiftKey ? stops.at(-1) : stops[0];
  const path = event.composedPath();
  // El nodo que cuenta es el más cercano al foco: un contenedor puede ser otro.
  const current = path.find((node) => stops.includes(node as HTMLElement));
  if (from && current !== from && path[0] !== root) return;
  event.preventDefault();
  to?.focus();
}
