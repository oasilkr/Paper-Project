/**
 * `paper-swatch-picker` sobre Lit: un selector de color.
 *
 * El botón que lo despliega, los colores Material y la interfaz de
 * programación vienen de `@polymer/paper-swatch-picker` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 * El panel (pestañas, lista, color propio y paletas) es un rediseño.
 */
import { LitElement, html, nothing, type PropertyDeclarations, type PropertyValues, type TemplateResult } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { ref } from 'lit/directives/ref.js';
import { repeat } from 'lit/directives/repeat.js';
import { IronFormFieldMixin } from '../iron-behaviors/iron-form-field.js';
import { IronControlState } from '../iron-behaviors/iron-control-state.js';
import { helperSlot, helperSlotStyles } from '../iron-behaviors/helper-slot.js';
import '../iron-collapse/iron-collapse.js';
import '../iron-icon/iron-icon.js';
import '../iron-icons/editor-icons.js';
import '../iron-icons/iron-icons.js';
import { IronResizableMixin, type IronResizable } from '../iron-resizable-behavior/iron-resizable-behavior.js';
import { resolveLocale } from '../paper-date-picker/date-utils.js';
import '../paper-button/paper-button.js';
import '../paper-dropdown-menu/paper-dropdown-menu.js';
import '../paper-expansion-panel/paper-expansion-panel.js';
import '../paper-icon-button/paper-icon-button.js';
import '../paper-input/paper-input.js';
import type { PaperInput } from '../paper-input/paper-input.js';
import '../paper-item/paper-item.js';
import '../paper-listbox/paper-listbox.js';
import '../paper-menu-button/paper-menu-button.js';
import type { PaperMenuButton } from '../paper-menu-button/paper-menu-button.js';
import '../paper-slider/paper-slider.js';
import type { PaperSlider } from '../paper-slider/paper-slider.js';
import '../paper-tabs/paper-tab.js';
import '../paper-tabs/paper-tabs.js';
import type { HorizontalAlign, VerticalAlign } from '../iron-fit-behavior/iron-fit-behavior.js';
import { colorCodes, hsvToRgb, normalizeColor, parseColor, rgbToHsv, toHex, type Hsv, type Rgba } from './swatch-colors.js';
import {
  DEFAULT_PALETTE,
  PaletteStore,
  SAVED_GROUP,
  materialIn,
  type SwatchColor,
  type SwatchGroup,
  type SwatchPalette,
} from './swatch-palettes.js';
import { SWATCH_LABELS, type SwatchPickerLabels } from './swatch-labels.js';
import { paperSwatchPickerStyles } from './paper-swatch-picker-styles.js';

export type { SwatchPickerLabels } from './swatch-labels.js';
export type SwatchView = 'grid' | 'list' | 'custom';

const VIEWS: readonly SwatchView[] = ['grid', 'list', 'custom'];

/** Colores por fila en la cuadrícula y en la lista. */
const GRID_COLUMNS = 14;
const LIST_COLUMNS = 10;
/** Alto mínimo de la lista y paso del teclado en su tirador. */
const LIST_MIN = 96;
const LIST_STEP = 24;
const STATUS_MS = 2000;
/** Alto que los colores conservan al menos, con los valores desplegados. */
const COLORS_MIN = 96;
const CODES = ['rgb', 'cmyk', 'hsv', 'hsl'] as const;
/** Cómo se llama un color sin nombre. */

/* Lo que pasa entre las piezas del panel se queda en el panel. */
const PRIVATE_EVENTS = [
  'change',
  'input',
  'value-change',
  'immediate-value-change',
  'iron-select',
  'iron-deselect',
  'iron-activate',
  'iron-items-changed',
  'iron-overlay-opened',
  'iron-overlay-closed',
  'iron-overlay-canceled',
  'paper-dropdown-open',
  'paper-dropdown-close',
  'paper-expansion-panel-opening',
  'paper-expansion-panel-opened',
  'paper-expansion-panel-closed',
] as const;

type Cell = SwatchColor | null;

/**
 * Copia sin la API del portapapeles, donde falta (`http` fuera de este equipo)
 * o está denegada (marcos y navegadores integrados). No mueve el foco.
 */
function copyByCommand(doc: Document, text: string): boolean {
  let written = false;
  const write = (event: ClipboardEvent) => {
    event.clipboardData?.setData('text/plain', text);
    event.preventDefault();
    written = true;
  };
  doc.addEventListener('copy', write, true);
  try {
    return doc.execCommand('copy') && written;
  } finally {
    doc.removeEventListener('copy', write, true);
  }
}

const colorListConverter = {
  fromAttribute(value: string | null): string[] | undefined {
    if (value === null) return undefined;
    try {
      const parsed: unknown = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed.map(String);
    } catch {
      /* se admite también separado por espacios o `;` */
    }
    return value.split(/[;\s]+/).filter(Boolean);
  },
};

const chunks = <T>(items: readonly T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, index) => items.slice(index * size, (index + 1) * size));

/**
 * Un botón que despliega los colores; con `inline`, el panel fijo en la página.
 *
 * `color` es el elegido (`#rrggbb`, o `#rrggbbaa` con transparencia).
 * `heading` pone un título al panel, como en `paper-card`; de serie no tiene.
 * `palette-name` cambia el nombre de la paleta de serie («Colores»).
 * El panel tiene tres vistas: `grid` (cuadrícula), `list` (por nombres, con
 * grupos que se pliegan, barra de desplazamiento y un tirador para cambiar su
 * alto) y `custom` (rueda y canales). `views` dice cuáles hay y `view`, la que
 * se ve.
 *
 * Como en el original: `color-list` (matriz o JSON) y `column-count` (columnas
 * de esa lista: cada una, un color y sus tonos), `icon`, `noink`,
 * `horizontal-align`, `vertical-align`.
 *
 * Paletas propias (crear, duplicar, renombrar, eliminar, guardar y quitar
 * colores): se guardan en `localStorage` bajo `storage-key`
 * (`paper-swatch-picker`; vacío, no se guardan). `palette` es la elegida
 * (`default`, la de serie). `no-palette-editing` quita la gestión y
 * `no-palettes`, además, la elección. `no-alpha` quita la transparencia.
 *
 * Al pie, «Valores del color» despliega el color en HEX (con su botón para
 * copiarlo), RGB, CMYK, HSV y HSL. El panel no cambia de tamaño: los colores
 * ceden el sitio y se desplazan. `no-values` lo quita.
 *
 * Desplegado, elegir una muestra lo cierra (`keep-open` lo evita). En un
 * `<form>` envía el color con `name`. También `disabled`, `label` y
 * `open()`/`close()`.
 *
 * Los textos salen en el idioma de `locale` (si no, el `lang` del marcado), en
 * español o inglés; la propiedad `labels` cambia los que se quiera.
 *
 * Teclado: flechas, Inicio y Fin recorren los colores; Intro o Espacio eligen;
 * Supr quita uno de una paleta propia.
 *
 * Eventos: `color-picker-selected` (`detail.color`) y `change` cuando elige el
 * usuario; `color-changed`, `palette-changed` y `opened-changed`
 * (`detail.value`, no burbujean).
 *
 * Variables: `--paper-swatch-picker-color-size` (20px),
 * `--paper-swatch-picker-color-radius` (0), `--paper-swatch-picker-list-height`
 * (280px). Partes: `trigger`, `panel`, `swatch`, `list`, `values`.
 */
