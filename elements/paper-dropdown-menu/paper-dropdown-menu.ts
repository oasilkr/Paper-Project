/**
 * `paper-dropdown-menu`: un menú desplegable parecido a `<select>`.
 *
 * Comportamiento tomado de `@polymer/paper-dropdown-menu` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { css, html } from 'lit';
import '../paper-input/paper-input.js';
import type { PaperInput } from '../paper-input/paper-input.js';
import type { PaperRipple } from '../paper-ripple/paper-ripple.js';
import { opt } from '../paper-input/paper-input-base.js';
import { PaperDropdownMenuBase } from './paper-dropdown-menu-base.js';
import { paperDropdownMenuSharedStyles } from './paper-dropdown-menu-shared-styles.js';
import { helperSlotStyles } from '../iron-behaviors/helper-slot.js';

/**
 * El campo es un `paper-input` de solo lectura, del que valen sus variables de
 * estilo; desde fuera se llega a él con `::part(input)`.
 *
 * @slot dropdown-content - El menú.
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
      }
    `,
  ];

  /** La onda va en la plantilla, sobre el disparador. */
  override ensureRipple(): void {}

  override getRipple(): PaperRipple {
    return this.renderRoot.querySelector('paper-ripple')!;
  }

  protected override get _focusControl(): HTMLElement | null {
    return this._input;
  }

  protected override _applyExpanded(): void {
    this._input?.nativeInput?.setAttribute('aria-expanded', String(this.opened));
  }

  protected override async firstUpdated(): Promise<void> {
    super.firstUpdated();
    await this._input?.updateComplete;
    this._applyExpanded();
  }

  protected override _renderTrigger() {
    return html`
      <div class="dropdown-trigger" slot="dropdown-trigger">
        <paper-ripple .noink=${this.noink}></paper-ripple>
        <paper-input
          id="input"
          part="input-field"
          exportparts="input, label, error"
          type="text"
          readonly
          input-role="button"
          input-aria-haspopup="listbox"
          autocomplete="off"
          .invalid=${this.invalid}
          .disabled=${this._isDisabled}
          .value=${this.value}
          placeholder=${opt(this.placeholder)}
          .errorMessage=${this.errorMessage}
          .alwaysFloatLabel=${this.alwaysFloatLabel}
          .noLabelFloat=${this.noLabelFloat}
          .label=${this.label}
        >
          <iron-icon icon="paper-dropdown-menu:arrow-drop-down" slot="suffix"></iron-icon>
        </paper-input>
      </div>
    `;
  }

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
