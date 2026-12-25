// Cómo es cada evento, leído del código: su clase, si burbujea, si sale del
// shadow root, si se puede cancelar y qué lleva en `detail`.
//   const sources = openSources('elements/tsconfig.json');
//   sources.event('change', [archivo, …])  →  { type, bubbles, composed, cancelable, detail }
//
// Un evento se crea ahí mismo (`new CustomEvent('x', { … })`) o a través de una
// función a la que se le da el nombre (`this._notify('x', valor)`).
import { dirname, resolve } from 'node:path';

const { API, TypeFormatFlags } = await import('typescript/sync');
const is = await import('typescript/ast/is');

/** `true`, `false`, o de qué depende (`bubbles` es una propiedad del elemento). */
const join = (values) => (values.every((one) => one === values[0]) ? values[0] : 'según el caso');

export function openSources(config) {
  const api = new API({ cwd: dirname(resolve(config)) });
  const { program, checker } = api.createSnapshot({ openProjects: [resolve(config)] }).getProjects()[0];
  const files = program.getSourceFileNames().filter((name) => name.endsWith('.ts') && !name.endsWith('.d.ts') && !/\/(?:node_modules|test|demo|test-support)\//.test(name));

  const typeOf = (node) => {
    const text = checker.typeToString(checker.getTypeAtLocation(node), undefined, TypeFormatFlags.NoTruncation | TypeFormatFlags.UseSingleQuotesForStringLiteralType);
    if (text === 'true' || text === 'false') return 'boolean';
    return /^'.*'$/.test(text) ? 'string' : /^-?\d/.test(text) ? 'number' : text;
  };

  /** `const NOMBRE = 'valor'`, de cualquier archivo. */
  const constants = new Map();
  /** Los eventos de cada archivo, y las funciones que lanzan el que se les diga. */
  const made = new Map(files.map((name) => [name, []]));
  const makers = [];
  const calls = [];

  /** Los nombres que puede tener una expresión: un texto, una condición, una constante, los de un bucle. */
  function names(node, scope) {
    if (!node) return [];
    if (is.isStringLiteral(node) || is.isNoSubstitutionTemplateLiteral(node)) return [node.text];
    if (is.isConditionalExpression(node)) return [...names(node.whenTrue, scope), ...names(node.whenFalse, scope)];
    if (is.isAsExpression(node) || is.isParenthesizedExpression(node)) return names(node.expression, scope);
    if (!is.isIdentifier(node)) return [];
    const loop = scope.loops.find((one) => one.name === node.text);
    return loop ? loop.values : constants.has(node.text) ? [constants.get(node.text)] : [];
  }

  const option = (init, name) => {
    for (const one of init?.properties ?? []) {
      if (is.isPropertyAssignment(one) && one.name.getText() === name) return one.initializer;
      if (is.isShorthandPropertyAssignment(one) && one.name.text === name) return one.name;
    }
    return undefined;
  };

  function visit(node, file, scope) {
    if (is.isVariableDeclaration(node) && node.initializer && is.isStringLiteral(node.initializer) && is.isIdentifier(node.name)) constants.set(node.name.text, node.initializer.text);
    if (is.isForOfStatement(node) && is.isArrayLiteralExpression(node.expression)) {
      const name = node.initializer.declarations?.[0]?.name.text;
      scope = { ...scope, loops: [{ name, values: [...node.expression.elements].filter((one) => is.isStringLiteral(one)).map((one) => one.text) }, ...scope.loops] };
    }
    if (node.parameters && node.body) {
      const name = node.name?.getText() ?? (node.parent && is.isPropertyDeclaration(node.parent) ? node.parent.name.getText() : node.parent && is.isVariableDeclaration(node.parent) ? node.parent.name.getText() : '');
      scope = { ...scope, maker: { name, parameters: [...node.parameters] }, outer: scope };
    }
    if (is.isNewExpression(node) && /^(?:Custom)?Event$/.test(node.expression.getText())) made.get(file).push({ node, scope, type: node.expression.getText() });
    if (is.isCallExpression(node)) calls.push({ node, file, scope });
    node.forEachChild((child) => {
      visit(child, file, scope);
    });
  }
  for (const name of files) {
    const file = program.getSourceFile(name);
    file.forEachChild((child) => {
      visit(child, name, { loops: [], maker: undefined });
    });
  }

  /** Lo que vale una opción: escrita, la que se le pasa a la función, o de qué depende. */
  function flag(node, call, maker) {
    if (!node) return false;
    const text = node.getText();
    if (text === 'true' || text === 'false') return text === 'true';
    const index = maker?.parameters.findIndex((one) => one.name.getText() === text) ?? -1;
    if (index < 0) return `según \`${text.replace(/^this\./, '')}\``;
    if (!call) return 'según el caso';
    return flag(call.node.arguments[index] ?? maker.parameters[index].initializer, undefined, undefined);
  }

  /** El tipo de `detail`, con lo que se pasa en esta llamada en vez del parámetro. */
  function detail(node, call, maker) {
    if (!node) return undefined;
    const given = (one) => {
      const index = maker?.parameters.findIndex((parameter) => parameter.name.getText() === one.getText()) ?? -1;
      return index >= 0 && call?.node.arguments[index] ? call.node.arguments[index] : one;
    };
    const own = given(node);
    if (!is.isObjectLiteralExpression(own)) {
      const text = typeOf(own);
      return text === 'undefined' ? undefined : text.replace(/;\s*}/g, ' }');
    }
    const keys = [...own.properties].map((one) => [one.name?.getText(), typeOf(given(is.isPropertyAssignment(one) ? one.initializer : one.name))]).filter(([name]) => name);
    return keys.length ? `{ ${keys.map((one) => one.join(': ')).join('; ')} }` : undefined;
  }

  const events = new Map(files.map((name) => [name, new Map()]));
  const loose = new Map(files.map((name) => [name, []]));
  const add = (file, name, { node, type, scope }, call) => {
    const init = node.arguments?.[1];
    const { maker } = scope;
    const found = events.get(file);
    if (!found.has(name)) found.set(name, []);
    found.get(name).push({ type, ...Object.fromEntries(['bubbles', 'composed', 'cancelable'].map((one) => [one, flag(option(init, one), call, call && maker)])), detail: () => detail(option(init, 'detail'), call, call && maker) });
  };

  for (const [file, list] of made) {
    for (const one of list) {
      const [first] = one.node.arguments;
      const known = names(first, one.scope);
      for (const name of known) add(file, name, one);
      if (known.length) continue;
      const index = one.scope.maker?.parameters.findIndex((parameter) => parameter.name.getText() === first.getText().replace(/ as \w+$/, '')) ?? -1;
      if (index >= 0) makers.push({ ...one, file, index, name: one.scope.maker.name });
      // `${lado}-changed`, `changedEvent(clave)`: solo se sabe cómo acaba.
      else loose.get(file).push({ ...one, end: first.getText().startsWith('changedEvent(') ? '-changed' : (/\$\{[^}]*\}((?:-[a-z]+)+)`$/.exec(first.getText())?.[1] ?? '') });
    }
  }
  /** Los archivos que importa uno, y los que importan esos, del más cercano al más lejano. */
  const imported = new Map();
  function reach(file) {
    if (!imported.has(file)) {
      const all = new Set([file]);
      for (const from of all) {
        for (const statement of program.getSourceFile(from)?.statements ?? []) {
          const path = statement.moduleSpecifier?.text;
          const to = path?.startsWith('.') && resolve(dirname(from), path.replace(/\.js$/, '.ts'));
          if (to && made.has(to)) all.add(to);
        }
      }
      imported.set(file, [...all]);
    }
    return imported.get(file);
  }

  for (const call of calls) {
    const { expression } = call.node;
    const name = is.isPropertyAccessExpression(expression) ? expression.name.text : is.isIdentifier(expression) ? expression.text : '';
    const same = makers.filter((one) => one.name === name);
    if (!same.length) continue;
    // La de su archivo o, si no hay, la del más cercano de los que importa.
    const near = reach(call.file).flatMap((file) => same.filter((one) => one.file === file));
    const fits = (one) => one.scope.maker.parameters.length >= call.node.arguments.length;
    const own = near.find((one) => one.file === call.file) ?? near.find(fits) ?? same.find(fits) ?? same[0];
    for (const event of names(call.node.arguments[own.index], call.scope)) add(call.file, event, own, call);
  }

  /** El evento, si lo lanza ese archivo. */
  function launched(name, file) {
    let found = events.get(file)?.get(name);
    if (!found) {
      const maker = loose.get(file)?.find(({ end }) => end && name.endsWith(end));
      if (maker) add(file, name, maker);
      found = events.get(file)?.get(name);
    }
    if (!found) return undefined;
    const details = [...new Set(found.map((one) => one.detail()).filter(Boolean))];
    return { type: found[0].type, bubbles: join(found.map((one) => one.bubbles)), composed: join(found.map((one) => one.composed)), cancelable: join(found.map((one) => one.cancelable)), detail: details.length ? details.join(' | ') : undefined, file };
  }

  const NATIVE = /<(?:input|textarea)\b/;

  /** El evento en el primero de esos archivos que lo lanza o, si no, el que sale de lo que llevan dentro. */
  function event(name, among) {
    for (const file of among) {
      const own = launched(name, file);
      if (own) return own;
    }
    const inside = [...new Set(among.flatMap((file) => (made.has(file) ? reach(file) : [])))];
    for (const file of inside) {
      const other = launched(name, file);
      if (other?.bubbles === true && other.composed === true) return other;
    }
    // De los que lanza el navegador en un campo, solo `input` sale de un shadow root.
    const native = name === 'input' && inside.find((file) => NATIVE.test(program.getSourceFile(file).text));
    return native ? { type: 'InputEvent', bubbles: true, composed: true, cancelable: false, detail: undefined, file: native } : undefined;
  }

  return { event, files, close: () => api.close?.() };
}
