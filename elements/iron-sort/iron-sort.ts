/**
 * `iron-sort` sobre Lit. Elemento propio de Paper: no hay original en Polymer.
 */
import { LitElement, css, type PropertyDeclarations, type PropertyValues } from 'lit';
import { isAside } from '../iron-behaviors/composition.js';
import { ElementLink, IdWatch, dataProperty, guessProperty, notify } from '../iron-behaviors/element-link.js';
import { compileSort, defineSortType, sortItems, type SortSpec, type SortTypeComparator } from '../iron-sort-compare/iron-sort-compare.js';

export { compileSort, defineSortType, parseSort, sortItems, sortTypeNames } from '../iron-sort-compare/iron-sort-compare.js';
export type { SortKey, SortOptions, SortSpec, SortType, SortTypeComparator } from '../iron-sort-compare/iron-sort-compare.js';

type Linked = HTMLElement & Record<string, unknown>;
type Selectable = HTMLElement & {
  items?: Element[];
  selected?: unknown;
  selectedValues?: unknown[];
  selectedItem?: Element | null;
  selectedItems?: Element[];
  attrForSelected?: string;
  multi?: boolean;
  indexOf?: (item: Element) => number;
};

const truthy = (value: unknown): boolean =>
  typeof value === 'string' ? !['', '0', 'false', 'no', 'off'].includes(value.trim().toLowerCase()) : Boolean(value);

/**
 * Ordena datos o filas sin dibujar nada.
 *
 *     <iron-sort for="lista" by="text"></iron-sort>
 *     <paper-listbox id="lista">…</paper-listbox>
 *
 * Sin datos propios, mueve los hijos de `for` (las filas; las piezas sin
 * dibujo y las ventanas se quedan donde están). Con datos (`items`, o `from`
 * con el `id` de un `iron-ajax`, un `iron-filter` u otra pieza), pone el
 * resultado en la propiedad `items` de `for` y en `sorted`. Se encadena con
 * `iron-filter` en los dos sentidos.
 *
 * `by`: los criterios, separados por comas: `-edad, nombre`. Cada uno es
 * `[-]ruta[:modificador…]`: un tipo (`string`, `number`, `date`, `boolean`,
 * `length` o uno propio), `cs` (distingue mayúsculas), `raw` (sin orden
 * natural), `nulls-first`, `locale=es`, o una prioridad
 * `prioridad:[alta|media|baja]`. En filas, `text` es su texto. Sin `by`,
 * vuelve al orden en que estaban.
 *
 * Atributos: `by`, `reverse`, `case-sensitive`, `no-natural`, `locale`,
 * `nulls`, `for`, `from`, `from-property`, `to-property`, `by-from` y
 * `reverse-from`. Los dos últimos lo gobiernan sin script desde un control.
 *
 * Eventos: `sorted-changed` (cambió lo ordenado; `detail.value`, no burbujea) e
 * `iron-sort-error` (`by` pide un tipo que no existe y el orden se queda como
 * estaba; `detail.error`, burbujea).
 *
 * `IronSort.defineSortType('talla', (a, b) => …)` añade un tipo a todos. El
 * motor (`sortItems`, `compileSort`) está en `iron-sort-compare`, sin
 * dependencias.
 */
export class IronSort extends LitElement {
  static override styles = css`
    :host {
      display: none !important;
    }
  `;

  static override properties: PropertyDeclarations = {
    items: { attribute: false },
    by: { converter: { fromAttribute: (value: string | null) => value } },
    reverse: { type: Boolean },
    caseSensitive: { type: Boolean, attribute: 'case-sensitive' },
    noNatural: { type: Boolean, attribute: 'no-natural' },
    locale: { type: String },
    nulls: { type: String },
    for: { type: String },
    from: { type: String },
    fromProperty: { type: String, attribute: 'from-property' },
    toProperty: { type: String, attribute: 'to-property' },
    byFrom: { type: String, attribute: 'by-from' },
    reverseFrom: { type: String, attribute: 'reverse-from' },
  };

  /** Añade un tipo de orden a todos. */
  static defineSortType(name: string, comparator: SortTypeComparator): void {
    defineSortType(name, comparator);
  }

