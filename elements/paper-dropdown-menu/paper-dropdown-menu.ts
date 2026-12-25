/**
 * `paper-dropdown-menu`: un menú desplegable parecido a `<select>`.
 *
 * Comportamiento tomado de `@polymer/paper-dropdown-menu` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, html, nothing, type PropertyDeclarations } from 'lit';
import '../paper-input/paper-input.js';
import type { PaperInput } from '../paper-input/paper-input.js';
import type { PaperRipple } from '../paper-ripple/paper-ripple.js';
import { opt } from '../paper-input/paper-input-base.js';
import { PaperDropdownMenuBase } from './paper-dropdown-menu-base.js';
import { paperDropdownMenuSharedStyles } from './paper-dropdown-menu-shared-styles.js';
import { helperSlotStyles } from '../iron-behaviors/helper-slot.js';

/**
 * El campo es un `paper-input` de solo lectura, del que valen sus variables de
 * estilo (`--paper-input-container-color`, `-focus-color`, `-invalid-color`,
 * `-input-color`).
 *
 * Con `outlined` el campo es el de `paper-input` con borde, con el rótulo
 * sobre él. No está en el original.
 *
 * Partes: `input-field` (el `paper-input`), `field` (la caja del campo),
 * `outline` (el borde, con `outlined`), `label` (el rótulo), `input` (el texto
 * elegido) y `error` (el mensaje de error).
 *
 * @slot dropdown-content - El menú: un `paper-listbox` o cualquier selector.
 */
export class PaperDropdownMenu extends PaperDropdownMenuBase {
  static override styles = [
    paperDropdownMenuSharedStyles,
    helperSlotStyles,
    css`
      paper-input::part(input) {
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
        max-width: 100%;
        box-sizing: border-box;
        cursor: pointer;
        /* Es de solo lectura: sin cursor de texto, tampoco en Firefox. */
        caret-color: transparent;
      }

      /* Va dentro del campo: cubre la etiqueta y la línea, no el mensaje de error. */
      paper-ripple {
        inset: -16px 0 -2px;
      }

      :host([no-label-float]) paper-ripple {
        top: 0;
      }

      :host([outlined]) paper-ripple {
        inset: 0;
        border-radius: 4px;
      }
    `,
  ];

  static override properties: PropertyDeclarations = {
    outlined: { type: Boolean, reflect: true },
  };

  /** Campo con borde y el rótulo sobre él, en vez de subrayado. */
  declare outlined: boolean;

  constructor() {
    super();
    this.outlined = false;
  }

  /** La onda va en la plantilla, sobre el disparador. */
  override ensureRipple(): void {}

  /** La onda del campo. */
  override getRipple(): PaperRipple {
    return this.renderRoot.querySelector('paper-ripple')!;
  }

  protected override get _focusControl(): HTMLElement | null {
    return this._input;
  }

  protected override _applyExpanded(): void {
    const input = this._input?.nativeInput as (HTMLElement & { ariaControlsElements?: Element[] | null }) | null | undefined;
    input?.setAttribute('aria-expanded', String(this.opened));
    if (input && 'ariaControlsElements' in input) input.ariaControlsElements = this.contentElement ? [this.contentElement] : null;
  }

  protected override async firstUpdated(): Promise<void> {
    super.firstUpdated();
    await this._input?.updateComplete;
    this._applyExpanded();
  }

  protected override _renderTrigger() {
    return html`
      <div class="dropdown-trigger" slot="dropdown-trigger">
        <paper-input
          id="input"
          part="input-field"
          exportparts="input, label, error, outline, input-wrapper: field"
          type="text"
          readonly
          aria-label=${this._pageName || nothing}
          input-role="combobox"
          input-aria-haspopup="listbox"
          autocomplete="off"
          .required=${this.required}
          .invalid=${this.invalid}
          .disabled=${this._isDisabled}
          .value=${this.value}
          placeholder=${opt(this.placeholder)}
          .errorMessage=${this._errorText}
          .alwaysFloatLabel=${this.alwaysFloatLabel}
          .noLabelFloat=${this.noLabelFloat}
          .outlined=${this.outlined}
          .label=${this.label}
          @focusin=${this._onFieldFocus}
        >
          <iron-icon icon="paper-dropdown-menu:arrow-drop-down" slot="suffix"></iron-icon>
          <paper-ripple slot="suffix" .noink=${this.noink}></paper-ripple>
        </paper-input>
      </div>
    `;
  }

  /**
   * Al llegar con Tab, o desde una zona del campo sin foco propio como el
   * rótulo, el navegador marca todo el texto antes del `focus`. Aquí el campo
   * solo muestra el valor: se quita la selección y se ve desde el principio.
   */
  private readonly _onFieldFocus = (event: FocusEvent): void => {
    const native = event.composedPath()[0];
    if (native instanceof HTMLInputElement && native.selectionStart !== native.selectionEnd) native.setSelectionRange(0, 0);
  };

  private get _input(): PaperInput | null {
    return this.renderRoot?.querySelector<PaperInput>('paper-input') ?? null;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'paper-dropdown-menu': PaperDropdownMenu;
  }
}

if (!customElements.get('paper-dropdown-menu')) customElements.define('paper-dropdown-menu', PaperDropdownMenu);
