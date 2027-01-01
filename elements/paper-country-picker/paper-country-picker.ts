/**
 * `paper-country-picker` sobre Lit: un campo para elegir un país, escribiendo
 * en él.
 *
 * Propio de Paper: Polymer no tiene selector de país. Es una variante de
 * `paper-autocomplete`, y todo el trabajo de abrir, moverse, elegir y contar en
 * un formulario es el suyo; aquí van los países, sus filas y lo que se ve en el
 * campo.
 */
import { css, html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { helperSlot, helperSlotStyles } from '../iron-behaviors/helper-slot.js';
import { resolveLocale } from '../iron-behaviors/locale.js';
import { readPath } from '../iron-filter-query/iron-filter-query.js';
import '../iron-icon/iron-icon.js';
import type { AnimationConfig } from '../neon-animation/neon-animation-behavior.js';
import { optionValue, PaperAutocomplete, type AutocompleteLabels } from '../paper-autocomplete/paper-autocomplete.js';
import { paperFieldRipple, paperFieldRippleStyles, pressFieldRipple } from '../paper-behaviors/paper-field-ripple.js';
import '../paper-dropdown-menu/paper-dropdown-menu-icons.js';
import '../paper-item/paper-item.js';
import { paperMenuOpenAnimation } from '../paper-menu-button/paper-menu-button-animations.js';
import type { PaperRipple } from '../paper-ripple/paper-ripple.js';
import './paper-country-picker-icons.js';
import { groupCountries, hasFlag, matchCountry, readCountries, type Country, type CountryGroup, type CountrySource } from './countries.js';

export interface CountryPickerLabels extends AutocompleteLabels {
  empty: string;
  america: string;
  europe: string;
  asia: string;
  africa: string;
  oceania: string;
  other: string;
}

const LABELS: Record<string, CountryPickerLabels> = {
  es: {
    choose: 'Países',
    empty: 'No hay países que coincidan con "{text}".',
    valueMissing: 'Elige un país',
    america: 'América',
    europe: 'Europa',
    asia: 'Asia',
    africa: 'África',
    oceania: 'Oceanía',
    other: 'Otros',
  },
  en: {
    choose: 'Countries',
    empty: 'No countries match "{text}".',
    valueMissing: 'Choose a country',
    america: 'Americas',
    europe: 'Europe',
    asia: 'Asia',
    africa: 'Africa',
    oceania: 'Oceania',
    other: 'Other',
  },
};

/** Lo que cuenta el campo de lo que se escribe: es la búsqueda, y no sale del selector. */
const TYPING_EVENTS = ['input', 'compositionstart', 'compositionupdate', 'compositionend'];

/** Teclas que cambian el texto, además de las que ponen una letra: borrar, una tilde suelta y las de un teclado en pantalla. */
const EDITING_KEYS = new Set(['Backspace', 'Delete', 'Dead', 'Process', 'Unidentified']);

/** Lo que se ha metido en `before` para que quede `after`, esté donde esté. */
function inserted(before: string, after: string): string {
  const shorter = Math.min(before.length, after.length);
  let start = 0;
  while (start < shorter && before[start] === after[start]) start++;
  let end = 0;
  while (end < shorter - start && before.at(-1 - end) === after.at(-1 - end)) end++;
  return after.slice(start, after.length - end);
}

/**
 * `<paper-country-picker label="País" value="CR"></paper-country-picker>`
 *
 * `value` es el código ISO de dos letras del país, vacío sin elegir. El campo
 * lo muestra con su bandera y su prefijo telefónico: `CR +506`. `country` da los
 * datos del elegido: `isoCode`, `name`, `dialCode` y `continent`.
 *
 * Es un `paper-autocomplete` que ya trae los países. Se escribe en el propio
 * campo, y de él sale la lista, por continentes, América primero. Se busca por
 * nombre (sin importar tildes ni mayúsculas), por código (`cr`) o por prefijo
 * (`506`, `+506`). Al abrirlo, el campo queda vacío para buscar, con el país de
 * antes en gris: no hay que borrarlo, `value` no cambia hasta elegir otro, y si
 * se sale sin elegir vuelve el que había.
 *
 * Son 245 países. Los nombres los pone el navegador, en el idioma de la página.
 * Las banderas son cuadradas y se cargan aparte: cuando hay un país puesto o se
 * abre la lista.
 *
 * - `countries`: qué países se ofrecen. En el atributo, sus códigos
 *   (`"CR, NI, PA"`). La propiedad admite también una lista, de códigos o de
 *   datos con la forma de `country`: solo `isoCode` es obligatorio, y lo que
 *   falte lo pone el elemento. Vacía, todos.
 * - Un `iron-ajax` hijo (o el de `from="id"`) los trae de un servidor, sin
 *   script. `items-path` dice dónde está la lista en la respuesta; `item-value`
 *   e `item-label`, dónde están el código y el nombre en cada dato, si no se
 *   llaman como en `country`.
 * - `locale`: idioma de los nombres y de los textos; por defecto, el de la
 *   página. La propiedad `labels` cambia los textos, uno a uno.
 * - `noink`: sin la onda al pulsarlo.
 * - De `paper-autocomplete`: `label`, `placeholder`, `error-message`,
 *   `required`, `readonly`, `disabled`, `name`, `auto-validate` (lo comprueba al
 *   salir), `outlined`, `no-label-float`, `always-float-label`,
 *   `no-animations`, `min-length`, `no-escape`, y lo que se ponga con
 *   `slot="prefix"`, `suffix`, `empty` o `loading`.
 *
 * Teclado: se abre al escribir, con las flechas o con Espacio; entrar con Tab
 * no lo abre. Abierto, las flechas mueven la marca (dan la vuelta), Intro elige,
 * y Escape o Tab cierran sin elegir. Escape con la lista cerrada no borra el
 * país: es de quien contenga el campo.
 *
 * Eventos: `input` y `change` cuando elige quien lo usa, no al escribir; y, como
 * en `paper-autocomplete`, `autocomplete-select`, `value-changed` y
 * `opened-changed`.
 *
 * Variables: las de `paper-autocomplete`, y `--paper-country-picker-width`
 * (ancho de la lista, 340 px; nunca es más estrecha que el campo).
 */
export class PaperCountryPicker extends PaperAutocomplete {
  static override properties: PropertyDeclarations = {
    countries: { type: String },
    noink: { type: Boolean },
    _used: { state: true },
  };

  static override styles = css`
    ${PaperAutocomplete.styles}
    ${paperFieldRippleStyles}
    ${helperSlotStyles}

    .field::part(input) {
      text-overflow: ellipsis;
    }

    /* La flecha de paper-dropdown-menu. */
    .arrow {
      color: var(--disabled-text-color, light-dark(#9b9b9b, #8a8a8a));
    }

    :host(:not([readonly], :disabled)) .arrow {
      cursor: pointer;
    }

    /* El borde va por dentro: sin él, el blanco de Japón se pierde en el fondo. */
    .flag {
      --iron-icon-width: 20px;
      --iron-icon-height: 20px;
      outline: 1px solid var(--divider-color, light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.16)));
      outline-offset: -1px;
    }

    .field > .flag {
      margin-inline-end: 8px;
      vertical-align: -4px;
    }

    /* Al escribir se va, como la ayuda, pero guarda el sitio: el texto no salta. */
    .flag[data-away] {
      visibility: hidden;
    }

    .popup {
      --_paper-country-picker-muted: color-mix(in srgb, currentcolor 72%, transparent);
      position: relative;
      isolation: isolate;
      width: min(var(--paper-country-picker-width, 340px), calc(100vw - 32px));
      color: var(--primary-text-color, light-dark(#212121, #fff));
    }

    .popup paper-listbox {
      padding: 0;
    }

    /* El continente queda arriba mientras se recorren sus países. */
    .continent {
      position: sticky;
      top: 0;
      z-index: 1;
      padding: 10px 16px 6px;
      border-bottom: 1px solid var(--divider-color, light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.16)));
      background: var(--paper-autocomplete-background, var(--primary-background-color, light-dark(#fff, #303030)));
      color: var(--primary-color, light-dark(#3f51b5, #9fa8da));
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.5px;
      text-transform: uppercase;
    }

    paper-item {
      --paper-item-min-height: 40px;
      gap: 8px;
      font-size: 14px;
    }

    /* El nombre va escrito el primero, que es lo que hay que oír antes, y se ve el último. */
    :is(.row-flag, .iso, .dial) {
      order: -1;
    }

    .row-flag {
      display: flex;
      flex: none;
      width: 20px;
    }

    .iso,
    .dial {
      color: var(--secondary-text-color, var(--_paper-country-picker-muted));
      font-variant-numeric: tabular-nums;
    }

    /* Sobre el fondo de la marca, el gris del tema puede quedar flojo. */
    paper-item[data-active] :is(.iso, .dial) {
      color: var(--_paper-country-picker-muted);
    }

    .iso {
      width: 22px;
    }

    .dial {
      min-width: 40px;
    }

    .name {
      flex: 1;
      min-width: 0;
    }

    paper-item iron-icon {
      --iron-icon-width: 18px;
      --iron-icon-height: 18px;
      flex: none;
      color: var(--primary-color, light-dark(#3f51b5, #9fa8da));
    }

    .empty {
      padding: 16px;
      color: var(--secondary-text-color, var(--_paper-country-picker-muted));
      font-size: 14px;
    }

    @media (forced-colors: active) {
      paper-item[data-active] {
        outline: 2px solid Highlight;
        outline-offset: -2px;
      }
    }
  `;

  declare countries: CountrySource | null | undefined;
  /** Sin la onda al pulsar el campo. */
  declare noink: boolean;
  declare labels: Partial<CountryPickerLabels> | undefined;
  /** Hasta que se abre no se crea ninguna fila. */
  declare private _used: boolean;

  /** Crece solo a lo alto: a media anchura se partirían los nombres. */
  protected override readonly _openAnimation: AnimationConfig[] = paperMenuOpenAnimation().filter(({ name }) => name !== 'paper-menu-grow-width-animation');

  /** Se está buscando: el campo enseña lo escrito, y el país elegido queda de ayuda. */
  private _searching = false;
  private _data: { source: unknown; locale: string; countries: Map<string, Country>; groups?: CountryGroup[] } | undefined;

  constructor() {
    super();
    this.autoActiveFirst = true;
    this.noink = false;
    this._used = false;
  }

  /* ------------------------------------------------------------- valor */

  override get value(): string {
    return super.value;
  }

  override set value(value: string | null | undefined) {
    super.value = String(value ?? '').trim().toUpperCase();
  }

  /** Los datos del país elegido, o `null`. Vale también uno que no esté en `countries`. */
  get country(): Country | null {
    return this._listed.countries.get(this.value) ?? readCountries(null, this._locale).get(this.value) ?? null;
  }

  /* ------------------------------------------------------------ órdenes */

  /** Abre la lista, con el campo vacío para buscar. */
  override open(): void {
    if (this._blocked || !this.isConnected) return;
    if (!this._used) {
      this._used = true;
      this.performUpdate();
    }
    this._startSearch();
    super.open();
    if (!this._opened && !this._focused) this._endSearch();
  }

  /** La cierra; si no se ha elegido otro, vuelve el país que había. */
  override close(): void {
    super.close();
    this._endSearch();
  }

  /* ------------------------------------------------------ ciclo de vida */

  protected override firstUpdated(): void {
    super.firstUpdated();
    const contain = (event: Event) => event.stopPropagation();
    for (const type of TYPING_EVENTS) this._field!.addEventListener(type, contain);
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    // Solo la primera vez trae algo; si falla, se vuelve a pedir en el siguiente cambio.
    if (this._used || this.value) void import('./paper-country-picker-flags.js').catch(() => {});
    if (this._used && ['_used', 'countries', 'locale'].some((name) => changed.has(name))) this._onRowsChange();
  }

  /** Filas nuevas: cuál es la del elegido y, si está abierto, cuáles se ven. */
  private _onRowsChange(): void {
    const list = this._list!;
    list.forceSynchronousItemUpdate();
    this._chosen = this.options.find((row) => optionValue(row) === this._value) ?? null;
    list.selected = this._chosen ? list.items.indexOf(this._chosen) : undefined;
    if (this._opened) this.open();
  }

  /* --------------------------------------------------------------- datos */

  private get _locale(): string {
    return resolveLocale(this.locale, this);
  }

  protected override get _texts(): CountryPickerLabels {
    return { ...(LABELS[this._locale.split('-')[0]!] ?? LABELS['es']!), ...this.labels };
  }

  /** Los países que se ofrecen, en el idioma de ahora. */
  private get _listed(): NonNullable<typeof this._data> {
    const locale = this._locale;
    const source = this.countries;
    if (this._data?.source === source && this._data?.locale === locale) return this._data!;
    return (this._data = { source, locale, countries: readCountries(source, locale) });
  }

  private get _groups(): CountryGroup[] {
    const listed = this._listed;
    return (listed.groups ??= groupCountries(listed.countries.values(), listed.locale));
  }

  protected override _useData(list: unknown): void {
    const { itemValue, itemLabel } = this;
    this.countries = !Array.isArray(list)
      ? null
      : list.map((one: Country | string | null) =>
          one === null || typeof one !== 'object'
            ? String(one ?? '')
            : { ...one, ...(itemValue && { isoCode: readPath(one, itemValue) as string }), ...(itemLabel && { name: readPath(one, itemLabel) as string }) },
        );
  }

  /* ------------------------------------------------------ lo del campo */

  /** El país elegido, como se escribe en el campo: `CR +506`. */
  private get _shown(): string {
    const country = this.country;
    if (!country) return this.value;
    const { isoCode, dialCode } = country;
    return dialCode ? `${isoCode} +${dialCode}` : isoCode;
  }

  protected override get _written(): string {
    return this._searching ? this._text : this._shown;
  }

  protected override get _hint(): string {
    return (this._searching && this._shown) || this.placeholder;
  }

  /** Lo que se esté buscando se queda, aunque `value` cambie. */
  protected override _textFor(): string {
    return this._text;
  }

  private _startSearch(text = ''): void {
    if (this._searching) return;
    this._searching = true;
    this._text = text;
    this._write();
    this.requestUpdate();
  }

  private _endSearch(): void {
    if (!this._searching) return;
    this._searching = false;
    this._text = '';
    this._write();
    this.requestUpdate();
  }

  protected override _takeText(text: string): void {
    // Cada búsqueda se ve desde arriba.
    if (this._popup) this._popup.scrollTop = 0;
    if (this._searching) {
      this._text = text;
      return;
    }
    // Pegado, dictado o borrado sobre el país que se veía: se busca solo lo nuevo.
    this._startSearch(inserted(this._shown, text));
  }

  protected override _erase(): void {
    this._endSearch();
  }

  /** Si se cierra sin el foco en el campo, no queda nadie que siga buscando. */
  protected override _setOpened(opened: boolean): void {
    super._setOpened(opened);
    if (!opened && !this._focused) this._endSearch();
  }

  protected override _userDone(): void {
    if (this._value !== this._committed) this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    super._userDone();
  }

  /* ----------------------------------------------------- lo de la lista */

  protected override get _emptyText(): string {
    return this._texts.empty.replace('{text}', () => this._text);
  }

  protected override get _rows(): HTMLElement[] {
    return [...(this._list?.querySelectorAll<HTMLElement>('.continent, paper-item') ?? [])];
  }

  private _match(row: HTMLElement, text: string): 0 | 1 | 2 {
    const country = this._listed.countries.get(optionValue(row));
    return country ? matchCountry(country, text) : 0;
  }

  protected override _matches(row: HTMLElement, query: string): boolean {
    return this._match(row, query) > 0;
  }

  /** Sin buscar nada, el elegido; buscando, el primero que empieza así. */
  protected override _startingRow(visible: HTMLElement[]): HTMLElement | null {
    const text = this._text.trim();
    const best = visible.find((row) => (text ? this._match(row, text) === 2 : row === this._chosen));
    return best ?? super._startingRow(visible);
  }

  /** Lo justo, sin que lo tape el continente; si estaba lejos, al medio de la lista. */
  protected override _reveal(row: HTMLElement): void {
    const popup = this._popup;
    if (!popup || !this._opened) return;
    const { offsetTop: top, offsetHeight: height } = row;
    const highest = top - (this._list!.querySelector<HTMLElement>('.continent:not([hidden])')?.offsetHeight ?? 0);
    // Con su alto final: mientras se abre, la lista es más baja.
    const lowest = top + height - Math.min(popup.scrollHeight, parseFloat(getComputedStyle(popup).maxHeight) || Infinity);
    const now = popup.scrollTop;
    const far = now > highest + height || now < lowest - height;
    popup.scrollTop = far ? (highest + lowest) / 2 : Math.max(lowest, Math.min(highest, now));
  }

  /* ------------------------------------------------------------- dibujo */

  override render() {
    return html`<div class="trigger" @pointerdown=${this._ink}>${paperFieldRipple(this.noink || this._blocked)}${super.render()}</div>${helperSlot}`;
  }

  private _renderFlag(isoCode: string, away = false) {
    if (!hasFlag(isoCode)) return nothing;
    return html`<iron-icon class="flag" slot="prefix" icon="paper-country-picker-flags:${isoCode.toLowerCase()}" aria-hidden="true" ?data-away=${away}></iron-icon>`;
  }

  /** La del país elegido. */
  protected override _renderPrefix() {
    return this._renderFlag(this.value, this._searching && this._text !== '');
  }

  protected override _renderSuffix() {
    return html`<iron-icon class="arrow" icon="paper-dropdown-menu:arrow-drop-down" slot="suffix" @mousedown=${this._onArrowDown}></iron-icon>`;
  }

  protected override _renderRows() {
    const texts = this._texts;
    return this._used ? repeat(this._groups, ({ continent }) => continent, (group) => this._renderGroup(group, texts)) : nothing;
  }

  private _renderGroup({ continent, countries }: CountryGroup, texts: CountryPickerLabels) {
    const title = continent ? ((texts as unknown as Record<string, string>)[continent] ?? continent) : texts.other;
    return html`
      <div class="continent" aria-hidden="true">${title}</div>
      ${repeat(
        countries,
        ({ isoCode }) => isoCode,
        ({ isoCode, name, dialCode }) => html`<paper-item value=${isoCode}>
          <span class="name">${name}</span>
          <span class="row-flag">${this._renderFlag(isoCode)}</span>
          <span class="iso">${isoCode}</span>
          <span class="dial">${dialCode && `+${dialCode}`}</span>
          ${isoCode === this.value ? html`<iron-icon icon="paper-country-picker:check"></iron-icon>` : nothing}
        </paper-item>`,
      )}
    `;
  }

  /* -------------------------------------------------------------- manejo */

  private get _arrow(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('.arrow') ?? null;
  }

  private get _ripple(): PaperRipple | null {
    return this.renderRoot?.querySelector<PaperRipple>('.trigger paper-ripple') ?? null;
  }

  /** La onda, al pulsar lo que abre la lista; abierta, solo la flecha, que la cierra. */
  private _ink(event: PointerEvent): void {
    const path = event.composedPath();
    const ripple = this._ripple;
    if (event.button !== 0 || this.noink || this._blocked || !ripple || !path.includes(this._field!)) return;
    if (!this._opened || path.includes(this._arrow!)) pressFieldRipple(ripple, event);
  }

  /** Pulsar la flecha no saca el foco del campo: lo pone. */
  private _onArrowDown(event: Event): void {
    event.preventDefault();
    this.focus();
  }

  /** Entrar en el campo no abre la lista: suele venir puesto, y se pasa de largo. */
  protected override _onFieldFocus(): void {}

  protected override _onFieldClick(event: Event): void {
    if (this._opened && event.composedPath().includes(this._arrow!)) {
      this.close();
      return;
    }
    if (!this._focused) this.focus();
    super._onFieldClick(event);
  }

  protected override _onKey(event: KeyboardEvent): void {
    const { key } = event;
    const closed = !this._opened;
    if (!this._searching && this._writes(event)) {
      // Lo que se escribe empieza una búsqueda; Espacio solo abre.
      if (key === ' ') event.preventDefault();
      this.open();
    }
    super._onKey(event);
    // Con el teclado no baja el puntero: la onda nace en el centro.
    if (closed && this._opened && !this.noink && (key === ' ' || key.startsWith('Arrow'))) this._ripple?.simulatedRipple();
  }

  /** Si esa tecla va a cambiar el texto del campo. */
  private _writes(event: KeyboardEvent): boolean {
    if (this._blocked || event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return false;
    return (event.composedPath()[0] as Element).localName === 'input' && (event.key.length === 1 || EDITING_KEYS.has(event.key));
  }
}

if (!customElements.get('paper-country-picker')) customElements.define('paper-country-picker', PaperCountryPicker);

declare global {
  interface HTMLElementTagNameMap {
    'paper-country-picker': PaperCountryPicker;
  }
}
