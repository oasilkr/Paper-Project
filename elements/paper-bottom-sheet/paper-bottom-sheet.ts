/**
 * `paper-bottom-sheet` sobre Lit: una hoja que sube desde abajo con opciones
 * o contenido.
 *
 * Propio de Paper: Polymer no tiene hoja inferior. El funcionamiento se adapta
 * de `MatBottomSheet` de Angular Material (MIT, Google LLC): fondo oscuro,
 * cierre con Escape o con un clic fuera, foco dentro y de vuelta al cerrar, y
 * un resultado al cerrar. El resto es de `paper-dialog`, del que hereda.
 */
import { css, type PropertyDeclarations, type PropertyValues } from 'lit';
import { syncScrollerStop } from '../iron-overlay-behavior/iron-focusables-helper.js';
import { PaperDialog } from '../paper-dialog/paper-dialog.js';
import { paperDialogSharedStyles } from '../paper-dialog-behavior/paper-dialog-shared-styles.js';

/**
 * ```html
 * <paper-button id="share">Compartir</paper-button>
 * <paper-bottom-sheet for="share">
 *   <paper-listbox>
 *     <paper-item dialog-confirm value="correo">Correo</paper-item>
 *     <paper-item dialog-confirm value="enlace">Copiar enlace</paper-item>
 *   </paper-listbox>
 * </paper-bottom-sheet>
 * ```
 *
 * Como `paper-dialog`: `for="id"` la abre sin script; `opened`, `open()`,
 * `close()`; `dialog-confirm` y `dialog-dismiss` la cierran; `modal`;
 * `no-cancel-on-esc-key`, `no-cancel-on-outside-click`; eventos
 * `iron-overlay-opened` y `iron-overlay-closed`. Diferencias:
 *
 * - Sale pegada al borde de abajo, a todo el ancho hasta 640 px, y sube
 *   deslizándose.
 * - Con fondo oscuro, y devuelve el foco al cerrar.
 * - Resultado: al cerrar con un clic en algo con `dialog-confirm` o
 *   `dialog-dismiss`, `closingReason.value` es su `value` (si no tiene, su
 *   `id` o su texto).
 *   `dismiss(value)` cierra con ese valor.
 * - No pasa del 80 % del alto de la ventana; lo demás se desplaza dentro. Si no lleva nada a lo que llegar con Tab, Tab llega a ella,
 *   para las flechas.
 *
 * Variables: `--paper-bottom-sheet-max-width` (el ancho máximo),
 * `--paper-bottom-sheet-max-height` (el alto máximo),
 * `--paper-bottom-sheet-background-color` (el fondo) y
 * `--paper-bottom-sheet-radius` (las esquinas).
 *
 * @slot - Lo mismo que en `paper-dialog`, o una lista de opciones.
 */
export class PaperBottomSheet extends PaperDialog {
  static override properties: PropertyDeclarations = {
    noBackdrop: { type: Boolean, attribute: 'no-backdrop' },
    noRestoreFocus: { type: Boolean, attribute: 'no-restore-focus' },
    noAnimation: { type: Boolean, attribute: 'no-animation' },
  };

  static override styles = css`
      ${paperDialogSharedStyles}

      :host {
        position: fixed;
        box-sizing: border-box;
        width: 100%;
        max-width: var(--paper-bottom-sheet-max-width, 640px);
        max-height: var(--paper-bottom-sheet-max-height, 80vh);
        margin: 0;
        padding: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        border-radius: var(--paper-bottom-sheet-radius, 4px 4px 0 0);
        background: var(--paper-bottom-sheet-background-color, var(--paper-dialog-background-color, var(--primary-background-color, light-dark(#fff, #303030))));
      }

      /* Una lista de opciones va a todo el ancho de la hoja, sin márgenes. */
      :host > ::slotted(:is(paper-listbox, paper-menu, iron-selector)) {
        margin: 0 !important;
        padding: 8px 0;
      }
    `;

  /** Quita el fondo oscuro. */
  declare noBackdrop: boolean;
  /** Al cerrar no devuelve el foco. */
  declare noRestoreFocus: boolean;
  /** Aparece y se va sin deslizarse. */
  declare noAnimation: boolean;

  private _motion: Animation | null = null;

  constructor() {
    super();
    this.noBackdrop = false;
    this.noRestoreFocus = false;
    this.noAnimation = false;
    this.withBackdrop = true;
    this.restoreFocusOnClose = true;
    // Antes que el de `paper-dialog`: guarda el valor de lo que la cierra.
    this.addEventListener('click', this._onResultClick, true);
  }

  /** Cierra con `value` como resultado (`closingReason.value`). */
  dismiss(value?: unknown): void {
    this.closingReason = { ...this.closingReason, confirmed: true, value };
    this.close();
  }

  override willUpdate(changed: PropertyValues): void {
    // Solo si se tocó: `with-backdrop` puesto a mano también vale.
    if (changed.has('noBackdrop') && (this.noBackdrop || changed.get('noBackdrop') === true)) this.withBackdrop = !this.noBackdrop;
    if (changed.has('noRestoreFocus')) this.restoreFocusOnClose = !this.noRestoreFocus;
    super.willUpdate(changed);
  }

  /** Abajo, centrada: no se coloca junto a nada. */
  override fit(): void {
    Object.assign(this.style, { left: '0', right: '0', bottom: '0', top: 'auto', marginInline: 'auto' });
    syncScrollerStop(this, this);
  }

  /** No hace nada: siempre va en el mismo sitio. */
  override resetFit(): void {
    /* Nada que quitar: `fit()` siempre deja lo mismo. */
  }

  protected override _openedChanged(): void {
    // La respuesta de la vez anterior no vale para esta.
    if (this.opened && this.closingReason && 'value' in this.closingReason) {
      const { value, ...rest } = this.closingReason;
      this.closingReason = rest;
    }
    this._motion?.cancel();
    this._motion = null;
    super._openedChanged();
  }

  protected override _renderOpened(): void {
    if (!this._slide(['translateY(100%)', 'none'], 'cubic-bezier(0, 0, 0.2, 1)', 225)) this._finishRenderOpened();
  }

  protected override _renderClosed(): void {
    if (!this._slide(['none', 'translateY(100%)'], 'cubic-bezier(0.4, 0, 1, 1)', 195)) this._finishRenderClosed();
  }

  /** Desliza la hoja; `false` si no hay que moverla. */
  private _slide(frames: [string, string], easing: string, duration: number): boolean {
    if (this.noAnimation || this.animation === 'none' || matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    const opening = this.opened;
    const motion = this.animate(
      frames.map((transform) => ({ transform })),
      { duration, easing },
    );
    this._motion = motion;
    motion.finished.then(
      () => {
        if (this._motion !== motion || this.opened !== opening) return;
        this._motion = null;
        if (opening) this._finishRenderOpened();
        else this._finishRenderClosed();
      },
      () => undefined,
    );
    return true;
  }

  private readonly _onResultClick = (event: Event): void => {
    for (const node of event.composedPath()) {
      if (node === this) return;
      if (!(node instanceof Element) || !node.matches('[dialog-confirm], [dialog-dismiss]')) continue;
      if (node.hasAttribute('disabled')) return;
      const value = node.getAttribute('value') ?? (node.id || node.textContent?.trim() || undefined);
      this.closingReason = { ...this.closingReason, value };
      return;
    }
  };
}

if (!customElements.get('paper-bottom-sheet')) customElements.define('paper-bottom-sheet', PaperBottomSheet);

declare global {
  interface HTMLElementTagNameMap {
    'paper-bottom-sheet': PaperBottomSheet;
  }
}
