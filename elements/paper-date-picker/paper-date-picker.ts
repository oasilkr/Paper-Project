/**
 * `paper-date-picker` sobre Lit: un campo de fecha con su calendario.
 *
 * No está en los originales de Polymer. El funcionamiento sigue al selector de
 * fecha de Angular Material (MIT); «Borrar» y «Hoy», al calendario del
 * navegador. El aspecto es el de Paper.
 */
import { cleanIso, fromIso, parseDate, toIso } from './date-utils.js';
import { PaperDatePickerBase, type DatePair } from './paper-date-picker-base.js';
import { paperDatePickerStyles } from './paper-date-picker-styles.js';

/**
 * Un `paper-input` con un botón que despliega `paper-calendar`. Se puede
 * escribir la fecha, en el orden del idioma, con el mes en letra o solo con
 * cifras (`15061990`), o elegirla; al elegir se cierra (`keep-open` lo evita).
 *
 * `value` es `AAAA-MM-DD`, vacío sin fecha. `format` (`numeric`, `medium`,
 * `long`, `full`) y `locale` dicen cómo se escribe.
 *
 * El calendario se abre y se cierra como un menú (`animation` pone otro efecto y
 * `no-animations` lo quita), y pulsar su icono hace sobre todo el campo la onda
 * de `paper-dropdown-menu` (`noink` la quita). `modal` abre el calendario en un
 * diálogo; `confirm` pide «Aceptar»; `no-typing` deja solo el calendario y
 * `no-calendar`, solo escribir. Además:
 * `min`, `max`, `disabled-weekdays`, `disabled-dates`, `marked`, `start-at`,
 * `start-view`, `first-day-of-week`, `show-adjacent`, `no-today`, `no-clear`,
 * `icon`, `toggle-position="before"`, `horizontal-align`, `vertical-align`,
 * `no-animations`, y de `paper-input` `label`, `placeholder`, `error-message`,
 * `auto-validate`, `no-label-float`, `always-float-label`, `required`,
 * `readonly`, `disabled`. Propiedades `dateFilter`, `dayParts`, `labels` y
 * `validator`.
 *
 * En un `<form>` envía `value` con `name` y participa en la validación:
 * `problem` dice qué falla (`badInput`, `valueMissing`, `rangeUnderflow`,
 * `rangeOverflow`, `unavailable`).
 *
 * Teclado: Alt+Abajo abre, Escape cierra.
 *
 * Eventos: `input` y `change` cuando cambia quien lo usa; `value-changed`,
 * `opened-changed` e `invalid-changed` (`detail.value`, no burbujean).
 *
 * Partes: `field`. Variables: las de `paper-input` y `paper-calendar`,
 * `--paper-date-picker-icon-color` y `--paper-date-picker-background`.
 *
 * @slot prefix - Contenido antes del campo.
 * @slot suffix - Contenido después del campo, antes del botón.
 */
export class PaperDatePicker extends PaperDatePickerBase {
  static override styles = paperDatePickerStyles;

  static override properties = {
    value: { type: String, noAccessor: true },
  };

  override get value(): string {
    return this._start;
  }

  override set value(value: string | null | undefined) {
    this._external(cleanIso(value), '');
  }

  /** La fecha como `Date` local, o `null`. */
  get valueAsDate(): Date | null {
    const date = fromIso(this._start);
    return date ? new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) : null;
  }

  set valueAsDate(date: Date | null) {
    const own = date && !Number.isNaN(date.getTime());
    this.value = own ? toIso(new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))) : '';
  }

  protected override get _isRange(): boolean {
    return false;
  }

  protected override _read(text: string): DatePair | null {
    const date = parseDate(text, this._locale);
    return date ? [toIso(date), ''] : null;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-date-picker': PaperDatePicker;
  }
}

if (!customElements.get('paper-date-picker')) customElements.define('paper-date-picker', PaperDatePicker);
