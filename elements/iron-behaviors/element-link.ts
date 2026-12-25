/**
 * Enlace con una propiedad de otro elemento, buscado por `id` en la misma
 * raíz. Lo usan los atributos `from` y `for` que unen piezas sin script
 * (`iron-localstorage`, `iron-filter`, `app-localstorage-document`…).
 */

type Linked = HTMLElement & Record<string, unknown>;

/** El aviso de que cambió una propiedad: `selectedValues` → `selected-values-changed`. */
export const changedEvent = (property: string): string => `${property.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}-changed`;

/**
 * Qué propiedad de un control guarda su valor: `checked` en casillas e
 * interruptores, `selected` en listas y pestañas, `items` en `iron-list`,
 * `value` en lo demás.
 */
export function guessProperty(element: HTMLElement): string {
  const control = element as Linked;
  if (typeof control['checked'] === 'boolean') return 'checked';
  if ('items' in control) return 'selected' in control ? 'selected' : 'items';
  return 'value';
}

/**
 * Qué propiedad de otra pieza son sus datos: `filtered` de `iron-filter`,
 * `sorted` de `iron-sort`, `groups` de `iron-group`, `paged` de
 * `iron-paginate`, la respuesta de `iron-ajax`; si no, `guessProperty`.
 */
export function dataProperty(element: HTMLElement): string {
  if (element.localName === 'iron-filter') return 'filtered';
  if (element.localName === 'iron-sort') return 'sorted';
  if (element.localName === 'iron-group') return 'groups';
  if (element.localName === 'iron-paginate') return 'paged';
  return 'lastResponse' in element ? 'lastResponse' : guessProperty(element);
}

/**
 * Vigila qué elementos llevan unos `id` en la raíz de otro: pueden llegar
 * después, o cambiarse por otros. `changed` se llama cuando ya no son los
 * mismos.
 */
export class IdWatch {
  private _ids: readonly string[] = [];
  private _found: (HTMLElement | null)[] = [];
  private readonly _observer = new MutationObserver(() => {
    const before = this._found;
    this._found = this._find();
    if (this._found.some((one, i) => one !== before[i])) this.changed();
  });

  constructor(
    private readonly host: HTMLElement,
    private readonly changed: () => void,
  ) {}

  /** Empieza a vigilarlos, en lugar de los de antes. Da los que hay ahora. */
  watch(ids: readonly (string | null | undefined)[]): (HTMLElement | null)[] {
    this.stop();
    if (!this.host.isConnected) return [];
    this._ids = ids.filter((id): id is string => Boolean(id));
    if (this._ids.length) {
      this._observer.observe(this.host.getRootNode(), { childList: true, subtree: true, attributes: true, attributeFilter: ['id'] });
    }
    this._found = this._find();
    return this._found;
  }

  /** Deja de vigilarlos. */
  stop(): void {
    this._observer.disconnect();
    this._ids = [];
    this._found = [];
  }

  private _find(): (HTMLElement | null)[] {
    const root = this.host.getRootNode() as Document | ShadowRoot;
    return this._ids.map((id) => (root.getElementById?.(id) as HTMLElement | null) ?? null);
  }
}

/**
 * Enlace con una propiedad de otro elemento de la misma raíz, buscado por
 * `id`. Avisa con `changed` cuando el otro emite `<propiedad>-changed`,
 * `change` o `input`.
 */
export class ElementLink {
  /** El otro elemento, o `null` si aún no está. */
  element: Linked | null = null;
  /** La propiedad con la que se enlaza. */
  property = '';
  /** El que se busca, mientras no esté definido. */
  private _awaited: HTMLElement | null = null;
  /** El otro puede llegar después, o cambiarse; si solo se va, se queda lo último que dio. */
  private readonly _watch: IdWatch;
  private _again: () => boolean = () => false;

  /**
   * `late` se llama en vez de `changed` si el otro llegó o se definió después
   * de enlazarlo: quien ya tiene un valor para él (el que guardó) se lo da ahí, en
   * lugar de tomar el inicial del otro.
   */
  constructor(
    host: HTMLElement,
    private readonly changed: (value: unknown) => void,
    private readonly late: () => void = () => this._on(),
  ) {
    this._watch = new IdWatch(host, () => {
      if (this._again()) this.late();
    });
  }

  /** Busca el elemento; `false` si no está. Si aún no está, o no está definido, espera. */
  connect(id: string | null | undefined, property: string | null | undefined, guess = guessProperty): boolean {
    this.disconnect();
    if (!id) return false;
    this._again = () => Boolean(this._watch.watch([id])[0]) && this.connect(id, property, guess);
    const element = (this._watch.watch([id])[0] ?? null) as Linked | null;
    if (!element) return false;
    if (!element.matches(':defined')) {
      this._awaited = element;
      void customElements.whenDefined(element.localName).then(() => {
        if (this._awaited === element && this.connect(id, property, guess)) this.late();
      });
      return false;
    }
    this.element = element;
    this.property = property || guess(element);
    for (const type of this._events()) element.addEventListener(type, this._on);
    return true;
  }

  /** Suelta el enlace. */
  disconnect(): void {
    this._watch.stop();
    this._awaited = null;
    if (!this.element) return;
    for (const type of this._events()) this.element.removeEventListener(type, this._on);
    this.element = null;
  }

  /** El valor de esa propiedad. Ponerlo lo cambia en el otro. */
  get value(): unknown {
    return this.element?.[this.property];
  }

  set value(value: unknown) {
    if (this.element && this.element[this.property] !== value) this.element[this.property] = value;
  }

  private _events(): string[] {
    return [changedEvent(this.property), 'change', 'input'];
  }

  private readonly _on = (): void => this.changed(this.value);
}

/** Evento síncrono `<nombre>` con `detail.value`, como los `notify` de Polymer; lo oye `ElementLink`. */
export function notify(target: EventTarget, name: string, value: unknown): void {
  target.dispatchEvent(new CustomEvent(name, { detail: { value } }));
}
