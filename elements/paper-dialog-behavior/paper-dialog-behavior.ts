/**
 * `PaperDialogBehavior` sobre Lit: base de los diálogos, sobre las
 * superposiciones.
 *
 * Comportamiento tomado de `@polymer/paper-dialog-behavior` 3.x.
 * Valores originales: Copyright (c) 2015 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { type PropertyDeclarations, type PropertyValues } from 'lit';
import { IronOverlayBehavior } from '../iron-overlay-behavior/iron-overlay-behavior.js';

interface Cancelling {
  outsideClick: boolean;
  escKey: boolean;
  backdrop: boolean;
}

let titles = 0;

/**
 * La base de un diálogo: se coloca en el centro, lo cierran sus botones y toma
 * el nombre de su título.
 *
 * Lleva `role="dialog"`. Un clic en algo con `dialog-confirm` o `dialog-dismiss` lo
 * cierra, y `closingReason.confirmed` dice cuál fue. `modal` implica
 * `with-backdrop`, `no-cancel-on-outside-click` y `no-cancel-on-esc-key`.
 *
 * Con `modal` pone `aria-modal="true"`. El primer encabezado hijo (mejor un
 * `h2`), o si no lo hay el `.title` de un `paper-toolbar` hijo, da nombre al
 * diálogo con `aria-labelledby`. Ninguno de los dos pisa lo
 * que ponga la página, que también puede nombrarlo con `aria-label`.
 *
 * Abierto, se vuelve a colocar cuando cambia de tamaño, venga de donde venga:
 * contenido nuevo, CSS, una imagen que carga (añadido propio; el original usa
 * `iron-resizable-behavior`).
 *
 * Lo demás (`opened`, eventos, foco) es de `IronOverlayBehavior`.
 */
export abstract class PaperDialogBehavior extends IronOverlayBehavior {
  static override properties: PropertyDeclarations = {
    modal: { type: Boolean },
  };

  /** Solo lo cierran sus botones: con fondo oscuro, y sin Escape ni pulsar fuera. */
  declare modal: boolean;

  /** Valores anteriores a `modal`, para devolverlos al quitarlo. */
  private _beforeModal: Cancelling | undefined;
  /** El `aria-modal` lo puso este elemento. */
  private _setAriaModal = false;
  /** `id` del título que puso en `aria-labelledby`. */
  private _titleId: string | null = null;
  private readonly _titleObserver = new MutationObserver(() => this._labelByTitle());
  /** Tamaño con el que se colocó la última vez. */
  private _fittedSize = '';
  private readonly _sizeObserver = new ResizeObserver(() => this._refitIfResized());

  constructor() {
    super();
    this.modal = false;
    this.addEventListener('click', this._onDialogClick);
  }

  override connectedCallback(): void {
    if (!this.hasAttribute('role')) this.setAttribute('role', 'dialog');
    if (!this.hasAttribute('tabindex')) this.setAttribute('tabindex', '-1');
    super.connectedCallback();
    this._titleObserver.observe(this, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['id', 'aria-label', 'aria-labelledby'],
    });
    this._labelByTitle();
    this._sizeObserver.observe(this);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._titleObserver.disconnect();
    this._sizeObserver.disconnect();
  }

  /** Lo vuelve a colocar desde el principio. */
  override refit(): void {
    super.refit();
    this._fittedSize = this._size;
  }

  override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (changed.has('modal')) this._applyModal();
  }

  protected override _openedChanged(): void {
    // La respuesta de la vez anterior no vale para esta.
    if (this.opened && this.closingReason && 'confirmed' in this.closingReason) {
      const { confirmed, ...rest } = this.closingReason;
      this.closingReason = rest;
    }
    super._openedChanged();
  }

  protected override _finishRenderOpened(): void {
    super._finishRenderOpened();
    // Durante la animación no se recoloca: se mira al terminar.
    this._refitIfResized();
  }

  private get _size(): string {
    return `${this.offsetWidth} ${this.offsetHeight}`;
  }

  private _refitIfResized(): void {
    if (this.opened && this._size !== this._fittedSize) this.requestRefit();
  }

  private _labelByTitle(): void {
    const current = this.getAttribute('aria-labelledby');
    const own = current !== null && current === this._titleId;
    const named = this.hasAttribute('aria-label') || (current !== null && !own);
    const title = named
      ? null
      : (this.querySelector(':scope > h2') ??
        this.querySelector(':scope > :is(h1, h3, h4, h5, h6)') ??
        this.querySelector(':scope > paper-toolbar > .title'));
    if (!title) {
      if (own) this.removeAttribute('aria-labelledby');
      this._titleId = null;
      return;
    }
    this._titleId = title.id ||= `paper-dialog-title-${++titles}`;
    if (current !== this._titleId) this.setAttribute('aria-labelledby', this._titleId);
  }

  private _applyAriaModal(): void {
    if (this.modal) {
      if (this.hasAttribute('aria-modal')) return;
      this.setAttribute('aria-modal', 'true');
      this._setAriaModal = true;
    } else if (this._setAriaModal) {
      this.removeAttribute('aria-modal');
      this._setAriaModal = false;
    }
  }

  private _applyModal(): void {
    this._applyAriaModal();
    if (this.modal) {
      this._beforeModal ??= {
        outsideClick: this.noCancelOnOutsideClick,
        escKey: this.noCancelOnEscKey,
        backdrop: this.withBackdrop,
      };
      this.noCancelOnOutsideClick = true;
      this.noCancelOnEscKey = true;
      this.withBackdrop = true;
    } else if (this._beforeModal) {
      // Lo que se haya puesto en `false` mientras tanto, así se queda.
      this.noCancelOnOutsideClick &&= this._beforeModal.outsideClick;
      this.noCancelOnEscKey &&= this._beforeModal.escKey;
      this.withBackdrop &&= this._beforeModal.backdrop;
      this._beforeModal = undefined;
    }
  }

  private readonly _onDialogClick = (event: Event): void => {
    for (const node of event.composedPath()) {
      if (node === this) return;
      if (!(node instanceof Element)) continue;
      const confirmed = node.hasAttribute('dialog-confirm');
      if (!confirmed && !node.hasAttribute('dialog-dismiss')) continue;
      if (node.hasAttribute('disabled')) return;
      this.closingReason = { ...this.closingReason, confirmed };
      this.close();
      event.stopPropagation();
      return;
    }
  };
}
