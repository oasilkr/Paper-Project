/**
 * `iron-filter` sobre Lit. Elemento propio de Paper: no hay original en
 * Polymer.
 */
import { LitElement, css, type PropertyDeclarations, type PropertyValues } from 'lit';
import { isAside, isSeparator } from '../iron-behaviors/composition.js';
import { ElementLink, IdWatch, dataProperty, guessProperty, notify } from '../iron-behaviors/element-link.js';
import {
  compileFilter,
  defineOperator,
  defaultFilterGet,
  type FilterOperator,
  type FilterOptions,
  type FilterQuery,
} from '../iron-filter-query/iron-filter-query.js';
import { sortItems } from '../iron-sort-compare/iron-sort-compare.js';

export { compileFilter, defineOperator, filterItems, readPath, readPathValues, matchesFilter, parseSearch } from '../iron-filter-query/iron-filter-query.js';
export type { FilterOperator, FilterOptions, FilterQuery, OperatorContext } from '../iron-filter-query/iron-filter-query.js';

type Linked = HTMLElement & Record<string, unknown>;


/** Lista de rutas separadas por comas. */
const splitList = (value: string | null | undefined): string[] =>
  (value ?? '')
    .split(',')
    .map((one) => one.trim())
    .filter(Boolean);

/** Una condición de `where-from`: una ruta de los datos, un operador y el `id` del control. */
export interface WhereFromClause {
  path: string;
  operator: '=' | '!=' | '>' | '>=' | '<' | '<=' | ':';
  id: string;
}

const CLAUSE = /^([^\s=!<>:]+)\s*(>=|<=|!=|=|>|<|:)\s*(\S+)$/;
const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAYS = /^(\d{4}-\d{2}-\d{2})\/(\d{4}-\d{2}-\d{2})$/;

/** Lee `vence>=desde, estado=estados`; lo que no se entiende se descarta con un aviso. */
export function parseWhereFrom(text: string | null | undefined): WhereFromClause[] {
  const clauses: WhereFromClause[] = [];
  for (const part of splitList(text)) {
    const match = CLAUSE.exec(part);
    if (match) clauses.push({ path: match[1]!, operator: match[2] as WhereFromClause['operator'], id: match[3]! });
    else console.warn(`iron-filter: no se entiende «${part}» en where-from`);
  }
  return clauses;
}

/** Un día escrito `AAAA-MM-DD`: su primer o su último instante, aquí. */
function dayEdge(text: string, end: boolean): Date {
  const [, year, month, day] = DAY.exec(text)!;
  return end
    ? new Date(Number(year), Number(month) - 1, Number(day), 23, 59, 59, 999)
    : new Date(Number(year), Number(month) - 1, Number(day));
}

/** `true` si el valor de un control no pide nada: vacío, sin elección o casilla sin marcar. */
const isBlank = (value: unknown): boolean =>
  value === undefined ||
  value === null ||
  value === '' ||
  value === false ||
  (typeof value === 'number' && Number.isNaN(value)) ||
  (Array.isArray(value) && value.length === 0);

/**
 * La condición de una cláusula de `where-from` con el valor actual de su
 * control, o `null` si el control está vacío. Una fecha `AAAA-MM-DD` cuenta el
 * día entero; un intervalo `AAAA-MM-DD/AAAA-MM-DD`, de un día al otro; varios
 * valores (una elección múltiple), cualquiera de ellos.
 */
export function whereFromCondition(clause: WhereFromClause, value: unknown): Record<string, unknown> | null {
  if (isBlank(value)) return null;
  const { path, operator } = clause;
  const text = typeof value === 'string' ? value.trim() : '';
  const days = DAYS.exec(text);
  const day = DAY.test(text) ? text : null;
  if (days || day) {
    const first = days ? days[1]! : day!;
    const last = days ? days[2]! : day!;
    const range = { $between: [dayEdge(first, false), dayEdge(last, true)] };
    switch (operator) {
      case '>=':
        return { [path]: { $gte: dayEdge(first, false) } };
      case '>':
        return { [path]: { $gt: dayEdge(last, true) } };
      case '<=':
        return { [path]: { $lte: dayEdge(last, true) } };
      case '<':
        return { [path]: { $lt: dayEdge(first, false) } };
      case '!=':
        return { $not: { [path]: range } };
      default:
        return { [path]: range };
    }
  }
  if (Array.isArray(value)) return { [path]: operator === '!=' ? { $nin: value } : { $in: value } };
  const operand = typeof value === 'string' ? text : value;
  if (operand === '') return null;
  const names = { '=': '$eq', '!=': '$ne', '>': '$gt', '>=': '$gte', '<': '$lt', '<=': '$lte', ':': '$contains' } as const;
  return { [path]: { [names[operator]]: operator === ':' ? String(operand) : operand } };
}

