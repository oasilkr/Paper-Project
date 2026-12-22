/**
 * Ayudas de `app-layout` sobre Lit: registro de efectos de desplazamiento y
 * `scroll()` suave o silencioso.
 *
 * Comportamiento tomado de `@polymer/app-layout` 3.x.
 * Valores originales: Copyright (c) 2016 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { reducedMotion } from '../iron-behaviors/reduced-motion.js';

/** Un efecto: `setUp(config)` prepara (devolver `false` lo descarta), `run(progreso, y)` en cada desplazamiento, `tearDown()` limpia. */
export interface ScrollEffect {
  setUp?(this: any, config: Record<string, unknown>): void | boolean;
  run?(this: any, progress: number, y: number): void;
  tearDown?(this: any): void;
}

/** Los efectos registrados, por nombre. */
export const scrollEffects: Record<string, ScrollEffect> = {};

/** Curva de la animación de `scroll({ behavior: 'smooth' })` sin soporte nativo. */
export function scrollTimingFunction(t: number, b: number, c: number, d: number): number {
  t /= d;
  return -c * t * (t - 2) + b;
}

/** Registra un efecto para el atributo `effects` de `app-header` y `app-box`. */
export function registerEffect(name: string, effect: ScrollEffect): void {
  if (scrollEffects[name]) throw new Error(`El efecto \`${name}\` ya está registrado.`);
  scrollEffects[name] = effect;
}

/** `querySelectorAll` que entra también en las raíces de sombra. */
export function queryAllRoot(selector: string, root: ParentNode = document.body): Element[] {
  const queue: ParentNode[] = [root];
  const matches: Element[] = [];
  while (queue.length) {
    const node = queue.shift()!;
    matches.push(...node.querySelectorAll(selector));
    for (const child of node.querySelectorAll('*')) if (child.shadowRoot) queue.push(child.shadowRoot);
  }
  return [...new Set(matches)];
}

let silentFrame = 0;

/**
 * Desplaza la página (o `target`) a `top` y `left`. `behavior`: `smooth`
 * anima (salvo que el sistema pida menos movimiento), `silent` mueve sin que las cabeceras animen su cambio.
 */
export function scroll(options: { top?: number; left?: number; behavior?: 'auto' | 'smooth' | 'silent'; target?: HTMLElement } = {}): void {
  const page = document.documentElement;
  const target = options.target ?? page;
  const top = options.top ?? 0;
  const left = options.left ?? 0;
  const scrollTo = (x: number, y: number) => {
    if (target === page) window.scrollTo(x, y);
    else {
      target.scrollLeft = x;
      target.scrollTop = y;
    }
  };
  if (options.behavior === 'smooth' && !reducedMotion()) {
    if ('scrollBehavior' in target.style) {
      (target === page ? window : target).scroll({ top, left, behavior: 'smooth' });
      return;
    }
    const start = Date.now();
    const fromTop = target === page ? window.scrollY : target.scrollTop;
    const fromLeft = target === page ? window.scrollX : target.scrollLeft;
    const duration = 300;
    const frame = () => {
      const elapsed = Date.now() - start;
      if (elapsed < duration) {
        scrollTo(
          scrollTimingFunction(elapsed, fromLeft, left - fromLeft, duration),
          scrollTimingFunction(elapsed, fromTop, top - fromTop, duration),
        );
        requestAnimationFrame(frame);
      } else scrollTo(left, top);
    };
    frame();
  } else if (options.behavior === 'silent') {
    const headers = queryAllRoot('app-header');
    headers.forEach((header) => header.setAttribute('silent-scroll', ''));
    cancelAnimationFrame(silentFrame);
    silentFrame = requestAnimationFrame(() => {
      headers.forEach((header) => header.removeAttribute('silent-scroll'));
      silentFrame = 0;
    });
    scrollTo(left, top);
  } else scrollTo(left, top);
}
