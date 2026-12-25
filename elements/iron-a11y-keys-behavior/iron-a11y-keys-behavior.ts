/**
 * `IronA11yKeysBehavior` como mezcla.
 *
 * Comportamiento tomado de `@polymer/iron-a11y-keys-behavior` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */

/** Una combinación ya interpretada, p. ej. `ctrl+shift+f7:keyup`. */
export interface KeyCombo {
  combo: string;
  key: string;
  event: string;
  hasModifiers?: boolean;
  shiftKey?: boolean;
  ctrlKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
}

/** `detail` del evento que recibe quien atiende una combinación. */
export interface KeyComboDetail extends KeyCombo {
  keyboardEvent: KeyboardEvent;
}

/** Nombre de un método del elemento, o la función que lo atiende. */
export type KeyHandler = string | ((event: CustomEvent<KeyComboDetail>) => void);

/** `"combinación[:evento]": manejador`. */
export type KeyBindings = Record<string, KeyHandler>;

const KEY_CODE: Record<number, string> = {
  8: 'backspace', 9: 'tab', 13: 'enter', 27: 'esc', 33: 'pageup', 34: 'pagedown', 35: 'end',
  36: 'home', 32: 'space', 37: 'left', 38: 'up', 39: 'right', 40: 'down', 46: 'del', 106: '*',
};

const MODIFIER_KEYS = { shift: 'shiftKey', ctrl: 'ctrlKey', alt: 'altKey', meta: 'metaKey' } as const;

/** Con modificadores solo valen letras y cifras: en macOS, Alt+letra escribe otro carácter. */
const KEY_CHAR = /[a-z0-9*]/;

function transformKey(key: string, noSpecialChars: boolean): string {
  const lower = key.toLowerCase();
  if (lower === ' ' || /^space(bar)?/.test(lower)) return 'space';
  if (lower === 'escape') return 'esc';
  if (lower.length === 1) return !noSpecialChars || KEY_CHAR.test(lower) ? lower : '';
  if (lower.startsWith('arrow')) return lower.slice(5);
  if (lower === 'multiply') return '*';
  // El original solo la reconoce por `keyCode`; con `key` llega como «Delete».
  if (lower === 'delete') return 'del';
  return lower;
}

function transformKeyCode(keyCode: number): string {
  if (!keyCode) return '';
  if (keyCode >= 65 && keyCode <= 90) return String.fromCharCode(32 + keyCode);
  if (keyCode >= 112 && keyCode <= 123) return `f${keyCode - 111}`;
  if (keyCode >= 48 && keyCode <= 57) return String(keyCode - 48);
  if (keyCode >= 96 && keyCode <= 105) return String(keyCode - 96);
  return KEY_CODE[keyCode] ?? '';
}

/**
 * Nombre corto de la tecla de un evento (`enter`, `up`, `a`, `f2`…). Con
 * `noSpecialChars`, un carácter que no sea letra ni cifra se busca por su
 * código: así `alt+m` funciona aunque el sistema escriba «µ».
 */
export function normalizedKeyForEvent(event: KeyboardEvent, noSpecialChars = false): string {
  const fromKey = event.key ? transformKey(event.key, noSpecialChars) : '';
  if (fromKey) return fromKey;
  const detail = (event as unknown as { detail?: { key?: string } }).detail;
  if (detail?.key) return transformKey(detail.key, noSpecialChars);
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  return transformKeyCode(event.keyCode);
}

function parseKeyCombo(text: string): KeyCombo {
  if (text.length === 1) return { combo: text, key: text, event: 'keydown' };
  const combo: KeyCombo = { combo: text.split(':')[0]!, key: '', event: 'keydown' };
  for (const part of text.split('+')) {
    const [name = '', event] = part.split(':');
    if (name in MODIFIER_KEYS) {
      combo[MODIFIER_KEYS[name as keyof typeof MODIFIER_KEYS]] = true;
      combo.hasModifiers = true;
    } else {
      combo.key = name === 'delete' ? 'del' : name;
      combo.event = event || 'keydown';
    }
  }
  return combo;
}

/** Combinaciones separadas por espacios: `"enter ctrl+s esc:keyup"`. */
export const parseKeys = (text: string): KeyCombo[] => text.trim().split(/\s+/).filter(Boolean).map(parseKeyCombo);

/** Dice si un evento del teclado es esa combinación, ya interpretada. */
export function keyComboMatchesEvent(combo: KeyCombo, event: KeyboardEvent): boolean {
  if (normalizedKeyForEvent(event, Boolean(combo.hasModifiers)) !== combo.key) return false;
  if (!combo.hasModifiers) return true;
  return (
    event.shiftKey === Boolean(combo.shiftKey) &&
    event.ctrlKey === Boolean(combo.ctrlKey) &&
    event.altKey === Boolean(combo.altKey) &&
    event.metaKey === Boolean(combo.metaKey)
  );
}

/** `true` si el evento coincide con alguna de las combinaciones del texto. */
export const keyboardEventMatchesKeys = (event: KeyboardEvent, keys: string): boolean =>
  parseKeys(keys).some((combo) => keyComboMatchesEvent(combo, event));

export interface IronA11yKeys {
  /** Dónde se escuchan las teclas. De serie, en el propio elemento; con `null`, en ninguna parte. */
  keyEventTarget: EventTarget | null;
  /** Lo que atiende no sigue subiendo por la página. */
  stopKeyboardEventPropagation: boolean;
  /** Añade una combinación a este elemento, además de las de su clase. */
  addOwnKeyBinding(keys: string, handler: KeyHandler): void;
  /** Quita las que se añadieron con `addOwnKeyBinding()`. */
  removeOwnKeyBindings(): void;
  /** Dice si un evento del teclado es una de esas combinaciones. */
  keyboardEventMatchesKeys(event: KeyboardEvent, keys: string): boolean;
}

