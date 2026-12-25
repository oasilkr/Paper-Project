/**
 * `iron-group` sobre Lit. Elemento propio de Paper: no hay original en
 * Polymer.
 */
import { LitElement, css, type PropertyDeclarations, type PropertyValues } from 'lit';
import { ElementLink, IdWatch, dataProperty, guessProperty, notify } from '../iron-behaviors/element-link.js';
import { compileAggregate, defineAggregator, type AggregateSpec, type Aggregator } from '../iron-aggregate/iron-aggregate.js';
import { compileGroup, flattenGroups, type Group, type GroupSpec } from '../iron-group-by/iron-group-by.js';

export { aggregate, aggregatorNames, compileAggregate, defineAggregator } from '../iron-aggregate/iron-aggregate.js';
export type { AggregateField, AggregateOptions, AggregateSpec, Aggregator } from '../iron-aggregate/iron-aggregate.js';
export { compileGroup, flattenGroups, groupItems, parseGroup } from '../iron-group-by/iron-group-by.js';
export type { DateInterval, Group, GroupKey, GroupOptions, GroupRow, GroupSpec } from '../iron-group-by/iron-group-by.js';

type Linked = HTMLElement & Record<string, unknown>;

/**
 * Agrupa datos y calcula estadísticas de cada grupo, sin dibujar nada.
 *
 *     <iron-ajax id="ventas" auto url="ventas.json"></iron-ajax>
 *     <iron-group from="ventas" by="región" aggregate="total: sum(importe)" sort="-total" for="lista"></iron-group>
 *     <iron-list id="lista">
 *       <template><paper-item>[[item.label]] · [[item.count]] · [[item.total]]</paper-item></template>
 *     </iron-list>
 *
 * Los datos llegan por `items` o por `from` (el `id` de un `iron-ajax`, un
 * `iron-filter`, un `iron-sort` u otro `iron-group`). Los grupos van a la
 * propiedad `items` de `for` y a `groups`. Cada grupo tiene `key`, `keys`,
 * `label`, `path`, `level`, `items`, `count`, sus cálculos y, con más
 * niveles, `groups`.
 *
 * `by`: las partes de la clave separadas por comas (clave compuesta) y los
 * niveles por `>`: `región, canal > alta:month`. Cada parte es
 * `ruta[:modificador…]`: `range=10` (y `origin=5`), `ranges=18|65`, un
 * intervalo de fecha (`year`, `quarter`, `month`, `week`, `day`, `hour`,
 * `weekday`, `monthOfYear`), `letter`, `each` (un grupo por cada valor de un
 * arreglo), `ci` (sin mayúsculas ni acentos) y `as=nombre`.
 *
 * `aggregate`: `n: count, total: sum(importe), media: avg(edad), p90:
 * percentile(edad, 90)`. Operaciones: `count`, `sum`, `avg`, `min`, `max`,
 * `range`, `first`, `last`, `median`, `percentile`, `mode`, `variance`,
 * `stddev`, `varianceSample`, `stddevSample`, `distinct`, `countDistinct`,
 * `list`, `join`, `any`, `every`. Los vacíos no cuentan.
 *
 * Con `flat="items"`, cada fila lleva `isGroup` o `isItem`, para la plantilla.
 *
 * Eventos: `groups-changed` (cambian los grupos; `detail.value`),
 * `totals-changed` (cambian los totales; `detail.value`) e `iron-group-error`
 * (no se entiende `by` o `aggregate`, y el resultado no cambia;
 * `detail.error`).
 *
 * Los motores están aparte, sin dependencias: `iron-group-by` (agrupar) e
 * `iron-aggregate` (estadísticas).
 */
export class IronGroup extends LitElement {
  static override styles = css`
    :host {
      display: none !important;
    }
  `;

  static override properties: PropertyDeclarations = {
    items: { attribute: false },
    by: { converter: { fromAttribute: (value: string | null) => value } },
    aggregate: { converter: { fromAttribute: (value: string | null) => value } },
    sort: { type: String },
    precision: { type: Number },
    nulls: { type: String },
    emptyLabel: { type: String, attribute: 'empty-label' },
    locale: { type: String },
    flat: { type: String },
    transform: { attribute: false },
    for: { type: String },
    from: { type: String },
    fromProperty: { type: String, attribute: 'from-property' },
    toProperty: { type: String, attribute: 'to-property' },
    byFrom: { type: String, attribute: 'by-from' },
  };

  /** Añade una operación de cálculo a todos. */
  static defineAggregator(name: string, aggregator: Aggregator): void {
    defineAggregator(name, aggregator);
  }

