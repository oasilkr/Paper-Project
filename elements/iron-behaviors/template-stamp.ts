/**
 * Plantillas con enlaces, como las de Polymer y sin script. Las usan
 * `iron-list` (cada fila) y `paper-table` (celdas, detalle y pie). No está en
 * los originales de Polymer, que lo hacían con su propio motor.
 *
 * - `[[ruta]]` (o `{{ruta}}`) en el texto y en los atributos: `[[item.nombre]]`.
 * - `campo$="[[…]]"` pone un atributo: `true` lo pone vacío; `false` o nada lo
 *   quitan.
 * - `campo="[[…]]"` pone la propiedad (`checked="[[selected]]"`); con guiones
 *   va en camelCase (`item-label` → `itemLabel`).
 * - `[[!…]]` niega.
 *
 * Los datos nunca se leen como HTML: van al texto, a atributos o a
 * propiedades. Por seguridad no se enlazan manejadores (`on…`), `innerHTML`,
 * `outerHTML` ni `srcdoc`, y una dirección `javascript:` en `href`, `src`,
 * `action`… se descarta.
 */

/** Lo que ve la plantilla: `item`, `index`… según quien la use. */
export type TemplateModel = Record<string, unknown>;

type Expr = { negate: boolean; path: string[] };
type Piece = string | Expr;

export interface TemplateBinding {
  /** Posición del nodo en el recorrido de la plantilla. */
  node: number;
  kind: 'text' | 'attribute' | 'property';
  name: string;
  pieces: Piece[];
}

/** La plantilla ya leída: una copia sin los enlaces y dónde iban. */
export interface PreparedTemplate {
  proto: DocumentFragment;
  bindings: TemplateBinding[];
}

/** Una copia de la plantilla con sus enlaces apuntando a sus nodos. */
export interface StampedTemplate {
  fragment: DocumentFragment;
  bindings: Array<{ node: Node; binding: TemplateBinding }>;
}

const BINDING = /(\[\[|\{\{)\s*(!?)\s*([\w$.]+)\s*(?:\]\]|\}\})/g;

function parsePieces(text: string): Piece[] | null {
  const pieces: Piece[] = [];
  let last = 0;
  for (const match of text.matchAll(BINDING)) {
    if (match.index > last) pieces.push(text.slice(last, match.index));
    pieces.push({ negate: match[2] === '!', path: match[3]!.split('.') });
    last = match.index + match[0].length;
  }
  if (!pieces.length) return null;
  if (last < text.length) pieces.push(text.slice(last));
  return pieces;
}

const camel = (name: string) => name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());

function nodesOf(root: Node): Node[] {
  const nodes: Node[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) nodes.push(node);
  return nodes;
}

/** `true` si la plantilla tiene algún enlace. */
export const hasBindings = (text: string): boolean => parsePieces(text) !== null;

/** Copia la plantilla sin los enlaces y apunta dónde iban. */
export function prepareTemplate(template: HTMLTemplateElement): PreparedTemplate {
  const proto = template.content.cloneNode(true) as DocumentFragment;
  const bindings: TemplateBinding[] = [];
  nodesOf(proto).forEach((node, index) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const pieces = parsePieces(node.textContent ?? '');
      if (pieces) {
        bindings.push({ node: index, kind: 'text', name: '', pieces });
        node.textContent = '';
      }
      return;
    }
    const element = node as Element;
    for (const { name, value } of [...element.attributes]) {
      const pieces = parsePieces(value);
      if (!pieces) continue;
      element.removeAttribute(name);
      if (name.endsWith('$')) bindings.push({ node: index, kind: 'attribute', name: name.slice(0, -1), pieces });
      else bindings.push({ node: index, kind: 'property', name: camel(name), pieces });
    }
  });
  return { proto, bindings };
}

/** Una copia nueva de la plantilla preparada, lista para `applyBindings`. */
export function stampTemplate(prepared: PreparedTemplate): StampedTemplate {
  const fragment = document.importNode(prepared.proto, true);
  const nodes = nodesOf(fragment);
  return { fragment, bindings: prepared.bindings.map((binding) => ({ node: nodes[binding.node]!, binding })) };
}

/** El valor en `ruta` (`item.cliente.nombre`) dentro del modelo. */
export function readModel(model: TemplateModel, path: readonly string[]): unknown {
  let value: unknown = model;
  for (const key of path) {
    if (value == null) break;
    value = (value as Record<string, unknown>)[key];
  }
  return value;
}

const evaluate = (expr: Expr, model: TemplateModel): unknown => {
  const value = readModel(model, expr.path);
  return expr.negate ? !value : value;
};

const URL_NAMES = new Set(['href', 'src', 'action', 'formaction', 'xlink:href', 'poster', 'cite', 'background', 'ping', 'data', 'codebase']);
const HTML_NAMES = new Set(['innerhtml', 'outerhtml', 'srcdoc']);
const UNSAFE_URL = /^(javascript|vbscript):|^data:text\/html/i;

/** `false` si enlazar ese valor ahí ejecutaría código o metería HTML. */
function safe(kind: TemplateBinding['kind'], name: string, value: unknown): boolean {
  const lower = name.toLowerCase();
  if (HTML_NAMES.has(lower)) return false;
  if (lower.startsWith('on') && (kind === 'attribute' || lower in HTMLElement.prototype)) return false;
  if (URL_NAMES.has(lower) && typeof value === 'string') {
    // Sin espacios ni caracteres de control, como los lee el navegador.
    return !UNSAFE_URL.test(value.replace(/[\s\u0000-\u001f\u007f-\u009f]/g, ''));
  }
  return true;
}

/** Pone en los nodos los valores del modelo. */
export function applyBindings(bindings: StampedTemplate['bindings'], model: TemplateModel): void {
  for (const { node, binding } of bindings) {
    const [first] = binding.pieces;
    const pure = binding.pieces.length === 1 && typeof first !== 'string';
    const value = pure
      ? evaluate(first as Expr, model)
      : binding.pieces.map((piece) => (typeof piece === 'string' ? piece : String(evaluate(piece, model) ?? ''))).join('');
    if (binding.kind === 'text') {
      node.textContent = String(value ?? '');
      continue;
    }
    const element = node as Element;
    if (!safe(binding.kind, binding.name, value)) {
      if (binding.kind === 'attribute') element.removeAttribute(binding.name);
      continue;
    }
    if (binding.kind === 'attribute') {
      if (value === false || value == null) element.removeAttribute(binding.name);
      else element.setAttribute(binding.name, value === true ? '' : String(value));
    } else (node as unknown as Record<string, unknown>)[binding.name] = value;
  }
}
