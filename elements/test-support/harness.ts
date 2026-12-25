/** Utilidades comunes de las pruebas en navegador. */
import type { LitElement } from 'lit';

interface Result {
  name: string;
  ok: boolean;
  error?: string;
}

const tests: Array<[string, () => Promise<void>]> = [];

export const test = (name: string, body: () => Promise<void>) => tests.push([name, body]);

export const fixture = document.getElementById('fixture') as HTMLElement;

/** Chrome reciente devuelve `flow-start`/`flow-end` para `flex-start`/`flex-end`: significan lo mismo. */
const flexAlias = (value: unknown): unknown =>
  typeof value === 'string' ? value.replace(/\bflow-(start|end)\b/g, 'flex-$1') : value;

export function equal(actual: unknown, expected: unknown, label: string): void {
  if (flexAlias(actual) !== flexAlias(expected)) {
    throw new Error(`${label}: esperado ${String(expected)}, obtenido ${String(actual)}`);
  }
}

export async function settle(element: LitElement): Promise<void> {
  while (!(await element.updateComplete)) {
    /* espera a que no queden renderizados pendientes */
  }
}

export async function mountElement<T extends LitElement>(tag: string, markup: string): Promise<T> {
  fixture.innerHTML = markup;
  const element = fixture.querySelector(tag) as T;
  if (!element.matches(':defined')) throw new Error(`${tag} no está registrado`);
  await settle(element);
  return element;
}

export function count(target: EventTarget, type: string): () => number {
  let total = 0;
  target.addEventListener(type, () => total++);
  return () => total;
}

export function key(target: Element, type: 'keydown' | 'keyup', value: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent(type, { key: value, bubbles: true, composed: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
}

export function pointerDown(target: Element, button = 0): void {
  const box = target.getBoundingClientRect();
  target.dispatchEvent(
    new PointerEvent('pointerdown', { button, bubbles: true, clientX: box.left + 5, clientY: box.top + 5 }),
  );
}

export const pointerUp = () => window.dispatchEvent(new PointerEvent('pointerup'));

export async function until(condition: () => unknown, label: string, ms = 4000): Promise<void> {
  const limit = Date.now() + ms;
  while (!condition()) {
    if (Date.now() > limit) throw new Error(`tiempo agotado: ${label}`);
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
}

type Rgb = readonly [number, number, number];
let pixel: CanvasRenderingContext2D | undefined;

/** El color CSS `color` pintado sobre `under`. */
function over(color: string, under: Rgb): Rgb {
  pixel ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  for (const one of [`rgb(${under.join()})`, color]) {
    pixel.fillStyle = one;
    pixel.fillRect(0, 0, 1, 1);
  }
  const [r, g, b] = pixel.getImageData(0, 0, 1, 1).data;
  return [r!, g!, b!];
}

const luminance = (color: Rgb): number => {
  const [r, g, b] = color.map((part) => (part / 255 <= 0.03928 ? part / 255 / 12.92 : ((part / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};

/**
 * Contraste (WCAG, de 1 a 21) entre el texto de `element` (o el de su
 * `pseudo`) y los fondos de lo que lo contiene, sobre una página blanca y
 * contando opacidades. No ve imágenes ni lo que otro elemento le ponga detrás.
 */
export function contrast(element: Element, pseudo?: string): number {
  const chain: Element[] = [];
  for (let one: Element | null = element; one; one = one.assignedSlot ?? one.parentElement ?? (one.getRootNode() as ShadowRoot).host ?? null) chain.unshift(one);
  const paint = (depth: number, backdrop: Rgb): [back: Rgb, text: Rgb] => {
    if (depth === chain.length) return [backdrop, over(getComputedStyle(element, pseudo).color, backdrop)];
    const style = getComputedStyle(chain[depth]!);
    const part = Number(style.opacity);
    const blend = (color: Rgb): Rgb => color.map((one, index) => one * part + backdrop[index]! * (1 - part)) as unknown as Rgb;
    const [back, text] = paint(depth + 1, over(style.backgroundColor, backdrop));
    return [blend(back), blend(text)];
  };
  const [low, high] = paint(0, [255, 255, 255]).map(luminance).sort((a, b) => a - b);
  return (high! + 0.05) / (low! + 0.05);
}

export const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function run(): Promise<void> {
  const results: Result[] = [];
  for (const [name, body] of tests.splice(0)) {
    try {
      await body();
      results.push({ name, ok: true });
    } catch (error) {
      results.push({ name, ok: false, error: error instanceof Error ? error.message : String(error) });
    }
    pointerUp();
  }
  fixture.innerHTML = '';

  const failed = results.filter((result) => !result.ok).length;
  const report = [
    `${results.length - failed}/${results.length} superadas, ${failed} fallidas`,
    ...results.map((result) => `${result.ok ? 'ok  ' : 'FALLO'} ${result.name}${result.error ? ` — ${result.error}` : ''}`),
  ].join('\n');
  document.getElementById('report')!.textContent = report;
  console.log(report);
}
