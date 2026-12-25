/**
 * Bloqueo del desplazamiento fuera de un elemento (rueda y dedo).
 *
 * Comportamiento tomado de `@polymer/iron-overlay-behavior` 3.x.
 * Valores originales: Copyright (c) 2017 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { takesWheel } from '../iron-behaviors/wheel-pager.js';

const EVENTS = ['wheel', 'touchstart', 'touchmove'] as const;
const OPTIONS = { capture: true, passive: false } as const;
const locking: Element[] = [];
let touch = { x: 0, y: 0 };

/** La rueda y el dedo dejan de mover lo que está fuera de `element`. */
export function pushScrollLock(element: Element): void {
  if (locking.includes(element)) return;
  if (!locking.length) for (const type of EVENTS) document.addEventListener(type, onScrollInteraction, OPTIONS);
  locking.push(element);
}

/** Deja de impedirlo. */
export function removeScrollLock(element: Element): void {
  const at = locking.indexOf(element);
  if (at < 0) return;
  locking.splice(at, 1);
  if (!locking.length) for (const type of EVENTS) document.removeEventListener(type, onScrollInteraction, OPTIONS);
}

/** Solo cuentan los nodos desde el origen hasta el elemento que bloquea. */
const insideLock = (path: EventTarget[]): EventTarget[] => path.slice(0, path.indexOf(locking.at(-1)!) + 1);

const scrollables = (path: EventTarget[]): Element[] =>
  path.filter((node): node is Element => {
    if (!(node instanceof Element)) return false;
    const { overflowX, overflowY } = getComputedStyle(node);
    return [overflowX, overflowY].some((value) => value === 'auto' || value === 'scroll');
  });

const canScroll = (nodes: Element[], x: number, y: number): boolean => {
  if (!x && !y) return false;
  const vertical = Math.abs(y) >= Math.abs(x);
  return nodes.some((node) => {
    if (vertical) return y < 0 ? node.scrollTop > 0 : node.scrollTop < node.scrollHeight - node.clientHeight;
    return x < 0 ? node.scrollLeft > 0 : node.scrollLeft < node.scrollWidth - node.clientWidth;
  });
};

function onScrollInteraction(event: Event): void {
  const path = insideLock(event.composedPath());
  const nodes = scrollables(path);
  let prevent = !nodes.length;
  // Lo que pasa páginas con la rueda (paper-card-stack wheel) se la queda.
  if (event instanceof WheelEvent) prevent = !canScroll(nodes, event.deltaX, event.deltaY) && !takesWheel(path, event);
  else {
    const point = (event as TouchEvent).targetTouches[0];
    if (point) {
      if (event.type === 'touchmove') prevent ||= !canScroll(nodes, touch.x - point.pageX, touch.y - point.pageY);
      touch = { x: point.pageX, y: point.pageY };
    }
    // Un toque dentro, sobre algo desplazable, no se anula.
    if (event.type === 'touchstart' && nodes.length) prevent = false;
  }
  if (prevent && event.cancelable) event.preventDefault();
}
