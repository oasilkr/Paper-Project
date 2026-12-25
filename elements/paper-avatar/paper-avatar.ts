/**
 * `paper-avatar`: la imagen, las iniciales o el icono de una persona o una
 * entidad, en un círculo.
 *
 * Propio de Paper (Polymer no tiene avatares). El funcionamiento se adapta de
 * los avatares de Material Design: foto si la hay,
 * iniciales si no, y un icono si tampoco hay nombre. El aspecto es el de Paper.
 */
import { LitElement, css, html, nothing, type PropertyDeclarations, type PropertyValues, unsafeCSS } from 'lit';
import '../iron-icon/iron-icon.js';
import { isHelper } from '../iron-behaviors/composition.js';
import { paperFontCommonBase } from '../paper-styles/typography.js';

/** Colores con los que el texto blanco se lee bien (4,5 a 1 o más); cada nombre cae siempre en el mismo. */
const PALETTE = ['#3f51b5', '#008476', '#d32f2f', '#8e24aa', '#d24317', '#0277bd', '#4f822c', '#6d4c41'];
/** El de quien no tiene nombre. */
const NAMELESS = '#757575';

/** Las iniciales de un nombre: la primera y la última palabra, o solo la primera. */
export function initialsOf(name: string | null | undefined): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '';
  const first = [...words[0]!][0]!;
  const last = words.length > 1 ? [...words[words.length - 1]!][0]! : '';
  return (first + last).toLocaleUpperCase();
}

/** El color de un nombre, siempre el mismo. */
export function colorOf(name: string | null | undefined): string {
  let sum = 0;
  for (const letter of (name ?? '').trim().toLocaleLowerCase()) sum = (sum * 31 + letter.codePointAt(0)!) >>> 0;
  return PALETTE[sum % PALETTE.length]!;
}

/**
 * ```html
 * <paper-avatar name="Ana Mora" src="ana.jpg"></paper-avatar>
 * <paper-avatar name="Luis Pérez"></paper-avatar>   <!-- LP -->
 * <paper-avatar icon="account-circle"></paper-avatar>
 * ```
 *
 * - `src`: la foto. Si no carga, se muestran las iniciales.
 * - `referrerpolicy`: qué se le dice de la página a quien sirve la foto, como en
 *   `<img>`. Las fotos de cuentas de Google necesitan `no-referrer`.
 * - `name`: el nombre. De ahí salen las iniciales, el color (siempre el mismo
 *   para el mismo nombre) y el nombre accesible (`role="img"`). Sin él, ni
 *   `aria-label`, es un adorno: un lector de pantalla no lo anuncia.
 * - `icon` (`conjunto:nombre`): lo que se muestra si no hay foto ni nombre.
 * - `size`: el lado en píxeles (40). El texto y el icono se ajustan solos.
 * - `color`: el fondo, si no se quiere el de `name`.
 * - `square`: esquinas redondeadas en vez de círculo.
 * - Contenido propio (un icono, un dibujo) sustituye a todo lo anterior.
 * - Una insignia (`paper-badge`) o un `paper-tooltip` dentro se colocan sobre
 *   el avatar y no cuentan como contenido.
 *
 * Variables: `--paper-avatar-background` (el fondo, por encima de `color`) y
 * `--paper-avatar-color` (el color de las iniciales y del icono).
 *
 * Partes: `avatar` (el círculo), `image` (la foto) e `initials` (las iniciales).
 *
 * @slot - Un icono o un dibujo propio, en lugar de la foto y las iniciales; o una insignia, que va encima.
 */
export class PaperAvatar extends LitElement {
  static override styles = [
    paperFontCommonBase,
    css`
      :host {
        display: inline-flex;
        position: relative;
        flex: none;
        box-sizing: border-box;
        width: var(--_size, 40px);
        height: var(--_size, 40px);
        vertical-align: middle;
        font-size: calc(var(--_size, 40px) * 0.4);
        line-height: 1;
      }

      :host([hidden]) {
        display: none !important;
      }

      .disc {
        position: relative;
        display: flex;
        flex: 1;
        align-items: center;
        justify-content: center;
        border-radius: 50%;
        background: var(--paper-avatar-background, var(--_color, ${unsafeCSS(NAMELESS)}));
        /* Aquí y no en el elemento: lo que lo contiene (una celda) puede dar color a sus iconos. */
        color: var(--paper-avatar-color, #fff);
        user-select: none;
      }

      :host([square]) .disc {
        border-radius: 12%;
      }

      img {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        border-radius: inherit;
      }

      .initials {
        font-weight: 500;
        letter-spacing: 0.02em;
      }

      iron-icon {
        --iron-icon-width: 60%;
        --iron-icon-height: 60%;
      }

      ::slotted(:not(paper-badge, paper-tooltip)) {
        max-width: 100%;
        max-height: 100%;
      }
    `,
  ];

