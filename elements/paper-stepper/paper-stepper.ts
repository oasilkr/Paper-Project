/**
 * `paper-stepper` sobre Lit: un trabajo en pasos, con cabeceras numeradas.
 *
 * Propio de Paper: Polymer no tiene pasos. El funcionamiento se adapta de
 * `mat-stepper` de Angular Material (MIT, Google LLC): horizontal y vertical,
 * `linear`, pasos opcionales, no editables y con error, y el teclado de las
 * cabeceras. El aspecto es propio: las cabeceras horizontales son pestañas
 * con una raya de 3 px que se colorea en los pasos hechos y en el actual.
 */
import { LitElement, css, html, type PropertyDeclarations } from 'lit';
import { isAside, pressPath } from '../iron-behaviors/composition.js';
import { notify } from '../iron-behaviors/element-link.js';
import { PaperStep, stepperOf, renderStepHeader, stepHeaderStyles, stepUnseenStyles, type StepInfo, type StepOwner, type StepState } from './paper-step.js';

export { PaperStep } from './paper-step.js';

export type StepLabelPosition = 'end' | 'bottom';
export type StepHeaderPosition = 'top' | 'bottom';

export interface StepperChangeDetail {
  selected: number;
  previous: number;
}

const COMMANDS = '[stepper-next], [stepper-previous], [stepper-reset]';

/**
 * ```html
 * <paper-stepper linear>
 *   <paper-step label="Cliente">
 *     <paper-input label="Nombre" required></paper-input>
 *     <paper-button stepper-next>Siguiente</paper-button>
 *   </paper-step>
 *   <paper-step label="Confirmar">…</paper-step>
 * </paper-stepper>
 * ```
 *
 * - `selected`: índice del paso elegido (0 al principio). Cambia con un clic
 *   en una cabecera, con los botones o con `next()`, `previous()`,
 *   `select(i)` y `reset()`.
 * - `vertical`: las cabeceras en columna y el contenido de cada paso debajo
 *   de la suya, que se abre con `iron-collapse`.
 * - `linear`: no deja avanzar mientras el paso actual, o uno anterior que no
 *   sea `optional`, tenga campos no válidos. Los campos se marcan solos.
 * - `label-position="bottom"`: el nombre bajo el círculo (horizontal).
 * - `header-position="bottom"`: las cabeceras debajo del contenido
 *   (horizontal).
 * - `optional-label`: el texto de los pasos opcionales («Opcional»).
 * - `completed-label` y `error-label`: lo que dice el lector de pantalla de un
 *   paso hecho («Hecho») y de uno con error («Error»), que a la vista solo se
 *   distinguen por el icono y el color.
 * - `no-animation`: sin movimiento al cambiar de paso.
 *
 * En poco ancho (menos de 600 px), las cabeceras horizontales muestran solo
 * el número, salvo la del paso actual.
 *
 * Botones, sin JavaScript: un clic en algo con `stepper-next`,
 * `stepper-previous` o `stepper-reset` dentro del `paper-stepper`.
 *
 * Teclado en las cabeceras: flechas (izquierda y derecha, o arriba y abajo en
 * vertical, dando la vuelta), Inicio y Fin mueven el foco; Intro y Espacio
 * eligen. Para los lectores de pantalla son pestañas; en vertical, donde el
 * contenido va entre ellas, botones que abren su paso.
 *
 * Eventos: `selected-changed` y `paper-stepper-change` (`detail`:
 * `{ selected, previous }`). Si al recibirlos la página devuelve `selected` a
 * su paso, el cambio no vale: ese paso no queda hecho.
 *
 * Los colores se cambian con las variables de `paper-step`, puestas aquí.
 *
 * Partes (sin `vertical`): `headers` (la fila de cabeceras), `content`, y las de
 * `paper-step`, que son las de cada cabecera.
 *
 * @slot - Los `paper-step`.
 */
export class PaperStepper extends LitElement implements StepOwner {
  static override properties: PropertyDeclarations = {
    selected: { type: Number, reflect: true },
    vertical: { type: Boolean, reflect: true },
    linear: { type: Boolean, reflect: true },
    labelPosition: { type: String, attribute: 'label-position' },
    headerPosition: { type: String, attribute: 'header-position' },
    optionalLabel: { type: String, attribute: 'optional-label' },
    completedLabel: { type: String, attribute: 'completed-label' },
    errorLabel: { type: String, attribute: 'error-label' },
    noAnimation: { type: Boolean, attribute: 'no-animation' },
    _steps: { state: true },
  };

