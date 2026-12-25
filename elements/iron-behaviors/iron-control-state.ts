/**
 * `IronControlState` como controlador reactivo de Lit: `focused` y `disabled`.
 *
 * Comportamiento tomado de `@polymer/iron-behaviors` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import type { ReactiveController, ReactiveControllerHost } from 'lit';

/**
 * Refleja `focused` mientras el elemento o su contenido tienen el foco. El
 * elemento llama a `applyDisabled` cuando cambia su `disabled`.
 *
 * Evento: `focused-changed` (entró o salió el foco; `detail.value`, no burbujea).
 */
export class IronControlState implements ReactiveController {
  private readonly _host: ReactiveControllerHost & HTMLElement;
  private _focused = false;
  private _disabled = false;
  private _oldTabIndex: string | null = null;

  constructor(host: ReactiveControllerHost & HTMLElement) {
    this._host = host;
    host.addController(this);
    host.addEventListener('focus', () => this._setFocused(true), true);
    host.addEventListener('blur', () => this._setFocused(false), true);
  }

  /** Lo llama Lit al entrar en la página. No hace nada. */
  hostConnected(): void {}

  /** `true` si el elemento o su contenido tienen el foco. */
  get focused(): boolean {
    return this._focused;
  }

  /** Lo saca del orden de tabulación y deja de recibir el puntero, o lo devuelve. */
  applyDisabled(disabled: boolean): void {
    if (disabled === this._disabled) return;
    this._disabled = disabled;
    const host = this._host;
    host.setAttribute('aria-disabled', String(disabled));
    host.style.pointerEvents = disabled ? 'none' : '';
    if (disabled) {
      this._oldTabIndex = host.getAttribute('tabindex');
      this._setFocused(false);
      host.setAttribute('tabindex', '-1');
      host.blur();
    } else if (this._oldTabIndex === null) host.removeAttribute('tabindex');
    else host.setAttribute('tabindex', this._oldTabIndex);
  }

  private _setFocused(value: boolean): void {
    if (value === this._focused) return;
    this._focused = value;
    this._host.toggleAttribute('focused', value);
    this._host.dispatchEvent(new CustomEvent('focused-changed', { detail: { value } }));
  }
}
