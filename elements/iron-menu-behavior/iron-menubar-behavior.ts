/**
 * `IronMenubarBehavior` como clase base sobre Lit.
 *
 * Comportamiento tomado de `@polymer/iron-menu-behavior` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { IronMenuElement } from './iron-menu-behavior.js';

/**
 * Menú horizontal: las flechas laterales recorren los elementos (al revés en
 * RTL) y las de arriba y abajo pulsan el que tiene el foco.
 *
 * @slot - Los elementos del menú.
 */
export abstract class IronMenubarElement extends IronMenuElement {
  protected override get _defaultRole(): string {
    return 'menubar';
  }

  protected get _isRtl(): boolean {
    return getComputedStyle(this).direction === 'rtl';
  }

  protected override _moveByKey(key: string, current: number): boolean {
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      const direction = (key === 'ArrowRight') !== this._isRtl ? 1 : -1;
      this._walk(current < 0 ? (direction === 1 ? -1 : 0) : current, direction);
      return true;
    }
    if (key === 'ArrowUp' || key === 'ArrowDown') {
      this.focusedItem?.click();
      return true;
    }
    return super._moveByKey(key, current);
  }
}