  static override styles = [
    stepHeaderStyles,
    css`
      :host {
        display: block;
      }

      :host([hidden]) {
        display: none !important;
      }

      .headers {
        container-type: inline-size;
        display: flex;
        gap: 4px;
        margin: 0 0 16px;
        overflow-x: auto;
      }

      .headers.below {
        margin: 16px 0 0;
      }

      .headers > .step-header {
        flex: 1 1 0;
        border-bottom: 3px solid var(--_line);
      }

      .headers > .step-header.current,
      .headers > .step-header.done {
        border-bottom-color: var(--_active);
      }

      .headers > .step-header.error {
        border-bottom-color: var(--_error);
      }

      @container (max-width: 600px) {
        /* No se ve, pero sigue siendo el nombre de la pestaña. */
        .headers > .step-header:not([aria-selected='true']) .step-text {
          ${stepUnseenStyles}
        }

        .headers > .step-header:not(.bottom) {
          justify-content: center;
        }

        .headers > .step-header:not([aria-selected='true']) {
          min-width: min-content;
        }

        /* Primero, lo que ocupa su nombre; de lo que sobra, más que los demás. */
        .headers > .step-header[aria-selected='true'] {
          flex: 3 1 max-content;
          justify-content: flex-start;
        }
      }
    `,
  ];

  declare selected: number;
  declare vertical: boolean;
  declare linear: boolean;
  declare labelPosition: StepLabelPosition;
  declare headerPosition: StepHeaderPosition;
  declare optionalLabel: string;
  declare completedLabel: string;
  declare errorLabel: string;
  declare noAnimation: boolean;
  declare private _steps: PaperStep[];

  /** Pasos que marcó como hechos este elemento (y que `reset()` desmarca). */
  private readonly _autoCompleted = new WeakSet<PaperStep>();

  constructor() {
    super();
    this.selected = 0;
    this.vertical = false;
    this.linear = false;
    this.labelPosition = 'end';
    this.headerPosition = 'top';
    this.optionalLabel = 'Opcional';
    this.completedLabel = 'Hecho';
    this.errorLabel = 'Error';
    this.noAnimation = false;
    this._steps = [];
    this.addEventListener('click', this._onCommand);
    this.addEventListener('keydown', this._onKey);
    for (const type of ['input', 'change', 'iron-select', 'iron-deselect']) this.addEventListener(type, this._onEdit);
  }

  /** Sus pasos, en orden. */
  get steps(): PaperStep[] {
    return [...this.children].filter((child): child is PaperStep => child.localName === 'paper-step');
  }

  /** El paso elegido. */
  get selectedStep(): PaperStep | null {
    return this.steps[this.selected] ?? null;
  }

