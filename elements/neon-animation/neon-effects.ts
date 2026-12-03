/**
 * Efectos con nombre: un solo valor (`animation="scale"`) en lugar de armar las
 * configuraciones a mano. Importar este módulo registra las animaciones que usan.
 *
 * Añadido propio sobre las animaciones de `@polymer/neon-animation`.
 */
import type { AnimationConfig } from './neon-animation-behavior.js';
import './fade-in-animation.js';
import './fade-out-animation.js';
import './scale-down-animation.js';
import './scale-up-animation.js';
import './slide-down-animation.js';
import './slide-from-bottom-animation.js';
import './slide-from-left-animation.js';
import './slide-from-right-animation.js';
import './slide-from-top-animation.js';
import './slide-left-animation.js';
import './slide-right-animation.js';
import './slide-up-animation.js';

interface Effect {
  /** Entrada, común a desplegables y páginas. */
  entry: string;
  /** Salida de una página: sigue en la misma dirección. */
  exit: string;
  /** Cierre de un desplegable: vuelve por donde vino. */
  back: string;
  /** Los deslizamientos de un desplegable se acompañan con un fundido. */
  fades?: boolean;
}

const slide = (from: string, onward: string, back: string): Effect => ({
  entry: `slide-from-${from}-animation`,
  exit: `slide-${onward}-animation`,
  back: `slide-${back}-animation`,
  fades: true,
});

const EFFECTS: Record<string, Effect> = {
  fade: { entry: 'fade-in-animation', exit: 'fade-out-animation', back: 'fade-out-animation' },
  scale: { entry: 'scale-up-animation', exit: 'fade-out-animation', back: 'scale-down-animation' },
  'slide-down': slide('top', 'down', 'up'),
  'slide-up': slide('bottom', 'up', 'down'),
  'slide-left': slide('right', 'left', 'right'),
  'slide-right': slide('left', 'right', 'left'),
};

/** Los valores que admite el atributo `animation`, además de `none`. */
export const neonEffectNames: readonly string[] = Object.keys(EFFECTS);

function find(name: string): Effect | undefined {
  const effect = Object.hasOwn(EFFECTS, name) ? EFFECTS[name] : undefined;
  if (!effect) console.warn(`neon-animation: no hay efecto "${name}". Disponibles: ${neonEffectNames.join(', ')}, none.`);
  return effect;
}

/** Apertura y cierre de un desplegable; `origin` es el `transform-origin` de `scale`. */
export function dropdownEffect(name: string, origin: string): { open: AnimationConfig[]; close: AnimationConfig[] } | undefined {
  const effect = find(name);
  if (!effect) return undefined;
  const config = (animation: string, duration: number): AnimationConfig => ({
    name: animation,
    timing: { duration },
    ...(name === 'scale' ? { transformOrigin: origin } : {}),
  });
  const open = [config(effect.entry, 250)];
  const close = [config(effect.back, 200)];
  if (effect.fades) {
    open.push(config('fade-in-animation', 250));
    close.push(config('fade-out-animation', 200));
  }
  return { open, close };
}

/** Animaciones de la página que entra y de la que sale. */
export function pageEffect(name: string): { entry: string; exit: string } | undefined {
  const effect = find(name);
  return effect && { entry: effect.entry, exit: effect.exit };
}