/**
 * Filtra datos o filas sin dibujar nada. Lo sencillo va con un texto:
 *
 *     <paper-input id="buscar" label="Buscar"></paper-input>
 *     <iron-filter for="lista" query-from="buscar"></iron-filter>
 *     <paper-listbox id="lista">…</paper-listbox>
 *
 * Sin datos propios, filtra los hijos de `for` y oculta con `hidden` los que
 * no cumplen (la lista ya los salta con las flechas). Con datos (`items`, o
 * `from` con el `id` de un `iron-ajax` u otra pieza), pone el resultado en
 * la propiedad `items` de `for` (un `iron-list`, por ejemplo) y en
 * `filtered`. Con `from` hacia otro `iron-filter` se encadenan.
 *
 * Una condición de `where-from` se escribe `ruta operador id`, con `=`, `!=`,
 * `>`, `>=`, `<`, `<=` o `:` (contiene). Un control vacío (sin texto, sin
 * elección, casilla sin marcar) no filtra. Una fecha `AAAA-MM-DD`
 * (`paper-date-picker`) cuenta el día entero y un intervalo
 * (`paper-date-picker-range`), de un día al otro; una elección múltiple vale si
 * coincide con cualquiera. De una lista se toma `selected`. Se cumple junto con
 * `where` y `query`.
 *
 * Escape en el control de `query-from` borra la búsqueda; si ya está vacía,
 * Escape sigue su camino (cierra un diálogo, por ejemplo).
 *
 * Lleva el atributo `empty` cuando nada cumple; con `:has()` la página puede
 * enseñar «sin resultados» sin script.
 *
 * Eventos: `filtered-changed` (cambia lo que cumple; `detail.value`),
 * `count-changed` (cambia cuántos cumplen; `detail.value`) y
 * `iron-filter-error` (no se entiende `query` o una condición, y la lista se
 * queda como estaba; `detail.error`).
 *
 * El motor (`filterItems`, `compileFilter`, `parseSearch`) está en
 * `iron-filter-query`, sin dependencias, y se puede usar sin el elemento.
 */
export class IronFilter extends LitElement {
  static override styles = css`
    :host {
      display: none !important;
    }
  `;

  static override properties: PropertyDeclarations = {
    items: { attribute: false },
    query: { type: String },
    fields: { type: String },
    where: { converter: { fromAttribute: (value: string | null) => value } },
    filter: { attribute: false },
    operators: { attribute: false },
    caseSensitive: { type: Boolean, attribute: 'case-sensitive' },
    diacriticSensitive: { type: Boolean, attribute: 'diacritic-sensitive' },
    sort: { type: String },
    limit: { type: Number },
    debounce: { type: Number },
    for: { type: String },
    from: { type: String },
    fromProperty: { type: String, attribute: 'from-property' },
    toProperty: { type: String, attribute: 'to-property' },
    queryFrom: { type: String, attribute: 'query-from' },
    whereFrom: { type: String, attribute: 'where-from' },
    noEscape: { type: Boolean, attribute: 'no-escape' },
  };

  /** Añade un operador a todos los filtros. */
  static defineOperator(name: string, operator: FilterOperator): void {
    defineOperator(name, operator);
  }