  /** Cambios en los pasos que se ven en las cabeceras, y campos que dejan de estar mal o que ya no están. */
  private readonly _stepObserver = new MutationObserver((records) => {
    const mended = this.steps.filter((step) => step._clearMended()).length > 0;
    if (mended || records.some((record) => record.target === this || (record.target as Element).parentElement === this)) this._refresh();
  });

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) this.setAttribute('role', 'group');
    this._steps = this.steps;
    this._stepObserver.observe(this, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['label', 'optional', 'completed', 'no-edit', 'error', 'error-message', 'icon', 'invalid'],
    });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._stepObserver.disconnect();
  }

  /** Va al paso `index` si se puede; `true` si llegó. */
  select(index: number): boolean {
    const steps = this.steps;
    if (index < 0 || index >= steps.length || index === this.selected) return false;
    if (!this._canReach(index, true)) {
      // No deja salir: desde ahora el paso muestra sus errores.
      const current = steps[this.selected];
      if (current) current.interacted = true;
      this._refresh();
      return false;
    }
    this._go(index);
    return true;
  }

  /** Va al paso siguiente si se puede; `true` si llegó. */
  next(): boolean {
    return this.select(Math.min(this.selected + 1, this.steps.length - 1));
  }

  /** Vuelve al paso anterior si se puede; `true` si llegó. */
  previous(): boolean {
    return this.select(Math.max(this.selected - 1, 0));
  }

  /** Vuelve al primer paso y olvida lo hecho. */
  reset(): void {
    for (const step of this.steps) {
      step.reset();
      if (this._autoCompleted.has(step)) this._markDone(step, false);
    }
    if (this.selected !== 0) this._go(0);
    else this._refresh();
  }

  /** Lo que se ve de un paso en su cabecera. Lo usa `paper-step`. */
  infoOf(step: PaperStep): StepInfo | null {
    const index = this.steps.indexOf(step);
    if (index < 0) return null;
    const state = this._stateOf(step, index);
    const failed = state === 'error';
    return {
      index,
      label: step.label,
      note: failed && step.errorMessage ? step.errorMessage : step.optional ? this.optionalLabel : '',
      state,
      status: failed ? this.errorLabel : state === 'done' ? this.completedLabel : '',
      icon: step.icon ?? '',
      reachable: index === this.selected || this._canReach(index, false),
      selected: index === this._clamped,
      bottom: !this.vertical && this.labelPosition === 'bottom',
    };
  }

  protected override updated(): void {
    this._syncSteps();
  }

  override render() {
    if (this.vertical) return html`<slot @slotchange=${this._onSlot}></slot>`;
    const below = this.headerPosition === 'bottom';
    const headers = html`<div class="headers ${below ? 'below' : ''}" part="headers" role="tablist" aria-orientation="horizontal">
      ${this._steps.map((step) => {
        const info = this.infoOf(step);
        return info ? renderStepHeader(info, step, () => this.select(info.index)) : '';
      })}
    </div>`;
    const content = html`<div part="content"><slot @slotchange=${this._onSlot}></slot></div>`;
    return below ? html`${content}${headers}` : html`${headers}${content}`;
  }

  /** `selected` dentro de los pasos que hay. */
  private get _clamped(): number {
    return Math.max(0, Math.min(this.selected, this.steps.length - 1));
  }

  private _stateOf(step: PaperStep, index: number): StepState {
    if (step.error || (step.interacted && step.invalid && !step.optional)) return 'error';
    if (index === this._clamped) return 'current';
    return step.completed ? 'done' : 'idle';
  }

  /**
   * Si se puede ir al paso `index`. Con `checking`, comprueba de verdad el
   * paso actual (marca sus campos); sin él, solo mira lo que se sabe.
   */
  private _canReach(index: number, checking: boolean): boolean {
    const steps = this.steps;
    const target = steps[index];
    if (!target) return false;
    if (target.completed && target.noEdit) return false;
    if (index < this.selected || !this.linear) return true;
    for (let i = 0; i < index; i++) {
      const step = steps[i]!;
      if (step.optional) continue;
      if (i === this.selected) {
        // Sin comprobar, un paso con campos solo pasa si ya quedó hecho.
        if (checking ? !step.validate() : step.invalid || (!step.completed && step.hasFields)) return false;
      } else if (!this._isDone(step, checking)) return false;
    }
    return true;
  }

  /** Si lo dice la página, está hecho; si lo marcó este elemento, mientras sus campos sigan bien. */
  private _isDone(step: PaperStep, checking: boolean): boolean {
    if (!step.completed || !this._autoCompleted.has(step)) return step.completed;
    return checking ? step.validate() : !step.invalid;
  }

  private _go(index: number): void {
    const previous = this.selected;
    const leaving = this.steps[previous];
    const inside = leaving?.matches(':focus-within');
    let marked = false;
    if (leaving) {
      leaving.interacted = true;
      // Al avanzar, un paso con todo en orden queda hecho.
      marked = index > previous && !leaving.completed && leaving.validate();
      if (marked) this._markDone(leaving, true);
    }
    this.selected = index;
    notify(this, 'selected-changed', index);
    this.dispatchEvent(
      new CustomEvent<StepperChangeDetail>('paper-stepper-change', {
        detail: { selected: index, previous },
        bubbles: true,
        composed: true,
      }),
    );
    // La página lo devolvió a su paso: no ha salido de él.
    if (marked && this.selected === previous) this._markDone(leaving!, false);
    void this.updateComplete.then(() => {
      // El botón pulsado deja de verse: sin esto, el foco se perdería.
      const lost = inside && this.selected === index && (leaving!.matches(':focus-within') || !document.activeElement || document.activeElement === document.body);
      if (lost) this._headerAt(index)?.focus({ preventScroll: true });
      else this._focusInside(index);
    });
  }

  private _markDone(step: PaperStep, done: boolean): void {
    step.completed = done;
    if (done) this._autoCompleted.add(step);
    else this._autoCompleted.delete(step);
  }

  /** Si el foco estaba en una cabecera, pasa a la del paso nuevo. */
  private _focusInside(index: number): void {
    const focused = this._focusedHeader();
    if (focused !== null && focused !== index) this._headerAt(index)?.focus();
  }

  private _syncSteps(): void {
    const current = this._clamped;
    this.steps.forEach((step, index) => {
      step.vertical = this.vertical;
      step.active = index === current;
      step.requestUpdate();
    });
  }

  private _refresh(): void {
    this._steps = this.steps;
    this.requestUpdate();
    this._syncSteps();
  }

  /** Mientras un paso muestra errores, se vuelven a mirar al corregir. */
  private readonly _onEdit = (event: Event): void => {
    const step = this.selectedStep;
    if (!step || !step.interacted || !step.invalid) return;
    if (!event.composedPath().includes(step)) return;
    queueMicrotask(() => {
      step.validate();
      this._refresh();
    });
  };

  private readonly _onSlot = (): void => {
    this._steps = this.steps;
    this._syncSteps();
  };

  private _headerAt(index: number): HTMLElement | null {
    const root = this.vertical ? this.steps[index]?.renderRoot : this.renderRoot;
    if (!root) return null;
    return this.vertical
      ? root.querySelector<HTMLElement>('.step-header')
      : root.querySelectorAll<HTMLElement>('.headers > .step-header')[index] ?? null;
  }

  /** Índice de la cabecera con el foco, o `null`. */
  private _focusedHeader(): number | null {
    for (let index = 0; index < this.steps.length; index++) {
      const header = this._headerAt(index);
      if (header && header.getRootNode() instanceof ShadowRoot && (header.getRootNode() as ShadowRoot).activeElement === header) return index;
    }
    return null;
  }

  /** La cabecera de este `paper-stepper` de la que viene el evento. */
  private _headerIn(event: Event): number | null {
    for (const node of event.composedPath()) {
      if (node === this) return null;
      if (!(node instanceof HTMLElement) || !node.classList.contains('step-header')) continue;
      const root = node.getRootNode() as ShadowRoot;
      const mine = root === this.renderRoot || (root.host instanceof PaperStep && stepperOf(root.host) === this);
      return mine ? Number(node.dataset['index']) : null;
    }
    return null;
  }

  private readonly _onKey = (event: KeyboardEvent): void => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const from = this._headerIn(event);
    if (from === null) return;
    const count = this.steps.length;
    const back = this.vertical ? 'ArrowUp' : getComputedStyle(this).direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
    const forward = this.vertical ? 'ArrowDown' : back === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';
    const target =
      event.key === forward ? (from + 1) % count : event.key === back ? (from - 1 + count) % count : event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : null;
    if (target === null) return;
    event.preventDefault();
    const header = this._headerAt(target);
    if (!header) return;
    // La parada del tabulador sigue al foco hasta que se elija.
    for (let index = 0; index < count; index++) this._headerAt(index)?.setAttribute('tabindex', index === target ? '0' : '-1');
    header.focus();
  };

  /** Un clic en `stepper-next`, `stepper-previous` o `stepper-reset`. */
  private readonly _onCommand = (event: Event): void => {
    if (event.defaultPrevented) return;
    const path = pressPath(event);
    const inner = path.slice(0, Math.max(path.indexOf(this), 0)).filter((node): node is Element => node instanceof Element);
    if (inner.some((node) => node.localName === 'paper-stepper' || isAside(node))) return;
    const command = inner.find((node) => node.matches(COMMANDS));
    if (!command || command.hasAttribute('disabled')) return;
    if (command.hasAttribute('stepper-reset')) this.reset();
    else if (command.hasAttribute('stepper-next')) this.next();
    else this.previous();
  };
}

if (!customElements.get('paper-stepper')) customElements.define('paper-stepper', PaperStepper);

declare global {
  interface HTMLElementTagNameMap {
    'paper-stepper': PaperStepper;
  }
}
