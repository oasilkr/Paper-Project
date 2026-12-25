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
 * Un campo de fecha con su calendario. La fecha se escribe, en el orden del
 * idioma, con el mes en letra o solo con cifras (`15061990`), o se elige.
 *
 *     <paper-date-picker label="Fecha" value="2026-05-14"></paper-date-picker>
 *
 * El calendario se abre y se cierra como un menú, y pulsar su icono hace sobre
 * todo el campo la onda de `paper-dropdown-menu`.
 *
 * En un `<form>` envía `value` con `name` y participa en la validación.
 *
 * Teclado: Alt+Abajo abre, Escape cierra.
 *
 * Eventos: `input` y `change` (quien lo usa cambió la fecha: al elegir o al
 * salir del campo), `value-changed` (cambió `value`, también por código;
 * `detail.value`, no burbujea) y `opened-changed` (se abrió o se cerró el
 * calendario; `detail.value`, no burbujea).
 *
 * Variables: las de `paper-input` y `paper-calendar`,
 * `--paper-date-picker-icon-color` (el color del botón) y
 * `--paper-date-picker-background` (el fondo de lo que se abre). Partes: `field`
 * (el `paper-input` entero).
 *
 * @slot prefix - Antes del campo.
 * @slot suffix - Después del campo, antes del botón.
 */
export class PaperDatePicker extends PaperDatePickerBase {
  static override styles = paperDatePickerStyles;

  static override properties = {
    value: { type: String, noAccessor: true },
  };

  /** La fecha, como `AAAA-MM-DD`; vacío si no hay. */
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