type Constructor<T = object> = new (...args: any[]) => T;
type Lifecycle = HTMLElement & { connectedCallback?(): void; disconnectedCallback?(): void };

/**
 * Atiende combinaciones de teclas con la sintaxis de Polymer.
 *
 * Cada clase declara las suyas en `static keyBindings` (se suman las de las
 * clases de las que hereda); `addOwnKeyBinding()` añade otras a una instancia.
 * `del` y `delete` son la misma tecla (añadido propio: el original no reconoce
 * `key: "Delete"`). Las combinaciones con modificadores se comprueban antes. Si un manejador
 * llama a `preventDefault()` en su evento, se cancela también el de teclado y
 * no se prueba ninguna más; un evento de teclado ya cancelado no se atiende.
 *
 *     static keyBindings = { 'enter': '_onEnter', 'shift+tab:keyup': '_onBack' };
 *
 * El manejador recibe un `CustomEvent` con `detail.combo`, `key`, `event` y
 * `keyboardEvent`.
 */
export type IronA11yKeysConstructor = Constructor<IronA11yKeys> & { keyBindings: KeyBindings };

export function IronA11yKeysMixin<T extends Constructor<HTMLElement>>(Base: T): T & IronA11yKeysConstructor {
  const Parent = Base as unknown as new (...args: any[]) => Lifecycle;

  class A11yKeys extends Parent implements IronA11yKeys {
    static keyBindings: KeyBindings = {};

    stopKeyboardEventPropagation = false;
    private _keyEventTarget: EventTarget | null = this;
    private _ownKeyBindings: KeyBindings = {};
    private _keyListeners: [EventTarget, string, EventListener][] = [];

    get keyEventTarget(): EventTarget | null {
      return this._keyEventTarget;
    }

    set keyEventTarget(target: EventTarget | null) {
      if (target === this._keyEventTarget) return;
      this._keyEventTarget = target;
      this._resetKeyListeners();
    }

    override connectedCallback(): void {
      super.connectedCallback?.();
      this._resetKeyListeners();
    }

    override disconnectedCallback(): void {
      super.disconnectedCallback?.();
      this._unlistenKeys();
    }

    addOwnKeyBinding(keys: string, handler: KeyHandler): void {
      this._ownKeyBindings[keys] = handler;
      this._resetKeyListeners();
    }

    removeOwnKeyBindings(): void {
      this._ownKeyBindings = {};
      this._resetKeyListeners();
    }

    keyboardEventMatchesKeys(event: KeyboardEvent, keys: string): boolean {
      return keyboardEventMatchesKeys(event, keys);
    }

    /** Combinaciones de la clase y de las que hereda, más las propias, por evento. */
    private _collectKeyBindings(): Map<string, [KeyCombo, KeyHandler][]> {
      const chain: KeyBindings[] = [];
      for (let proto = this.constructor as { keyBindings?: KeyBindings } | null; proto; proto = Object.getPrototypeOf(proto)) {
        if (Object.hasOwn(proto, 'keyBindings') && proto.keyBindings) chain.unshift(proto.keyBindings);
      }
      chain.push(this._ownKeyBindings);
      const byEvent = new Map<string, [KeyCombo, KeyHandler][]>();
      for (const bindings of chain) {
        for (const [keys, handler] of Object.entries(bindings)) {
          for (const combo of parseKeys(keys)) {
            if (!byEvent.has(combo.event)) byEvent.set(combo.event, []);
            byEvent.get(combo.event)!.push([combo, handler]);
          }
        }
      }
      // Primero las que llevan modificadores: `shift+tab` gana a `tab`.
      for (const list of byEvent.values()) list.sort((a, b) => Number(Boolean(b[0].hasModifiers)) - Number(Boolean(a[0].hasModifiers)));
      return byEvent;
    }

    private _resetKeyListeners(): void {
      this._unlistenKeys();
      if (!this.isConnected || !this._keyEventTarget) return;
      for (const [type, bindings] of this._collectKeyBindings()) {
        const listener = (event: Event) => this._onKeyEvent(bindings, event as KeyboardEvent);
        this._keyEventTarget.addEventListener(type, listener);
        this._keyListeners.push([this._keyEventTarget, type, listener]);
      }
    }

    private _unlistenKeys(): void {
      for (const [target, type, listener] of this._keyListeners.splice(0)) target.removeEventListener(type, listener);
    }

    private _onKeyEvent(bindings: [KeyCombo, KeyHandler][], event: KeyboardEvent): void {
      if (this.stopKeyboardEventPropagation) event.stopPropagation();
      if (event.defaultPrevented) return;
      for (const [combo, handler] of bindings) {
        if (!keyComboMatchesEvent(combo, event)) continue;
        const detail: KeyComboDetail = { ...combo, keyboardEvent: event };
        const custom = new CustomEvent<KeyComboDetail>(combo.event, { detail, cancelable: true });
        const fn = typeof handler === 'string' ? (this as unknown as Record<string, unknown>)[handler] : handler;
        if (typeof fn === 'function') fn.call(this, custom);
        if (custom.defaultPrevented) event.preventDefault();
        if (event.defaultPrevented) return;
      }
    }
  }

  return A11yKeys as unknown as T & IronA11yKeysConstructor;
}