  /** Los datos, si no salen de `from`. */
  declare items: readonly unknown[] | null | undefined;
  /** La búsqueda, como se escribe: `ana -pérez edad>=18 ciudad:lima`. */
  declare query: string | null | undefined;
  /** Dónde se busca el texto: `nombre, dirección.ciudad`. Si no se dice, en todo el dato o en el texto de la fila. */
  declare fields: string | null | undefined;
  /** Una condición en JSON: `{"edad": {"$gte": 18}}`. Se cumple junto con `query`. */
  declare where: FilterQuery | null | undefined;
  /** Una función propia, que también se tiene que cumplir. */
  declare filter: ((item: unknown) => boolean) | null | undefined;
  /** Operadores propios, solo para este filtro. */
  declare operators: Readonly<Record<string, FilterOperator>> | null | undefined;
  /** El texto distingue mayúsculas. */
  declare caseSensitive: boolean;
  /** El texto distingue tildes. */
  declare diacriticSensitive: boolean;
  /** El orden del resultado, como en `iron-sort`. Solo con datos. */
  declare sort: string | null | undefined;
  /** Cuántos salen como mucho. Solo con datos. */
  declare limit: number | null | undefined;
  /** Cuántos milisegundos espera a que se deje de escribir. */
  declare debounce: number;
  /** El `id` de la lista: filtra sus filas o recibe los datos. Puede llegar después. */
  declare for: string | null | undefined;
  /** El `id` de dónde salen los datos: un `iron-ajax`, otro `iron-filter`… */
  declare from: string | null | undefined;
  /** Qué propiedad de `from` lleva los datos, si no es la suya de siempre. */
  declare fromProperty: string | null | undefined;
  /** Qué propiedad de `for` recibe el resultado, si no es `items`. */
  declare toProperty: string | null | undefined;
  /** El `id` del campo donde se escribe la búsqueda. */
  declare queryFrom: string | null | undefined;
  /** Condiciones con el valor de otros controles: `vence>=desde, estado=estados`. */
  declare whereFrom: string | null | undefined;
  /** Escape no borra la búsqueda. */
  declare noEscape: boolean;

  private _filtered: unknown[] = [];
  private _error: unknown = null;
  private _timer: ReturnType<typeof setTimeout> | undefined;
  private _pending = false;
  private _target: Linked | null = null;
  /** Filas que ocultó este filtro: solo esas vuelve a enseñar. */
  private readonly _hidden = new Set<Element>();
  private readonly _rows = new MutationObserver(() => this._schedule(0));
  /** Lo que nombran `for` y los demás puede llegar después, o cambiarse. */
  private readonly _named = new IdWatch(this, () => {
    this._connectLinks();
    this._schedule(0);
  });
  private readonly _source = new ElementLink(this, () => this._schedule(0));
  private readonly _queryLink = new ElementLink(this, (value) => {
    this._watchEscape(this._queryLink.element);
    this.query = value === null || value === undefined ? '' : String(value);
  });
  private _escapeOn: HTMLElement | null = null;
  /** Un enlace por cada condición de `where-from`. */
  private _whereLinks: Array<{ clause: WhereFromClause; link: ElementLink }> = [];

  constructor() {
    super();
    this.caseSensitive = false;
    this.diacriticSensitive = false;
    this.debounce = 0;
    this.noEscape = false;
  }

  /** Lo que cumple el filtro. En filas, las que quedan a la vista. */
  get filtered(): unknown[] {
    return this._filtered;
  }

  /** Cuántos cumplen el filtro. */
  get count(): number {
    return this._filtered.length;
  }

  /** Por qué no se entendió la última búsqueda, o `null`. */
  get error(): unknown {
    return this._error;
  }

  /** Vuelve a filtrar ahora (por ejemplo, tras cambiar los datos por dentro). */
  refilter(): void {
    clearTimeout(this._timer);
    this._timer = undefined;
    this._apply();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._connectLinks();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    clearTimeout(this._timer);
    this._named.stop();
    this._source.disconnect();
    this._queryLink.disconnect();
    this._disconnectWhere();
    this._watchEscape(null);
    this._rows.disconnect();
    this._showAll();
    this._target = null;
  }

  protected override updated(changed: PropertyValues<this>): void {
    if ((['for', 'from', 'fromProperty', 'queryFrom', 'whereFrom'] as const).some((key) => changed.has(key))) this._connectLinks();
    const onlyQuery = [...changed.keys()].every((key) => key === 'query');
    this._schedule(onlyQuery && this.hasUpdated ? this.debounce : 0);
  }

