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
    if (!isVisible(element)) return;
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
