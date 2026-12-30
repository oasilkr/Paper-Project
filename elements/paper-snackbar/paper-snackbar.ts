/**
 * `paper-snackbar`: un aviso breve con una acción, que se pone en cola.
 *
 * Propio de Paper, sobre `paper-toast`. El funcionamiento se adapta de las
 * snackbars de Material Design 3: un mensaje, una acción opcional («Deshacer»),
 * un botón de cerrar y, si salen varias, de una en una. El aspecto es el de
 * Paper.
 */
import { css, html, nothing, type PropertyDeclarations } from 'lit';
import '../paper-button/paper-button.js';
import '../paper-icon-button/paper-icon-button.js';
import { PaperToast, type PaperToastOptions } from '../paper-toast/paper-toast.js';
import './paper-snackbar-icons.js';

let active: PaperSnackbar | null = null;
const waiting: Array<{ snackbar: PaperSnackbar; options: string | PaperToastOptions | undefined }> = [];

/** El abierto terminó: sale el siguiente que siga en la página. */
function showNext(): void {
  active = null;
  let next = waiting.shift();
  while (next && !next.snackbar.isConnected) next = waiting.shift();
  if (next) next.snackbar.show(next.options);
}

/**
 * ```html
 * <paper-snackbar id="aviso" text="Mensaje archivado" action="Deshacer" closeable></paper-snackbar>
 * <script>
 *   aviso.addEventListener('snackbar-action', () => restaurar());
 *   aviso.show();
 * </script>
 * ```
 *
 * Todo lo de `paper-toast` sirve aquí (`text`, `duration`, `show()`, `hide()`,
 * `opened`, el contenido propio después del texto). Además:
 *
 * - Un botón de acción, que cierra el aviso, y otro para cerrarlo sin más.
 * - Dura 4 segundos en vez de 3.
 * - **Cola**: `show()` con otro aviso abierto lo deja esperando, y sale cuando
 *   el de delante se cierra. Mientras espera, `show()` otra vez solo cambia lo
 *   que mostrará.
 *
 * Eventos: `snackbar-action` (se ha pulsado la acción).
 *
 * Variables: `--paper-snackbar-background` (el fondo),
 * `--paper-snackbar-color` (el texto y el botón de cerrar) y
 * `--paper-snackbar-action-color` (la acción).
 *
 * Partes: `label` (el texto), `action` (el botón de la acción) y `close` (el
 * botón de cerrar).
 *
 * @slot - Lo que va después del texto y antes de los botones.
 */
export class PaperSnackbar extends PaperToast {
  static override styles = css`
    ${PaperToast.styles}

      :host {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: min(344px, 100vw - 24px);
        max-width: calc(100vw - 24px);
        min-height: 48px;
        padding: 6px 8px 6px 16px;
        border-radius: 4px;
        background-color: var(--paper-snackbar-background, light-dark(#313033, #424242));
        color: var(--paper-snackbar-color, #f4eff4);
        box-shadow:
          0 3px 5px -1px rgba(0, 0, 0, 0.2),
          0 6px 10px 0 rgba(0, 0, 0, 0.14),
          0 1px 18px 0 rgba(0, 0, 0, 0.12);
      }

      :host(.fit-bottom) {
        min-width: 0;
      }

      #label {
        flex: 1;
        min-width: 0;
        padding: 8px 0;
        line-height: 20px;
      }

      paper-button {
        flex: none;
        margin: 0;
        color: var(--paper-snackbar-action-color, #cfbcff);
      }

      paper-icon-button {
        flex: none;
        color: var(--paper-snackbar-color, #f4eff4);
      }
  `;

  static override properties: PropertyDeclarations = {
    action: { type: String },
    closeable: { type: Boolean },
    closeLabel: { type: String, attribute: 'close-label' },
  };

  /** El texto del botón de acción. Sin él, no hay botón. */
  declare action: string | null | undefined;
  /** Pone un botón para cerrarlo. */
  declare closeable: boolean;
  /** El nombre del botón de cerrar. */
  declare closeLabel: string;

  constructor() {
    super();
    this.duration = 4000;
    this.closeable = false;
    this.closeLabel = 'Cerrar';
    this.addEventListener('iron-overlay-closed', this._onClosed);
  }

  /** Los avisos que esperan su turno. */
  static get pending(): number {
    return waiting.length;
  }

  /** Lo pone en la cola si hay otro delante. */
  override show(options?: string | PaperToastOptions): void {
    if (active && active !== this && active.opened) {
      const queued = waiting.find((entry) => entry.snackbar === this);
      if (queued) queued.options = options;
      else waiting.push({ snackbar: this, options });
      return;
    }
    active = this;
    super.show(options);
  }

  /** Lo cierra o, si espera, lo saca de la cola. */
  override hide(): void {
    // Cerrar uno que espera, lo saca de la cola.
    const index = waiting.findIndex((entry) => entry.snackbar === this);
    if (index >= 0) waiting.splice(index, 1);
    super.hide();
  }

  override disconnectedCallback(): void {
    const index = waiting.findIndex((entry) => entry.snackbar === this);
    if (index >= 0) waiting.splice(index, 1);
    super.disconnectedCallback();
    if (active === this) showNext();
  }

  override render() {
    return html`<span id="label" part="label">${this.text}</span><slot></slot>${this.action
        ? html`<paper-button part="action" @click=${this._onAction}>${this.action}</paper-button>`
        : nothing}${this.closeable
        ? html`<paper-icon-button part="close" icon="paper-snackbar:close" aria-label=${this.closeLabel} @click=${() => this.hide()}></paper-icon-button>`
        : nothing}`;
  }

  private _onAction(): void {
    this.dispatchEvent(new CustomEvent('snackbar-action', { bubbles: true, composed: true }));
    this.hide();
  }

  private readonly _onClosed = (event: Event): void => {
    if (event.target !== this || active !== this) return;
    showNext();
  };
}

if (!customElements.get('paper-snackbar')) customElements.define('paper-snackbar', PaperSnackbar);

declare global {
  interface HTMLElementTagNameMap {
    'paper-snackbar': PaperSnackbar;
  }
}