export class PaperSwatchPicker extends IronFormFieldMixin(IronResizableMixin(LitElement)) implements IronResizable {
  static readonly keepsOwnChoices: boolean = true;
  static readonly keepsOwnDrag: boolean = true;

  static override shadowRootOptions: ShadowRootInit = { ...LitElement.shadowRootOptions, delegatesFocus: true };

  static override styles = [helperSlotStyles, paperSwatchPickerStyles];

  static override properties: PropertyDeclarations = {
    color: { type: String, noAccessor: true },
    colorList: { attribute: 'color-list', converter: colorListConverter },
    columnCount: { type: Number, attribute: 'column-count' },
    horizontalAlign: { type: String, attribute: 'horizontal-align', reflect: true },
    verticalAlign: { type: String, attribute: 'vertical-align', reflect: true },
    icon: { type: String },
    noink: { type: Boolean },
    inline: { type: Boolean, reflect: true },
    keepOpen: { type: Boolean, attribute: 'keep-open' },
    views: { type: String },
    view: { type: String, reflect: true, noAccessor: true },
    noAlpha: { type: Boolean, attribute: 'no-alpha' },
    noPalettes: { type: Boolean, attribute: 'no-palettes' },
    noPaletteEditing: { type: Boolean, attribute: 'no-palette-editing' },
    noValues: { type: Boolean, attribute: 'no-values' },
    palette: { type: String, noAccessor: true },
    storageKey: { type: String, attribute: 'storage-key' },
    heading: { type: String },
    paletteName: { type: String, attribute: 'palette-name' },
    disabled: { type: Boolean, reflect: true },
    label: { type: String },
    locale: { type: String },
    labels: { attribute: false },
    name: { type: String, reflect: true },
    _editor: { state: true },
    _status: { state: true },
    _active: { state: true },
    _listHeight: { state: true },
  };

  declare colorList: string[] | undefined;
  declare columnCount: number;
  declare horizontalAlign: HorizontalAlign;
  declare verticalAlign: VerticalAlign;
  declare icon: string;
  declare noink: boolean;
  declare inline: boolean;
  declare keepOpen: boolean;
  declare views: string;
  declare noAlpha: boolean;
  declare noPalettes: boolean;
  declare noPaletteEditing: boolean;
  declare noValues: boolean;
  declare storageKey: string;
  /** Título del panel; sin él no hay. */
  declare heading: string | undefined;
  /** Nombre de la paleta de serie; sin él, «Colores». */
  declare paletteName: string | undefined;
  declare disabled: boolean;
  declare label: string | undefined;
  declare locale: string | undefined;
  declare labels: Partial<SwatchPickerLabels> | undefined;
  declare name: string | undefined;
  declare _editor: 'rename' | 'delete' | null;
  declare _status: string;
  /** Muestra que está en el orden de tabulación (`fila:columna`). */
  declare _active: string;
  /** Alto de la lista fijado con el tirador. */
  declare _listHeight: number | null;

  private readonly _controlState = new IronControlState(this);
  private _color: string | undefined;
  /** Último color del que se ha dado cuenta con `change`. */
  private _committed: string | undefined;
  private _view: SwatchView | undefined;
  private _palette = DEFAULT_PALETTE;
  private _lastOwn: string | undefined;
  /** Tono y saturación se conservan aunque el color sea gris o negro. */
  private _hsv: Hsv = { h: 0, s: 0, v: 1 };
  private _alpha = 1;
  private _opened = false;
  /** El panel desplegable no se dibuja hasta que hace falta. */
  private _used = false;
  private _defaultColor: string | undefined | null = null;
  private _store: PaletteStore | undefined;
  private readonly _collapsed = new Set<string>();
  private _statusTimer = 0;
  private _stopDrag: (() => void) | null = null;
  private readonly _contained = new WeakSet<Element>();

  constructor() {
    super();
    this.columnCount = 18;
    this.horizontalAlign = 'left';
    this.verticalAlign = 'top';
    this.icon = 'editor:format-color-fill';
    this.noink = false;
    this.inline = false;
    this.keepOpen = false;
    this.views = 'grid list custom';
    this.noAlpha = false;
    this.noPalettes = false;
    this.noPaletteEditing = false;
    this.noValues = false;
    this.storageKey = 'paper-swatch-picker';
    this.disabled = false;
    this._editor = null;
    this._status = '';
    this._active = '';
    this._listHeight = null;
    this.addEventListener('iron-resize', () => this._describeGrip());
  }

  /* ------------------------------------------------------------- estado */

  get color(): string | undefined {
    return this._color;
  }

  set color(value: string | null | undefined) {
    this._setColor(value ?? undefined);
    this._committed = this._color;
  }

  get view(): SwatchView {
    const offered = this._offeredViews;
    return this._view && offered.includes(this._view) ? this._view : offered[0]!;
  }

  set view(value: SwatchView | null | undefined) {
    const old = this._view;
    this._view = value ?? undefined;
    this.requestUpdate('view', old);
  }

  get palette(): string {
    return this._palette;
  }

  set palette(value: string | null | undefined) {
    const next = value || DEFAULT_PALETTE;
    if (next === this._palette) return;
    const old = this._palette;
    this._palette = next;
    if (this._store?.find(next)) this._lastOwn = next;
    this._editor = null;
    this._active = '';
    this.requestUpdate('palette', old);
    this._announce('palette-changed', next);
  }

