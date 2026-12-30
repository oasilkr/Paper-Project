/**
 * `paper-step`: un paso de `paper-stepper`, y la cabecera que comparten.
 *
 * Propio de Paper. El funcionamiento se adapta de `mat-step` de Angular
 * Material (MIT, Google LLC); el aspecto es propio, con piezas de Paper:
 * `paper-ripple`, `iron-icon` e `iron-collapse`.
 */
import { LitElement, css, html, nothing, type PropertyDeclarations, type TemplateResult } from 'lit';
import { forcedEdge } from '../paper-styles/forced-colors.js';
import '../iron-collapse/iron-collapse.js';
import '../iron-icon/iron-icon.js';
import '../iron-icons/iron-icons.js';
import '../paper-ripple/paper-ripple.js';

export type StepState = 'current' | 'done' | 'error' | 'idle';

/** Lo que la cabecera de un paso necesita saber. */
export interface StepInfo {
  index: number;
  label: string;
  /** Texto pequeño bajo el nombre: «Opcional» o el mensaje de error. */
  note: string;
  state: StepState;
  /** El estado con palabras, para el lector de pantalla: «Hecho», «Error» o nada. */
  status: string;
  icon: string;
  /** Se puede ir a él con un clic. */
  reachable: boolean;
  /** Es el paso elegido, y la parada del tabulador entre las cabeceras. */
  selected: boolean;
  bottom: boolean;
}

/** Lo que un paso pide a su `paper-stepper`. */
export interface StepOwner extends HTMLElement {
  vertical: boolean;
  noAnimation: boolean;
  infoOf(step: PaperStep): StepInfo | null;
  select(index: number): boolean;
}

/** El `paper-stepper` del que `step` es hijo directo. */
export const stepperOf = (step: Element): StepOwner | null => {
  const parent = step.parentElement;
  return parent?.localName === 'paper-stepper' && 'infoOf' in parent ? (parent as StepOwner) : null;
};

/**
 * El fondo del foco es para quien usa el teclado: lo decide cómo llegó el foco,
 * igual que en los botones. Con `:focus-visible` a secas, tras un clic lo
 * encendería cualquier tecla.
 */
const markFocus = (event: Event): void => {
  const header = event.currentTarget as HTMLElement;
  header.toggleAttribute('data-keyboard-focus', event.type === 'focus' && header.matches(':focus-visible'));
};

/**
 * Cabecera de un paso: círculo con número o icono, nombre y nota. `panel` es lo
 * que enseña. Si es un elemento (en horizontal está en otro árbol), la cabecera
 * es su pestaña; si es un `id` (en vertical va justo debajo), un botón que lo
 * despliega.
 */
export function renderStepHeader(info: StepInfo, panel: string | Element, onClick: () => void): TemplateResult {
  const symbol =
    info.icon ||
    (info.state === 'error' ? 'icons:warning' : info.state === 'done' ? 'icons:check' : '');
  const tab = typeof panel !== 'string';
  return html`<button
    type="button"
    class="step-header ${info.state} ${info.bottom ? 'bottom' : ''}"
    part="header ${info.state}"
    role=${tab ? 'tab' : nothing}
    data-index=${info.index}
    tabindex=${info.selected ? '0' : '-1'}
    aria-selected=${tab ? String(info.selected) : nothing}
    aria-expanded=${tab ? nothing : String(info.selected)}
    aria-current=${!tab && info.selected ? 'step' : nothing}
    .ariaControlsElements=${tab ? [panel] : nothing}
    aria-controls=${tab ? nothing : panel}
    aria-disabled=${String(!info.reachable)}
    @click=${onClick}
    @focus=${markFocus}
    @blur=${markFocus}
    @pointerdown=${markFocus}
  >
    <span class="step-number" part="number" aria-hidden="true">
      ${symbol ? html`<iron-icon icon=${symbol}></iron-icon>` : info.index + 1}
    </span>
    <span class="step-text">
      <span class="step-label" part="label">${info.label}</span>
      ${info.status ? html`<span class="step-status">${info.status}</span>` : nothing}
      ${info.note ? html`<span class="step-note" part="note">${info.note}</span>` : nothing}
    </span>
    <paper-ripple ?noink=${!info.reachable}></paper-ripple>
  </button>`;
}

/** No se ve, pero el lector de pantalla lo lee. */
export const stepUnseenStyles = css`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
`;

/**
 * Aspecto de las cabeceras. Variables: `--paper-stepper-active-color`
 * (`--primary-color`), `--paper-stepper-line-color` (`--divider-color`),
 * `--paper-stepper-error-color` (`--error-color`).
 */
