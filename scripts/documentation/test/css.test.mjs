import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pick } from '../css.mjs';

const SHEET = `
    :host {
      display: inline-flex;
      /* En línea con el texto. */
      vertical-align: middle;
      background: url("a;b}c.png");
      box-shadow: var(--x, 0 2px 2px 0 rgba(0, 0, 0, 0.14),
        0 1px 5px 0 rgba(0, 0, 0, 0.12));
    }

    :host([raised]),
    :host([active]) { color: red }

  @media (forced-colors: active) {
    :host([disabled]) {
      color: GrayText;
    }
    a:not(.b):hover { color: CanvasText; margin: 0 }
  }
`;

test('una regla por su selector, con la forma de siempre', () => {
  assert.equal(
    pick(SHEET, ':host'),
    ':host {\n  display: inline-flex;\n  vertical-align: middle;\n  background: url("a;b}c.png");\n  box-shadow: var(\n    --x,\n    0 2px 2px 0 rgba(0, 0, 0, 0.14),\n    0 1px 5px 0 rgba(0, 0, 0, 0.12)\n  );\n}',
  );
});

test('un valor largo va en varias líneas, y sin espacios de más', () => {
  const sheet = `:host {
    margin: var( --uno, 0 );
    box-shadow: var(
      --paper-material-elevation-1,
      var(
        --shadow-elevation-2dp, 0 2px 2px 0 rgba(0, 0, 0, 0.14), 0 1px 5px 0 rgba(0, 0, 0, 0.12), 0 3px 1px -2px rgba(0, 0, 0, 0.2)
      )
    );
    transition: box-shadow 0.28s cubic-bezier(0.4, 0, 0.2, 1), background-color 0.28s cubic-bezier(0.4, 0, 0.2, 1);
  }`;
  assert.equal(
    pick(sheet, ':host'),
    [
      ':host {',
      '  margin: var(--uno, 0);',
      '  box-shadow: var(',
      '    --paper-material-elevation-1,',
      '    var(',
      '      --shadow-elevation-2dp,',
      '      0 2px 2px 0 rgba(0, 0, 0, 0.14),',
      '      0 1px 5px 0 rgba(0, 0, 0, 0.12),',
      '      0 3px 1px -2px rgba(0, 0, 0, 0.2)',
      '    )',
      '  );',
      '  transition:',
      '    box-shadow 0.28s cubic-bezier(0.4, 0, 0.2, 1),',
      '    background-color 0.28s cubic-bezier(0.4, 0, 0.2, 1);',
      '}',
    ].join('\n'),
  );
});

test('vale con uno de los selectores de la lista, y salen todos', () => {
  assert.equal(pick(SHEET, ':host([active])'), ':host([raised]),\n:host([active]) {\n  color: red;\n}');
});

test('solo algunas declaraciones; lo que falta se dice', () => {
  assert.equal(pick(SHEET, ':host { display }'), ':host {\n  display: inline-flex;\n  /* … */\n}');
  assert.equal(pick(SHEET, ':host([raised]) { color }'), ':host([raised]),\n:host([active]) {\n  color: red;\n}');
  assert.throws(() => pick(SHEET, ':host { display, float }'), /float/);
});

test('una regla con reglas dentro', () => {
  assert.equal(
    pick(SHEET, '@media (forced-colors: active)'),
    '@media (forced-colors: active) {\n  :host([disabled]) {\n    color: GrayText;\n  }\n\n  a:not(.b):hover {\n    color: CanvasText;\n    margin: 0;\n  }\n}',
  );
});

test('un selector de dentro de una @regla no se confunde con el de fuera', () => {
  assert.equal(pick(SHEET, ':host([disabled])'), undefined);
});

test('si está repartido en varias reglas, salen todas', () => {
  assert.equal(pick('a { color: red } b { margin: 0 } a { padding: 0 }', 'a'), 'a {\n  color: red;\n}\n\na {\n  padding: 0;\n}');
});
