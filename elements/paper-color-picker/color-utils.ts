/**
 * Colores de `paper-color-picker` y de `paper-swatch-picker`: lectura de
 * cualquier color CSS y paso entre hexadecimal, RGB y HSV.
 */

/** Rojo, verde y azul de 0 a 255; transparencia (`a`) de 0 a 1. */
export interface Rgba {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;
}

/** Tono de 0 a 360; saturación y brillo de 0 a 1. */
export interface Hsv {
  readonly h: number;
  readonly s: number;
  readonly v: number;
}

export interface Hsva {
  /** 0 a 360 */
  h: number;
  /** 0 a 1 */
  s: number;
  v: number;
  a: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const pair = (value: number) => Math.round(clamp(value, 0, 255)).toString(16).padStart(2, '0');

/** `#rrggbb`, o `#rrggbbaa` si no es opaco. */
export function toHex({ r, g, b, a }: Rgba): string {
  const alpha = Math.round(clamp(a, 0, 1) * 255);
  return `#${pair(r)}${pair(g)}${pair(b)}${alpha < 255 ? pair(alpha) : ''}`;
}

function fromHex(text: string): Rgba | null {
  const match = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(text);
  if (!match) return null;
  let digits = match[1]!;
  if (digits.length < 6) digits = [...digits].map((digit) => digit + digit).join('');
  const at = (index: number) => parseInt(digits.slice(index, index + 2), 16);
  return { r: at(0), g: at(2), b: at(4), a: digits.length === 8 ? at(6) / 255 : 1 };
}

let context: CanvasRenderingContext2D | null | undefined;

/**
 * Un color de otro espacio (`oklch()`, `color-mix()`…), pasado a sRGB por el
 * navegador. No se lee de los píxeles: hay navegadores que los alteran.
 */
function converted(canvas: CanvasRenderingContext2D, text: string): Rgba | null {
  canvas.fillStyle = `color(from ${text} srgb r g b / alpha)`;
  const parts = /^color\(srgb ([^)]+)\)$/.exec(String(canvas.fillStyle));
  if (!parts) return null;
  const [r, g, b, a = 1] = parts[1]!.split(/[\s/]+/).map((one) => (one === 'none' ? 0 : Number(one)));
  const channel = (value: number) => Math.round(clamp(value, 0, 1) * 255);
  return { r: channel(r!), g: channel(g!), b: channel(b!), a };
}

/** Cualquier color CSS (`#f00`, `rgb()`, `red`…); `null` si no se entiende. */
export function parseColor(value: unknown): Rgba | null {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (!text) return null;
  const direct = fromHex(text);
  if (direct) return direct;
  if (!CSS.supports('color', text)) return null;
  context ??= document.createElement('canvas').getContext('2d');
  if (!context) return null;
  const canvas = context;
  // Lo que el lienzo no entiende (`var(--x)`) deja el color que hubiera.
  const [read, other] = ['#000', '#fff'].map((before) => {
    canvas.fillStyle = before;
    canvas.fillStyle = text;
    return String(canvas.fillStyle);
  }) as [string, string];
  if (read !== other) return null;
  // Devuelve `#rrggbb` o `rgba(r, g, b, a)`; los de otros espacios, como se escribieron.
  const parts = /^rgba?\(([^)]+)\)$/.exec(read);
  if (!parts) return fromHex(read) ?? converted(canvas, text);
  const [r, g, b, a = 1] = parts[1]!.split(',').map(Number);
  return { r: r!, g: g!, b: b!, a };
}

/** El color en `#rrggbb` o `#rrggbbaa`; `null` si no se entiende. */
export function normalizeColor(value: unknown): string | null {
  const parsed = parseColor(value);
  return parsed ? toHex(parsed) : null;
}

export function rgbToHsv({ r, g, b }: Rgba): Hsv {
  const [red, green, blue] = [r / 255, g / 255, b / 255];
  const max = Math.max(red, green, blue);
  const range = max - Math.min(red, green, blue);
  let h = 0;
  if (range) {
    if (max === red) h = ((green - blue) / range + 6) % 6;
    else if (max === green) h = (blue - red) / range + 2;
    else h = (red - green) / range + 4;
  }
  return { h: h * 60, s: max ? range / max : 0, v: max };
}

export function hsvToRgb({ h, s, v }: Hsv, a = 1): Rgba {
  const channel = (n: number) => {
    const k = (n + h / 60) % 6;
    return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))));
  };
  return { r: channel(5), g: channel(3), b: channel(1), a };
}

const toHsva = (color: Rgba): Hsva => ({ ...rgbToHsv(color), a: color.a });

/** Lee `#rgb`, `#rrggbb` o `#rrggbbaa` (con o sin `#`); `null` si no es un color. */
export function parseColorHex(text: string | null | undefined): Hsva | null {
  const color = fromHex(`#${(text ?? '').trim().replace(/^#/, '')}`);
  return color && toHsva(color);
}

/** Como `parseColorHex`, y además cualquier color CSS. */
export function parseHsva(text: string | null | undefined): Hsva | null {
  const color = parseColor(text);
  return color ? toHsva(color) : parseColorHex(text);
}

/** El color como `#rrggbb`, o `#rrggbbaa` si no es del todo opaco. */
export function colorToHex(color: Hsva): string {
  return toHex(hsvToRgb(color, color.a));
}