export const stepHeaderStyles = css`
  .step-header {
    --_active: var(--paper-stepper-active-color, var(--primary-color, light-dark(#3f51b5, #9fa8da)));
    --_line: var(--paper-stepper-line-color, var(--divider-color, light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.16))));
    --_error: var(--paper-stepper-error-color, var(--error-color, light-dark(#dd2c00, #ff8a65)));
    position: relative;
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-width: 0;
    box-sizing: border-box;
    margin: 0;
    padding: 8px;
    border: 0;
    border-radius: 0;
    background: none;
    font: inherit;
    font-size: 13px;
    line-height: normal;
    color: var(--secondary-text-color, light-dark(#737373, #bcbcbc));
    text-align: start;
    cursor: pointer;
    outline: none;
  }

  .step-header[aria-disabled='true'] {
    cursor: default;
  }

  .step-header[data-keyboard-focus] {
    background: var(--paper-stepper-focus-color, light-dark(rgba(0, 0, 0, 0.06), rgba(255, 255, 255, 0.1)));
  }

  .step-header.current {
    color: var(--_active);
    font-weight: 500;
  }

  .step-header.done {
    color: var(--primary-text-color, light-dark(#212121, #fff));
  }

  .step-header.error {
    color: var(--_error);
  }

  .step-header.bottom {
    flex-direction: column;
    gap: 4px;
    text-align: center;
  }

  .step-number {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: var(--_line);
    color: var(--primary-text-color, light-dark(#212121, #fff));
    font-size: 12px;
    font-weight: 400;
    --iron-icon-width: 16px;
    --iron-icon-height: 16px;
  }

  .current .step-number,
  .done .step-number {
    background: var(--_active);
    color: light-dark(#fff, #212121);
  }

  .error .step-number {
    background: none;
    color: var(--_error);
    --iron-icon-width: 22px;
    --iron-icon-height: 22px;
  }

  .step-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .step-label,
  .step-note {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .step-status {
    ${stepUnseenStyles}
  }

  .step-note {
    font-size: 11px;
    font-weight: 400;
    color: var(--secondary-text-color, light-dark(#737373, #bcbcbc));
  }

  .error .step-note {
    color: var(--_error);
  }

  paper-ripple {
    color: var(--_active);
  }

  @media (forced-colors: active) {
    .step-number {
      ${forcedEdge}
    }

    .current .step-number,
    .done .step-number {
      forced-color-adjust: none;
      background: Highlight;
      color: HighlightText;
    }

    .step-header[data-keyboard-focus] {
      outline: 2px solid Highlight;
      outline-offset: -2px;
    }
  }
`;

let panels = 0;

/**
 * `<paper-step label="Cliente">…</paper-step>`, dentro de un `paper-stepper`.
 *
 * - `label`: nombre en la cabecera.
 * - `optional`: se puede dejar sin completar aunque el `paper-stepper` sea
 *   `linear`; la cabecera dice «Opcional».
 * - `completed`: hecho. Lo pone solo el `paper-stepper` al salir hacia
 *   adelante con su contenido válido; también se puede poner a mano.
 * - `no-edit`: una vez hecho no se vuelve a él.
 * - `error` y `error-message`: marca el paso con error. También se marca solo
 *   cuando un `linear` no deja salir por un campo no válido.
 * - `icon`: otro icono en el círculo, en lugar del número.
 *
 * El contenido válido es el de sus campos: los que tengan `validate()` e
 * `invalid` (`paper-input`, `iron-form`, `paper-dropdown-menu`…).
 *
 * Un clic en algo con `stepper-next`, `stepper-previous` o `stepper-reset`
 * pasa de paso sin JavaScript.
 *
 * Variables: `--paper-stepper-active-color` (el color del paso actual y de los
 * hechos; si no, el principal), `--paper-stepper-line-color` (el de la raya y los
 * círculos de los pendientes; si no, el de las líneas del tema),
 * `--paper-stepper-error-color` (el de un paso con error; si no, el de los
 * errores del tema), `--paper-stepper-focus-color` (el fondo de la cabecera con
 * el foco del teclado), `--paper-stepper-duration` (lo que tarda en
 * entrar el contenido, 200ms).
 *
 * Partes (con `vertical`; en horizontal son del `paper-stepper`): `header`,
 * `current`, `done`, `error` e `idle` (la cabecera y su estado), `number` (el
 * círculo), `label` y `note` (la segunda línea).
 *
 * @slot - El contenido del paso.
 */
export class PaperStep extends LitElement {
  static override properties: PropertyDeclarations = {
    label: { type: String },
    optional: { type: Boolean, reflect: true },
    completed: { type: Boolean, reflect: true },
    noEdit: { type: Boolean, attribute: 'no-edit', reflect: true },
    error: { type: Boolean, reflect: true },
    errorMessage: { type: String, attribute: 'error-message' },
    icon: { type: String },
    active: { type: Boolean, reflect: true },
    vertical: { type: Boolean, reflect: true },
  };