  /** Los datos. Sin ellos ni `from`, se ordenan las filas de `for`. */
  declare items: readonly unknown[] | null | undefined;
  /**
   * Los criterios: un texto (`-edad, nombre`), una lista (`[{ by: 'edad', order: 'desc' }]`)
   * o un comparador. Sin ellos, el orden en que estaban.
   */
  declare by: SortSpec | null | undefined;
  /** Le da la vuelta a todo el resultado, también a lo que no tiene valor. */
  declare reverse: boolean;
  /** Distingue mayúsculas: «A» va antes que «a». Sin él, empatan. */
  declare caseSensitive: boolean;
  /** Compara letra a letra: `sala 10` va antes que `sala 2`. */
  declare noNatural: boolean;
  /** Idioma del orden alfabético (`es`, `sv`…). Sin él, el del navegador. */
  declare locale: string | null | undefined;
  /** Dónde va lo que no tiene valor. Sin él, al final, también en orden descendente. */
  declare nulls: 'first' | 'last' | null | undefined;
  /** El `id` de la lista cuyas filas se ordenan o, con datos, de la pieza que los recibe. */
  declare for: string | null | undefined;
  /** El `id` de la pieza que da los datos: un `iron-ajax`, un `iron-filter`… */
  declare from: string | null | undefined;
  /** La propiedad de `from` que se lee. Sin ella, la que corresponde a cada pieza. */
  declare fromProperty: string | null | undefined;
  /** La propiedad de `for` que recibe los datos. Sin ella, `items`. */
  declare toProperty: string | null | undefined;
  /** El `id` del control que elige `by`: un campo, o la `paper-listbox` de un menú con `attr-for-selected`. */
  declare byFrom: string | null | undefined;
  /** El `id` del interruptor o la casilla que pone `reverse`. */
  declare reverseFrom: string | null | undefined;

  private _sorted: unknown[] = [];
  private _error: unknown = null;
  private _pending = false;
  private _target: Linked | null = null;
  /** Orden en que se vio cada fila: sin `by` se vuelve a él. */
  private readonly _original = new WeakMap<Element, number>();
  private _seen = 0;
  private readonly _rows = new MutationObserver(() => this._schedule());
  /** Lo que nombran `for` y los demás puede llegar después, o cambiarse. */
  private readonly _named = new IdWatch(this, () => {
    this._connectLinks();
    this._schedule();
  });
  private readonly _source = new ElementLink(this, () => this._schedule());
  private readonly _byLink = new ElementLink(this, (value) => {
    this.by = value === null || value === undefined ? '' : (value as SortSpec);
  });
  private readonly _reverseLink = new ElementLink(this, (value) => {
    this.reverse = truthy(value);
  });

  constructor() {
    super();
    this.reverse = false;
    this.caseSensitive = false;
    this.noNatural = false;
  }

  /** Lo ordenado (en filas, las filas en su nuevo orden). */
  get sorted(): unknown[] {
    return this._sorted;
  }

  /** El error del último orden (un tipo desconocido), o `null`. */
  get error(): unknown {
    return this._error;
  }

  /** Vuelve a ordenar ahora (por ejemplo, tras cambiar los datos por dentro). */
  resort(): void {
    this._apply();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._connectLinks();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._named.stop();
    this._source.disconnect();
    this._byLink.disconnect();
    this._reverseLink.disconnect();
    this._rows.disconnect();
    this._target = null;
  }

  protected override updated(changed: PropertyValues<this>): void {
    if ((['for', 'from', 'fromProperty', 'byFrom', 'reverseFrom'] as const).some((key) => changed.has(key))) this._connectLinks();
    this._schedule();
  }

  private _connectLinks(): void {
    if (!this.isConnected) return;
    this._source.connect(this.from, this.fromProperty, dataProperty);
    if (this._byLink.connect(this.byFrom, null, guessProperty)) {
      const value = this._byLink.value;
      if (value !== undefined && value !== null && value !== '') this.by = value as SortSpec;
    }
    if (this._reverseLink.connect(this.reverseFrom, null, guessProperty)) this.reverse = truthy(this._reverseLink.value);
    const target = (this._named.watch([this.for])[0] ?? null) as Linked | null;
    if (target !== this._target) {
      this._rows.disconnect();
      this._target = target;
    }
    if (target && !target.matches(':defined')) void customElements.whenDefined(target.localName).then(() => this._schedule());
  }

  /** Varios cambios seguidos se ordenan una sola vez. */
  private _schedule(): void {
    if (this._pending) return;
    this._pending = true;
    queueMicrotask(() => {
      this._pending = false;
      this._apply();
    });
  }