  private _connectLinks(): void {
    if (!this.isConnected) return;
    this._source.connect(this.from, this.fromProperty, dataProperty);
    if (this._queryLink.connect(this.queryFrom, 'value')) {
      const value = this._queryLink.value;
      if (value !== undefined && value !== null && value !== '') this.query = String(value);
    }
    this._watchEscape(this._queryLink.element);
    this._connectWhere();
    const target = (this._named.watch([this.for])[0] ?? null) as Linked | null;
    if (target !== this._target) {
      this._showAll();
      this._rows.disconnect();
      this._target = target;
    }
    if (target && !target.matches(':defined')) {
      void customElements.whenDefined(target.localName).then(() => this._schedule(0));
    }
  }

  private _connectWhere(): void {
    this._disconnectWhere();
    for (const clause of parseWhereFrom(this.whereFrom)) {
      const link = new ElementLink(this, () => this._schedule(0));
      link.connect(clause.id, null, guessProperty);
      this._whereLinks.push({ clause, link });
    }
  }

  private _disconnectWhere(): void {
    for (const { link } of this._whereLinks) link.disconnect();
    this._whereLinks = [];
  }

  /** Las condiciones de `where-from` con los valores de ahora; `null` si ninguna pide nada. */
  private _whereFromQuery(): FilterQuery | null {
    const conditions = this._whereLinks
      .map(({ clause, link }) => whereFromCondition(clause, link.value))
      .filter((one): one is Record<string, unknown> => one !== null);
    if (!conditions.length) return null;
    return conditions.length === 1 ? conditions[0]! : { $and: conditions };
  }

  private _watchEscape(element: HTMLElement | null): void {
    if (element === this._escapeOn) return;
    this._escapeOn?.removeEventListener('keydown', this._onEscape);
    this._escapeOn = element;
    element?.addEventListener('keydown', this._onEscape);
  }