  /** La paleta de serie y las propias. */
  get palettes(): readonly SwatchPalette[] {
    return this.noPalettes ? [this._builtIn] : [this._builtIn, ...(this._store?.palettes ?? [])];
  }

  get currentPalette(): SwatchPalette {
    return this.palettes.find((one) => one.id === this._palette) ?? this.palettes[0]!;
  }

  get opened(): boolean {
    return this._opened;
  }

  set opened(value: boolean) {
    if (value) this.open();
    else this.close();
  }

  open(): void {
    if (!this.inline && !this._isDisabled) this._menu?.open();
  }

  close(): void {
    this._menu?.close();
  }

  override focus(options?: FocusOptions): void {
    if (!this._isDisabled) this._focusTarget?.focus(options);
  }

  private get _focusTarget(): HTMLElement | null | undefined {
    return this.inline ? this._entry : this.renderRoot?.querySelector<HTMLElement>('#trigger');
  }

  /** Copia el color elegido. `false` si no hay o el navegador no deja. */
  async copy(): Promise<boolean> {
    if (!this._color) return false;
    const code = this._color.toUpperCase();
    let copied = true;
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      copied = copyByCommand(this.ownerDocument, code);
    }
    this._say(copied ? this._texts.copied : this._texts.notCopied);
    return copied;
  }

  /**
   * Guarda el color elegido en una paleta propia: la que se ve, la última que
   * se vio o la primera; si no hay ninguna, la crea.
   */
  saveColor(): void {
    const store = this._store;
    const color = this._color;
    if (!store || !color || this.noPalettes) return;
    const target =
      store.find(this._palette) ??
      (this._lastOwn ? store.find(this._lastOwn) : undefined) ??
      store.palettes[0] ??
      store.create(this._texts.ownPalette);
    this._lastOwn = target.id;
    const added = store.add(target.id, { color, name: this._knownName(color) });
    this._report((added ? this._texts.saved : this._texts.alreadySaved).replace('{name}', () => target.name));
  }

  /** Quita un color (el elegido) de la paleta propia que se ve. */
  removeColor(color = this._color): boolean {
    return Boolean(color && this._store?.removeColor(this._palette, color));
  }

  createPalette(name?: string): SwatchPalette | undefined {
    const created = this._store?.create(name, this._texts.numberedPalette);
    if (created) this.palette = created.id;
    return created;
  }

  duplicatePalette(): SwatchPalette | undefined {
    const copy = this._store?.duplicate(this.currentPalette, this._texts.copyName);
    if (copy) this.palette = copy.id;
    return copy;
  }

  renamePalette(name: string): boolean {
    return this._store?.rename(this._palette, name) ?? false;
  }

  deletePalette(): boolean {
    if (!this._store?.remove(this._palette)) return false;
    this.palette = DEFAULT_PALETTE;
    return true;
  }

  /* --------------------------------------------------------- formulario */

  formResetCallback(): void {
    this.color = this._defaultColor ?? undefined;
  }

  override formStateRestoreCallback(state: unknown): void {
    if (typeof state === 'string') this.color = state;
  }

  /* ------------------------------------------------------ ciclo de vida */

  override connectedCallback(): void {
    if (!this.inline && !this.hasAttribute('inline') && !this.hasAttribute('tabindex')) {
      // Para que una fila o un menú lo alcancen con las flechas.
      this.setAttribute('tabindex', '0');
    }
    if (!this.hasAttribute('role')) this.setAttribute('role', 'group');
    super.connectedCallback();
    if (this._defaultColor === null) this._defaultColor = this.getAttribute('color') ?? this._color;
    if (this.hasUpdated) this._subscribe();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._store?.removeEventListener('change', this._onStore);
    this._store = undefined;
    this._stopDrag?.();
    clearTimeout(this._statusTimer);
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (!this._store || changed.has('storageKey')) this._subscribe();
    // Como el original: si la lista cambia y no tiene el color, vale el primero.
    if (changed.has('colorList') && this.colorList && this._color && !this._offeredViews.includes('custom')) {
      const colors = this._builtIn.groups.flatMap((group) => group.colors.map((one) => one.color));
      if (!colors.includes(this._color) && colors[0]) this.color = colors[0];
    }
  }

  protected override updated(changed: PropertyValues): void {
    if (changed.has('disabled') || changed.has('_formDisabled')) {
      this._controlState.applyDisabled(this._isDisabled);
      if (this._isDisabled) this.close();
    }
    if (changed.has('view') || changed.has('palette') || changed.has('_listHeight') || changed.has('_editor')) {
      this._describeGrip();
      const arrived = changed.has('view') || changed.has('palette');
      void this._settled().then(() => {
        if (arrived) this._reveal();
        this._menu?.refit();
        this.notifyResize();
      });
    }
  }

  /* ------------------------------------------------------------- dibujo */

  override render() {
    if (this.inline) return html`${this._renderPanel()}${helperSlot}`;
    const name = this._color ? this._nameOf(this._color) : '';
    return html`
      <paper-menu-button
        id="menu"
        .horizontalAlign=${this.horizontalAlign}
        .verticalAlign=${this.verticalAlign}
        .disabled=${this._isDisabled}
        @opened-changed=${this._onMenuOpened}
      >
        <paper-icon-button
          id="trigger"
          part="trigger"
          slot="dropdown-trigger"
          .icon=${this.icon}
          .noink=${this.noink}
          .disabled=${this._isDisabled}
          .alt=${`${this.label ?? this._texts.choose}${name ? `: ${name}` : ''}`}
          style=${this._color && !this._isDisabled ? `color: ${this._color}` : ''}
        ></paper-icon-button>
        <div id="popup" slot="dropdown-content" tabindex="-1">${this._used ? this._renderPanel() : nothing}</div>
      </paper-menu-button>
      ${helperSlot}
    `;
  }

  private _renderPanel(): TemplateResult {
    const views = this._offeredViews;
    const view = this.view;
    return html`
      <div
        class="panel"
        part="panel"
        aria-label=${this.label ?? this.heading ?? this._texts.picker}
        role="group"
        ?inert=${this._isDisabled}
        ${ref(this._contain)}
        @keydown=${this._keepKeys}
        @keyup=${this._keepKeys}
      >
        ${this._renderHeader()}
        ${views.length > 1
          ? html`<paper-tabs attr-for-selected="data-view" .selected=${view} @iron-activate=${this._onTab}>
              ${views.map((id) => html`<paper-tab data-view=${id}>${this._texts[id]}</paper-tab>`)}
            </paper-tabs>`
          : nothing}
        ${view === 'custom' ? this._renderCustom() : view === 'list' ? this._renderList() : this._renderGrid()}
        ${this._renderFooter()}
        ${this.noValues ? nothing : this._renderValues()}
      </div>
    `;
  }

  private _renderHeader() {
    const palette = this.currentPalette;
    const texts = this._texts;
    if (this._editor === 'rename') {
      return html`<div class="header">
        <paper-input id="rename" label=${texts.rename} maxlength="60" .value=${palette.name} @keydown=${this._onRenameKey}></paper-input>
        <paper-button @click=${this._closeEditor}>${texts.cancel}</paper-button>
        <paper-button id="accept" @click=${this._acceptRename}>${texts.save}</paper-button>
      </div>`;
    }
    if (this._editor === 'delete') {
      return html`<div class="header">
        <span class="question">${texts.confirmDelete.replace('{name}', () => palette.name)}</span>
        <paper-button id="cancel" @click=${this._closeEditor}>${texts.cancel}</paper-button>
        <paper-button id="accept" @click=${this._acceptDelete}>${texts.delete}</paper-button>
      </div>`;
    }
    if (!this._hasHeader) return nothing;
    const all = this.palettes;
    const chooser = all.length > 1;
    const manage = this._canEdit ? this._renderManage('top') : nothing;
    return html`<div class="header">
      ${this.heading ? html`<div class="title">${this.heading}</div>${manage}` : nothing}
      ${chooser
        ? keyed(
            all.map((one) => `${one.id} ${one.name}`).join('\n'),
            html`<paper-dropdown-menu no-label-float aria-label=${texts.palette}>
              <paper-listbox slot="dropdown-content" attr-for-selected="value" .selected=${palette.id} @iron-activate=${this._onPalette}>
                ${all.map((one) => html`<paper-item value=${one.id}>${one.name}</paper-item>`)}
              </paper-listbox>
            </paper-dropdown-menu>`,
          )
        : nothing}
      ${this.heading ? nothing : manage}
    </div>`;
  }

  /** Sin título ni paletas entre las que elegir, no hay cabecera. */
  private get _hasHeader(): boolean {
    return Boolean(this.heading) || this.palettes.length > 1;
  }

  private _renderManage(align: VerticalAlign) {
    const builtIn = this.currentPalette.builtIn ?? false;
    const texts = this._texts;
    return html`<paper-menu-button id="manage" close-on-activate horizontal-align="right" vertical-align=${align} .restoreFocusOnClose=${false}>
      <paper-icon-button slot="dropdown-trigger" icon="more-vert" alt=${texts.manage} title=${texts.manage}></paper-icon-button>
      <paper-listbox slot="dropdown-content" @iron-activate=${this._onManage}>
        <paper-item data-action="create">${texts.newPalette}</paper-item>
        <paper-item data-action="duplicate">${texts.duplicate}</paper-item>
        <paper-item data-action="rename" ?disabled=${builtIn}>${texts.renameItem}</paper-item>
        <paper-item data-action="delete" ?disabled=${builtIn}>${texts.delete}</paper-item>
      </paper-listbox>
    </paper-menu-button>`;
  }

  private _renderGrid() {
    const rows = this._gridRows();
    if (!rows.length) return this._renderEmpty();
    const active = this._activeCell(rows);
    return html`<div class="body" role="listbox" aria-label=${this.currentPalette.name} @keydown=${this._onSwatchKey} @focusin=${this._onSwatchFocus}>
      ${rows.map((row, r) => this._renderRow(row, r, active))}
    </div>`;
  }

  private _renderList() {
    const groups = this._listGroups();
    if (!groups.length) return this._renderEmpty();
    const rows = this._listRows(groups);
    const active = this._activeCell(rows);
    let index = 0;
    return html`<div class="body">
      <div
        class="scroller"
        part="list"
        style=${this._listHeight === null ? '' : `height: ${this._listHeight}px; max-height: ${this._listHeight}px`}
        @keydown=${this._onSwatchKey}
        @focusin=${this._onSwatchFocus}
      >
        ${repeat(
          groups,
          (group, at) => `${this.currentPalette.id}/${group.name ?? at}`,
          (group, at) => {
            const key = this._groupKey(group, at);
            const open = !this._collapsed.has(key);
            const title = group.name === SAVED_GROUP ? this._texts.savedColors : group.name;
            const first = index;
            const own = chunks(group.colors, LIST_COLUMNS);
            if (open) index += own.length;
            return html`
              ${group.name
                ? html`<button class="group-name" type="button" aria-expanded=${open} @click=${() => this._toggleGroup(key)}>
                    <iron-icon icon=${open ? 'expand-more' : 'chevron-right'}></iron-icon>${title}
                  </button>`
                : nothing}
              <iron-collapse .opened=${open}>
                <div class="group" role="listbox" aria-label=${title ?? this.currentPalette.name}>
                  ${own.map((row, r) => this._renderRow(row, open ? first + r : -1, active))}
                </div>
              </iron-collapse>
            `;
          },
        )}
      </div>
      <div
        class="grip"
        role="separator"
        tabindex="0"
        aria-orientation="horizontal"
        aria-label=${this._texts.listHeight}
        @pointerdown=${this._onGripDown}
        @keydown=${this._onGripKey}
      ></div>
    </div>`;
  }

  private _renderRow(row: readonly Cell[], r: number, active: string) {
    return html`<div class="row" role="presentation">
      ${row.map((cell, c) => {
        if (!cell) return html`<span class="gap" aria-hidden="true"></span>`;
        const key = `${r}:${c}`;
        const name = cell.name ?? this._material.names.get(cell.color) ?? cell.color.toUpperCase();
        return html`<button
          class="swatch"
          part="swatch"
          type="button"
          role="option"
          data-cell=${key}
          data-color=${cell.color}
          data-name=${name}
          tabindex=${key === active ? 0 : -1}
          aria-selected=${cell.color === this._color}
          aria-label=${name}
          title="${name} · ${cell.color.toUpperCase()}"
          style="--swatch: ${cell.color}"
          @click=${this._onSwatch}
        ></button>`;
      })}
    </div>`;
  }

  private _renderEmpty() {
    return html`<div class="body"><div class="empty">${this._texts.empty}</div></div>`;
  }

  private _renderCustom() {
    const texts = this._texts;
    const rgb = this._rgb;
    const { h, s, v } = this._hsv;
    const angle = (h * Math.PI) / 180;
    const channels: Array<[string, string, number, number]> = [
      ['r', texts.red, rgb.r, 255],
      ['g', texts.green, rgb.g, 255],
      ['b', texts.blue, rgb.b, 255],
      ['v', texts.brightness, Math.round(v * 100), 100],
    ];
    if (!this.noAlpha) channels.push(['a', texts.opacity, Math.round(this._alpha * 100), 100]);
    return html`<div class="body custom">
      <div
        class="wheel"
        role="slider"
        tabindex="0"
        aria-label=${texts.wheel}
        aria-valuemin="0"
        aria-valuemax="360"
        aria-valuenow=${Math.round(h)}
        aria-valuetext=${texts.wheelValue.replace('{hue}', String(Math.round(h))).replace('{saturation}', String(Math.round(s * 100)))}
        @pointerdown=${this._onWheelDown}
        @keydown=${this._onWheelKey}
      >
        <span class="thumb" style="left: ${50 + Math.sin(angle) * s * 50}%; top: ${50 - Math.cos(angle) * s * 50}%"></span>
      </div>
      ${channels.map(
        ([id, text, value, max]) => html`<div class="channel">
          <span aria-hidden="true">${id.toUpperCase()}</span>
          <paper-slider
            editable
            data-channel=${id}
            aria-label=${text}
            max=${max}
            .value=${value}
            @immediate-value-change=${this._onChannelMove}
            @change=${this._onChannelChange}
          ></paper-slider>
        </div>`,
      )}
    </div>`;
  }

  private _renderFooter() {
    const texts = this._texts;
    const color = this._color;
    const alpha = color && this._alpha < 1 ? ` · ${Math.round(this._alpha * 100)} %` : '';
    const own = !this.currentPalette.builtIn;
    const saved = own && this.currentPalette.groups.some((group) => group.colors.some((one) => one.color === color));
    return html`<div class="footer">
      <div class="preview" style=${color ? `--swatch: ${color}` : ''}></div>
      <div class="chosen">
        <div class="chosen-name">${color ? this._nameOf(color) : texts.noColor}</div>
        <div class="code" aria-live="polite">${this._status || (color ? `${color.slice(0, 7).toUpperCase()}${alpha}` : '—')}</div>
      </div>
      <paper-icon-button id="copy" icon="content-copy" alt=${texts.copy} title=${texts.copy} ?disabled=${!color} @click=${this.copy}></paper-icon-button>
      ${this._canEdit && !saved
        ? html`<paper-icon-button id="save" icon="add-circle-outline" alt=${texts.saveColor} title=${texts.saveColorHint} ?disabled=${!color} @click=${() => this.saveColor()}></paper-icon-button>`
        : nothing}
      ${this._canEdit && saved
        ? html`<paper-icon-button id="remove" icon="remove-circle-outline" alt=${texts.removeColor} title=${texts.removeColorHint} @click=${() => this.removeColor()}></paper-icon-button>`
        : nothing}
      ${this._canEdit && !this._hasHeader ? this._renderManage('bottom') : nothing}
    </div>`;
  }

  /* ------------------------------------------------------------ valores */

  private _renderValues() {
    const parsed = this._color ? parseColor(this._color) : null;
    const codes = parsed ? colorCodes(parsed) : undefined;
    return html`<paper-expansion-panel
      class="values"
      part="values"
      elevation="0"
      heading=${this._texts.values}
      ?disabled=${this._isDisabled}
      @opened-changed=${this._onValues}
      @paper-expansion-panel-opened=${this._onValuesSettled}
      @paper-expansion-panel-closed=${this._onValuesSettled}
    >
      <div class="codes">
        <paper-input class="hex" label="HEX" readonly always-float-label .value=${codes?.hex ?? ''}>
          <paper-icon-button slot="suffix" icon="content-copy" alt=${this._texts.copyHex} title=${this._texts.copyHex} .disabled=${!codes} @click=${this.copy}></paper-icon-button>
        </paper-input>
        ${CODES.map((id) => html`<paper-input class=${id} label=${id.toUpperCase()} readonly always-float-label .value=${codes?.[id] ?? ''}></paper-input>`)}
      </div>
    </paper-expansion-panel>`;
  }

  /*
   * El panel guarda su tamaño mientras los valores están a la vista: antes de
   * que se desplieguen se fija el que tiene, y los colores ceden el alto.
   */
  private readonly _onValues = (event: Event): void => {
    if (!(event as CustomEvent<{ value: boolean }>).detail.value) return;
    const panel = (event.currentTarget as Element).parentElement!;
    const body = panel.querySelector<HTMLElement>(':scope > .body');
    if (panel.classList.contains('valued') || !body || !panel.offsetHeight) return;
    panel.style.width = `${panel.offsetWidth}px`;
    panel.style.minHeight = `${panel.offsetHeight}px`;
    panel.style.setProperty('--swatch-body-basis', `${Math.min(body.offsetHeight, COLORS_MIN)}px`);
    panel.classList.add('valued');
  };

  private readonly _onValuesSettled = (event: Event): void => {
    const values = event.currentTarget as HTMLElement & { opened: boolean };
    const panel = values.parentElement!;
    if (!values.opened) {
      panel.classList.remove('valued');
      panel.style.width = panel.style.minHeight = '';
      panel.style.removeProperty('--swatch-body-basis');
    }
    this._menu?.refit();
    if (values.opened) this._revealIn(this._scroller ?? panel.querySelector<HTMLElement>(':scope > .body'));
    this._describeGrip();
    this.notifyResize();
  };

  /* ------------------------------------------------------------- colores */

  private get _canEdit(): boolean {
    return !this.noPalettes && !this.noPaletteEditing;
  }

  private get _offeredViews(): SwatchView[] {
    const asked = (this.views ?? '').split(/[\s,]+/);
    const known = VIEWS.filter((id) => asked.includes(id));
    return known.length ? known : ['grid'];
  }

  private get _texts(): SwatchPickerLabels {
    const locale = resolveLocale(this.locale, this);
    return { ...(SWATCH_LABELS[locale.split('-')[0]!] ?? SWATCH_LABELS['es']!), ...this.labels };
  }

  /** Los colores de Material, con sus nombres en el idioma de ahora. */
  private get _material() {
    return materialIn(this._texts.hues);
  }

  private _builtInCache:
    | { list: string[] | undefined; columns: number; name: string; material: object; palette: SwatchPalette }
    | undefined;

  /** Material, o la lista dada: en ella cada columna es un color y sus tonos. */
  private get _builtIn(): SwatchPalette {
    const name = this.paletteName || this._texts.colors;
    const material = this._material;
    const cache = this._builtInCache;
    if (cache && cache.list === this.colorList && cache.columns === this.columnCount && cache.name === name && cache.material === material) {
      return cache.palette;
    }
    const groups = this.colorList ? this._listedGroups(this.colorList) : material.groups;
    const palette = { id: DEFAULT_PALETTE, name, builtIn: true, groups };
    this._builtInCache = { list: this.colorList, columns: this.columnCount, name, material, palette };
    return palette;
  }

  private _listedGroups(list: string[]): SwatchGroup[] {
    const colors = list.flatMap((one) => {
      const color = normalizeColor(one);
      return color ? [{ color, name: this._material.names.get(color) }] : [];
    });
    if (!colors.length) return [];
    const columns = Math.max(1, Math.floor(this.columnCount) || 1);
    const rows = Math.ceil(colors.length / columns);
    return rows > 1 ? chunks(colors, rows).map((group) => ({ colors: group })) : [{ colors }];
  }

  private _gridRows(): Cell[][] {
    const palette = this.currentPalette;
    const groups = palette.groups.filter((group) => group.colors.length);
    if (palette.builtIn && this.colorList) {
      if (groups.length === 1) return chunks(groups[0]!.colors, Math.max(1, this.columnCount));
      const height = Math.max(0, ...groups.map((group) => group.colors.length));
      return Array.from({ length: height }, (_, row) => groups.map((group) => group.colors[row] ?? null));
    }
    return groups.flatMap((group) =>
      chunks(group.colors, GRID_COLUMNS).map((row) => [...row, ...Array<Cell>(GRID_COLUMNS - row.length).fill(null)]),
    );
  }

  private _listGroups(): SwatchGroup[] {
    return this.currentPalette.groups.filter((group) => group.colors.length);
  }

  private _groupKey(group: SwatchGroup, index: number): string {
    return `${this.currentPalette.id}/${group.name ?? index}`;
  }

  /** Filas a la vista en la lista, para recorrerlas con las flechas. */
  private _listRows(groups: SwatchGroup[]): Cell[][] {
    return groups.flatMap((group, index) =>
      this._collapsed.has(this._groupKey(group, index)) ? [] : chunks(group.colors, LIST_COLUMNS),
    );
  }

  /** La que se dejó, si sigue; si no, la del color elegido o la primera. */
  private _activeCell(rows: Cell[][]): string {
    const [r, c] = this._active.split(':').map(Number);
    if (this._active && rows[r!]?.[c!]) return this._active;
    for (const [row, cells] of rows.entries()) {
      const column = cells.findIndex((cell) => cell?.color === this._color);
      if (column >= 0) return `${row}:${column}`;
    }
    const column = rows[0]?.findIndex(Boolean) ?? 0;
    return `0:${column}`;
  }

  /** El nombre que le da la paleta que se ve, o el de Material. */
  private _knownName(color: string): string | undefined {
    for (const group of this.currentPalette.groups) {
      const found = group.colors.find((one) => one.color === color);
      if (found?.name) return found.name;
    }
    return this._material.names.get(color);
  }

  private _nameOf(color: string): string {
    return this._knownName(color) ?? this._texts.customColor;
  }

  private get _rgb(): Rgba {
    return hsvToRgb(this._hsv, this._alpha);
  }

  private _setColor(value: string | undefined): void {
    const parsed = value === undefined ? null : parseColor(value);
    const next = parsed ? toHex(parsed) : undefined;
    if (next === this._color) return;
    const old = this._color;
    this._color = next;
    if (parsed) {
      this._alpha = parsed.a;
      const shown = hsvToRgb(this._hsv);
      if (shown.r !== Math.round(parsed.r) || shown.g !== Math.round(parsed.g) || shown.b !== Math.round(parsed.b)) {
        const read = rgbToHsv(parsed);
        this._hsv = { h: read.s && read.v ? read.h : this._hsv.h, s: read.v ? read.s : this._hsv.s, v: read.v };
      }
    } else this._alpha = 1;
    this._syncForm();
    this.requestUpdate('color', old);
    this._announce('color-changed', next);
  }

  /** Color a partir de tono, saturación y brillo, que mandan sobre él. */
  private _fromHsv(hsv: Hsv, alpha = this._alpha): void {
    this._hsv = hsv;
    this._alpha = alpha;
    this._setColor(toHex(hsvToRgb(hsv, alpha)));
    this.requestUpdate();
  }

  /** El usuario ha terminado de elegir. */
  private _commit(): void {
    if (this._color === this._committed) return;
    this._committed = this._color;
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    this._fire();
  }

  private _fire(): void {
    this.dispatchEvent(
      new CustomEvent('color-picker-selected', { bubbles: true, composed: true, detail: { color: this._color } }),
    );
  }

  override _syncForm(): void {
    this._internals.setFormValue(this._color ?? null);
    this._setValidity(null, '', this._focusTarget);
  }

  /* ------------------------------------------------------------ muestras */

  private readonly _onSwatch = (event: Event): void => {
    const button = event.currentTarget as HTMLElement;
    this._active = button.dataset['cell']!;
    this._setColor(button.dataset['color']);
    this._commit();
    if (!this.inline && !this.keepOpen) this.close();
  };

  private readonly _onSwatchFocus = (event: Event): void => {
    const cell = (event.target as HTMLElement).dataset?.['cell'];
    if (cell) this._active = cell;
  };

  private readonly _onSwatchKey = (event: KeyboardEvent): void => {
    const button = event.composedPath()[0] as HTMLElement;
    const cell = button.dataset?.['cell'];
    if (!cell || event.altKey || event.metaKey) return;
    if ((event.key === 'Delete' || event.key === 'Backspace') && this._canEdit && !this.currentPalette.builtIn) {
      event.preventDefault();
      if (this.removeColor(button.dataset['color'])) void this._focusCell(cell);
      return;
    }
    const rows = this.view === 'list' ? this._listRows(this._listGroups()) : this._gridRows();
    const next = this._move(rows, cell, event);
    if (next === undefined) return;
    event.preventDefault();
    if (next) void this._focusCell(next);
  };

  /** Celda a la que lleva la tecla; `null` si no hay más, `undefined` si no es suya. */
  private _move(rows: Cell[][], from: string, event: KeyboardEvent): string | null | undefined {
    let [r, c] = from.split(':').map(Number) as [number, number];
    const flat = rows.flatMap((row, y) => row.flatMap((one, x) => (one ? [`${y}:${x}`] : [])));
    const at = flat.indexOf(from);
    const rtl = this.matches(':dir(rtl)') ? -1 : 1;
    const vertical = (step: number) => {
      for (let y = r + step; y >= 0 && y < rows.length; y += step) {
        // La fila puede ser más corta: se toma la celda más cercana en la lista.
        const row = rows[y]!;
        if (row[c]) return `${y}:${c}`;
        if (c >= row.length) {
          for (let x = row.length - 1; x >= 0; x--) if (row[x]) return `${y}:${x}`;
        }
      }
      return null;
    };
    const inRow = flat.filter((one) => one.startsWith(`${r}:`));
    switch (event.key) {
      case 'ArrowLeft':
        return flat[at - rtl] ?? null;
      case 'ArrowRight':
        return flat[at + rtl] ?? null;
      case 'ArrowUp':
        return vertical(-1);
      case 'ArrowDown':
        return vertical(1);
      case 'Home':
        return (event.ctrlKey ? flat[0] : inRow[0]) ?? null;
      case 'End':
        return (event.ctrlKey ? flat.at(-1) : inRow.at(-1)) ?? null;
      default:
        return undefined;
    }
  }

  private async _focusCell(cell: string): Promise<void> {
    this._active = cell;
    await this.updateComplete;
    const target =
      this.renderRoot.querySelector<HTMLElement>(`[data-cell="${cell}"]`) ??
      this.renderRoot.querySelector<HTMLElement>('.swatch[tabindex="0"]') ??
      this._entry;
    target?.focus();
  }

  private _toggleGroup(key: string): void {
    if (!this._collapsed.delete(key)) this._collapsed.add(key);
    this._active = '';
    this.requestUpdate();
  }

  /* ----------------------------------------------------- alto de la lista */

  /** Desplaza la lista, y solo ella, hasta el color elegido. */
  private _reveal(): void {
    this._revealIn(this._scroller);
  }

  private _revealIn(box: HTMLElement | null): void {
    const chosen = box?.querySelector<HTMLElement>('.swatch[aria-selected="true"]');
    if (!box || !chosen) return;
    const frame = box.getBoundingClientRect();
    const spot = chosen.getBoundingClientRect();
    if (spot.top >= frame.top && spot.bottom <= frame.bottom) return;
    box.scrollTop += spot.top - frame.top - (frame.height - spot.height) / 2;
  }

  private get _scroller(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('.scroller') ?? null;
  }

  /** Hasta donde hay contenido y, desplegado, hasta el borde de la ventana. */
  private _listLimits(): { min: number; max: number } {
    const scroller = this._scroller!;
    let max = scroller.scrollHeight;
    if (!this.inline) {
      const panel = this.renderRoot.querySelector('.panel')!.getBoundingClientRect();
      const box = scroller.getBoundingClientRect();
      max = Math.min(max, window.innerHeight - box.top - (panel.bottom - box.bottom) - 8);
    }
    const min = Math.min(LIST_MIN, scroller.scrollHeight);
    return { min, max: Math.max(min, Math.floor(max)) };
  }

  private _resizeList(height: number, limits = this._listLimits()): void {
    this._listHeight = Math.round(Math.min(limits.max, Math.max(limits.min, height)));
  }

  private _describeGrip(): void {
    const grip = this.renderRoot?.querySelector('.grip');
    if (!grip || !this._scroller?.offsetHeight) return;
    const { min, max } = this._listLimits();
    grip.setAttribute('aria-valuemin', String(min));
    grip.setAttribute('aria-valuemax', String(max));
    grip.setAttribute('aria-valuenow', String(this._scroller.offsetHeight));
  }

  private readonly _onGripDown = (event: PointerEvent): void => {
    if (event.button !== 0) return;
    event.preventDefault();
    const grip = event.currentTarget as HTMLElement;
    grip.focus();
    grip.classList.add('dragging');
    const from = this._scroller!.offsetHeight;
    const limits = this._listLimits();
    this._follow(
      event,
      (move) => this._resizeList(from + move.clientY - event.clientY, limits),
      () => grip.classList.remove('dragging'),
    );
  };

  private readonly _onGripKey = (event: KeyboardEvent): void => {
    const limits = this._listLimits();
    const now = this._scroller!.offsetHeight;
    const target: Record<string, number> = {
      ArrowUp: now - LIST_STEP,
      ArrowDown: now + LIST_STEP,
      PageUp: now - LIST_STEP * 4,
      PageDown: now + LIST_STEP * 4,
      Home: limits.min,
      End: limits.max,
    };
    const height = target[event.key];
    if (height === undefined) return;
    event.preventDefault();
    this._resizeList(height, limits);
  };

  /* -------------------------------------------------------------- rueda */

  /** Sigue un puntero hasta que se suelta. */
  private _follow(start: PointerEvent, move: (event: PointerEvent) => void, end: () => void): void {
    this._stopDrag?.();
    const onMove = (event: PointerEvent) => event.pointerId === start.pointerId && move(event);
    const onEnd = (event: PointerEvent) => event.pointerId === start.pointerId && stop();
    const stop = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
      this._stopDrag = null;
      end();
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
    this._stopDrag = stop;
  }

  private readonly _onWheelDown = (event: PointerEvent): void => {
    if (event.button !== 0) return;
    event.preventDefault();
    const wheel = event.currentTarget as HTMLElement;
    wheel.focus();
    const pick = (at: PointerEvent) => {
      const box = wheel.getBoundingClientRect();
      const x = at.clientX - box.left - box.width / 2;
      const y = at.clientY - box.top - box.height / 2;
      const h = ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360;
      const s = Math.min(1, Math.hypot(x, y) / (box.width / 2));
      // Con brillo cero todo es negro: elegir en la rueda lo repone.
      this._fromHsv({ h, s, v: this._hsv.v || 1 });
    };
    pick(event);
    this._follow(event, pick, () => this._commit());
  };

  private readonly _onWheelKey = (event: KeyboardEvent): void => {
    const { h, s, v } = this._hsv;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-5, 0],
      ArrowRight: [5, 0],
      ArrowDown: [0, -0.05],
      ArrowUp: [0, 0.05],
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    this._fromHsv({ h: (h + move[0] + 360) % 360, s: Math.min(1, Math.max(0, s + move[1])), v: v || 1 });
    this._commit();
  };

  private _channel(slider: PaperSlider, value: number): void {
    const id = slider.dataset['channel']!;
    if (id === 'a') this._fromHsv(this._hsv, value / 100);
    else if (id === 'v') this._fromHsv({ ...this._hsv, v: value / 100 });
    else this._setColor(toHex({ ...this._rgb, [id]: value }));
  }

  private readonly _onChannelMove = (event: Event): void => {
    const slider = event.currentTarget as PaperSlider;
    if (slider.dragging) this._channel(slider, slider.immediateValue);
  };

  private readonly _onChannelChange = (event: Event): void => {
    const slider = event.currentTarget as PaperSlider;
    this._channel(slider, slider.value);
    this._commit();
  };

  /* ------------------------------------------------------------- paletas */

  private _subscribe(): void {
    this._store?.removeEventListener('change', this._onStore);
    this._store = PaletteStore.for(this.storageKey);
    this._store.addEventListener('change', this._onStore);
  }

  private readonly _onStore = (): void => {
    if (this._palette !== DEFAULT_PALETTE && !this._store?.find(this._palette)) this.palette = DEFAULT_PALETTE;
    this.requestUpdate();
  };

  /** Muestra un aviso; si no se pudo guardar, ese tiene preferencia. */
  private _report(text: string): void {
    this._say(this._store?.saved === false ? this._texts.notSaved : text);
  }

  private _say(text: string): void {
    this._status = text;
    clearTimeout(this._statusTimer);
    this._statusTimer = window.setTimeout(() => (this._status = ''), STATUS_MS);
  }

  private readonly _onPalette = (event: Event): void => {
    this.palette = String((event as CustomEvent<{ selected: unknown }>).detail.selected);
  };

  private readonly _onManage = (event: Event): void => {
    // Son órdenes: la lista no se queda con ninguna elegida.
    event.preventDefault();
    const action = (event as CustomEvent<{ item: HTMLElement }>).detail.item.dataset['action'];
    const menu = this.renderRoot.querySelector<PaperMenuButton>('#manage')!;
    // Cuando el menú haya terminado de atender la pulsación.
    queueMicrotask(() => {
      menu.close();
      if (action === 'create' && this.createPalette()) void this._openEditor('rename');
      else if (action === 'duplicate' && this.duplicatePalette()) {
        this._report(this._texts.duplicated);
        void this._focusIn('#manage paper-icon-button');
      } else if ((action === 'rename' || action === 'delete') && !this.currentPalette.builtIn) void this._openEditor(action);
    });
  };

  private async _openEditor(editor: 'rename' | 'delete'): Promise<void> {
    this._editor = editor;
    await this._focusIn(editor === 'rename' ? '#rename' : '#cancel');
    if (editor === 'rename') this.renderRoot.querySelector<PaperInput>('#rename')?.nativeInput?.select();
  }

  private async _focusIn(selector: string): Promise<void> {
    await this._settled();
    this.renderRoot.querySelector<HTMLElement>(selector)?.focus();
  }

  private readonly _closeEditor = (): void => {
    this._editor = null;
    void this._focusIn('#manage paper-icon-button');
  };

  private readonly _acceptRename = (): void => {
    const input = this.renderRoot.querySelector<PaperInput>('#rename')!;
    this.renamePalette(input.value ?? '');
    this._closeEditor();
    if (this._store?.saved === false) this._report('');
  };

  private readonly _acceptDelete = (): void => {
    this.deletePalette();
    this._closeEditor();
  };

  private readonly _onRenameKey = (event: KeyboardEvent): void => {
    if (event.key === 'Enter') {
      event.preventDefault();
      this._acceptRename();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      this._closeEditor();
    }
  };

  /* ---------------------------------------------------- panel y desplegable */

  private get _menu(): PaperMenuButton | null {
    return this.renderRoot?.querySelector<PaperMenuButton>('#menu') ?? null;
  }

  /** Por dónde se entra con el teclado. */
  private get _entry(): HTMLElement | null {
    const root = this.renderRoot;
    return (
      root?.querySelector<HTMLElement>('.swatch[tabindex="0"]') ??
      root?.querySelector<HTMLElement>('.wheel') ??
      root?.querySelector<HTMLElement>('paper-tab.iron-selected') ??
      null
    );
  }

  /** Las piezas del panel dibujan después que este. */
  private async _settled(): Promise<void> {
    await this.updateComplete;
    const parts = [...this.renderRoot.querySelectorAll<LitElement>('paper-tabs, paper-slider, paper-input, iron-collapse')];
    await Promise.all(parts.map((one) => one.updateComplete));
  }

  private _keepKeys(event: KeyboardEvent): void {
    if (event.key !== 'Tab' && event.key !== 'Escape') event.stopPropagation();
  }

  private readonly _onTab = (event: Event): void => {
    this._active = '';
    this.view = (event as CustomEvent<{ selected: SwatchView }>).detail.selected;
  };

  private readonly _onMenuOpened = (event: CustomEvent<{ value: boolean }>): void => {
    const opened = event.detail.value;
    if (opened === this._opened) return;
    this._opened = opened;
    if (opened) {
      this._used = true;
      this.requestUpdate();
      // Antes de que el desplegable mida su contenido.
      this.performUpdate();
      const popup = this.renderRoot.querySelector<HTMLElement>('#popup')!;
      // Al abrirse, el foco va al color elegido y no a la caja.
      popup.focus = () => void this._settled().then(() => this._entry?.focus());
      void this._settled().then(() => {
        this._reveal();
        this._menu?.refit();
      });
    } else {
      this._editor = null;
      this._status = '';
    }
    this._announce('opened-changed', opened);
  };

  override firstUpdated(): void {
    this._syncForm();
    if (this.inline) void this._settled().then(() => this._reveal());
  }

  /* Se detienen en el propio panel: el desplegable que lo envuelve no los ve. */
  private readonly _contain = (panel: Element | undefined): void => {
    if (!panel || this._contained.has(panel)) return;
    this._contained.add(panel);
    for (const type of PRIVATE_EVENTS) panel.addEventListener(type, (event) => event.stopPropagation());
  };

  private _announce(type: string, value: unknown): void {
    this.dispatchEvent(new CustomEvent(type, { detail: { value } }));
  }
}

if (!customElements.get('paper-swatch-picker')) customElements.define('paper-swatch-picker', PaperSwatchPicker);

declare global {
  interface HTMLElementTagNameMap {
    'paper-swatch-picker': PaperSwatchPicker;
  }
}