  static override styles = [
    stepHeaderStyles,
    css`
      :host {
        display: block;
      }

      :host([hidden]),
      :host(:not([vertical]):not([active])) {
        display: none !important;
      }

      :host(:not([vertical])) .panel {
        animation: paper-step-in var(--paper-stepper-duration, 200ms) ease-out;
      }

      .panel.still {
        animation: none;
      }

      @keyframes paper-step-in {
        from {
          opacity: 0;
          transform: translateX(16px);
        }
      }

      /* Vertical: la línea que une los círculos pasa junto al contenido. */
      .track {
        margin-inline-start: 19.5px;
        padding-inline-start: 23.5px;
        min-height: 12px;
        border-inline-start: 1px solid var(--paper-stepper-line-color, var(--divider-color, light-dark(rgba(0, 0, 0, 0.12), rgba(255, 255, 255, 0.16))));
      }

      :host(:last-of-type) .track {
        border-color: transparent;
        min-height: 0;
      }

      .body {
        padding: 8px 0 16px;
      }

      @media (prefers-reduced-motion: reduce) {
        :host(:not([vertical])) .panel {
          animation: none;
        }
      }
    `,
  ];

  declare label: string;
  declare optional: boolean;
  declare completed: boolean;
  declare noEdit: boolean;
  declare error: boolean;
  declare errorMessage: string | undefined;
  declare icon: string | undefined;
  /** Es el paso elegido; lo pone el `paper-stepper`. */
  declare active: boolean;
  /** Lo pone el `paper-stepper` cuando es vertical. */
  declare vertical: boolean;

  /** Ya se intentó salir de él: desde entonces se le marcan los errores. */
  interacted = false;
  /** Su contenido no era válido la última vez que se miró. */
  invalid = false;
  /** El `role` lo pone él: el autor no trajo otro. */
  private _ownRole = false;

  constructor() {
    super();
    this.label = '';
    this.optional = false;
    this.completed = false;
    this.noEdit = false;
    this.error = false;
    this.active = false;
    this.vertical = false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.id ||= `paper-step-${++panels}`;
    this._ownRole ||= !this.hasAttribute('role');
    this._syncRole();
  }

  override updated(): void {
    this._syncRole();
  }

  /** En vertical lleva dentro su cabecera: el panel es solo lo que se despliega. */
  private _syncRole(): void {
    const plain = this._ownRole && this.vertical;
    if (this._ownRole) this.setAttribute('role', plain ? 'presentation' : 'tabpanel');
    if (plain) this.removeAttribute('aria-label');
    else if (this.label) this.setAttribute('aria-label', this.label);
  }

  /** Tiene campos que comprobar. */
  get hasFields(): boolean {
    return fieldsOf(this).length > 0;
  }

  /** Comprueba los campos del paso; `true` si todos son válidos. */
  validate(): boolean {
    let valid = true;
    for (const field of fieldsOf(this)) if (field.validate() === false) valid = false;
    this.invalid = !valid;
    return valid;
  }

  /** Si estaba en rojo y ya no le queda ningún campo mal, deja de estarlo; `true` si cambió. */
  _clearMended(): boolean {
    if (!this.invalid || fieldsOf(this).some((field) => field.invalid)) return false;
    this.invalid = false;
    return true;
  }

  /** Olvida lo hecho: vuelve al estado inicial y vacía sus formularios. */
  reset(): void {
    this.interacted = false;
    this.invalid = false;
    for (const form of this.querySelectorAll<HTMLElement & { reset?: () => void }>('iron-form')) form.reset?.();
  }

  override render() {
    const owner = stepperOf(this);
    if (!this.vertical || !owner) return html`<div class="panel ${owner?.noAnimation ? 'still' : ''}"><slot></slot></div>`;
    const info = owner.infoOf(this);
    return html`
      ${info ? renderStepHeader(info, 'panel', () => owner.select(info.index)) : nothing}
      <div class="track">
        <iron-collapse id="panel" aria-label=${this.label || nothing} .opened=${this.active} .noAnimation=${owner.noAnimation} ?inert=${!this.active}>
          <div class="body"><slot></slot></div>
        </iron-collapse>
      </div>
    `;
  }
}

type Field = HTMLElement & { validate(): boolean; invalid: boolean };

/** Campos del paso: los de un paso o un `paper-stepper` interior no cuentan. */
function fieldsOf(step: PaperStep): Field[] {
  return [...step.querySelectorAll('*')].filter(
    (element): element is Field =>
      typeof (element as Partial<Field>).validate === 'function' &&
      'invalid' in element &&
      element.closest('paper-step') === step &&
      !element.closest('[slot="dropdown-content"]'),
  );
}

if (!customElements.get('paper-step')) customElements.define('paper-step', PaperStep);

declare global {
  interface HTMLElementTagNameMap {
    'paper-step': PaperStep;
  }
}