  private _apply(): void {
    if (!this.isConnected) return;
    if (!this._target && this.for) this._connectLinks();
    const rows = !this.items && !this.from;
    const list: unknown[] = this.items
      ? Array.from(this.items)
      : this.from
        ? this._fromValue()
        : this._target
          ? Array.from(this._target.children).filter((child) => this._isRow(child))
          : [];
    let compare: (a: unknown, b: unknown) => number;
    try {
      compare = this._comparator(rows);
      this._error = null;
    } catch (error) {
      this._error = error;
      this.dispatchEvent(new CustomEvent('iron-sort-error', { detail: { error }, bubbles: true, composed: true }));
      return;
    }
    const result = sortItems(list, compare);
    // Sin `for`, o si aún no existe, no hay filas que mover ni que vigilar.
    if (rows) {
      if (this._target) this._moveRows(list as Element[], result as Element[]);
    }
    else if (this._target) this._target[this.toProperty || 'items'] = result;
    this._set(result);
  }

  private _fromValue(): unknown[] {
    const value = this._source.value;
    return Array.isArray(value) ? value : value === null || value === undefined ? [] : [value];
  }

  private _comparator(rows: boolean): (a: unknown, b: unknown) => number {
    const spec = this.by;
    const empty = spec === null || spec === undefined || (typeof spec === 'string' && !spec.trim());
    let compare: (a: unknown, b: unknown) => number;
    if (empty) {
      // Sin criterio: las filas vuelven a su orden; los datos quedan como llegan.
      compare = rows ? (a, b) => this._originalIndex(a as Element) - this._originalIndex(b as Element) : () => 0;
    } else {
      compare = compileSort(spec, {
        caseSensitive: this.caseSensitive,
        natural: !this.noNatural,
        locale: this.locale || undefined,
        nulls: this.nulls === 'first' ? 'first' : this.nulls === 'last' ? 'last' : undefined,
      });
    }
    return this.reverse && !empty ? (a, b) => compare(b, a) : compare;
  }

  private _originalIndex(row: Element): number {
    let index = this._original.get(row);
    if (index === undefined) {
      index = this._seen++;
      this._original.set(row, index);
    }
    return index;
  }

  /** Una fila: ni plantilla, ni estilo, ni pieza sin dibujo o ventana, ni en otro hueco. */
  private _isRow(element: Element): boolean {
    return !(
      element instanceof HTMLTemplateElement ||
      element instanceof HTMLStyleElement ||
      element instanceof HTMLScriptElement ||
      element.hasAttribute('slot') ||
      isAside(element)
    );
  }

  /** Pone las filas en el nuevo orden, en los sitios que ocupaban; lo demás no se mueve. */
  private _moveRows(current: Element[], next: Element[]): void {
    const target = this._target!;
    for (const row of current) this._originalIndex(row);
    this._rows.disconnect();
    if (current.some((row, i) => row !== next[i])) {
      const list = target as Selectable;
      const byIndex = list.attrForSelected === undefined && ('selectedItem' in list || 'selectedItems' in list);
      const chosen = byIndex ? (list.multi ? [...(list.selectedItems ?? [])] : list.selectedItem ? [list.selectedItem] : []) : [];
      const focused = target.contains(document.activeElement) ? document.activeElement : null;
      // Un marcador en el sitio de cada fila; luego cada fila va a su sitio.
      const marks = current.map((row) => {
        const mark = document.createComment('');
        row.before(mark);
        return mark;
      });
      next.forEach((row, i) => marks[i]!.replaceWith(row));
      if (focused instanceof HTMLElement && document.activeElement !== focused) focused.focus({ preventScroll: true });
      if (chosen.length) this._keepSelection(list, chosen);
    }
    this._rows.observe(target, { childList: true, subtree: true, characterData: true });
  }

  /** Con selección por posición, la lista vuelve a elegir las mismas filas tras moverlas. */
  private _keepSelection(list: Selectable, chosen: Element[]): void {
    // La lista ve el cambio de hijos en su propio observador; después se corrige.
    queueMicrotask(() => {
      const index = (row: Element) => (list.indexOf ? list.indexOf(row) : Array.from(list.items ?? []).indexOf(row));
      if (list.multi) {
        const values = chosen.map(index).filter((i) => i >= 0);
        if (values.join() !== (list.selectedValues ?? []).join()) list.selectedValues = values;
      } else {
        const i = index(chosen[0]!);
        if (i >= 0 && list.selected !== i) list.selected = i;
      }
    });
  }

  private _set(result: unknown[]): void {
    const previous = this._sorted;
    this._sorted = result;
    if (previous.length === result.length && previous.every((one, i) => one === result[i])) return;
    notify(this, 'sorted-changed', result);
  }
}

customElements.define('iron-sort', IronSort);

declare global {
  interface HTMLElementTagNameMap {
    'iron-sort': IronSort;
  }
}