  /** Escape borra la búsqueda del control; con ella vacía no hace nada. */
  private readonly _onEscape = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || this.noEscape || event.defaultPrevented) return;
    const value = this._queryLink.value;
    if (value === undefined || value === null || value === '') return;
    event.preventDefault();
    event.stopPropagation();
    this._queryLink.value = '';
    this.query = '';
    this._escapeOn?.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  };

  private _schedule(delay: number): void {
    if (delay > 0) {
      clearTimeout(this._timer);
      this._timer = setTimeout(() => this.refilter(), delay);
      return;
    }
    // Varios cambios seguidos se filtran una sola vez.
    if (this._pending) return;
    this._pending = true;
    queueMicrotask(() => {
      this._pending = false;
      this.refilter();
    });
  }

  /** Los datos: `items`, lo que da `from` o, si no hay, las filas de `for`. */
  private _data(): { rows: boolean; list: unknown[] } {
    if (this.items) return { rows: false, list: Array.from(this.items) };
    if (this.from) {
      const value = this._source.value;
      return { rows: false, list: Array.isArray(value) ? value : value === null || value === undefined ? [] : [value] };
    }
    return { rows: true, list: this._target ? Array.from(this._target.children) : [] };
  }

  private _options(rows: boolean): FilterOptions {
    const fields = splitList(this.fields);
    return {
      fields: fields.length ? fields : rows ? ['text'] : undefined,
      caseSensitive: this.caseSensitive,
      diacriticSensitive: this.diacriticSensitive,
      operators: this.operators ?? undefined,
      get: defaultFilterGet,
    };
  }

  private _apply(): void {
    if (!this.isConnected) return;
    if (!this._target && this.for) this._connectLinks();
    const { rows, list } = this._data();
    const options = this._options(rows);
    let result: unknown[];
    try {
      const byQuery = compileFilter(this.query?.trim() || null, options);
      const byWhere = compileFilter(this._where(), options);
      const byControls = compileFilter(this._whereFromQuery(), options);
      const extra = this.filter;
      result = list.filter(
        (item) => (!rows || this._isRow(item as Element)) && byQuery(item) && byWhere(item) && byControls(item) && (!extra || extra(item)),
      );
      this._error = null;
    } catch (error) {
      // Una consulta a medio escribir no vacía la lista: se queda como estaba.
      this._error = error;
      this.dispatchEvent(new CustomEvent('iron-filter-error', { detail: { error }, bubbles: true, composed: true }));
      return;
    }
    if (rows) this._applyRows(list as Element[], new Set(result as Element[]));
    else {
      if (this.sort) result = sortItems(result, this.sort);
      if (typeof this.limit === 'number' && this.limit >= 0) result = result.slice(0, this.limit);
      if (this._target) this._target[this.toProperty || 'items'] = result;
    }
    this._set(result);
  }

  private _where(): FilterQuery | null {
    const where = this.where;
    if (typeof where !== 'string') return where ?? null;
    // En el atributo va JSON; un texto que no lo es se toma como búsqueda escrita.
    const text = where.trim();
    return text.startsWith('{') || text.startsWith('[') ? (JSON.parse(text) as FilterQuery) : text;
  }

  /** Lo que no es una fila: plantillas, estilos, piezas sin dibujo (este filtro incluido) y ventanas. */
  private _ignored(element: Element): boolean {
    return (
      element instanceof HTMLTemplateElement ||
      element instanceof HTMLStyleElement ||
      element instanceof HTMLScriptElement ||
      element.hasAttribute('slot') ||
      isAside(element)
    );
  }

  /** Una fila que este filtro decide: ni ignorada ni oculta por otro. */
  private _isRow(element: Element): boolean {
    return !this._ignored(element) && !isSeparator(element) && (!element.hasAttribute('hidden') || this._hidden.has(element));
  }

  private _applyRows(list: Element[], keep: Set<Element>): void {
    this._rows.disconnect();
    const lines: Element[] = [];
    for (const row of list) {
      if (this._ignored(row)) continue;
      if (isSeparator(row)) {
        lines.push(row);
        continue;
      }
      if (keep.has(row)) {
        if (this._hidden.delete(row)) row.removeAttribute('hidden');
      } else if (!row.hasAttribute('hidden')) {
        row.setAttribute('hidden', '');
        this._hidden.add(row);
      }
    }
    this._applyLines(list, lines);
    for (const row of [...this._hidden]) if (!row.isConnected || row.parentElement !== this._target) this._hidden.delete(row);
    // Filas nuevas o con otro texto: se vuelve a filtrar.
    if (this._target) this._rows.observe(this._target, { childList: true, subtree: true, characterData: true });
  }

  /**
   * Mientras filtra, un divisor se ve solo entre dos filas que se ven, y de
   * varios seguidos solo el primero: no quedan líneas sueltas ni dobles.
   */
  private _applyLines(list: Element[], lines: Element[]): void {
    if (!lines.length) return;
    const shown = (row: Element) => !this._ignored(row) && !isSeparator(row) && !row.hasAttribute('hidden');
    let before = false;
    let pending: Element | null = null;
    const keep = new Set<Element>();
    // Sin filas ocultas por el filtro, las líneas quedan como las puso la página.
    const filtering = list.some((row) => !isSeparator(row) && this._hidden.has(row));
    for (const row of list) {
      if (!filtering) {
        if (isSeparator(row)) keep.add(row);
      } else if (isSeparator(row)) {
        if (before && !pending) pending = row;
      } else if (shown(row)) {
        if (pending) keep.add(pending);
        pending = null;
        before = true;
      }
    }
    for (const line of lines) {
      if (keep.has(line)) {
        if (this._hidden.delete(line)) line.removeAttribute('hidden');
      } else if (!line.hasAttribute('hidden')) {
        line.setAttribute('hidden', '');
        this._hidden.add(line);
      }
    }
  }

  private _showAll(): void {
    this._rows.disconnect();
    for (const row of this._hidden) row.removeAttribute('hidden');
    this._hidden.clear();
  }

  private _set(result: unknown[]): void {
    const previous = this._filtered;
    const same = previous.length === result.length && previous.every((one, i) => one === result[i]);
    this._filtered = result;
    this.toggleAttribute('empty', result.length === 0);
    if (same) return;
    notify(this, 'filtered-changed', result);
    if (previous.length !== result.length) notify(this, 'count-changed', result.length);
  }
}

customElements.define('iron-filter', IronFilter);

declare global {
  interface HTMLElementTagNameMap {
    'iron-filter': IronFilter;
  }
}