  /** Los datos, si no salen de `from`. */
  declare items: Iterable<unknown> | null | undefined;
  /** Por qué se agrupa: `ciudad`, `alta:month`, `región > canal`. */
  declare by: GroupSpec | null | undefined;
  /** Qué se calcula de cada grupo: `total: sum(importe), media: avg(edad)`. */
  declare aggregate: AggregateSpec | null | undefined;
  /** El orden de los grupos, como en `iron-sort`: `-count`, `key`. */
  declare sort: string | null | undefined;
  /** Con cuántos decimales salen los cálculos. */
  declare precision: number | null | undefined;
  /** Dónde va el grupo de lo que no tiene valor. Con `skip`, no sale. */
  declare nulls: 'first' | 'last' | 'skip' | null | undefined;
  /** Cómo se llama ese grupo. */
  declare emptyLabel: string | null | undefined;
  /** El idioma de los meses y los días. Si no se dice, el del navegador. */
  declare locale: string | null | undefined;
  /** Con varios niveles, los da en una sola lista. Con `items`, también los datos de cada grupo. */
  declare flat: string | null | undefined;
  /** Una función propia que cambia cada grupo. */
  declare transform: ((group: Group) => unknown) | null | undefined;
  /** El `id` de la lista que recibe los grupos. Puede llegar después. */
  declare for: string | null | undefined;
  /** El `id` de dónde salen los datos. */
  declare from: string | null | undefined;
  /** Qué propiedad de `from` los lleva, si no es la suya de siempre. */
  declare fromProperty: string | null | undefined;
  /** Qué propiedad de `for` los recibe, si no es `items`. */
  declare toProperty: string | null | undefined;
  /** El `id` de un control que elige `by`. */
  declare byFrom: string | null | undefined;

  private _groups: unknown[] = [];
  private _totals: Record<string, unknown> = { count: 0 };
  private _error: unknown = null;
  private _pending = false;
  private _target: Linked | null = null;
  /** Lo que nombran `for` y los demás puede llegar después, o cambiarse. */
  private readonly _named = new IdWatch(this, () => {
    this._connectLinks();
    this._schedule();
  });
  private readonly _source = new ElementLink(this, () => this._schedule());
  private readonly _byLink = new ElementLink(this, (value) => {
    this.by = value === null || value === undefined ? '' : (value as GroupSpec);
  });

  /** Los grupos o, con `flat`, las filas. */
  get groups(): unknown[] {
    return this._groups;
  }

  /** Los mismos cálculos sobre todos los datos, con `count`. */
  get totals(): Record<string, unknown> {
    return this._totals;
  }

  /** Por qué falló la última vez, o `null`. */
  get error(): unknown {
    return this._error;
  }

  /** Vuelve a agrupar ahora (por ejemplo, tras cambiar los datos por dentro). */
  regroup(): void {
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
    this._target = null;
  }

  protected override updated(changed: PropertyValues<this>): void {
    if ((['for', 'from', 'fromProperty', 'byFrom'] as const).some((key) => changed.has(key))) this._connectLinks();
    this._schedule();
  }

  private _connectLinks(): void {
    if (!this.isConnected) return;
    this._source.connect(this.from, this.fromProperty, dataProperty);
    if (this._byLink.connect(this.byFrom, null, guessProperty)) {
      const value = this._byLink.value;
      if (value !== undefined && value !== null && value !== '') this.by = value as GroupSpec;
    }
    this._target = (this._named.watch([this.for])[0] ?? null) as Linked | null;
    if (this._target && !this._target.matches(':defined')) void customElements.whenDefined(this._target.localName).then(() => this._schedule());
  }

  /** Varios cambios seguidos se agrupan una sola vez. */
  private _schedule(): void {
    if (this._pending) return;
    this._pending = true;
    queueMicrotask(() => {
      this._pending = false;
      this._apply();
    });
  }

  private _data(): unknown[] {
    if (this.items) return Array.from(this.items);
    if (!this.from) return [];
    const value = this._source.value;
    return Array.isArray(value) ? value : value === null || value === undefined ? [] : [value];
  }

  private _apply(): void {
    if (!this.isConnected) return;
    if (!this._target && this.for) this._connectLinks();
    const data = this._data();
    const spec = this.by;
    const empty = spec === null || spec === undefined || (typeof spec === 'string' && !spec.trim());
    let groups: unknown[];
    let totals: Record<string, unknown>;
    try {
      const options = {
        aggregate: this.aggregate || undefined,
        precision: this.precision ?? undefined,
        sort: this.sort || undefined,
        nulls: this.nulls === 'first' || this.nulls === 'skip' ? this.nulls : ('last' as const),
        emptyLabel: this.emptyLabel ?? undefined,
        locale: this.locale || undefined,
        transform: this.transform ?? undefined,
      };
      groups = empty ? [] : compileGroup(spec, options)(data);
      if (this.flat !== null && this.flat !== undefined && !empty) {
        groups = flattenGroups(groups as Group[], { items: this.flat === 'items' });
      }
      totals = { count: data.length, ...(this.aggregate ? compileAggregate(this.aggregate, { precision: options.precision })(data) : {}) };
      this._error = null;
    } catch (error) {
      this._error = error;
      this.dispatchEvent(new CustomEvent('iron-group-error', { detail: { error }, bubbles: true, composed: true }));
      return;
    }
    if (this._target) this._target[this.toProperty || 'items'] = groups;
    this._groups = groups;
    notify(this, 'groups-changed', groups);
    const same = (a: Record<string, unknown>, b: Record<string, unknown>) =>
      Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((key) => Object.is(a[key], b[key]));
    if (!same(totals, this._totals)) {
      this._totals = totals;
      notify(this, 'totals-changed', totals);
    }
  }
}

customElements.define('iron-group', IronGroup);

declare global {
  interface HTMLElementTagNameMap {
    'iron-group': IronGroup;
  }
}