  static override properties: PropertyDeclarations = {
    src: { type: String },
    referrerPolicy: { type: String, attribute: 'referrerpolicy' },
    name: { type: String },
    icon: { type: String },
    size: { type: Number },
    color: { type: String },
    square: { type: Boolean, reflect: true },
    _failed: { state: true },
    _custom: { state: true },
  };

  /** La foto. Si no carga, se ven las iniciales. */
  declare src: string | null | undefined;
  /** Qué se le dice de la página a quien sirve la foto, como en `<img>`. */
  declare referrerPolicy: string | null | undefined;
  /** El nombre: de él salen las iniciales, el color y lo que se anuncia. */
  declare name: string | null | undefined;
  /** El icono que se ve si no hay foto ni nombre. */
  declare icon: string | null | undefined;
  /** El lado, en píxeles. El texto y el icono se ajustan solos. */
  declare size: number;
  /** El fondo, en lugar del que sale de `name`. */
  declare color: string | null | undefined;
  /** Con las esquinas redondeadas, en lugar de un círculo. */
  declare square: boolean;
  declare _failed: boolean;
  declare _custom: boolean;
  /** El `role` lo pone él: la página no trajo otro. */
  private _ownRole = false;
  /** El `aria-label` que puso él; uno de la página no se toca. */
  private _ownLabel: string | null = null;

  constructor() {
    super();
    this.size = 40;
    this.square = false;
    this._failed = false;
    this._custom = false;
  }

  /** Las iniciales que se muestran. */
  get initials(): string {
    return initialsOf(this.name);
  }

  /** El nombre que ponga la página con `aria-label` o un rótulo también cuenta. */
  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, 'aria-label', 'aria-labelledby'];
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    if (name.startsWith('aria-')) this._syncRole();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._ownRole ||= !this.hasAttribute('role');
    this._syncRole();
  }

  private _syncRole(): void {
    if (!this._ownRole) return;
    if (this.hasAttribute('aria-label') || this.hasAttribute('aria-labelledby')) this.setAttribute('role', 'img');
    else this.removeAttribute('role');
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('src')) this._failed = false;
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('size')) this.style.setProperty('--_size', `${Number(this.size) > 0 ? Number(this.size) : 40}px`);
    if (changed.has('name') || changed.has('color')) {
      this.style.setProperty('--_color', this.color || (this.name ? colorOf(this.name) : NAMELESS));
    }
    if (changed.has('name')) {
      const label = this.getAttribute('aria-label');
      if (label === null || label === this._ownLabel) {
        if (this.name) this.setAttribute('aria-label', this.name);
        else this.removeAttribute('aria-label');
        this._ownLabel = this.name || null;
      }
    }
  }

  override render() {
    const photo = this.src && !this._failed;
    const letters = this.initials;
    return html`<span class="disc" part="avatar"
      >${this._custom
        ? nothing
        : photo
          ? html`<img part="image" referrerpolicy=${this.referrerPolicy || nothing} src=${this.src!} alt="" @error=${() => (this._failed = true)} />`
          : letters
            ? html`<span class="initials" part="initials">${letters}</span>`
            : this.icon
              ? html`<iron-icon icon=${this.icon}></iron-icon>`
              : nothing}<slot @slotchange=${this._onSlot}></slot
    ></span>`;
  }

  private _onSlot(event: Event): void {
    const slot = event.target as HTMLSlotElement;
    this._custom = slot.assignedNodes({ flatten: true }).some((node) => {
      if (node instanceof Element) return !isHelper(node) && !node.matches('paper-badge, paper-tooltip');
      return (node.textContent ?? '').trim() !== '';
    });
  }
}

if (!customElements.get('paper-avatar')) customElements.define('paper-avatar', PaperAvatar);

declare global {
  interface HTMLElementTagNameMap {
    'paper-avatar': PaperAvatar;
  }
}
