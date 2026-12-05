/**
 * Paletas de `paper-swatch-picker`: la de serie y las propias, que se guardan
 * en `localStorage`.
 */
import { MATERIAL, SHADES, normalizeColor } from './swatch-colors.js';

export interface SwatchColor {
  /** `#rrggbb` o `#rrggbbaa`. */
  readonly color: string;
  readonly name?: string | undefined;
}

export interface SwatchGroup {
  readonly name?: string | undefined;
  readonly colors: readonly SwatchColor[];
}

export interface SwatchPalette {
  readonly id: string;
  readonly name: string;
  readonly groups: readonly SwatchGroup[];
  /** De serie: se puede duplicar, no cambiar. */
  readonly builtIn?: boolean;
}

/** Identificador de la paleta de serie. */
export const DEFAULT_PALETTE = 'default';

/** Grupo al que van los colores que se guardan. */
export const SAVED_GROUP = 'Mis colores';

const NAME_LENGTH = 60;

export const materialPalette: SwatchPalette = {
  id: DEFAULT_PALETTE,
  name: 'Colores',
  builtIn: true,
  groups: MATERIAL.map(([name, colors]) => ({
    name,
    colors: colors.split(' ').map((color, index) => ({ color: `#${color}`, name: `${name} ${SHADES[index]}` })),
  })),
};

let materialByColor: Map<string, string> | undefined;

/** Nombre Material de un color `#rrggbb`, si lo tiene. */
export function materialName(color: string): string | undefined {
  materialByColor ??= new Map(materialPalette.groups.flatMap((group) => group.colors.map((one) => [one.color, one.name!])));
  return materialByColor.get(color);
}

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() ? value.trim().slice(0, NAME_LENGTH) : undefined;

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' ? (value as Record<string, unknown>) : {};

/** Lo guardado puede venir de otra versión o estar tocado: solo pasa lo válido. */
function readPalettes(stored: string | null): SwatchPalette[] {
  if (!stored) return [];
  let data: unknown;
  try {
    data = JSON.parse(stored);
  } catch {
    return [];
  }
  const seen = new Set([DEFAULT_PALETTE]);
  return list(record(data)['palettes']).flatMap((entry) => {
    const { id, name, groups } = record(entry);
    const own = text(id);
    if (!own || seen.has(own)) return [];
    seen.add(own);
    return [
      {
        id: own,
        name: text(name) ?? 'Paleta',
        groups: list(groups).map((group) => ({
          name: text(record(group)['name']),
          colors: list(record(group)['colors']).flatMap((one) => {
            const color = normalizeColor(record(one)['color']);
            return color ? [{ color, name: text(record(one)['name']) }] : [];
          }),
        })),
      },
    ];
  });
}

const newId = () => `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

/**
 * Las paletas propias de una clave. Los selectores de la página que usan la
 * misma la comparten, y los cambios hechos en otra pestaña llegan solos. Emite
 * `change`.
 */
export class PaletteStore extends EventTarget {
  private static readonly _shared = new Map<string, PaletteStore>();

  /** Sin clave no se guarda nada y cada llamada da un almacén aparte. */
  static for(key: string): PaletteStore {
    if (!key) return new PaletteStore('');
    let store = this._shared.get(key);
    if (!store) {
      store = new PaletteStore(key);
      this._shared.set(key, store);
    }
    return store;
  }

  private _palettes: SwatchPalette[] = [];
  /** `false` si el navegador no dejó guardar el último cambio. */
  saved = true;

  private constructor(readonly key: string) {
    super();
    if (!key) return;
    this.reload();
    window.addEventListener('storage', (event) => {
      if (event.key !== key && event.key !== null) return;
      this.reload();
      this.dispatchEvent(new Event('change'));
    });
  }

  get palettes(): readonly SwatchPalette[] {
    return this._palettes;
  }

  find(id: string): SwatchPalette | undefined {
    return this._palettes.find((palette) => palette.id === id);
  }

  /** Vuelve a leer lo guardado. */
  reload(): void {
    if (!this.key) return;
    try {
      this._palettes = readPalettes(localStorage.getItem(this.key));
    } catch {
      this.saved = false;
    }
  }

  /** Paleta vacía. */
  create(name?: string): SwatchPalette {
    const palette = { id: newId(), name: text(name) ?? this._numbered(), groups: [] };
    this._write([...this._palettes, palette]);
    return palette;
  }

  /** Copia editable de cualquier paleta. */
  duplicate(source: SwatchPalette): SwatchPalette {
    const names = new Set(this._palettes.map((palette) => palette.name));
    let name = `${source.name} (copia)`;
    for (let n = 2; names.has(name); n++) name = `${source.name} (copia ${n})`;
    const palette = {
      id: newId(),
      name,
      groups: source.groups.map((group) => ({ name: group.name, colors: group.colors.map((one) => ({ ...one })) })),
    };
    this._write([...this._palettes, palette]);
    return palette;
  }

  rename(id: string, name: string): boolean {
    const next = text(name);
    return Boolean(next) && this._change(id, (palette) => ({ ...palette, name: next! }));
  }

  remove(id: string): boolean {
    if (!this.find(id)) return false;
    this._write(this._palettes.filter((palette) => palette.id !== id));
    return true;
  }

  /** Guarda un color; `false` si la paleta no existe o ya lo tiene. */
  add(id: string, color: SwatchColor): boolean {
    return this._change(id, (palette) => {
      if (palette.groups.some((group) => group.colors.some((one) => one.color === color.color))) return null;
      const groups = [...palette.groups];
      const at = groups.findIndex((group) => group.name === SAVED_GROUP);
      if (at < 0) groups.push({ name: SAVED_GROUP, colors: [color] });
      else groups[at] = { name: SAVED_GROUP, colors: [...groups[at]!.colors, color] };
      return { ...palette, groups };
    });
  }

  removeColor(id: string, color: string): boolean {
    return this._change(id, (palette) => {
      const groups = palette.groups.map((group) => ({ ...group, colors: group.colors.filter((one) => one.color !== color) }));
      const size = (of: readonly SwatchGroup[]) => of.reduce((total, group) => total + group.colors.length, 0);
      if (size(groups) === size(palette.groups)) return null;
      return { ...palette, groups: groups.filter((group) => group.colors.length) };
    });
  }

  private _numbered(): string {
    const names = new Set(this._palettes.map((palette) => palette.name));
    let n = 1;
    while (names.has(`Paleta ${n}`)) n++;
    return `Paleta ${n}`;
  }

  private _change(id: string, apply: (palette: SwatchPalette) => SwatchPalette | null): boolean {
    const current = this.find(id);
    const next = current && apply(current);
    if (!next) return false;
    this._write(this._palettes.map((palette) => (palette === current ? next : palette)));
    return true;
  }

  private _write(palettes: SwatchPalette[]): void {
    this._palettes = palettes;
    if (this.key) {
      try {
        localStorage.setItem(this.key, JSON.stringify({ version: 1, palettes }));
        this.saved = true;
      } catch {
        // Sin permiso o sin sitio: los cambios valen hasta cerrar la página.
        this.saved = false;
      }
    }
    this.dispatchEvent(new Event('change'));
  }
}
