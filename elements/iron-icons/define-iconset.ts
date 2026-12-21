/**
 * Alta de un conjunto de iconos desde un módulo, como hacen los de `iron-icons`.
 */
import '../iron-icon/iron-icon.js';
import '../iron-iconset-svg/iron-iconset-svg.js';

let storage: ShadowRoot | undefined;

/**
 * Los conjuntos viven en un shadow root colgado de `<head>`. En el original
 * quedaban en el documento y los `id` de sus iconos (`menu`, `search`,
 * `filter`…) chocaban con los de la página.
 */
function iconsetStorage(): ShadowRoot {
  if (!storage) {
    const host = document.createElement('div');
    host.hidden = true;
    host.dataset['ironIcons'] = '';
    document.head.append(host);
    storage = host.attachShadow({ mode: 'open' });
  }
  return storage;
}

/**
 * Registra los iconos indicados (marcado SVG con un `id` por icono) con el
 * nombre `name`. El marcado se interpreta: no pase datos ajenos. Sin página
 * (al importarlo en un servidor) no hace nada.
 */
export function defineIconset(name: string, icons: string, size = 24): void {
  if (typeof document === 'undefined') return;
  const template = document.createElement('template');
  template.innerHTML = `<iron-iconset-svg name="${name}" size="${size}"><svg><defs>${icons}</defs></svg></iron-iconset-svg>`;
  iconsetStorage().append(template.content);
}
