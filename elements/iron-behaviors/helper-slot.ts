/**
 * Ranura para las piezas que no muestran su contenido: así un rótulo o una
 * insignia puestos dentro se ven. Lo demás sigue sin verse. No está en los
 * originales de Polymer.
 */
import { css, html } from 'lit';

/** La ranura, para poner en `render()`. */
export const helperSlot = html`<slot class="helpers"></slot>`;

/** Lo que hace que solo se vean los rótulos y las insignias. */
export const helperSlotStyles = css`
  /* Una caja sin alto: el texto suelto no se ve ni ocupa sitio. */
  slot.helpers {
    display: block;
    height: 0;
    font-size: 0;
    line-height: 0;
  }

  slot.helpers::slotted(*) {
    line-height: normal;
  }

  slot.helpers::slotted(:not(paper-tooltip, paper-badge)) {
    display: none !important;
  }
`;
