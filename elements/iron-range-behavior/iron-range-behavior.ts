/**
 * `IronRangeBehavior` como clase base sobre Lit.
 *
 * Comportamiento tomado de `@polymer/iron-range-behavior` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { LitElement, type PropertyDeclarations, type PropertyValues } from 'lit';

/** Evento de `value-changed`, `min-changed`, `max-changed`, `step-changed` y `ratio-changed`. */
export type IronRangeChangedEvent = CustomEvent<{ value: number }>;

/** `value` ajustado al escalón más cercano a partir de `min`; sin `step`, igual. */
export function calcStep(value: unknown, min: number, step: number): number {
  const number = parseFloat(String(value));
  if (!step) return number;
  const steps = Math.round((number - min) / step);
  // Con pasos pequeños se divide por el recíproco, para no arrastrar decimales.
  return step < 1 ? steps / (1 / step) + min : steps * step + min;
}

/** `value` ajustado al escalón y recortado entre `min` y `max`. */
export function clampValue(value: unknown, min: number, max: number, step: number): number {
  return Math.min(max, Math.max(min, calcStep(value, min, step)));
}

/**
 * Base de lo que tiene un valor entre un mínimo y un máximo.
 *
 * Atributos: `value`, `min`, `max` y `step`. De solo lectura: `ratio`.
 *
 * Los valores se ajustan al conectar el elemento, con todos sus atributos ya
 * leídos, y después en cada cambio. Algo que no sea un número deja el anterior.
 *
 * Eventos: `value-changed` (cambió `value`, ya ajustado), `min-changed` (cambió
 * `min`), `max-changed` (cambió `max`), `step-changed` (cambió `step`) y
 * `ratio-changed` (cambió `ratio`). Todos traen `detail.value`, son síncronos y
 * no burbujean.
 */
export abstract class IronRangeElement extends LitElement {
  static override properties: PropertyDeclarations = {
    value: { type: Number, noAccessor: true },
    min: { type: Number, noAccessor: true },
    max: { type: Number, noAccessor: true },
    step: { type: Number, noAccessor: true },
  };

  private _value = 0;
  private _min = 0;
  private _max = 100;
  private _step = 1;
  private _ratio = 0;
  private _lastValue = 0;
  /** Falso hasta conectarse: antes pueden faltar atributos por leer. */
  protected _rangeReady = false;

  /** El valor. Se ajusta al escalón y se recorta entre `min` y `max`. */
  get value(): number {
    return this._value;
  }

  set value(value: number) {
    this._assign('value', value);
  }

  /** El menor valor. */
  get min(): number {
    return this._min;
  }

  set min(value: number) {
    this._assign('min', value);
  }

  /** El mayor valor. */
  get max(): number {
    return this._max;
  }

  set max(value: number) {
    this._assign('max', value);
  }

  /** De cuánto en cuánto va `value`. Con 0, cualquiera vale. */
  get step(): number {
    return this._step;
  }

  set step(value: number) {
    this._assign('step', value);
  }

  /** Posición de `value` entre `min` y `max`, de 0 a 100. */
  get ratio(): number {
    return this._ratio;
  }

  /** `value` ajustado al escalón y recortado al intervalo. */
  protected _clampValue(value: unknown): number {
    return clampValue(value, this.min, this.max, this.step);
  }

  /** De 0 a 1; 0 si el intervalo está vacío. */
  protected _calcRatio(value: unknown): number {
    if (!(this.max > this.min)) return 0;
    return (this._clampValue(value) - this.min) / (this.max - this.min);
  }

  /** Se llama tras ajustar los valores. */
  protected _rangeChanged(): void {}

  override connectedCallback(): void {
    super.connectedCallback();
    this._rangeReady = true;
    this._updateRange(this._value);
  }

  protected override updated(_changed: PropertyValues): void {
    // El atributo muestra el valor ya ajustado.
    const value = String(this.value);
    if (this.getAttribute('value') !== value) this.setAttribute('value', value);
  }

  private _assign(name: 'value' | 'min' | 'max' | 'step', next: number): void {
    const key = `_${name}` as const;
    const old = this[key];
    if (Object.is(next, old)) return;
    const before = this._value;
    this[key] = next;
    if (name === 'min') this._notify('min-changed', next);
    else if (name === 'max') this._notify('max-changed', next);
    else if (name === 'step') this._notify('step-changed', next);
    this.requestUpdate(name, old);
    if (this._rangeReady) this._updateRange(before);
    else if (name === 'value') this._notify('value-changed', next);
  }

  /** Ajusta `value`, recalcula `ratio` y avisa de lo que cambió desde `before`. */
  private _updateRange(before: number): void {
    let value = this._clampValue(this._value);
    if (Number.isNaN(value)) value = this._clampValue(this._lastValue);
    this._value = this._lastValue = value;
    if (!Object.is(value, before)) {
      this.requestUpdate('value', before);
      this._notify('value-changed', value);
    }
    const ratio = this._calcRatio(value) * 100;
    if (ratio !== this._ratio) {
      const old = this._ratio;
      this._ratio = ratio;
      this.requestUpdate('ratio', old);
      this._notify('ratio-changed', ratio);
    }
    // El atributo puede haber quedado distinto aunque el valor no cambie.
    this.requestUpdate();
    this._rangeChanged();
  }

  private _notify(type: string, value: number): void {
    this.dispatchEvent(new CustomEvent(type, { detail: { value } }));
  }
}
